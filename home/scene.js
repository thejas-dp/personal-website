/* ═══════════════════════════════════════════════════════════════════
   HOME — the hero photograph in depth (Three.js)

   The original hero image, split into layers (sky, city + haze, ledge,
   figure) that sit at their own depths. At rest they line up exactly
   with the photograph; the camera follows the pointer for parallax.
   Drifting mist, light rain, flickering city lights and subtle
   breathing on the figure bring it to life. The page layout above is
   untouched; the flat photo stays as first paint and fallback.
   Layers: images/hero3d/ (generated from images/new hero sitting.png).
   ═══════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

if (!window.THREE) window.THREE = THREE;          // ASCENT reuses this copy

const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = window.matchMedia && window.matchMedia('(hover: none)').matches;
const BASE = '/images/hero3d/';
const IMG_W = 1536, IMG_H = 1024, ASPECT = IMG_W / IMG_H;

// depth of each layer (distance from the camera); the photo is composed at REF
const REF = 10;
const DEPTH = { sky: 60, city: 26, mistFar: 18, ledge: 9.2, figure: 8.6, mistNear: 6, rain: 4 };

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

function loadTex(url) {
  return new Promise((res, rej) => new THREE.TextureLoader().load(url, (t) => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; res(t); }, undefined, rej));
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
const mistTex = (seed) => canvasTex(1024, 256, (g) => {
  const r = rng(seed);
  for (let i = 0; i < 90; i++) {
    const x = r() * 1024, y = 70 + r() * 120, rx = 60 + r() * 200, ry = 20 + r() * 50;
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(255,70,50,${0.05 + r() * 0.07})`); gr.addColorStop(1, 'rgba(255,70,50,0)');
    g.fillStyle = gr; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore();
  }
  // wrap: copy the left edge onto the right so the strip scrolls without a seam
  g.globalCompositeOperation = 'source-over';
  const edge = g.getImageData(0, 0, 64, 256);
  const fade = document.createElement('canvas'); fade.width = 64; fade.height = 256; fade.getContext('2d').putImageData(edge, 0, 0);
  g.globalAlpha = 0.5; g.drawImage(fade, 960, 0);
});

/* a plane showing a full-frame layer, sized so that at depth D it projects exactly like the photo at REF */
function layerMaterial(tex, extra) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: Object.assign({ map: { value: tex }, uTime: { value: 0 }, uOpacity: { value: 1 } }, extra && extra.uniforms),
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: (extra && extra.fragment) || 'uniform sampler2D map; uniform float uOpacity; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb, c.a * uOpacity); }'
  });
}

/* breathing: the body above the seat line rises and settles; the head drifts a touch */
function figureMaterial(tex, meta) {
  const seatV = 1 - meta.seatY / IMG_H;                // seat line in uv space
  const neckV = 1 - (meta.figure.y0 + (meta.figure.y1 - meta.figure.y0) * 0.24) / IMG_H;
  const cx = ((meta.figure.x0 + meta.figure.x1) / 2) / IMG_W;
  return layerMaterial(tex, {
    uniforms: { uSeat: { value: seatV }, uNeck: { value: neckV }, uCx: { value: cx }, uBreath: { value: 0 }, uHead: { value: 0 } },
    fragment: `
      uniform sampler2D map; uniform float uOpacity, uSeat, uNeck, uCx, uBreath, uHead; varying vec2 vUv;
      void main(){
        vec2 uv = vUv;
        float above = max(uv.y - uSeat, 0.0);
        // chest swells slightly: scale the body vertically about the seat line
        if (vUv.y > uSeat) uv.y = uSeat + above / (1.0 + uBreath);   // only the body above the seat moves
        // the head drifts sideways a hair, hinged at the neck
        float h = smoothstep(uNeck - 0.01, uNeck + 0.03, vUv.y);
        uv.x -= uHead * h * (vUv.y - uNeck) * 4.0;
        // shoulders widen a whisker on the in-breath
        float sh = smoothstep(uSeat, uNeck, vUv.y) * (1.0 - h);
        uv.x = uCx + (uv.x - uCx) / (1.0 + uBreath * 0.6 * sh);
        vec4 c = texture2D(map, uv);
        gl_FragColor = vec4(c.rgb, c.a * uOpacity);
      }`
  });
}

let S = null;

async function init(host) {
  const meta = await (await fetch(BASE + 'layers.json')).json();
  const [skyT, cityT, ledgeT, figT] = await Promise.all(['sky.png', 'city.webp', 'ledge.webp', 'figure.webp'].map(f => loadTex(BASE + f)));

  const canvas = document.createElement('canvas');
  canvas.className = 'ln-3d'; canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false }); }
  catch (e) { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0xf10000, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const layers = {};
  const plane = (name, mat, order) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    m.renderOrder = order; scene.add(m); layers[name] = m; return m;
  };
  skyT.magFilter = THREE.LinearFilter;
  plane('sky', layerMaterial(skyT), 0);
  plane('city', layerMaterial(cityT), 1);

  // far mist drifting over the city, a glow on the horizon behind him
  const mistFar = plane('mistFar', layerMaterial(mistTex(3), {
    uniforms: { uOff: { value: 0 } },
    fragment: 'uniform sampler2D map; uniform float uOpacity, uOff; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vec2(fract(vUv.x * 1.6 + uOff), vUv.y)); gl_FragColor = vec4(c.rgb, c.a * uOpacity * 0.7); }'
  }), 2);
  mistFar.material.map = mistFar.material.uniforms.map.value; mistFar.material.map.wrapS = THREE.RepeatWrapping;

  // flickering city lights on the city layer
  const r = rng(21), L = meta.lights.length;
  const lp = new Float32Array(L * 3), ph = new Float32Array(L), sz = new Float32Array(L), hue = new Float32Array(L);
  meta.lights.forEach(([x, y], i) => { lp[i * 3] = x / IMG_W - 0.5; lp[i * 3 + 1] = 0.5 - y / IMG_H; lp[i * 3 + 2] = 0; ph[i] = r() * 6.28; sz[i] = 1.6 + r() * 2.6; hue[i] = r(); });
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  lg.setAttribute('aSize', new THREE.BufferAttribute(sz, 1)); lg.setAttribute('aHue', new THREE.BufferAttribute(hue, 1));
  const lightMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute float aPhase, aSize, aHue; uniform float uTime, uPx; varying float vA; varying float vHue;
      void main(){ float f = 0.55 + 0.45 * sin(uTime * (0.6 + aHue * 1.7) + aPhase) * sin(uTime * 0.37 + aPhase * 2.1);
        vA = clamp(f, 0.0, 1.0); vHue = aHue; gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vA; varying float vHue; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA;
        vec3 col = mix(vec3(1.0, 0.25, 0.12), vec3(1.0, 0.62, 0.4), step(0.82, vHue)); gl_FragColor = vec4(col * a, a); }`
  });
  const lights = new THREE.Points(lg, lightMat); lights.renderOrder = 1.5;
  layers.city.add(lights);                  // rides with the city layer

  plane('ledge', layerMaterial(ledgeT), 3);
  const figure = plane('figure', figureMaterial(figT, meta), 4);

  // near mist low over the rooftop
  const mistNear = plane('mistNear', layerMaterial(mistTex(9), {
    uniforms: { uOff: { value: 0 } },
    fragment: 'uniform sampler2D map; uniform float uOpacity, uOff; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vec2(fract(vUv.x * 1.2 - uOff), vUv.y * 1.1 - 0.05)); gl_FragColor = vec4(c.rgb, c.a * uOpacity * 0.22); }'
  }), 5);
  mistNear.material.uniforms.map.value.wrapS = THREE.RepeatWrapping;

  // rain: thin streaks close to the camera
  const RN = reduceMotion ? 0 : (coarse ? 220 : 480), rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
  for (let i = 0; i < RN; i++) {
    const x = (r() - 0.5) * 9, y = (r() - 0.5) * 5, z = -DEPTH.rain - r() * 3;
    rp.set([x, y, z, x + 0.008, y - 0.13, z], i * 6); rv[i] = 4.5 + r() * 3;
  }
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xffb0a0, transparent: true, opacity: 0.16, depthWrite: false }));
  rain.renderOrder = 6; scene.add(rain);

  S = { renderer, scene, camera, canvas, host, layers, lights, rain, rv, figure, meta,
    time: 0, last: 0, running: false, started: false,
    ptr: new THREE.Vector2(), cam: new THREE.Vector2(), camV: new THREE.Vector2() };
  resize();
  window.addEventListener('resize', () => { clearTimeout(S.rt); S.rt = setTimeout(resize, 120); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    S.ptr.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });
  return S;
}

/* size every layer like the photo did (object-fit: cover; object-position: center bottom), with a margin for parallax */
function resize() {
  const w = S.host.clientWidth, h = S.host.clientHeight, a = w / h;
  S.renderer.setSize(w, h, false);
  S.camera.aspect = a; S.camera.updateProjectionMatrix();
  const visH = 2 * REF * Math.tan(THREE.MathUtils.degToRad(S.camera.fov / 2)), visW = visH * a;
  const over = 1.06;                                  // headroom so edges never show while panning
  let pw, ph;
  if (a > ASPECT) { pw = visW * over; ph = pw / ASPECT; } else { ph = visH * over; pw = ph * ASPECT; }
  const cy = -visH / 2 + ph / 2 - (ph - visH) * 0.0 - (over - 1) * visH * 0.5;  // bottom-anchored
  // on narrow screens, slide the crop toward him (the photo's centred crop cut him off)
  const figU = ((S.meta.figure.x0 + S.meta.figure.x1) / 2) / IMG_W;
  const slack = Math.max(0, (pw - visW) / 2);
  const cx = a < 1 ? clamp(-(figU - 0.5) * pw, -slack, slack) * 0.92 : 0;
  const place = (m, depth, sx = 1, sy = 1, dy = 0) => {
    const k = depth / REF;
    m.scale.set(pw * k * sx, ph * k * sy, 1);
    m.position.set(cx * k, (cy + dy) * k, -depth);
  };
  const L = S.layers;
  place(L.sky, DEPTH.sky, 1.15, 1.15);
  place(L.city, DEPTH.city);
  place(L.ledge, DEPTH.ledge);
  place(L.figure, DEPTH.figure);
  place(L.mistFar, DEPTH.mistFar, 1.3, 0.34, -ph * 0.36);
  place(L.mistNear, DEPTH.mistNear, 1.3, 0.22, -ph * 0.47);
  S.lights.material.uniforms.uPx.value = S.renderer.getPixelRatio() * Math.max(0.6, Math.min(1.4, w / 1600));
}

function frame(now) {
  if (!S.running) return;
  const home = document.getElementById('page-home');
  if (!home || home.classList.contains('sp-away') || document.hidden) { S.running = false; S.last = 0; return; }
  const dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
  S.time += dt;
  const t = S.time;

  // camera: follows the pointer on a spring; on touch it drifts slowly by itself
  const target = reduceMotion ? new THREE.Vector2() : (coarse ? new THREE.Vector2(Math.sin(t * 0.17) * 0.6, Math.sin(t * 0.11) * 0.3) : S.ptr);
  const k = 18, c = 2 * 0.9 * Math.sqrt(k);
  S.camV.x += (k * (target.x - S.cam.x) - c * S.camV.x) * dt; S.camV.y += (k * (target.y - S.cam.y) - c * S.camV.y) * dt;
  S.cam.x += S.camV.x * dt; S.cam.y += S.camV.y * dt;
  const push = reduceMotion ? 0 : Math.min(1, t / 24);                  // slow push-in, about 4%
  const cam = S.camera;
  cam.position.set(S.cam.x * 0.22, -S.cam.y * 0.1, -push * 0.4);
  cam.lookAt(S.cam.x * 0.22 * 0.4, -S.cam.y * 0.1 * 0.4, -REF);

  // breathing and a slow head drift
  const fu = S.figure.material.uniforms;
  fu.uBreath.value = reduceMotion ? 0 : 0.0065 * (0.5 + 0.5 * Math.sin(t * 1.35));
  fu.uHead.value = reduceMotion ? 0 : 0.0016 * Math.sin(t * 0.23) + 0.0006 * Math.sin(t * 0.71);

  S.layers.mistFar.material.uniforms.uOff.value = (t * 0.006) % 1;
  S.layers.mistNear.material.uniforms.uOff.value = (t * 0.011) % 1;
  S.lights.material.uniforms.uTime.value = t;

  const rp = S.rain.geometry.attributes.position.array;
  for (let i = 0; i < S.rv.length; i++) {
    const o = i * 6, fall = S.rv[i] * dt;
    rp[o + 1] -= fall; rp[o + 4] -= fall;
    if (rp[o + 4] < -2.6) { rp[o + 1] += 5.2; rp[o + 4] += 5.2; }
  }
  if (S.rv.length) S.rain.geometry.attributes.position.needsUpdate = true;

  S.renderer.render(S.scene, cam);
  if (!S.started) { S.started = true; S.host.classList.add('ln-bg--3d'); }
  requestAnimationFrame(frame);
}
function start() { if (S && !S.running) { S.running = true; S.last = 0; requestAnimationFrame(frame); } }

window.HomeScene = {
  _seek(t) { if (S) S.time = t; },
  _pointer(x, y) { if (S) S.ptr.set(x, y); }
};

async function boot() {
  const host = document.querySelector('#page-home .ln-bg-img');
  if (!host) return;
  try { if (!(await init(host))) return; } catch (e) { return; }     // keep the photograph
  start();
  const home = document.getElementById('page-home');
  new MutationObserver(() => { if (!home.classList.contains('sp-away')) start(); }).observe(home, { attributes: true, attributeFilter: ['class'] });
}
if (document.readyState === 'complete') setTimeout(boot, 150);
else window.addEventListener('load', () => setTimeout(boot, 150));
