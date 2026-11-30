/* ═══════════════════════════════════════════════════════════════════
   HOME — 3D city and figure behind the landing nav (Three.js)

   Replaces the hero photograph with a live scene in the same framing:
   a red-hazed city below, a wet rooftop with a parapet receding on the
   right, and a hooded figure who walks in, turns to the city, sits on
   the ledge and idles. The page layout above it is untouched; the photo
   stays as the first paint and fallback.
   ═══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var THREE, S = null;

  /* ── textures ── */
  function skyTexture() {
    var c = document.createElement('canvas'); c.width = 4; c.height = 512;
    var g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0.0, '#e9100b');
    gr.addColorStop(0.42, '#f1160e');
    gr.addColorStop(0.60, '#ff3b22');   // horizon glow
    gr.addColorStop(0.70, '#c9150e');
    gr.addColorStop(1.0, '#3a0705');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 512);
    var t = new THREE.CanvasTexture(c); return t;
  }
  function windowTexture() {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256;
    var g = c.getContext('2d'), r = rng(5);
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 256);
    for (var y = 4; y < 256; y += 8) for (var x = 3; x < 64; x += 7) {
      var v = r();
      if (v > 0.62) {
        var hot = r() > 0.8;
        g.fillStyle = hot ? 'rgba(255,150,110,' + (0.45 + r() * 0.35) + ')' : 'rgba(255,60,40,' + (0.15 + r() * 0.35) + ')';
        g.fillRect(x, y, 3, 3);
      }
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
    return t;
  }
  function dotTexture(soft) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft ? 0.25 : 0.35, 'rgba(255,255,255,' + (soft ? 0.35 : 0.8) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  function mistTexture(seed) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 256;
    var g = c.getContext('2d'), r = rng(seed);
    for (var i = 0; i < 60; i++) {
      var x = r() * 512, y = 60 + r() * 140, rad = 40 + r() * 110;
      var gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(255,90,70,' + (0.05 + r() * 0.07) + ')'); gr.addColorStop(1, 'rgba(255,90,70,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    }
    return new THREE.CanvasTexture(c);
  }
  function concreteTexture() {
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d'), r = rng(19), img = g.createImageData(256, 256);
    for (var k = 0; k < img.data.length; k += 4) { var v = 120 + (r() - 0.5) * 70; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0);
    for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,' + (r() * 0.12) + ')'; g.beginPath(); g.arc(r() * 256, r() * 256, 4 + r() * 30, 0, 6.28); g.fill(); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }

  /* ── rim-lit silhouette material ── */
  function rimMaterial(color, rimStrength) {
    var m = new THREE.MeshStandardMaterial({ color: color, roughness: 0.85, metalness: 0 });
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>',
        'float rimF = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);\n' +
        'gl_FragColor.rgb += vec3(1.0, 0.16, 0.08) * rimF * ' + rimStrength.toFixed(2) + ';\n#include <dithering_fragment>');
    };
    return m;
  }

  /* ═══════════════ the figure ═══════════════ */
  function makeFigure() {
    var mat = rimMaterial(0x0c0404, 0.85), matDark = rimMaterial(0x070202, 0.6);
    function cap(r, len, m) { var g = new THREE.CapsuleGeometry(r, len, 6, 12); var me = new THREE.Mesh(g, m || mat); me.castShadow = false; return me; }
    function joint(parent, x, y, z) { var j = new THREE.Group(); j.position.set(x, y, z); parent.add(j); return j; }

    var root = new THREE.Group();
    var hips = joint(root, 0, 0.94, 0);
    var pelvis = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); pelvis.scale.set(0.17, 0.12, 0.12); hips.add(pelvis);

    var spine = joint(hips, 0, 0.06, 0);
    var chest = joint(spine, 0, 0.22, 0);
    // hoodie torso: wide, soft, slightly hunched
    var torso = cap(0.17, 0.26); torso.scale.set(1.22, 1, 0.9); torso.position.set(0, -0.02, -0.01); spine.add(torso);
    var upper = cap(0.16, 0.12); upper.scale.set(1.35, 1, 0.95); upper.position.set(0, 0.06, -0.015); chest.add(upper);
    var hem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.08, 16), mat); hem.scale.set(1.05, 1, 0.75); hem.position.y = -0.17; spine.add(hem);

    var neck = joint(chest, 0, 0.2, 0.0);
    // hood lying down around the back of the neck
    var hood = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.06, 10, 18), mat);
    hood.scale.set(1.15, 1, 0.9); hood.rotation.x = Math.PI / 2 - 0.35; hood.position.set(0, -0.03, -0.035); neck.add(hood);
    var hoodBack = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat); hoodBack.scale.set(1.1, 0.75, 0.6); hoodBack.position.set(0, 0.0, -0.12); neck.add(hoodBack);
    var head = joint(neck, 0, 0.12, 0.02);
    var skull = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), matDark); skull.scale.set(0.95, 1.08, 1.02); head.add(skull);
    // curly hair: a jittered icosahedron cap
    var hairG = new THREE.IcosahedronGeometry(0.12, 2), hp = hairG.attributes.position, hr = rng(31);
    for (var i = 0; i < hp.count; i++) {
      var y = hp.getY(i); var k = y > -0.02 ? 1 + (hr() - 0.3) * 0.22 : 0.8;
      hp.setXYZ(i, hp.getX(i) * k, y * k + 0.025, hp.getZ(i) * k - 0.01);
    }
    hairG.computeVertexNormals();
    var hair = new THREE.Mesh(hairG, matDark); head.add(hair);

    function arm(side) {
      var sh = joint(chest, side * 0.235, 0.1, -0.01);
      var delt = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), mat); delt.scale.set(1, 1.05, 1); sh.add(delt);
      var ua = cap(0.072, 0.2); ua.position.y = -0.15; ua.scale.set(1, 1, 0.95); sh.add(ua);
      var el = joint(sh, 0, -0.3, 0);
      var fa = cap(0.064, 0.18); fa.position.y = -0.12; fa.scale.set(1.05, 1, 0.9); el.add(fa);
      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), matDark); hand.position.y = -0.28; hand.scale.set(0.8, 1.25, 0.6); el.add(hand);
      return { sh: sh, el: el };
    }
    function leg(side) {
      var hp_ = joint(hips, side * 0.1, -0.04, 0);
      var th = cap(0.09, 0.32); th.position.y = -0.22; th.scale.set(1, 1, 1.05); hp_.add(th);
      var kn = joint(hp_, 0, -0.44, 0);
      var sn = cap(0.068, 0.32); sn.position.y = -0.2; kn.add(sn);
      var an = joint(kn, 0, -0.42, 0);
      var shoe = cap(0.06, 0.17, matDark); shoe.rotation.x = Math.PI / 2; shoe.scale.set(1.05, 1, 0.85); shoe.position.set(0, -0.025, 0.06); an.add(shoe);
      return { hip: hp_, knee: kn, ankle: an };
    }
    var F = { root: root, hips: hips, spine: spine, chest: chest, neck: neck, head: head,
      armL: arm(1), armR: arm(-1), legL: leg(1), legR: leg(-1) };
    return F;
  }

  /* pose = joint angles (radians, x = pitch), blended in pose space */
  var STAND = { hipY: 0.94, hipZ: 0, spine: 0.06, chest: 0.04, neck: 0.04, head: 0.0, headY: 0,
    thL: 0, knL: 0, anL: 0, thR: 0, knR: 0, anR: 0, shL: 0.06, elL: -0.12, shR: 0.06, elR: -0.12, shZ: 0.05 };
  var SIT = { hipY: 0.66, hipZ: 0.18, spine: 0.32, chest: 0.12, neck: 0.12, head: 0.08, headY: 0,
    thL: -1.42, knL: 1.5, anL: -0.1, thR: -1.32, knR: 1.38, anR: -0.05, shL: -0.62, elL: -0.95, shR: -0.55, elR: -1.05, shZ: 0.12 };

  function walkPose(phase, amt) {
    var s = Math.sin(phase), c = Math.cos(phase);
    var p = {};
    for (var k in STAND) p[k] = STAND[k];
    p.thL = -0.42 * s * amt; p.thR = 0.42 * s * amt;
    p.knL = (0.15 + 0.75 * Math.max(0, Math.sin(phase + 1.9))) * amt;
    p.knR = (0.15 + 0.75 * Math.max(0, Math.sin(phase + 1.9 + Math.PI))) * amt;
    p.anL = 0.2 * Math.sin(phase - 0.6) * amt; p.anR = 0.2 * Math.sin(phase - 0.6 + Math.PI) * amt;
    p.shL = 0.06 + 0.34 * s * amt; p.shR = 0.06 - 0.34 * s * amt;
    p.elL = -0.25 - 0.2 * Math.max(0, s) * amt; p.elR = -0.25 - 0.2 * Math.max(0, -s) * amt;
    p.hipY = STAND.hipY + 0.028 * Math.cos(phase * 2) * amt - 0.01 * amt;
    p.spine = 0.1; p.neck = 0.02;
    return p;
  }
  function mix(a, b, t) { var p = {}; for (var k in a) p[k] = lerp(a[k], b[k], t); return p; }
  function apply(F, p, twist) {
    F.hips.position.y = p.hipY; F.hips.position.z = p.hipZ;
    F.hips.rotation.y = twist || 0;
    F.spine.rotation.x = p.spine; F.spine.rotation.y = -(twist || 0) * 0.6;
    F.chest.rotation.x = p.chest; F.neck.rotation.x = p.neck;
    F.head.rotation.x = p.head; F.head.rotation.y = p.headY;
    F.legL.hip.rotation.x = p.thL; F.legL.knee.rotation.x = p.knL; F.legL.ankle.rotation.x = p.anL;
    F.legR.hip.rotation.x = p.thR; F.legR.knee.rotation.x = p.knR; F.legR.ankle.rotation.x = p.anR;
    F.armL.sh.rotation.x = p.shL; F.armL.el.rotation.x = p.elL; F.armL.sh.rotation.z = p.shZ;
    F.armR.sh.rotation.x = p.shR; F.armR.el.rotation.x = p.elR; F.armR.sh.rotation.z = -p.shZ;
  }

  /* ═══════════════ scene ═══════════════ */
  function init(host) {
    var canvas = document.createElement('canvas');
    canvas.className = 'ln-3d';
    canvas.setAttribute('aria-hidden', 'true');
    host.appendChild(canvas);
    var renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { canvas.remove(); return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

    var scene = new THREE.Scene();
    scene.background = skyTexture();
    scene.fog = new THREE.FogExp2(0xe0200f, 0.0026);
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 3000);

    scene.add(new THREE.HemisphereLight(0xff3a26, 0x3a0a06, 0.75));
    var back = new THREE.DirectionalLight(0xff4a30, 1.5); back.position.set(-8, 7, -30); scene.add(back);
    var glow = new THREE.PointLight(0xff2a18, 1.1, 26, 1.6); scene.add(glow);

    /* rooftop: floor and a parapet receding toward the left */
    var d = new THREE.Vector3(-0.24, 0, -0.97).normalize();        // along the ledge, away from the camera
    var n = new THREE.Vector3(-0.97, 0, 0.24).normalize();          // outward: the drop, toward the city
    var seat = new THREE.Vector3(1.9, 0, -2.2);                     // where he sits, near the ledge's end
    var conc = concreteTexture();
    var ledgeMat = new THREE.MeshStandardMaterial({ color: 0x7a2219, roughness: 0.55, metalness: 0.05, map: conc });
    var ledgeLen = 12, ledge = new THREE.Mesh(new THREE.BoxGeometry(ledgeLen, 0.6, 0.5), ledgeMat);
    ledge.rotation.y = -Math.atan2(d.z, d.x);                   // align box x-axis with d
    ledge.position.copy(seat).addScaledVector(d, 1.4 - ledgeLen / 2).add(new THREE.Vector3(0, 0.3, 0));   // ends just past him
    scene.add(ledge);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(ledgeLen, 0.06, 0.58), new THREE.MeshStandardMaterial({ color: 0x7a1e16, roughness: 0.3, metalness: 0.15, map: conc }));
    cap.rotation.copy(ledge.rotation); cap.position.copy(ledge.position); cap.position.y = 0.63; scene.add(cap);
    // the near block, bottom right, like the parapet end in the photograph
    var block = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 1.1), ledgeMat);
    block.rotation.y = ledge.rotation.y; block.position.copy(seat).addScaledVector(d, -5.6).addScaledVector(n, -0.25); block.position.y = 0.47;   // kept off-scene: it covered the nav numerals
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshStandardMaterial({ color: 0x3a0e0a, roughness: 0.3, metalness: 0.22, map: conc }));
    floor.rotation.x = -Math.PI / 2; floor.rotation.z = ledge.rotation.y;
    floor.position.copy(seat).addScaledVector(n, -12.2).addScaledVector(d, 1.4 - 12); floor.position.y = 0;
    scene.add(floor);
    glow.position.copy(seat).addScaledVector(n, 3).addScaledVector(d, 2); glow.position.y = 2.5;
    // the building under the roof, so the rooftop stands on something
    var wallTex = windowTexture(); wallTex.repeat.set(3, 10);
    var building = new THREE.Mesh(new THREE.BoxGeometry(26, 240, 30),
      new THREE.MeshStandardMaterial({ color: 0x2a0806, roughness: 0.9, emissive: 0xffffff, emissiveMap: wallTex, emissiveIntensity: 0.35 }));
    building.rotation.y = ledge.rotation.y;
    building.position.copy(seat).addScaledVector(n, 0.25 - 15).addScaledVector(d, 1.65 - 13); building.position.y = -120.4;   // top hidden under the roof
    scene.add(building);

    /* city: instanced towers far below, fading into haze */
    var r = rng(11), N = window.innerWidth < 700 ? 900 : 1700;
    var towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x1b0404, roughness: 0.9, emissive: 0xffffff, emissiveMap: windowTexture(), emissiveIntensity: 0.5 }), N);
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
    var cityY = -200, k = 0;
    while (k < N) {
      var dist = 70 + Math.pow(r(), 0.75) * 850, side = -0.55 + (r() - 0.5) * 2.4;
      pos.set(dist * Math.sin(side) + seat.x, 0, -dist * Math.cos(side) + seat.z);
      var w = 8 + r() * 20, h = 30 + Math.pow(r(), 2.2) * 140;
      if (r() < 0.025 && dist > 250) h = 190 + r() * 70;         // a few towers break the skyline
      pos.y = cityY + h / 2;
      scl.set(w, h, w * (0.7 + r() * 0.6));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 1.5);
      m4.compose(pos, q, scl); towers.setMatrixAt(k, m4);
      var shade = 0.6 + r() * 0.5; towers.setColorAt(k, new THREE.Color(shade, shade * 0.9, shade * 0.9));
      k++;
    }
    towers.instanceMatrix.needsUpdate = true;
    scene.add(towers);
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshBasicMaterial({ color: 0x2a0303 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = cityY; scene.add(ground);
    // street lights and windows as points
    var LP = window.innerWidth < 700 ? 1800 : 4000, lp = new Float32Array(LP * 3), lc = new Float32Array(LP * 3);
    for (var i = 0; i < LP; i++) {
      var dd = 60 + Math.pow(r(), 0.7) * 850, sd = -0.55 + (r() - 0.5) * 2.6;
      lp[i * 3] = dd * Math.sin(sd) + seat.x; lp[i * 3 + 1] = cityY + 0.5 + r() * (r() < 0.3 ? 90 : 3); lp[i * 3 + 2] = -dd * Math.cos(sd) + seat.z;
      var hot = r() > 0.85; lc[i * 3] = 1; lc[i * 3 + 1] = hot ? 0.62 : 0.2 + r() * 0.15; lc[i * 3 + 2] = hot ? 0.45 : 0.1;
    }
    var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    var lights = new THREE.Points(lg, new THREE.PointsMaterial({ size: 2.6, map: dotTexture(false), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
    scene.add(lights);
    // bloom-ish glow on a few hot spots
    var glowTex = dotTexture(true), glows = new THREE.Group();
    for (i = 0; i < 26; i++) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff5a3a, transparent: true, opacity: 0.25 + r() * 0.3, depthWrite: false, blending: THREE.AdditiveBlending, fog: true }));
      var gd = 90 + r() * 500, gs = -0.55 + (r() - 0.5) * 2;
      sp.position.set(gd * Math.sin(gs) + seat.x, cityY + 10 + r() * 80, -gd * Math.cos(gs) + seat.z);
      sp.scale.setScalar(10 + r() * 30); glows.add(sp);
    }
    scene.add(glows);

    /* mist layers and rain */
    var mists = [];
    for (i = 0; i < 4; i++) {
      var mm = new THREE.Mesh(new THREE.PlaneGeometry(400, 90), new THREE.MeshBasicMaterial({ map: mistTexture(40 + i), transparent: true, opacity: 0.7, depthWrite: false, fog: false }));
      mm.position.set(seat.x - 80 + i * 25, cityY + 120 + i * 18, seat.z - 160 - i * 90); mm.scale.setScalar(1.5 + i * 0.4);
      scene.add(mm); mists.push(mm);
    }
    var RN = reduceMotion ? 0 : (window.innerWidth < 700 ? 260 : 600), rp = new Float32Array(RN * 6), rv = new Float32Array(RN);
    for (i = 0; i < RN; i++) {
      var x = seat.x + (r() - 0.5) * 16, y = r() * 9, z = seat.z + 4 - r() * 14;
      rp.set([x, y, z, x + 0.02, y - 0.35, z], i * 6); rv[i] = 7 + r() * 5;
    }
    var rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    var rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xff9a8a, transparent: true, opacity: 0.22, depthWrite: false }));
    scene.add(rain);

    /* figure */
    var F = makeFigure();
    scene.add(F.root);

    S = { renderer: renderer, scene: scene, camera: camera, canvas: canvas, host: host, F: F, d: d, n: n, seat: seat,
      rain: rain, rv: rv, mists: mists, lights: lights, glows: glows, t0: 0, last: 0, running: false, time: 0, started: false };
    resize();
    window.addEventListener('resize', function () { clearTimeout(S.rt); S.rt = setTimeout(resize, 120); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
    return S;
  }

  function resize() {
    var w = S.host.clientWidth, h = S.host.clientHeight;
    S.renderer.setSize(w, h, false);
    S.camera.aspect = w / h;
    // framing: figure in the right third; on portrait screens pull back and recentre
    var portrait = w / h < 0.9;
    S.camBase = portrait ? new THREE.Vector3(2.9, 1.05, 6.8) : new THREE.Vector3(2.2, 0.8, 3.9);
    S.lookBase = portrait ? new THREE.Vector3(-0.8, 2.6, -12) : new THREE.Vector3(-1.5, 1.7, -12);
    S.fovBase = portrait ? 50 : 34;
    S.camera.updateProjectionMatrix();
  }

  /* timeline (seconds): empty frame → walk in → slow + turn → sit → idle */
  var T_WALK = 0.9, T_STOP = 4.1, T_TURN = 4.75, T_SIT = 5.95;
  var STRIDE = 1.45, WALK_DIST = 4.0;

  function figureAt(t) {
    var F = S.F, d = S.d, n = S.n, seat = S.seat;
    var stand = seat.clone().addScaledVector(n, -0.42);            // standing spot, just in front of the ledge
    var face = n.clone().add(d.clone().multiplyScalar(0.75)).normalize();   // out over the city, back three-quarters to us
    var yawWalk = Math.atan2(n.x, n.z), yawCity = Math.atan2(face.x, face.z);
    var dist, p, yaw;
    if (reduceMotion) t = Math.max(t, T_SIT + 1);
    if (t < T_STOP) {
      // ease out of the walk over the last metre
      var u = clamp((t - T_WALK) / (T_STOP - T_WALK), 0, 1);
      var s = u < 0.8 ? u / 0.8 * 0.86 : 0.86 + (1 - Math.pow(1 - (u - 0.8) / 0.2, 2)) * 0.14;
      dist = WALK_DIST * (1 - s);
      var amt = u < 0.85 ? 1 : 1 - (u - 0.85) / 0.15 * 0.7;
      p = walkPose(((WALK_DIST - dist) / STRIDE) * Math.PI * 2, t < T_WALK ? 0 : amt);
      yaw = yawWalk;
      F.root.visible = t >= T_WALK - 0.05;
      F.root.position.copy(stand).addScaledVector(n, -dist);   // enters from the right, walking left
    } else if (t < T_TURN) {
      var v = easeInOut((t - T_STOP) / (T_TURN - T_STOP));
      p = mix(walkPose(WALK_DIST / STRIDE * Math.PI * 2, 0.3), STAND, v);
      p.headY = -0.35 * Math.sin(v * Math.PI);                     // a look out over the city as he turns
      yaw = yawWalk + (yawCity - yawWalk + (yawCity - yawWalk > Math.PI ? -2 * Math.PI : 0)) * v;
      F.root.visible = true; F.root.position.copy(stand);
    } else if (t < T_SIT) {
      var w = easeInOut((t - T_TURN) / (T_SIT - T_TURN));
      p = mix(STAND, SIT, w);
      p.hipY = lerp(STAND.hipY, SIT.hipY, w) - Math.sin(w * Math.PI) * 0.06;
      yaw = yawCity; F.root.visible = true;
      F.root.position.copy(stand).addScaledVector(n, 0.42 * ease(w * 1.2));
    } else {
      var it = t - T_SIT;
      p = mix(SIT, SIT, 0);
      var breath = Math.sin(it * 1.55);
      p.chest += 0.025 * breath; p.spine += 0.012 * breath;
      p.headY = 0.22 * Math.sin(it * 0.21) + 0.06 * Math.sin(it * 0.63);
      p.head += 0.04 * Math.sin(it * 0.37 + 1);
      p.shL += 0.02 * breath; p.shR += 0.02 * breath;
      yaw = yawCity; F.root.visible = true; F.root.position.copy(seat);
    }
    F.root.rotation.y = yaw;
    apply(F, p, t < T_STOP && t > T_WALK ? 0.08 * Math.sin(((WALK_DIST - (dist || 0)) / STRIDE) * Math.PI * 2) : 0);
  }

  function frame(now) {
    if (!S.running) return;
    var home = document.getElementById('page-home');
    var away = !home || home.classList.contains('sp-away') || document.hidden;
    if (away) { S.running = false; S.last = 0; return; }
    var dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now;
    S.time += dt;
    var t = S.time;

    figureAt(t);

    // camera: low, close to the roof; a very slow push-in that settles
    var push = reduceMotion ? 1 : easeInOut(clamp(t / 22, 0, 1));
    var cam = S.camera;
    cam.position.copy(S.camBase).addScaledVector(S.d, -0.0).add(new THREE.Vector3(0, Math.sin(t * 0.25) * 0.01, -0.35 * push));
    cam.fov = S.fovBase * (1 - 0.04 * push); cam.updateProjectionMatrix();
    cam.lookAt(S.lookBase);

    // rain and drifting mist
    var rp = S.rain.geometry.attributes.position.array;
    for (var i = 0; i < S.rv.length; i++) {
      var o = i * 6, fall = S.rv[i] * dt;
      rp[o + 1] -= fall; rp[o + 4] -= fall;
      if (rp[o + 4] < 0) { rp[o + 1] += 9; rp[o + 4] += 9; }
    }
    S.rain.geometry.attributes.position.needsUpdate = true;
    S.mists.forEach(function (m, k) { m.position.x += dt * (0.6 + k * 0.25); if (m.position.x > S.seat.x + 120) m.position.x -= 240; });
    S.lights.material.size = 2.6 + Math.sin(t * 2.3) * 0.08;

    S.renderer.render(S.scene, S.camera);
    if (!S.started) {
      S.started = true;
      S.host.classList.add('ln-bg--3d');      // cross-fade the photograph out
    }
    requestAnimationFrame(frame);
  }
  function start() { if (S && !S.running) { S.running = true; S.last = 0; requestAnimationFrame(frame); } }

  function boot() {
    THREE = window.THREE;
    var host = document.querySelector('#page-home .ln-bg-img');
    if (!THREE || !host) return;
    if (!init(host)) return;
    start();
    // resume whenever home comes back into view
    var home = document.getElementById('page-home');
    new MutationObserver(function () { if (!home.classList.contains('sp-away')) start(); }).observe(home, { attributes: true, attributeFilter: ['class'] });
  }

  window.HomeScene = {
    replay: function () { if (S) { S.time = 0; start(); } },
    _seek: function (t) { if (S) { S.time = t; } }
  };

  function go() {
    if (window.loadThreeOnce) window.loadThreeOnce().then(boot, function () {});
  }
  if (document.readyState === 'complete') setTimeout(go, 200);
  else window.addEventListener('load', function () { setTimeout(go, 200); });
})();
