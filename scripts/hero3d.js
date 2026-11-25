/* Home hero, in 3D. Broadcast angle from behind the bowler: the bowler runs in past
   the umpire, the batter (side-on stance, trigger, high backlift, front-foot stride,
   straight bat, high finish) hits a straight six, and the camera follows the ball up
   into the sky. The ball then comes at you, drops onto the page and travels down
   every section as you scroll. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const host = document.getElementById('heroScene');
const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeInOut = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeIn = (t) => t * t;
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UPV = V(0, 1, 0);

/* =========================================================
   Renderer, camera, light
   ========================================================= */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch { host?.classList.add('no-3d'); }

if (host && renderer) {
  const small = innerWidth < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdbe7f1, 150, 420);
  const camera = new THREE.PerspectiveCamera(11, 1, 1, 1200);
  const CAM_POS = V(0.5, 8.4, 54);
  const CAM_LOOK = V(-.2, 1.05, -2.2);
  camera.position.copy(CAM_POS);
  const look = CAM_LOOK.clone();
  camera.lookAt(look);

  scene.add(new THREE.HemisphereLight(0xe3efff, 0x6b8a4a, 1.35));
  const sun = new THREE.DirectionalLight(0xfff1d8, 2.4);
  sun.position.set(-26, 48, 34);
  sun.target.position.set(0, 0, -2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 26, bottom: -26, near: 1, far: 140 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  /* ---------- Textures drawn on canvas ---------- */
  const canvasTex = (w, h, draw, repeat) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };
  const noise = (g, w, h, n, cols, a = .08, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = Math.random() * a; g.fillRect(Math.random() * w, Math.random() * h, s, s); } g.globalAlpha = 1; };

  const grassTex = canvasTex(1024, 1024, (g, w, h) => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#4d8c3b' : '#569a42'; g.fillRect(0, (i * h) / 16, w, h / 16); }
    noise(g, w, h, 60000, ['#3e7a2f', '#6fae55', '#2f6526'], .25, 2);
  });
  const pitchTex = canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#cfb27a'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(120,90,40,.25)'); grd.addColorStop(.15, 'rgba(120,90,40,0)'); grd.addColorStop(.85, 'rgba(120,90,40,0)'); grd.addColorStop(1, 'rgba(120,90,40,.25)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    noise(g, w, h, 30000, ['#a88a52', '#e2c994', '#8f7444'], .35, 2);
    g.globalAlpha = .18; g.fillStyle = '#7c6235';
    for (const y of [h * .2, h * .8]) { g.beginPath(); g.ellipse(w / 2, y, w * .22, h * .05, 0, 0, Math.PI * 2); g.fill(); }
    g.globalAlpha = 1;
  });
  const crowdTex = canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = '#3a4048'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 12; r++) { g.fillStyle = r % 2 ? '#30353c' : '#41474f'; g.fillRect(0, (r * h) / 12, w, h / 12); }
    noise(g, w, h, 90000, ['#f2efe6', '#d84c3e', '#2f63c2', '#f0c43a', '#1c1c1c', '#7fb3e8', '#e48a3c'], .7, 1.5);
  }, [20, 3]);
  const cloudTex = canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 14; i++) {
      const x = w * (.2 + Math.random() * .6), y = h * (.45 + Math.random() * .2), r = h * (.18 + Math.random() * .22);
      const grd = g.createRadialGradient(x, y, 0, x, y, r); grd.addColorStop(0, 'rgba(255,255,255,.9)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
    }
  });

  /* ---------- Ground: sky, stands, outfield, pitch ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(0x6ea7e4) }, mid: { value: new THREE.Color(0xa9cdef) }, bottom: { value: new THREE.Color(0xdbe7f1) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h < .12 ? mix(bottom, mid, smoothstep(0., .12, h)) : mix(mid, top, smoothstep(.12, .9, h)); gl_FragColor = vec4(c, 1.); }',
  }));
  scene.add(sky);
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, opacity: .9 }));
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, d = 240 + Math.random() * 160;
    s.position.set(Math.cos(a) * d * .9, 70 + Math.random() * 150, Math.sin(a) * d);
    const sc = 90 + Math.random() * 120; s.scale.set(sc, sc * .45, 1);
    scene.add(s);
  }
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(128, 104, 26, 96, 1, true), new THREE.MeshStandardMaterial({ map: crowdTex, side: THREE.BackSide, roughness: 1 }));
  stand.position.set(0, 12, -4); scene.add(stand);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(124, 132, 4, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe3e8, side: THREE.DoubleSide, roughness: .5, metalness: .2 }));
  roof.position.set(0, 27.5, -4); scene.add(roof);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(104.2, 104.2, 1.6, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f5a8a, side: THREE.BackSide }));
  wall.position.set(0, .8, -4); scene.add(wall);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(106, 96), new THREE.MeshStandardMaterial({ map: grassTex, roughness: .95 }));
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(1, 1);
  ground.rotation.x = -Math.PI / 2; ground.position.z = -4; ground.receiveShadow = true; scene.add(ground);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 22), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 1 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.y = .004; pitch.receiveShadow = true; scene.add(pitch);
  const chalk = new THREE.MeshStandardMaterial({ color: 0xfbfbf4, roughness: .8 });
  const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), chalk); m.rotation.x = -Math.PI / 2; m.position.set(x, .007, z); m.receiveShadow = true; scene.add(m); };
  for (const s of [1, -1]) {
    line(3.66, .05, 0, s * 8.84); line(2.64, .05, 0, s * 10.06);
    line(.05, 1.9, -1.32, s * 9.6); line(.05, 1.9, 1.32, s * 9.6);
  }
  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xf2ecdc, roughness: .5 });
  const bailMat = new THREE.MeshStandardMaterial({ color: 0xe0a63a, roughness: .5 });
  for (const s of [1, -1]) {
    for (const x of [-.114, 0, .114]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .71, 10), stumpMat); st.position.set(x, .355, s * 10.06); st.castShadow = true; scene.add(st); }
    for (const x of [-.057, .057]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .11, 8), bailMat); b.rotation.z = Math.PI / 2; b.position.set(x, .718, s * 10.06); scene.add(b); }
  }

  /* =========================================================
     People
     ========================================================= */
  const std = (color, rough = .85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
  const MAT = {
    white: std(0xf7f4ec), trousers: std(0xf1ede3), pad: std(0xf8f6ef, .55), shoe: std(0xf4f3ef, .6), glove: std(0xf3f1ea, .6),
    navy: std(0x1d2f63, .35, .1), steel: std(0xa9b0b8, .35, .6), green: std(0x24583a, .6),
    skinA: std(0x6f432d, .7), skinB: std(0x9d6948, .7), skinC: std(0xc08a66, .7),
    blackTrousers: std(0x1b1b1e, .8), hat: std(0xe8e0c8, .8), kGlove: std(0xd59e5b, .6),
    willow: std(0xe4ca93, .55), grip: std(0x1a1a1a, .7), sticker: std(0x1d2f63, .5),
  };
  const cyl = (rA, rB, seg = 14) => new THREE.CylinderGeometry(rB, rA, 1, seg);
  const sph = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
  const tmp = V(), tmp2 = V();
  function seg(mesh, a, b) {
    tmp.subVectors(b, a); const len = tmp.length();
    mesh.position.addVectors(a, b).multiplyScalar(.5);
    mesh.scale.set(1, Math.max(len, 1e-3), 1);
    mesh.quaternion.setFromUnitVectors(UPV, tmp.normalize());
  }
  function ik(a, t, l1, l2, pole) {
    const ax = V().subVectors(t, a); const d = clamp(ax.length(), 1e-4, l1 + l2 - 1e-4); ax.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = pole.clone().sub(ax.clone().multiplyScalar(pole.dot(ax))).normalize();
    return { mid: a.clone().addScaledVector(ax, x).addScaledVector(p, h), end: a.clone().addScaledVector(ax, d) };
  }

  class Person {
    constructor(o) {
      this.o = o;
      const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; scene.add(m); return m; };
      const legMat = o.trousers || MAT.trousers;
      this.thigh = [add(cyl(.072, .092), legMat), add(cyl(.072, .092), legMat)];
      this.shin = [add(cyl(o.pads ? .066 : .046, o.pads ? .074 : .06), o.pads ? MAT.pad : legMat), add(cyl(o.pads ? .066 : .046, o.pads ? .074 : .06), o.pads ? MAT.pad : legMat)];
      this.knee = [add(sph(o.pads ? .08 : .064), o.pads ? MAT.pad : legMat), add(sph(o.pads ? .08 : .064), o.pads ? MAT.pad : legMat)];
      this.foot = [add(new THREE.BoxGeometry(.1, .08, .28), MAT.shoe), add(new THREE.BoxGeometry(.1, .08, .28), MAT.shoe)];
      this.pelvis = add(sph(1), legMat);
      const shirt = o.shirt || MAT.white;
      this.torso = add(cyl(.17, .205, 20), shirt);
      this.sh = [add(sph(.082), shirt), add(sph(.082), shirt)];
      this.up = [add(cyl(.054, .064), shirt), add(cyl(.054, .064), shirt)];
      this.el = [add(sph(.055), shirt), add(sph(.055), shirt)];
      this.fo = [add(cyl(.044, .054), o.forearm || shirt), add(cyl(.044, .054), o.forearm || shirt)];
      const handGeo = o.gloves ? new THREE.BoxGeometry(.09, .11, .08) : sph(.047);
      this.hand = [add(handGeo, o.gloves || o.skin), add(handGeo, o.gloves || o.skin)];
      this.neck = add(cyl(.052, .054), o.skin);
      this.head = new THREE.Group(); scene.add(this.head);
      const face = new THREE.Mesh(sph(.1, 20, 14), o.skin); face.castShadow = true; this.head.add(face);
      const addH = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; this.head.add(m); return m; };
      if (o.headwear === 'helmet') {
        addH(new THREE.SphereGeometry(.122, 24, 14, 0, Math.PI * 2, 0, Math.PI * .56), MAT.navy, 0, .012, -.006);
        addH(new THREE.BoxGeometry(.22, .014, .09), MAT.navy, 0, .04, .12, -.18);
        for (const y of [-.005, -.04, -.075]) addH(new THREE.BoxGeometry(.16, .008, .008), MAT.steel, 0, y, .115);
        addH(new THREE.BoxGeometry(.008, .09, .008), MAT.steel, 0, -.04, .122);
        for (const x of [-.11, .11]) addH(new THREE.BoxGeometry(.03, .1, .09), MAT.navy, x, -.04, .02);
      } else if (o.headwear === 'cap') {
        addH(new THREE.SphereGeometry(.107, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), o.capMat || MAT.green, 0, .02, 0);
        addH(new THREE.BoxGeometry(.15, .012, .1), o.capMat || MAT.green, 0, .03, .12, -.1);
      } else if (o.headwear === 'hat') {
        addH(new THREE.CylinderGeometry(.095, .105, .1, 18), MAT.hat, 0, .085, 0);
        addH(new THREE.CylinderGeometry(.2, .2, .01, 24), MAT.hat, 0, .04, 0);
      }
      if (o.bat) {
        this.bat = new THREE.Group(); scene.add(this.bat);
        const addB = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; this.bat.add(m); return m; };
        addB(new THREE.CylinderGeometry(.017, .017, .3, 10), MAT.grip, -.07);
        addB(new THREE.BoxGeometry(.108, .56, .042), MAT.willow, -.5);
        addB(new THREE.BoxGeometry(.11, .07, .044), MAT.sticker, -.27);
      }
    }
    // p: local pose; xf: { pos: Vector3, yaw }
    apply(p, xf, lookAt) {
      const c = Math.cos(xf.yaw), s = Math.sin(xf.yaw);
      const W = (a) => V(a[0] * c + a[2] * s + xf.pos.x, a[1] + xf.pos.y, -a[0] * s + a[2] * c + xf.pos.z);
      const Wd = (a) => V(a[0] * c + a[2] * s, a[1], -a[0] * s + a[2] * c);
      const left = (ang) => Wd([Math.cos(ang), 0, -Math.sin(ang)]);
      const fwd = (ang) => Wd([Math.sin(ang), 0, Math.cos(ang)]);
      const pelvis = W(p.pelvis), chest = W(p.chest), head = W(p.head);
      const hipL = left(p.psi);
      // Pelvis
      this.pelvis.position.copy(pelvis);
      this.pelvis.scale.set(.19, .13, .14);
      this.pelvis.quaternion.setFromAxisAngle(UPV, xf.yaw + p.psi);
      // Legs
      const hips = [pelvis.clone().addScaledVector(hipL, .1).add(V(0, -.03, 0)), pelvis.clone().addScaledVector(hipL, -.1).add(V(0, -.03, 0))];
      const feet = [W(p.footL), W(p.footR)], toes = [p.toeL, p.toeR];
      for (let i = 0; i < 2; i++) {
        const pole = fwd(toes[i]).add(V(0, .15, 0));
        const { mid: knee, end: ankle } = ik(hips[i], feet[i], .46, .45, pole);
        seg(this.thigh[i], knee, hips[i]);
        seg(this.shin[i], ankle, knee);
        this.knee[i].position.copy(knee);
        const f = fwd(toes[i]);
        this.foot[i].position.copy(ankle).addScaledVector(f, .07).add(V(0, -.04, 0));
        this.foot[i].rotation.set(0, xf.yaw + toes[i], 0);
      }
      // Torso
      const waist = pelvis.clone().add(V(0, .04, 0));
      tmp2.subVectors(chest, waist); const len = tmp2.length(); const yAx = tmp2.clone().normalize();
      const xAx = left(p.phi); xAx.sub(yAx.clone().multiplyScalar(xAx.dot(yAx))).normalize();
      const zAx = V().crossVectors(xAx, yAx);
      this.torso.position.addVectors(waist, chest).multiplyScalar(.5);
      this.torso.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAx, yAx, zAx));
      this.torso.scale.set(1, len, .66);
      // Shoulders & arms
      const shL = chest.clone().addScaledVector(xAx, .19).add(V(0, -.035, 0)), shR = chest.clone().addScaledVector(xAx, -.19).add(V(0, -.035, 0));
      this.sh[0].position.copy(shL); this.sh[1].position.copy(shR);
      const hands = [W(p.handL), W(p.handR)];
      const poles = [p.poleL ? Wd(p.poleL) : xAx.clone().multiplyScalar(.4).add(V(0, -1, 0)), p.poleR ? Wd(p.poleR) : xAx.clone().multiplyScalar(-.4).add(V(0, -1, 0))];
      [shL, shR].forEach((sh, i) => {
        const { mid: elbow, end: wrist } = ik(sh, hands[i], .3, .28, poles[i]);
        seg(this.up[i], elbow, sh); seg(this.fo[i], wrist, elbow);
        this.el[i].position.copy(elbow);
        this.hand[i].position.copy(wrist);
      });
      // Neck & head
      const neckTop = head.clone().add(V(0, -.09, 0));
      seg(this.neck, chest.clone().add(V(0, -.02, 0)), neckTop);
      this.head.position.copy(head);
      if (lookAt) this.head.lookAt(lookAt); else this.head.lookAt(head.clone().add(fwd(p.headYaw ?? p.phi)));
      // Bat
      if (this.bat && p.batDir) {
        const dir = Wd(p.batDir).normalize();
        const y = dir.clone().negate();
        const face = V().crossVectors(Wd([0, 0, 1]), dir).normalize();
        if (face.lengthSq() < .01) face.copy(Wd([1, 0, 0]));
        const x = V().crossVectors(y, face).normalize();
        const z = V().crossVectors(x, y);
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
        const grip = W(p.handL);
        this.bat.position.copy(grip); this.bat.quaternion.copy(q);
        for (const h of this.hand) h.quaternion.copy(q);
        this.sweet = grip.clone().addScaledVector(dir, .62).addScaledVector(face, .03);
      }
    }
  }

  /* ---------- Keyframe helpers ---------- */
  const lerpObj = (a, b, k) => { const o = {}; for (const key in a) { const x = a[key], y = b[key] ?? a[key]; o[key] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * k) : typeof x === 'number' ? x + (y - x) * k : x; } return o; };
  const track = (frames) => (t) => {
    if (t <= frames[0][0]) return { ...frames[0][1] };
    for (let i = 1; i < frames.length; i++) {
      const [t1, p1, ease] = frames[i], [t0, p0] = frames[i - 1];
      if (t <= t1) return lerpObj(p0, p1, (ease || easeInOut)((t - t0) / (t1 - t0)));
    }
    return { ...frames[frames.length - 1][1] };
  };

  /* ---------- Batter (right-handed). Local: +X toward the bowler, +Z off side, faces +Z. ---------- */
  const TC = 2.22; // contact
  const BS = { pelvis: [.02, .9, -.04], chest: [.05, 1.36, .06], head: [.1, 1.6, .1], phi: .15, psi: .1, footL: [.24, .08, .02], footR: [-.2, .08, 0], toeL: .25, toeR: .1, handL: [.06, .88, .26], batDir: [-.22, -.97, .04], poleL: [.3, -1, .5], poleR: [-.2, -1, .5] };
  const BT = { ...BS, footR: [-.27, .08, .07], footL: [.22, .08, .05], handL: [.02, .98, .24], batDir: [-.5, -.85, 0], pelvis: [0, .9, -.03] };
  const BB = { ...BT, handL: [-.12, 1.42, .16], batDir: [-.45, .85, -.25], chest: [.04, 1.37, .05], phi: .1, poleL: [.4, -.6, .6], poleR: [-.3, -.8, .4] };
  const BST = { ...BB, footL: [.48, .22, .02], toeL: .5, pelvis: [.16, .88, -.02], chest: [.24, 1.33, .06], head: [.3, 1.56, .1], handL: [-.02, 1.45, .15], batDir: [-.35, .9, -.25] };
  const BLD = { ...BST, footL: [.76, .08, 0], toeL: .7, pelvis: [.32, .84, 0], chest: [.44, 1.28, .07], head: [.5, 1.5, .09], handL: [.1, 1.38, .18], batDir: [-.6, .75, -.2], psi: .2, phi: .2 };
  const BD = { ...BLD, handL: [.32, 1.12, .24], batDir: [-.95, -.25, 0], phi: .35, psi: .28, poleL: [.5, -1, .3], poleR: [-.3, -1, .4] };
  const BC = { ...BD, handL: [.52, .86, .26], batDir: [.42, -.9, .02], phi: .5, psi: .35, chest: [.46, 1.27, .07], head: [.54, 1.49, .1] };
  const BTH = { ...BC, handL: [.66, 1.25, .2], batDir: [.9, .42, 0], phi: .95, psi: .6, chest: [.42, 1.31, .06], poleL: [.6, -.6, .2], poleR: [.2, -1, .4] };
  const BF = { ...BTH, handL: [.34, 1.78, .08], batDir: [-.5, .55, -.65], phi: 1.3, psi: .9, footR: [-.1, .16, .06], toeR: .9, pelvis: [.3, .88, 0], chest: [.36, 1.38, .02], head: [.42, 1.62, .04], poleL: [.6, .2, .4], poleR: [.5, -.6, .4] };
  const batterTrack = track([[0, BS], [1.3, BS], [1.5, BT], [1.8, BB], [1.96, BST], [2.07, BLD, easeOut], [2.15, BD, easeIn], [TC, BC, (t) => t], [2.33, BTH, easeOut], [2.75, BF, easeOut]]);
  const batterPose = (t) => {
    const p = batterTrack(t);
    if (t < 1.3) { // bat taps while waiting
      const tap = Math.max(0, Math.sin(((t % 0.65) / 0.65) * Math.PI * 2)) * .06;
      p.batDir = [p.batDir[0] - tap, p.batDir[1], p.batDir[2]];
    }
    p.handR = [p.handL[0] + p.batDir[0] * .1, p.handL[1] + p.batDir[1] * .1, p.handL[2] + p.batDir[2] * .1];
    const n = Math.hypot(...p.batDir); p.batDir = p.batDir.map((v) => v / n);
    p.handR = [p.handL[0] + p.batDir[0] * .1, p.handL[1] + p.batDir[1] * .1, p.handL[2] + p.batDir[2] * .1];
    return p;
  };
  const batter = new Person({ skin: MAT.skinA, pads: true, gloves: MAT.glove, headwear: 'helmet', bat: true });
  const batterXf = { pos: V(.3, 0, -9.32), yaw: -Math.PI / 2 };

  /* ---------- Bowler (right-arm, over the wicket). Local +Z = toward the batter. ---------- */
  const TR = 1.6; // release
  const bowler = new Person({ skin: MAT.skinB, headwear: 'none' });
  const bowlerZ = (t) => t < 1.3 ? 22 - 7 * t : t < 1.48 ? lerp(12.9, 11.05, (t - 1.3) / .18) : t < TR ? lerp(11.05, 10.0, (t - 1.48) / (TR - 1.48)) : 10.0 - 1.6 * easeOut(clamp((t - TR) / .9, 0, 1));
  const bowlerX = (t) => .62 + (t > TR ? .9 * easeInOut(clamp((t - TR) / 1.1, 0, 1)) : 0);
  const BW_G = { pelvis: [0, 1.15, 0], chest: [0, 1.6, .05], head: [0, 1.84, .08], phi: -.35, psi: -.2, footL: [.12, .55, .25], footR: [-.12, .32, -.25], toeL: 0, toeR: 0, handL: [.25, 2.15, .3], handR: [-.22, 1.05, -.3], poleL: [1, 0, .3], poleR: [-1, -.3, 0] };
  const BW_L = { ...BW_G, pelvis: [0, .94, 0], chest: [0, 1.42, -.04], head: [0, 1.67, .02], footL: [.12, .08, .72], footR: [-.1, .08, -.45], handL: [.3, 2.05, .35], handR: [-.3, 1.55, -.5], phi: -.9, psi: -.5 };
  const BW_R = { ...BW_L, chest: [.02, 1.38, .22], head: [.02, 1.6, .3], handL: [.32, 1.05, -.12], handR: [-.08, 2.28, .38], phi: -.1, psi: -.2, poleR: [-1, 0, -.4] };
  const BW_F = { ...BW_R, pelvis: [0, .86, .3], chest: [.1, 1.18, .62], head: [.12, 1.38, .72], footR: [-.05, .1, 1.05], handR: [.32, .78, .55], handL: [.28, .95, -.2], phi: .5, psi: .3, poleR: [-.4, -1, .4] };
  const bowlerTrack = track([[1.3, BW_G], [1.48, BW_L], [TR, BW_R, (t) => t], [2.2, BW_F, easeOut], [3.2, { ...BW_F, pelvis: [0, .95, .3], chest: [.05, 1.42, .4], head: [.05, 1.66, .45] }]]);
  function bowlerPose(t) {
    if (t < 1.3) {
      const ph = t * Math.PI * 2 * 1.55, sn = Math.sin(ph), cs = Math.cos(ph);
      return { pelvis: [0, .95 + Math.abs(Math.sin(ph * 2)) * .04, 0], chest: [0, 1.42, .12], head: [0, 1.66, .16], phi: sn * .12, psi: -sn * .08,
        footL: [.11, .08 + Math.max(0, cs) * .26, .55 * sn], footR: [-.11, .08 + Math.max(0, -cs) * .26, -.55 * sn], toeL: 0, toeR: 0,
        handL: [.24, 1.02 + Math.max(0, -sn) * .2, -.32 * sn], handR: [-.24, 1.02 + Math.max(0, sn) * .2, .32 * sn], poleL: [.3, -1, -.6], poleR: [-.3, -1, -.6] };
    }
    return bowlerTrack(t);
  }
  const bowlerXf = (t) => ({ pos: V(bowlerX(t), 0, bowlerZ(t)), yaw: Math.PI });

  /* ---------- Umpire, non-striker, keeper, slips ---------- */
  const umpire = new Person({ skin: MAT.skinC, trousers: MAT.blackTrousers, headwear: 'hat' });
  const UMP = { pelvis: [0, .96, 0], chest: [0, 1.43, .02], head: [0, 1.67, .03], phi: 0, psi: 0, footL: [.15, .08, 0], footR: [-.15, .08, 0], toeL: -.1, toeR: .1, handL: [.24, .9, .02], handR: [-.24, .9, .02] };
  const umpXf = { pos: V(-.18, 0, 12.7), yaw: Math.PI };

  const runner = new Person({ skin: MAT.skinB, pads: true, gloves: MAT.glove, headwear: 'helmet', bat: true });
  const RUN = { pelvis: [0, .94, 0], chest: [0, 1.42, .04], head: [0, 1.66, .06], phi: 0, psi: 0, footL: [.14, .08, 0], footR: [-.14, .08, 0], toeL: 0, toeR: 0, handL: [-.2, .82, .2], batDir: [.02, -.82, .58], poleL: [.4, -1, -.2], poleR: [-.4, -1, 0] };
  const runnerPose = (t) => {
    const k = clamp((t - 1.35) / .7, 0, 1), ph = k * Math.PI * 2;
    const p = { ...RUN };
    p.footL = [.14, .08 + Math.max(0, Math.sin(ph)) * .12, .22 * Math.sin(ph)];
    p.footR = [-.14, .08 + Math.max(0, -Math.sin(ph)) * .12, -.22 * Math.sin(ph)];
    p.handR = [-.24, .92, -.05];
    const n = Math.hypot(...p.batDir); p.batDir = p.batDir.map((v) => v / n);
    return p;
  };
  const runnerXf = (t) => ({ pos: V(-1.25, 0, 9.5 - .9 * easeInOut(clamp((t - 1.35) / .8, 0, 1))), yaw: Math.PI });

  const keeper = new Person({ skin: MAT.skinC, pads: true, gloves: MAT.kGlove, headwear: 'cap' });
  const K0 = { pelvis: [0, .48, -.05], chest: [0, .9, .16], head: [0, 1.1, .24], phi: 0, psi: 0, footL: [.26, .08, 0], footR: [-.26, .08, 0], toeL: -.3, toeR: .3, handL: [.07, .5, .42], handR: [-.07, .5, .42], poleL: [.6, 0, 1], poleR: [-.6, 0, 1] };
  const K1 = { ...K0, pelvis: [0, .78, -.05], chest: [0, 1.2, .14], head: [0, 1.42, .2], handL: [.09, .82, .46], handR: [-.09, .82, .46] };
  const K2 = { ...K1, pelvis: [0, .95, 0], chest: [0, 1.42, .03], head: [0, 1.66, .04], handL: [.25, .95, .1], handR: [-.25, .95, .1] };
  const keeperTrack = track([[1.9, K0], [2.18, K1], [2.6, K2]]);
  const keeperXf = { pos: V(-.75, 0, -13.9), yaw: .12 };
  const slipPose = (t) => {
    const k = smooth(clamp((t - 2.3) / .45, 0, 1));
    return lerpObj({ pelvis: [0, .74, -.05], chest: [0, 1.16, .16], head: [0, 1.38, .22], phi: 0, psi: 0, footL: [.24, .08, 0], footR: [-.24, .08, 0], toeL: -.2, toeR: .2, handL: [.17, .78, .25], handR: [-.17, .78, .25], poleL: [.6, 0, 1], poleR: [-.6, 0, 1] },
      { pelvis: [0, .95, 0], chest: [0, 1.42, .03], head: [0, 1.66, .04], phi: 0, psi: 0, footL: [.18, .08, 0], footR: [-.18, .08, 0], toeL: -.1, toeR: .1, handL: [.24, .92, .05], handR: [-.24, .92, .05], poleL: [.4, -1, 0], poleR: [-.4, -1, 0] }, k);
  };
  const slips = [new Person({ skin: MAT.skinB, headwear: 'cap' }), new Person({ skin: MAT.skinA, headwear: 'cap' })];
  const slipXf = [{ pos: V(-1.95, 0, -13.5), yaw: .2 }, { pos: V(-3.1, 0, -13.0), yaw: .3 }];

  /* ---------- Ball ---------- */
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xc4231c, roughness: .35, emissive: 0x3a0503 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.036, 18, 12), ballMat);
  const seamRing = new THREE.Mesh(new THREE.TorusGeometry(.036, .0035, 6, 24), std(0xf2e6cc, .5));
  ball.add(seamRing); ball.castShadow = true; scene.add(ball);
  const G = 9.81;

  // Precompute delivery: release point (bowler's hand), bounce, and the bat's sweet spot at contact
  const handWorld = (t) => { bowler.apply(bowlerPose(t), bowlerXf(t)); return bowler.hand[1].position.clone(); };
  const P0 = handWorld(TR);
  batter.apply(batterPose(TC), batterXf);
  const PC = batter.sweet.clone();
  const PB = V(.04, .036, -4.5);
  const TB = TC - .2;
  const arc = (a, b, dur) => { const vy = (b.y - a.y + .5 * G * dur * dur) / dur; return (tt) => V(lerp(a.x, b.x, tt / dur), a.y + vy * tt - .5 * G * tt * tt, lerp(a.z, b.z, tt / dur)); };
  const leg1 = arc(P0, PB, TB - TR), leg2 = arc(PB, PC, TC - TB);
  const LAUNCH = V(-.3, 23, 21);
  const ballAt = (t) => {
    if (t < TR) return handWorld(t);
    if (t < TB) return leg1(t - TR);
    if (t < TC) return leg2(t - TB);
    const tt = t - TC; return V(PC.x + LAUNCH.x * tt, PC.y + LAUNCH.y * tt - .5 * G * tt * tt, PC.z + LAUNCH.z * tt);
  };

  /* =========================================================
     Page-level journey (the same ball travels down the site)
     ========================================================= */
  const NS = 'http://www.w3.org/2000/svg';
  const BALL_GRAD = (id) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#ff8a78"/><stop offset=".42" stop-color="#dc3b30"/><stop offset=".8" stop-color="#9e1c16"/><stop offset="1" stop-color="#5c0b08"/></radialGradient>`;
  const BALL_SVG = (gid) => `<circle r="10" fill="url(#${gid})"/><path d="M-9.8 .4Q0 5 9.8 .4" fill="none" stroke="#7a120e" stroke-width=".55"/><path d="M-9.67 -.87Q0 3.67 9.67 -.87M-9.6 1.67Q0 6.2 9.6 1.67" fill="none" stroke="#f7ecd4" stroke-width=".58" stroke-linecap="round" stroke-dasharray=".53 .8"/><ellipse cx="-3.3" cy="-4.7" rx="2.8" ry="1.7" fill="#fff" opacity=".34" transform="rotate(-24 -3.3 -4.7)"/><circle r="9.86" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".27"/>`;
  const jsvg = document.createElementNS(NS, 'svg');
  jsvg.setAttribute('class', 'journey'); jsvg.setAttribute('aria-hidden', 'true');
  jsvg.innerHTML = `<defs><clipPath id="trailClip"><rect id="trailRect" x="-50" y="0" width="5000" height="0"/></clipPath>${BALL_GRAD('gBallJ')}</defs><path class="trail" id="trailPath" clip-path="url(#trailClip)"/><g class="ball-g" id="jBall" opacity="0">${BALL_SVG('gBallJ')}</g>`;
  document.body.appendChild(jsvg);
  const trailPath = $('trailPath'), trailRect = $('trailRect'), jBall = $('jBall');
  let table = [], startY = 0, endY = 0, anchor = 0, ballR = 7, curY = 0, jRaf = 0;
  const pips = [];
  const docPos = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, top: r.top + scrollY, bottom: r.bottom + scrollY }; };
  function buildPath() {
    const vw = document.documentElement.clientWidth;
    const wrap = document.querySelector('.section .wrap') || document.querySelector('.wrap');
    const wr = wrap.getBoundingClientRect(), padL = parseFloat(getComputedStyle(wrap).paddingLeft);
    const cL = wr.left + padL, cR = wr.right - padL;
    ballR = vw >= 900 ? 9 : 7;
    const room = Math.min(cL, vw - cR), off = room >= 64 ? 36 : room / 2;
    const xL = cL - off, xR = cR + off;
    const pip = docPos($('landingPip'));
    const pts = [{ x: pip.x, y: pip.y }];
    pips.length = 0;
    [...document.querySelectorAll('[data-ball-section]')].forEach((s, i) => {
      const side = s.dataset.ballSection, b = docPos(s), p = s.querySelector('.eyebrow .pip');
      if (p && i > 0) pips.push({ node: p.closest('.eyebrow'), y: docPos(p).y });
      if (side === 'center') { pts.push({ x: p ? docPos(p).x : vw / 2, y: p ? docPos(p).y : b.top + 40 }); return; }
      const x = side === 'left' ? xL : xR;
      if (i > 0) pts.push({ x, y: b.top + 30 });
      pts.push({ x, y: b.bottom - 30 });
    });
    if (pts[1]) pts[1].y = Math.max(pts[1].y, pts[0].y + 40);
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dy = b.y - a.y; d += a.x === b.x ? ` L${b.x} ${b.y}` : ` C${a.x} ${a.y + dy * .55} ${b.x} ${b.y - dy * .55} ${b.x} ${b.y}`; }
    trailPath.setAttribute('d', d);
    const total = trailPath.getTotalLength();
    table = [];
    for (let l = 0; l <= total; l += 3) { const pt = trailPath.getPointAtLength(l); table.push({ x: pt.x, y: pt.y, len: l }); }
    const last = trailPath.getPointAtLength(total); table.push({ x: last.x, y: last.y, len: total });
    startY = pts[0].y; endY = pts[pts.length - 1].y;
    jsvg.setAttribute('height', document.documentElement.scrollHeight); jsvg.setAttribute('width', vw);
    anchor = clamp(startY, 80, innerHeight * .58);
  }
  const lookup = (y) => {
    if (!table.length) return { x: 0, len: 0 };
    let lo = 0, hi = table.length - 1;
    if (y <= table[0].y) return table[0]; if (y >= table[hi].y) return table[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m].y < y) lo = m; else hi = m; }
    const a = table[lo], b = table[hi], t = (y - a.y) / ((b.y - a.y) || 1);
    return { x: lerp(a.x, b.x, t), len: lerp(a.len, b.len, t) };
  };
  const placeJ = (x, y, rot, r, sq = 1) => jBall.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${(r / 10) / sq} ${(r / 10) * sq})`);
  let journeyOn = false;
  function journeyTick() {
    const target = clamp(scrollY + anchor, startY, endY);
    curY += (target - curY) * .16; if (Math.abs(target - curY) < .2) curY = target;
    const p = lookup(curY);
    placeJ(p.x, curY, (p.len / ballR) * 57.3, ballR);
    trailRect.setAttribute('height', Math.max(0, curY));
    for (const pip of pips) pip.node.classList.toggle('reached', curY >= pip.y - 2);
    jRaf = requestAnimationFrame(journeyTick);
  }
  function startJourney() {
    journeyOn = true;
    jsvg.classList.remove('flying');
    cancelAnimationFrame(jRaf);
    curY = clamp(scrollY + anchor, startY, endY);
    jBall.setAttribute('opacity', '1');
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    journeyTick();
  }
  // The 3D ball hands over to the page: it keeps coming at you, then drops onto the marker
  function dropToPage(from) {
    buildPath();
    jsvg.classList.add('flying');
    jBall.setAttribute('opacity', '1');
    const to = { x: table[0].x, y: table[0].y };
    const big = Math.min(54, innerWidth * .12);
    const start = performance.now();
    const step = (now) => {
      const k = clamp((now - start) / 1000, 0, 1);
      if (k < .35) { const e = easeIn(k / .35); placeJ(lerp(from.x, from.x + (to.x - from.x) * .08, e), lerp(from.y, from.y - 30, e), e * 300, lerp(from.r, big, e)); }
      else { const e = easeIn((k - .35) / .65); const cx = lerp(from.x, to.x, .7), cy = Math.min(from.y - 30, to.y) - 40; const x = (1 - e) ** 2 * (from.x + (to.x - from.x) * .08) + 2 * (1 - e) * e * cx + e * e * to.x, y = (1 - e) ** 2 * (from.y - 30) + 2 * (1 - e) * e * cy + e * e * to.y; placeJ(x, y, 300 + e * 600, lerp(big, ballR, e)); }
      if (k < 1) requestAnimationFrame(step); else bounce(to);
    };
    requestAnimationFrame(step);
  }
  function bounce(pt) {
    const start = performance.now();
    $('heroEyebrow').classList.add('reached'); $('landingPip').style.visibility = 'hidden';
    const step = (now) => { const k = clamp((now - start) / 440, 0, 1); placeJ(pt.x, pt.y - Math.sin(k * Math.PI) * 14 * (1 - k * .6), 900 + k * 90, ballR, 1 - Math.sin(k * Math.PI) * .2 * (1 - k)); if (k < 1) requestAnimationFrame(step); else startJourney(); };
    requestAnimationFrame(step);
  }

  /* =========================================================
     Run
     ========================================================= */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < .8 ? 9.6 : camera.aspect < 1.25 ? 9 : 8.2;
    camera.updateProjectionMatrix();
  }
  resize();

  let animT = 0, lastNow = 0, phase = 'idle', handedOff = false, sixed = false, returnStart = 0, running = false, raf = 0;
  const timeScale = (t) => 1 - .62 * smooth(clamp((t - 1.92) / .12, 0, 1)) * (1 - smooth(clamp((t - 2.5) / .15, 0, 1)));

  function poseAll(t) {
    batter.apply(batterPose(t), batterXf, t > TC ? ball.position : t > 1.0 ? ball.position : P0);
    bowler.apply(bowlerPose(t), bowlerXf(t), t > TC ? ball.position : null);
    umpire.apply(UMP, umpXf, t > 1.3 ? ball.position : null);
    runner.apply(runnerPose(t), runnerXf(t), t > TC ? ball.position : null);
    keeper.apply(keeperTrack(t), keeperXf, t > 1.4 ? ball.position : null);
    slips.forEach((s, i) => s.apply(slipPose(t), slipXf[i], t > 1.4 ? ball.position : null));
  }
  function project(p) {
    const v = p.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
    const dist = camera.position.distanceTo(p);
    const px = (.036 / (dist * Math.tan((camera.fov * Math.PI) / 360))) * (r.height / 2);
    return { x: r.left + (v.x + 1) / 2 * r.width + scrollX, y: r.top + (1 - v.y) / 2 * r.height + scrollY, r: Math.max(2, px) };
  }

  function frame(now) {
    const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
    if (phase === 'play') animT += dt * timeScale(animT);
    const t = animT;
    if (!handedOff) ball.position.copy(ballAt(t));
    ball.rotation.x += dt * 30;
    ball.visible = !handedOff && t > .2;
    poseAll(t);
    // Camera: hold, then tilt up following the six into the sky, then come back
    if (t > TC + .12 && !handedOff) look.lerp(ball.position, 1 - Math.pow(.0015, dt));
    if (handedOff) { const k = easeInOut(clamp((now - returnStart) / 1800, 0, 1)); look.lerpVectors(returnFrom, CAM_LOOK, k); if (k >= 1 && phase === 'done') running = false; }
    camera.lookAt(look);
    if (!sixed && t > TC + .55) { sixed = true; host.classList.add('six'); }
    if (!handedOff && t > TC + 2.05) {
      handedOff = true;
      const from = project(ball.position);
      ball.visible = false;
      returnFrom = look.clone(); returnStart = now;
      phase = 'done';
      dropToPage(from);
    }
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  let returnFrom = CAM_LOOK.clone();
  function play() {
    animT = 0; handedOff = false; sixed = false; phase = 'play'; running = true;
    host.classList.remove('six', 'done');
    look.copy(CAM_LOOK);
    lastNow = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stillFrame() {
    animT = 2.9; handedOff = true; phase = 'done';
    ball.visible = false; poseAll(animT); look.copy(CAM_LOOK); camera.lookAt(look);
    renderer.render(scene, camera);
    host.classList.add('done');
  }
  function skipToJourney() {
    running = false; cancelAnimationFrame(raf);
    stillFrame(); buildPath(); startJourney();
  }

  host.classList.add('ready');
  const ready = document.fonts?.ready || Promise.resolve();
  ready.then(() => {
    if (reduce) { stillFrame(); buildPath(); placeJ(table[0].x, table[0].y, 0, ballR); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); return; }
    if (scrollY > 120) { skipToJourney(); return; }
    poseAll(0); renderer.render(scene, camera);
    setTimeout(play, 450);
  });
  addEventListener('scroll', () => { if (phase === 'play' && !handedOff && scrollY > 80) { phase = 'skipped'; skipToJourney(); } }, { passive: true });
  host.addEventListener('click', () => {
    if (running || scrollY > 40) return;
    cancelAnimationFrame(jRaf); journeyOn = false;
    trailRect.setAttribute('height', 0); jBall.setAttribute('opacity', '0');
    $('landingPip').style.visibility = ''; $('heroEyebrow').classList.remove('reached');
    play();
  });
  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { resize(); if (!running) renderer.render(scene, camera); if (journeyOn) buildPath(); }, 120); };
  addEventListener('resize', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(document.getElementById('main'));
  // Expose for debugging/screenshots
  window.__cmHero = { seek: (t, zoom) => { running = false; animT = t; handedOff = t > TC + 2.05; ball.position.copy(ballAt(Math.min(t, TC + 2.0))); ball.visible = t < TC + 2.05; poseAll(t); if (t > TC + .12) look.copy(ball.position); else look.copy(CAM_LOOK); if (zoom) { camera.fov = 2.6; camera.updateProjectionMatrix(); look.set(.1, 1.0, -9); } else resize(); camera.lookAt(look); renderer.render(scene, camera); } };
}
