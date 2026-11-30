/* ═══════════════════════════════════════════════════════════════════
   HOME — 3D gothic city and figure behind the landing nav (Three.js)

   A dark gothic city under red haze, a wet stone rooftop with the
   parapet receding on the right, and a rigged human figure (mocap walk
   and idle; the sit is posed on the real skeleton) who walks in, turns
   to the city, sits on the ledge and idles. Bloom carries the glow.
   The page layout above is untouched; the photo stays as first paint
   and fallback.
   ═══════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from '/vendor/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from '/vendor/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from '/vendor/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '/vendor/jsm/postprocessing/UnrealBloomPass.js';

if (!window.THREE) window.THREE = THREE;          // ASCENT reuses this copy

const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(window.innerWidth, window.innerHeight) < 700;

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const lerp = (a, b, t) => a + (b - a) * t;

/* ═══════════════ textures ═══════════════ */
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}
const skyTex = () => canvasTex(4, 512, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.0, '#d40d09'); gr.addColorStop(0.38, '#ef150d');
  gr.addColorStop(0.58, '#ff3a22'); gr.addColorStop(0.7, '#b8130c'); gr.addColorStop(1.0, '#2a0504');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
});
// gothic facade: stone courses and pointed-arch windows, a few lit
function gothicWindows(seed, lit) {
  return canvasTex(128, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 10; y < h - 10; y += 26) for (let x = 6; x < w - 6; x += 16) {
      if (r() > lit) continue;
      const hot = r() > 0.75;
      g.fillStyle = hot ? `rgba(255,150,90,${0.55 + r() * 0.4})` : `rgba(255,55,35,${0.25 + r() * 0.45})`;
      g.beginPath();                         // lancet: rectangle with a pointed arch
      g.moveTo(x, y + 18); g.lineTo(x, y + 7);
      g.quadraticCurveTo(x, y + 1, x + 4, y); g.quadraticCurveTo(x + 8, y + 1, x + 8, y + 7);
      g.lineTo(x + 8, y + 18); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x + 3.5, y + 4, 1, 14);   // mullion
    }
  }, true);
}
function stoneTex(seed, tone) {
  return canvasTex(256, 256, (g, w, h) => {
    const r = rng(seed), img = g.createImageData(w, h);
    for (let k = 0; k < img.data.length; k += 4) { const v = tone + (r() - 0.5) * 46; img.data[k] = v; img.data[k + 1] = v * 0.94; img.data[k + 2] = v * 0.9; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2;
    for (let y = 0; y < h; y += 32) {            // ashlar courses
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      const off = (y / 32) % 2 ? 0 : 32;
      for (let x = off; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
    }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.18})`; g.beginPath(); g.arc(r() * w, r() * h, 3 + r() * 22, 0, 6.28); g.fill(); }
  }, true);
}
const dotTex = (soft) => canvasTex(64, 64, (g) => {
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft ? 0.2 : 0.35, `rgba(255,255,255,${soft ? 0.3 : 0.8})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
});
const mistTex = (seed) => canvasTex(512, 256, (g) => {
  const r = rng(seed);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = 60 + r() * 140, rad = 40 + r() * 120;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(255,80,60,${0.05 + r() * 0.07})`); gr.addColorStop(1, 'rgba(255,80,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  }
});

/* red fresnel rim for the backlit silhouette (works on skinned materials too) */
function addRim(mat, strength) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
      `float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.4);
       gl_FragColor.rgb += vec3(1.0, 0.14, 0.07) * rimF * ${strength.toFixed(2)};
       #include <dithering_fragment>`);
  };
  mat.customProgramCacheKey = () => 'rim' + strength;
  return mat;
}

/* ═══════════════ scene ═══════════════ */
let S = null;

function buildCity(scene, seat) {
  const r = rng(11), cityY = -200;
  const N = small ? 650 : 1300;
  const body = new THREE.BoxGeometry(1, 1, 1); body.translate(0, 0.5, 0);
  const pyramid = new THREE.ConeGeometry(0.71, 1, 4, 1, false, Math.PI / 4); pyramid.translate(0, 0.5, 0);
  const spire = new THREE.ConeGeometry(0.5, 1, 8); spire.translate(0, 0.5, 0);
  const winTex = gothicWindows(5, 0.33);
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e0605, roughness: 0.92, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x140303, roughness: 0.6, metalness: 0.2 });
  const bodies = new THREE.InstancedMesh(body, wallMat, N);
  const roofs = new THREE.InstancedMesh(pyramid, roofMat, N);
  const SP = small ? 70 : 150;
  const spires = new THREE.InstancedMesh(spire, roofMat, SP * 5);
  const shafts = new THREE.InstancedMesh(body, wallMat, SP);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let si = 0;
  const place = (mesh, i, x, y, z, sx, sy, sz, rot) => { q.setFromAxisAngle(up, rot); p.set(x, y, z); sc.set(sx, sy, sz); m.compose(p, q, sc); mesh.setMatrixAt(i, m); };
  for (let i = 0; i < N; i++) {
    const dist = 70 + Math.pow(r(), 0.75) * 850, side = -0.55 + (r() - 0.5) * 2.4;
    const x = dist * Math.sin(side) + seat.x, z = -dist * Math.cos(side) + seat.z;
    const w = 9 + r() * 18, d = w * (0.7 + r() * 0.6), h = 30 + Math.pow(r(), 2) * 120, rot = r() * 1.5;
    place(bodies, i, x, cityY, z, w, h, d, rot);
    const roofH = w * (0.6 + r() * 1.1);                         // steep gothic roofs
    place(roofs, i, x, cityY + h, z, w * 1.02, roofH, d * 1.02, rot);
    bodies.setColorAt(i, new THREE.Color().setScalar(0.55 + r() * 0.6));
    // church towers: a tall shaft, an octagonal spire and corner pinnacles
    if (si < SP && r() < 0.14) {
      const tw = 6 + r() * 6, th = h + 30 + r() * 70, sh = tw * (2.6 + r() * 2);
      const tx = x + (r() - 0.5) * w * 0.4, tz = z + (r() - 0.5) * d * 0.4;
      place(spires, si * 5, tx, cityY + th, tz, tw * 1.25, sh, tw * 1.25, 0);
      for (let c = 0; c < 4; c++) {
        const a = Math.PI / 4 + c * Math.PI / 2;
        place(spires, si * 5 + 1 + c, tx + Math.cos(a) * tw * 0.62, cityY + th, tz + Math.sin(a) * tw * 0.62, tw * 0.22, tw * 1.1, tw * 0.22, 0);
      }
      place(shafts, si, tx, cityY, tz, tw, th, tw, 0);
      si++;
    }
  }
  spires.count = si * 5; shafts.count = si;
  [bodies, roofs, spires, shafts].forEach(o => { o.instanceMatrix.needsUpdate = true; scene.add(o); });

  // two cathedrals: nave, gabled roof, twin west towers with spires, a glowing rose window
  const stone = new THREE.MeshStandardMaterial({ color: 0x220707, roughness: 0.9, emissive: 0xffffff, emissiveMap: gothicWindows(9, 0.45), emissiveIntensity: 0.8 });
  const roofDark = roofMat;
  const rose = dotTex(true);
  [[-0.95, 260, 1.0], [-0.25, 430, 1.25]].forEach(([ang, dist, s], ci) => {
    const g = new THREE.Group();
    const naveL = 70 * s, naveW = 22 * s, naveH = 55 * s;
    const nave = new THREE.Mesh(new THREE.BoxGeometry(naveW, naveH, naveL), stone); nave.position.y = naveH / 2; g.add(nave);
    const gable = new THREE.Mesh(new THREE.CylinderGeometry(naveW * 0.72, naveW * 0.72, naveL, 3), roofDark);
    gable.rotation.x = Math.PI / 2; gable.rotation.z = Math.PI; gable.scale.set(1, 1, 0.9); gable.position.y = naveH + naveW * 0.18; g.add(gable);
    [-1, 1].forEach((sd) => {
      const tH = naveH * 1.9, tW = naveW * 0.42;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(tW, tH, tW), stone); tower.position.set(sd * naveW * 0.36, tH / 2, naveL / 2); g.add(tower);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(tW * 0.62, tW * 3.4, 8), roofDark); sp.position.set(sd * naveW * 0.36, tH + tW * 1.7, naveL / 2); g.add(sp);
      for (let c = 0; c < 4; c++) {
        const a = Math.PI / 4 + c * Math.PI / 2;
        const pn = new THREE.Mesh(new THREE.ConeGeometry(tW * 0.1, tW * 0.9, 4), roofDark);
        pn.position.set(sd * naveW * 0.36 + Math.cos(a) * tW * 0.5, tH + tW * 0.45, naveL / 2 + Math.sin(a) * tW * 0.5); g.add(pn);
      }
    });
    const rw = new THREE.Sprite(new THREE.SpriteMaterial({ map: rose, color: 0xff6a3a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    rw.position.set(0, naveH * 0.72, naveL / 2 + 0.5); rw.scale.setScalar(naveW * 0.55); g.add(rw);
    g.position.set(dist * Math.sin(ang) + seat.x, cityY, -dist * Math.cos(ang) + seat.z);
    g.rotation.y = 0.6 + ci * 0.9;
    scene.add(g);
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: 0x240303 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = cityY; scene.add(ground);

  // street lamps and stray windows as glowing points
  const LP = small ? 1600 : 3600, lp = new Float32Array(LP * 3), lc = new Float32Array(LP * 3);
  for (let i = 0; i < LP; i++) {
    const dd = 60 + Math.pow(r(), 0.7) * 850, sd = -0.55 + (r() - 0.5) * 2.6;
    lp[i * 3] = dd * Math.sin(sd) + seat.x; lp[i * 3 + 1] = cityY + 0.5 + r() * (r() < 0.25 ? 90 : 3); lp[i * 3 + 2] = -dd * Math.cos(sd) + seat.z;
    const hot = r() > 0.85; lc[i * 3] = 1; lc[i * 3 + 1] = hot ? 0.6 : 0.18 + r() * 0.15; lc[i * 3 + 2] = hot ? 0.42 : 0.08;
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lights = new THREE.Points(lg, new THREE.PointsMaterial({ size: 2.4, map: dotTex(false), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(lights);

  // a searchlight sweeping the haze
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(1.0, 0.55, 0.42) } },
    vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(vN, vV)), 1.6); float a = (1.0 - vY) * 0.22 * edge; gl_FragColor = vec4(uColor * a, a); }'
  });
  const beamGeo = new THREE.CylinderGeometry(26, 1.2, 520, 24, 1, true); beamGeo.translate(0, 260, 0);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(-330 + seat.x, cityY + 150, -560 + seat.z);
  scene.add(beam);
  return { lights, beam };
}

function buildRoof(scene, seat, d, n) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a2a1e, roughness: 0.75, map: stoneTex(19, 120) });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x9a3024, roughness: 0.7, metalness: 0.0, map: stoneTex(23, 140) });
  const yaw = -Math.atan2(d.z, d.x);
  const along = (t, off = 0) => seat.clone().addScaledVector(d, t).addScaledVector(n, off);

  const L = 12, ledge = new THREE.Mesh(new THREE.BoxGeometry(L, 0.62, 0.52), stoneMat);
  ledge.rotation.y = yaw; ledge.position.copy(along(1.2 - L / 2)); ledge.position.y = 0.31; scene.add(ledge);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(L, 0.07, 0.62), capMat);
  cap.rotation.y = yaw; cap.position.copy(ledge.position); cap.position.y = 0.655; scene.add(cap);
  // merlons along the parapet, leaving room where he sits
  for (let t = -9.5; t < -20; t += 1.25) {   // merlons removed: from this low angle they read as boxes
    const mer = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.52), stoneMat);
    mer.rotation.y = yaw; mer.position.copy(along(t)); mer.position.y = 0.9; scene.add(mer);
  }
  // a gothic pinnacle post at the end of the ledge
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 0.5), stoneMat);
  post.rotation.y = yaw; post.position.copy(along(1.5)); post.position.y = 0.525; scene.add(post);
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.85, 4, 1, false, Math.PI / 4), capMat);
  crown.rotation.y = yaw; crown.position.copy(along(1.5)); crown.position.y = 1.47; scene.add(crown);
  for (let c = 0; c < 4; c++) {
    const a = yaw + Math.PI / 4 + c * Math.PI / 2;
    const pn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.36, 4), capMat);
    pn.position.copy(along(1.5)).add(new THREE.Vector3(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3)); pn.position.y = 1.2; scene.add(pn);
  }
  // wet stone floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ color: 0x3a0e0a, roughness: 0.18, metalness: 0.35, map: stoneTex(29, 90) }));
  floor.material.map.repeat.set(8, 6);
  floor.rotation.x = -Math.PI / 2; floor.rotation.z = yaw;
  floor.position.copy(along(1.4 - 12, -12.2)); floor.position.y = 0; scene.add(floor);
  // the building under the roof
  const wallTex = gothicWindows(41, 0.25); wallTex.repeat.set(3, 10);
  const building = new THREE.Mesh(new THREE.BoxGeometry(26, 240, 30),
    new THREE.MeshStandardMaterial({ color: 0x2a0806, roughness: 0.9, emissive: 0xffffff, emissiveMap: wallTex, emissiveIntensity: 0.4, map: stoneTex(31, 80) }));
  building.rotation.y = yaw; building.position.copy(along(1.65 - 13, 0.25 - 15)); building.position.y = -120.4; scene.add(building);
}

/* ═══════════════ the figure ═══════════════ */
function prepareFigure(gltf) {
  const model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const src = o.material;
    const mat = new THREE.MeshStandardMaterial({ map: src.map || null, normalMap: src.normalMap || null, color: 0x1c1110, roughness: 0.9, metalness: 0.0 });
    if (/visor/i.test(o.name)) { o.visible = false; }
    o.material = addRim(mat, 0.95);
  });
  const bones = {};
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; });

  // a hood: a soft shell around the head with a drape over the shoulders
  const head = bones.mixamorigHead;
  if (head) {
    model.updateMatrixWorld(true);
    const ws = new THREE.Vector3(); head.getWorldScale(ws);
    const hoodMat = addRim(new THREE.MeshStandardMaterial({ color: 0x0c0606, roughness: 0.85, side: THREE.DoubleSide }), 1.1);
    const hood = new THREE.Group();
    // a deep cowl: a shell open at the face, drawn up into a soft peak at the back
    const cowlG = new THREE.SphereGeometry(0.17, 32, 20, Math.PI * 0.7, Math.PI * 1.6, 0, Math.PI * 0.8), cp = cowlG.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i);
      const peak = Math.max(0, y / 0.17) * Math.max(0, -z / 0.17);   // top-back quadrant rises and trails
      cp.setXYZ(i, x * (1 - 0.12 * peak), y + peak * 0.07, z - peak * 0.06);
    }
    cowlG.computeVertexNormals();
    const shell = new THREE.Mesh(cowlG, hoodMat);
    shell.scale.set(0.98, 1.12, 1.12); shell.position.set(0, 0.085, -0.025);
    hood.add(shell);
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.28, 24, 1, true, Math.PI * 0.62, Math.PI * 1.76), hoodMat);
    drape.position.set(0, -0.09, -0.035); hood.add(drape);
    hood.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z);
    head.add(hood);
    // a long cloak hanging from the upper back
    const chest = bones.mixamorigSpine2;
    if (chest) {
      const cs = new THREE.Vector3(); chest.getWorldScale(cs);
      const cloakG = new THREE.CylinderGeometry(0.2, 0.46, 1.05, 30, 8, true, Math.PI * 0.55, Math.PI * 0.9), kp = cloakG.attributes.position;
      for (let i = 0; i < kp.count; i++) {                      // soft vertical folds
        const x = kp.getX(i), y = kp.getY(i), z = kp.getZ(i), a = Math.atan2(x, z);
        const f = 1 + 0.06 * Math.sin(a * 9) * (0.5 - y);
        kp.setXYZ(i, x * f, y, z * f);
      }
      cloakG.computeVertexNormals();
      const cloak = new THREE.Mesh(cloakG, hoodMat);
      cloak.rotation.y = Math.PI;                              // hang behind
      cloak.position.set(0, -0.42, -0.06);
      const cg = new THREE.Group(); cg.add(cloak); cg.scale.set(1 / cs.x, 1 / cs.y, 1 / cs.z);
      chest.add(cg);
    }
  }
  return { model, bones };
}

function init(host, gltf) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ln-3d'; canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); }
  catch (e) { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));

  const scene = new THREE.Scene();
  scene.background = skyTex();
  scene.fog = new THREE.FogExp2(0xe0200f, 0.0021);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 3000);

  scene.add(new THREE.HemisphereLight(0xff3a26, 0x3a0a06, 0.7));
  const back = new THREE.DirectionalLight(0xff4a30, 1.6); back.position.set(-8, 7, -30); scene.add(back);
  const kick = new THREE.DirectionalLight(0xff7a5a, 0.5); kick.position.set(6, 3, 6); scene.add(kick);

  const d = new THREE.Vector3(-0.24, 0, -0.97).normalize();      // along the ledge, away from the camera
  const n = new THREE.Vector3(-0.97, 0, 0.24).normalize();        // outward: the drop and the city
  const seat = new THREE.Vector3(1.9, 0, -2.2);
  const glow = new THREE.PointLight(0xff2a18, 0.45, 26, 1.6);
  glow.position.copy(seat).addScaledVector(n, 3).addScaledVector(d, 2); glow.position.y = 2.5; scene.add(glow);

  buildRoof(scene, seat, d, n);
  const city = buildCity(scene, seat);

  const mists = [];
  for (let i = 0; i < 4; i++) {
    const mm = new THREE.Mesh(new THREE.PlaneGeometry(400, 90), new THREE.MeshBasicMaterial({ map: mistTex(40 + i), transparent: true, opacity: 0.75, depthWrite: false, fog: false }));
    mm.position.set(seat.x - 80 + i * 25, -200 + 120 + i * 18, seat.z - 160 - i * 90); mm.scale.setScalar(1.5 + i * 0.4);
    scene.add(mm); mists.push(mm);
  }
  const r = rng(77), RN = reduceMotion ? 0 : (small ? 260 : 600), rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
  for (let i = 0; i < RN; i++) {
    const x = seat.x + (r() - 0.5) * 16, y = r() * 9, z = seat.z + 4 - r() * 14;
    rp.set([x, y, z, x + 0.02, y - 0.35, z], i * 6); rv[i] = 7 + r() * 5;
  }
  const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xff9a8a, transparent: true, opacity: 0.2, depthWrite: false }));
  scene.add(rain);

  // the figure
  const fig = prepareFigure(gltf);
  const root = new THREE.Group(); root.add(fig.model); scene.add(root);
  const mixer = new THREE.AnimationMixer(fig.model);
  const clip = (name) => gltf.animations.find(a => a.name === name);
  const walk = mixer.clipAction(clip('Walk')), idle = mixer.clipAction(clip('Idle'));
  walk.play(); idle.play(); walk.setEffectiveWeight(1); idle.setEffectiveWeight(0);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.55, 0.62);
  composer.addPass(bloom);

  S = { renderer, composer, bloom, scene, camera, canvas, host, d, n, seat, rain, rv, mists, city,
    root, fig, mixer, walk, idle, time: 0, last: 0, running: false, started: false };
  resize();
  window.addEventListener('resize', () => { clearTimeout(S.rt); S.rt = setTimeout(resize, 120); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  return S;
}

function resize() {
  const w = S.host.clientWidth, h = S.host.clientHeight;
  S.renderer.setSize(w, h, false);
  S.composer.setSize(w, h);
  S.camera.aspect = w / h;
  const portrait = w / h < 0.9;
  S.camBase = portrait ? new THREE.Vector3(2.9, 1.05, 6.8) : new THREE.Vector3(2.2, 0.8, 3.9);
  S.lookBase = portrait ? new THREE.Vector3(-0.8, 2.6, -12) : new THREE.Vector3(-1.5, 1.7, -12);
  S.fovBase = portrait ? 50 : 34;
  S.camera.updateProjectionMatrix();
}

/* timeline (s): empty frame → walk in → slow + turn → sit → idle */
const T_WALK = 0.9, T_STOP = 4.1, T_TURN = 4.85, T_SIT = 6.05, WALK_DIST = 4.0;
const HIP_DROP = 0.17, SEAT_IN = 0.42;

function figureAt(t, dt) {
  const { root, d, n, seat, walk, idle, mixer } = S;
  if (reduceMotion) t = Math.max(t, T_SIT + 1);
  const stand = seat.clone().addScaledVector(n, -0.42);
  const face = n.clone().add(d.clone().multiplyScalar(0.75)).normalize();
  const yawWalk = Math.atan2(n.x, n.z), yawCity = Math.atan2(face.x, face.z);
  let sitW = 0, walkW = 0, yaw = yawWalk, pos;

  if (t < T_STOP) {
    const u = clamp((t - T_WALK) / (T_STOP - T_WALK), 0, 1);
    const s = u < 0.8 ? u / 0.8 * 0.86 : 0.86 + (1 - Math.pow(1 - (u - 0.8) / 0.2, 2)) * 0.14;
    pos = stand.clone().addScaledVector(n, -WALK_DIST * (1 - s));
    walkW = t < T_WALK ? 0 : (u < 0.8 ? 1 : 1 - (u - 0.8) / 0.2);
    walk.timeScale = u < 0.8 ? 1 : 0.6 + 0.4 * (1 - (u - 0.8) / 0.2);
    root.visible = t >= T_WALK - 0.05;
  } else if (t < T_TURN) {
    const v = easeInOut((t - T_STOP) / (T_TURN - T_STOP));
    pos = stand.clone();
    let dy = yawCity - yawWalk; if (dy > Math.PI) dy -= 2 * Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI;
    yaw = yawWalk + dy * v; root.visible = true;
  } else {
    const w = easeInOut((t - T_TURN) / (T_SIT - T_TURN));
    sitW = w; yaw = yawCity; root.visible = true;
    pos = stand.clone().addScaledVector(n, SEAT_IN * ease(w * 1.15));
    pos.y = -HIP_DROP * w + Math.sin(w * Math.PI) * -0.04;
  }
  walk.setEffectiveWeight(walkW); idle.setEffectiveWeight(1 - walkW);
  mixer.update(dt);

  root.position.copy(pos);
  root.rotation.y = yaw;
  if (sitW > 0) sitPose(sitW, face, t);
}

/* ── world-space bone aiming: point a bone at a direction, whatever the rig's local axes ── */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _dir = new THREE.Vector3(), _qd = new THREE.Quaternion(),
      _qw = new THREE.Quaternion(), _qp = new THREE.Quaternion();
function aim(bone, child, target, w) {
  if (!bone || !child) return;
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  const cur = _dir.subVectors(_b, _a).normalize();
  const want = cur.clone().lerp(target, w).normalize();
  _qd.setFromUnitVectors(cur, want);
  bone.getWorldQuaternion(_qw);
  _qw.premultiply(_qd);
  bone.parent.getWorldQuaternion(_qp);
  bone.quaternion.copy(_qp.invert().multiply(_qw));
  bone.updateMatrixWorld(true);
}
function sitPose(w, f, t) {
  const B = S.fig.bones, up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0);
  const left = new THREE.Vector3().crossVectors(up, f).normalize();
  const v = (...parts) => { const o = new THREE.Vector3(); for (let i = 0; i < parts.length; i += 2) o.addScaledVector(parts[i], parts[i + 1]); return o.normalize(); };
  S.fig.model.updateMatrixWorld(true);
  const it = Math.max(0, t - T_SIT), breath = Math.sin(it * 1.5) * 0.02;
  // torso leans a little toward the city, breathing
  aim(B.mixamorigSpine, B.mixamorigSpine1, v(up, 1, f, 0.32 + breath), w);
  aim(B.mixamorigSpine2, B.mixamorigNeck, v(up, 1, f, 0.22 + breath), w);
  aim(B.mixamorigNeck, B.mixamorigHead, v(up, 1, f, 0.38), w);
  // legs over the edge: thighs forward, shins hanging, feet relaxed
  for (const [s, side] of [['Left', 1], ['Right', -1]]) {
    aim(B['mixamorig' + s + 'UpLeg'], B['mixamorig' + s + 'Leg'], v(f, 1, down, 0.14, left, 0.1 * side), w);
    aim(B['mixamorig' + s + 'Leg'], B['mixamorig' + s + 'Foot'], v(down, 1, f, 0.18 + (side > 0 ? 0.08 : 0)), w);
    // arms: upper arms forward and down, forearms resting toward the knees
    aim(B['mixamorig' + s + 'Arm'], B['mixamorig' + s + 'ForeArm'], v(down, 0.85, f, 0.45, left, 0.16 * side), w);
    aim(B['mixamorig' + s + 'ForeArm'], B['mixamorig' + s + 'Hand'], v(f, 0.9, down, 0.38, left, -0.08 * side), w);
  }
  // a slow look over the city once settled
  if (B.mixamorigHead && it > 0) B.mixamorigHead.rotateY((0.2 * Math.sin(it * 0.21) + 0.05 * Math.sin(it * 0.63)) * ease(it));
}

function frame(now) {
  if (!S.running) return;
  const home = document.getElementById('page-home');
  if (!home || home.classList.contains('sp-away') || document.hidden) { S.running = false; S.last = 0; return; }
  const dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
  S.time += dt;
  const t = S.time;

  figureAt(t, dt);

  const push = reduceMotion ? 1 : easeInOut(clamp(t / 22, 0, 1));
  const cam = S.camera;
  cam.position.copy(S.camBase).add(new THREE.Vector3(0, Math.sin(t * 0.25) * 0.01, -0.35 * push));
  cam.fov = S.fovBase * (1 - 0.04 * push); cam.updateProjectionMatrix();
  cam.lookAt(S.lookBase);
  if (S.debugCam) { cam.position.copy(S.debugCam[0]); cam.fov = 30; cam.updateProjectionMatrix(); cam.lookAt(S.debugCam[1]); }

  const rp = S.rain.geometry.attributes.position.array;
  for (let i = 0; i < S.rv.length; i++) {
    const o = i * 6, fall = S.rv[i] * dt;
    rp[o + 1] -= fall; rp[o + 4] -= fall;
    if (rp[o + 4] < 0) { rp[o + 1] += 9; rp[o + 4] += 9; }
  }
  S.rain.geometry.attributes.position.needsUpdate = true;
  S.mists.forEach((m, k) => { m.position.x += dt * (0.6 + k * 0.25); if (m.position.x > S.seat.x + 120) m.position.x -= 240; });
  S.city.beam.rotation.z = 0.32 + Math.sin(t * 0.18) * 0.28;
  S.city.beam.rotation.x = -0.12 + Math.sin(t * 0.11) * 0.08;

  S.composer.render();
  if (!S.started) { S.started = true; S.host.classList.add('ln-bg--3d'); }
  requestAnimationFrame(frame);
}
function start() { if (S && !S.running) { S.running = true; S.last = 0; requestAnimationFrame(frame); } }

window.HomeScene = {
  replay() { if (S) { S.time = 0; start(); } },
  _seek(t) { if (S) S.time = t; },
  _debugCam(p, l) { if (S) S.debugCam = p ? [new THREE.Vector3(...p), new THREE.Vector3(...l)] : null; }
};

function boot() {
  const host = document.querySelector('#page-home .ln-bg-img');
  if (!host) return;
  new GLTFLoader().load('/home/models/soldier.glb', (gltf) => {
    if (!init(host, gltf)) return;
    start();
    const home = document.getElementById('page-home');
    new MutationObserver(() => { if (!home.classList.contains('sp-away')) start(); }).observe(home, { attributes: true, attributeFilter: ['class'] });
  }, undefined, () => { /* keep the photograph */ });
}
if (document.readyState === 'complete') setTimeout(boot, 150);
else window.addEventListener('load', () => setTimeout(boot, 150));
