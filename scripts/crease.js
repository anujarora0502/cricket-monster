/* The batter at the crease, under the floodlights: one scene shared by the feed and Daily Monster.
   Everything he does is built from his one real recording (the sweep):
     - idle: he taps the bat (the two real taps at 0–0.85 s loop seamlessly back to his stance), then waits
     - "raise": he lifts the bat high (the real backlift pose at 1.36 s), e.g. when you applaud a post
     - "shot": a real shot for each result of a Daily Monster over: the forward defensive push for 1, the clip off the
       pads for 2, the sweep for 4 and the lofted straight hit for 6 (the push, clip and loft are built in Blender on
       this skeleton from key moments, see tools/blender/shots.py; the sweep is his recording)
     - "bowled": he plays and misses; the ball hits the stumps and the bails fly (Daily Monster, 2 right or fewer)
   Small things are done in code on top: head turns and glances, nods, breathing, a lift of the body.
   The bat and gloves are one object in the recording, so after any of that they are re-attached to his hands. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL = '/assets/3d/sweep-17ddc082.glb';
const REST = '/assets/3d/rest-pose.json';   // his resting pose between balls (built in Blender from a reference photo)
const T_TAPS = 0.85, T_TAP1 = 0.45, T_RAISE = 1.36, T_CONTACT = 1.72;
const BOWLER = new THREE.Vector3(0.493, 0, 0.87);
// his frame on the ground: toward the bowler, toward the off side, toward the leg side
const B3 = new THREE.Vector3(0.493, 0, 0.87), OFF3 = new THREE.Vector3(-0.87, 0, 0.493), LEG3 = OFF3.clone().negate();
const SWEEP_DIR = new THREE.Vector3(0.577, 0, -0.816);
// each result: the shot that is played, and how the ball leaves the bat (direction, speed along the ground and up, m/s)
const SHOT_FILES = { 1: '/assets/3d/shot-push-3e02aaa4.glb', 2: '/assets/3d/shot-clip-7837d4a4.glb', 6: '/assets/3d/shot-loft-9ce5e249.glb' };
const SHOT_CONTACT = 1.0;
const STRIKES = {
  1: { dir: B3.clone().multiplyScalar(0.55).add(OFF3.clone().multiplyScalar(0.85)).normalize(), speed: 6.5, up: 0.3 },   // pushed softly to cover
  2: { dir: B3.clone().multiplyScalar(0.35).add(LEG3.clone().multiplyScalar(0.94)).normalize(), speed: 14, up: 0.8 },     // clipped firmly to midwicket
  4: { dir: SWEEP_DIR, speed: 27, up: 1.4 },                                                                                 // swept along the ground to the rope
  6: { dir: B3.clone().add(LEG3.clone().multiplyScalar(0.25)).normalize(), speed: 16, up: 17 },                           // lofted high over long-on
};
const BALL_R = 0.036 * 1.6;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createCrease(host, opts = {}) {
  const region = opts.region || (() => ({ x: 0, y: 0, w: host.clientWidth, h: host.clientHeight }));
  const framePoses = opts.framePoses || [0, T_RAISE];
  const margin = opts.margin || 1.12;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'crease-canvas';
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cfb8, 0.55));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.2);
  key.position.set(-3.2, 9, 1.8); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 0.5, far: 25 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4eeff, 2.6); rim.position.set(6, 5, -3.5); scene.add(rim);
  const kick = new THREE.DirectionalLight(0xffe6c4, 0.9); kick.position.set(1.5, 2, 6); scene.add(kick);

  const camera = new THREE.PerspectiveCamera(22, 1, 0.3, 200);
  const CAM_DIR = V(-0.043 * 6.6, 0.8, 0.999 * 6.6).normalize();

  /* ---------------- the ground ---------------- */
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const noise = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
  const flat = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
  const bails = [], stumps = [];
  let groundBase = V(), towers = [];
  function buildGround(pelvis) {
    const dir = BOWLER, yaw = Math.atan2(dir.x, dir.z), side = V(dir.z, 0, -dir.x);
    const base = V(pelvis.x, 0, pelvis.z); groundBase = base;
    const sPop = 0.15, at = (s, l = 0) => base.clone().addScaledVector(dir, s).addScaledVector(side, l);
    const grass = tex(256, 256, (g, w, h) => { g.fillStyle = '#1f5a2b'; g.fillRect(0, 0, w, h); g.fillStyle = '#286a34'; g.fillRect(0, 0, w / 2, h); noise(g, w, h, 5000, 0.06); });
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(80, 80);
    const field = new THREE.Mesh(flat(400, 400), new THREE.MeshLambertMaterial({ map: grass, color: 0x93a093 }));
    field.rotation.y = yaw + Math.PI; field.position.copy(at(0)).setY(-0.004); field.receiveShadow = true; scene.add(field);
    const PX = 64, W = 3.05, L0 = -5, L1 = 23.5, L = L1 - L0;
    const pitchTex = tex(W * PX, L * PX, (g, w, h) => {
      g.fillStyle = '#a89064'; g.fillRect(0, 0, w, h);
      const y = (s) => (L1 - s) * PX;
      const wear = g.createRadialGradient(w / 2, y(sPop + 0.6), 4, w / 2, y(sPop + 0.6), PX * 2.2); wear.addColorStop(0, 'rgba(150,120,80,.55)'); wear.addColorStop(1, 'rgba(150,120,80,0)');
      g.fillStyle = wear; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, 0.08);
      g.fillStyle = '#f4f1e8'; const lw = 0.05 * PX;
      for (const [pop, k] of [[sPop, 1], [sPop + 20.12 - 2.44, -1]]) {
        g.fillRect(0, y(pop) - lw / 2, w, lw);
        g.fillRect(w / 2 - 1.32 * PX, y(pop - k * 1.22) - lw / 2, 2.64 * PX, lw);
        for (const l of [-1.32, 1.32]) g.fillRect(w / 2 + l * PX - lw / 2, k > 0 ? y(pop) : y(pop + 2.44), lw, 2.44 * PX);
      }
      const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, 'rgba(40,106,52,1)'); fade.addColorStop(0.1, 'rgba(40,106,52,0)'); fade.addColorStop(0.86, 'rgba(40,106,52,0)'); fade.addColorStop(1, 'rgba(31,90,43,1)');
      g.fillStyle = fade; g.fillRect(0, 0, w, h);
    });
    const pitch = new THREE.Mesh(flat(W, L), new THREE.MeshLambertMaterial({ map: pitchTex, color: 0xd2cabb, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    pitch.rotation.y = yaw + Math.PI; pitch.position.copy(at((L0 + L1) / 2)).setY(-0.002); pitch.receiveShadow = true; scene.add(pitch);
    const wood = new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: 0.5 });
    [sPop - 1.22, sPop - 1.22 + 20.12].forEach((s0, end) => {
      for (const l of [-0.114, 0, 0.114]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.71, 16), wood);
        st.position.copy(at(s0, l)).setY(0.355); st.castShadow = true; scene.add(st);
        if (!end) stumps.push(st);
      }
      for (const l of [-0.057, 0.057]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 10), wood);
        b.quaternion.setFromUnitVectors(V(0, 1, 0), side); b.position.copy(at(s0, l)).setY(0.716); b.castShadow = true; scene.add(b);
        if (!end) { b.userData.home = { p: b.position.clone(), q: b.quaternion.clone() }; bails.push(b); }
      }
    });
    stumpsAt = at(sPop - 1.22);
    const crowd = tex(1024, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1129'); gr.addColorStop(1, '#141c3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let r = 6; r < h; r += 7) for (let x = 0; x < w; x += 3 + Math.random() * 3) { const k = Math.random(); g.fillStyle = k < 0.06 ? 'rgba(239,59,47,.5)' : k < 0.1 ? 'rgba(255,210,120,.45)' : `rgba(170,185,230,${0.06 + Math.random() * 0.14})`; g.fillRect(x, r + Math.random() * 2, 2, 2); }
      g.fillStyle = '#05091a'; g.fillRect(0, 0, w, 5);
    });
    crowd.wrapS = THREE.RepeatWrapping; crowd.repeat.set(10, 1);
    const R = 78;
    const stands = new THREE.Mesh(new THREE.CylinderGeometry(R + 14, R, 6.5, 96, 1, true), new THREE.MeshBasicMaterial({ map: crowd, side: THREE.BackSide, fog: false }));
    stands.position.copy(at(0)).setY(3.25); scene.add(stands);
    const boardsTex = tex(1024, 32, (g, w, h) => { const cols = ['#c8261c', '#0f2a6b', '#f2c14e', '#0b6e4f', '#e8e8e8', '#1d4fbf']; for (let i = 0, x = 0; x < w; i++) { const cw = 90 + (i * 37) % 70; g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, cw, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 10, h * 0.38, cw - 20, h * 0.24); x += cw + 2; } });
    boardsTex.wrapS = THREE.RepeatWrapping; boardsTex.repeat.set(8, 1);
    const boards = new THREE.Mesh(new THREE.CylinderGeometry(R - 8, R - 8, 1, 96, 1, true), new THREE.MeshBasicMaterial({ map: boardsTex, side: THREE.BackSide, color: 0x8a8a8a, fog: false }));
    boards.position.copy(at(0)).setY(0.5); scene.add(boards);
    // floodlight towers
    const lampTex = tex(384, 160, (g, w, h) => { g.fillStyle = '#1c2340'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 26 + c * 41.5, y = 24 + r * 37, gr = g.createRadialGradient(x, y, 0, x, y, 17); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff4d6'); gr.addColorStop(0.75, 'rgba(255,220,150,.5)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(x - 18, y - 18, 36, 36); } });
    const glowTex = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,244,214,.9)'); gr.addColorStop(0.25, 'rgba(255,226,160,.35)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const steel = new THREE.MeshBasicMaterial({ color: 0x161c38, fog: false, toneMapped: false });
    towers = [0, 1, 2].map(() => {
      const t = new THREE.Group(), mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 1, 8), steel), head = new THREE.Group();
      const lamps = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshBasicMaterial({ map: lampTex, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      lamps.position.z = 0.4; lamps.renderOrder = 2;
      const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.85 }));
      glare.scale.set(13, 13, 1); glare.position.z = 0.6;
      head.add(new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.4, 0.5), steel), lamps, glare); head.scale.setScalar(0.5);
      t.add(mast, head); scene.add(t); return { t, mast, head };
    });
    scene.fog = new THREE.Fog(0x0f1636, 12, 70);
  }
  let stumpsAt = V();
  function placeTowers() {
    const w = host.clientWidth, h = host.clientHeight, r = region();
    const xs = (opts.towers || [0.14, 0.86]).map((f) => (r.x + r.w * f) / w);
    const ray = new THREE.Raycaster(), RT = 66;
    camera.updateMatrixWorld();
    towers.forEach((tw, i) => {
      tw.t.visible = i < xs.length; if (!tw.t.visible) return;
      ray.setFromCamera(new THREE.Vector2(xs[i] * 2 - 1, 0), camera);
      const o = ray.ray.origin.clone().setY(0), d = ray.ray.direction.clone().setY(0).normalize();
      const oc = o.clone().sub(groundBase); const bq = oc.dot(d), cq = oc.lengthSq() - RT * RT; const tt = -bq + Math.sqrt(Math.max(0, bq * bq - cq));
      const pos = o.addScaledVector(d, tt); tw.t.position.set(pos.x, 0, pos.z);
      let lo = 2.5, hi = 30;
      const fits = (hh) => { const q = V(pos.x, hh + 1.4, pos.z).project(camera); return (1 - q.y) / 2 * h > 10; };
      if (!fits(lo)) hi = lo; else for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
      tw.mast.scale.y = lo; tw.mast.position.y = lo / 2; tw.head.position.y = lo;
      tw.head.lookAt(groundBase.x, lo, groundBase.z); tw.head.rotateX(0.32);
    });
  }

  /* ---------------- the batter ---------------- */
  let root, mixer, bones = [], bat, handR, head, neck, pelvis, spine2, blade, sweet, duration = 4.1;
  let sweepActions = [], shotActions = {}, shotPts = [];
  // A clean copy of the recorded poses, taken once. Idle always rebuilds his pose from this, so nothing done on
  // top (a head turn, a lift) can carry over into the next frame. (The mixer only rewrites a value when it changes,
  // so reading the pose back from the skeleton would keep yesterday's head turn and let turns pile up.)
  const STEP = 1 / 60; let parts = [], frames = [], raisePose = null, restPose = null;
  const GLOVES = ['glove_bottom', 'glove_bottom_band', 'glove_bottom_knuckle', 'glove_top', 'glove_top_band', 'glove_top_knuckle'];
  const snap = () => parts.map((o) => [o.quaternion.clone(), o.position.clone()]);
  function cachePoses(rest) {
    parts = [...bones, bat, ...GLOVES.map((n) => root.getObjectByName(n)).filter(Boolean)];
    // a full-size bat (the blade from the resting pose: 12% longer), for every pose
    for (const n of ['bat_blade', 'bat_spine']) { const o = root.getObjectByName(n), v = rest && rest[n]; if (o && v) { if (v.p) o.position.fromArray(v.p); if (v.s) o.scale.fromArray(v.s); } }
    for (let t = 0; t <= T_TAPS + STEP; t += STEP) { mixer.setTime(t); frames.push(snap()); }
    mixer.setTime(T_RAISE); raisePose = snap();
    mixer.setTime(0.0001); mixer.setTime(0);
    if (rest) restPose = parts.map((o, j) => { const v = rest[o.name]; return v ? [new THREE.Quaternion().fromArray(v.q || frames[0][j][0].toArray()), v.p ? V().fromArray(v.p) : frames[0][j][1].clone()] : frames[0][j]; });
  }
  const qa = new THREE.Quaternion(), pa = V();
  // t: time in the bat-tap loop; w: how far toward the raised bat; r: how far into the resting pose
  function applyPose(t, w, r = 0) {
    const f = clamp(t / STEP, 0, frames.length - 1.001), i = Math.floor(f), k = f - i, A = frames[i], B = frames[i + 1];
    for (let j = 0; j < parts.length; j++) {
      qa.copy(A[j][0]).slerp(B[j][0], k); pa.copy(A[j][1]).lerp(B[j][1], k);
      if (w > 0) { qa.slerp(raisePose[j][0], w); pa.lerp(raisePose[j][1], w); }
      if (r > 0 && restPose) { qa.slerp(restPose[j][0], r); pa.lerp(restPose[j][1], r); }
      parts[j].quaternion.copy(qa); parts[j].position.copy(pa);
    }
  }

  /* ---------------- framing ---------------- */
  function fit() {
    if (!root) return;
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    const r = region();
    camera.aspect = r.w / r.h;
    camera.fov = camera.aspect < 0.9 ? 26 : camera.aspect < 1.3 ? 23 : 21;
    camera.setViewOffset(r.w, r.h, -r.x, -r.y, w, h);
    camera.updateProjectionMatrix();
    // every point the batter (and bat) reaches in the poses this scene uses
    const pts = [];
    for (const t of framePoses) { mixer.setTime(t); root.updateMatrixWorld(true); for (const b of bones) pts.push(b.getWorldPosition(V())); const bb = new THREE.Box3().setFromObject(blade); pts.push(bb.min.clone(), bb.max.clone()); }
    for (const q of shotPts) pts.push(q.clone());
    if (restPose) { applyPose(0, 0, 1); root.updateMatrixWorld(true); for (const b of bones) pts.push(b.getWorldPosition(V())); const bb = new THREE.Box3().setFromObject(blade); pts.push(bb.min.clone(), bb.max.clone()); }
    mixer.setTime(0); applyPose(0, 0, S.rest); root.updateMatrixWorld(true);
    const fwd = CAM_DIR.clone().negate(), right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), up = V().crossVectors(right, fwd);
    const vf = camera.fov * Math.PI / 180, tv = Math.tan(vf / 2) / margin, th = Math.tan(vf / 2) * camera.aspect / margin;
    const c = new THREE.Box3().setFromPoints(pts).getCenter(V());
    for (let it = 0; it < 2; it++) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const q of pts) { const rr = q.clone().sub(c); const x = rr.dot(right), y = rr.dot(up); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } c.addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2); }
    const body = pelvis.getWorldPosition(V()); c.addScaledVector(right, body.clone().sub(c).dot(right));
    let d = 0; for (const q of pts) { const rr = q.clone().sub(c); const z = rr.dot(fwd); d = Math.max(d, Math.abs(rr.dot(right)) / th - z, Math.abs(rr.dot(up)) / tv - z); }
    camera.position.copy(c).addScaledVector(CAM_DIR, d); camera.lookAt(c);
    placeTowers();
    dirty = true;
  }

  /* ---------------- behaviour ---------------- */
  const S = {
    clock: 0, idleT: 0, idleHold: 1.4, idlePlaying: false, tapEnd: T_TAPS, tapSpeed: 1,
    raise: 0, raiseTo: 0, lift: 0, liftTo: 0,
    yaw: 0, pitch: 0, yawTo: 0, pitchTo: 0, glanceUntil: 0, nod: 0, nodT: -1,
    pointer: null, mode: 'idle', clipT: 0, onCall: null, ball: null, sim: null, runs: 0, callAt: Infinity,
    rest: opts.resting ? 1 : 0, restTo: opts.resting ? 1 : 0, adjustT: -1, nextAdjust: 3 + Math.random() * 3,
    guardEvery: opts.takesGuard ? 9 : 0, nextGuard: 6,
  };
  const timeline = []; // [{ at, fn }]
  const later = (dt, fn) => timeline.push({ at: S.clock + dt, fn });
  function react(kind) {
    if (!root || S.mode !== 'idle') return;
    if (kind === 'adjust') { if (S.rest > 0.5) S.adjustT = 0; return; }
    if (kind === 'rest') { S.restTo = 1; return; }
    if (kind === 'guard') { S.restTo = 0; return; }
    if (S.rest > 0.05 || S.restTo > 0) {
      // take guard first, react, then rest again
      const wasResting = S.restTo > 0; S.restTo = 0;
      later(0.7, () => react(kind));
      if (wasResting) later(4.5, () => { if (S.mode === 'idle' && !S.idlePlaying) S.restTo = 1; });
      return;
    }
    if (kind === 'raise') { S.raiseTo = 1; S.liftTo = 0.02; S.yawTo = 0; S.pitchTo = -0.1; S.glanceUntil = S.clock + 2.2; later(1.6, () => { S.raiseTo = 0; S.liftTo = 0; }); }
    else if (kind === 'nod') { S.nodT = 0; S.glanceUntil = S.clock + 1.4; S.yawTo = 0; S.pitchTo = 0.05; later(0.9, () => startTaps(T_TAP1, 1.5)); }
    else if (kind === 'poke') { S.glanceUntil = S.clock + 2.4; S.yawTo = 0; S.pitchTo = 0; later(0.35, () => { S.nodT = 0; }); later(1.2, () => startTaps(T_TAPS, 1.4)); }
    else if (kind === 'breather') { S.glanceUntil = S.clock + 3.2; S.pitchTo = 0.2; S.yawTo = 0.1; S.liftTo = 0.015; later(2.2, () => { S.pitchTo = -0.08; S.yawTo = -0.15; }); later(3.2, () => { S.liftTo = 0; }); }
    else if (kind === 'look-up') { S.glanceUntil = S.clock + 2.2; S.pitchTo = -0.14; S.yawTo = -0.25; }
    else if (kind === 'ready') { S.glanceUntil = S.clock + 0.9; S.yawTo = 0; S.pitchTo = 0; startTaps(T_TAP1, 1.6); }
  }
  function startTaps(end = T_TAPS, speed = 1) { S.idlePlaying = true; S.idleT = 0; S.tapEnd = end; S.tapSpeed = speed; }

  // the delivery and the shot (Daily Monster result)
  const G = 9.81;
  const arc = (a, b, dur) => { const vy = (b.y - a.y + 0.5 * G * dur * dur) / dur; return (tt) => V(lerp(a.x, b.x, tt / dur), a.y + vy * tt - 0.5 * G * tt * tt, lerp(a.z, b.z, tt / dur)); };
  let ballMesh = null;
  function makeBall() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#d9372e'); grd.addColorStop(1, '#a51f18'); g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#7a120e'; g.fillRect(0, 62, 256, 4); g.fillStyle = '#f4e6c8'; for (let x = 0; x < 256; x += 6) { g.fillRect(x, 56, 3, 3); g.fillRect(x + 3, 69, 3, 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 32, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.32 }));
    ballMesh.scale.setScalar(1.6); ballMesh.castShadow = true; ballMesh.visible = false; scene.add(ballMesh);
  }
  // which recording plays: the sweep's, or one of the built shots
  function useShot(runs) {
    const own = runs && shotActions[runs];
    sweepActions.forEach((a) => { a.enabled = !own; });
    Object.values(shotActions).flat().forEach((a) => { a.enabled = false; });
    if (own) own.forEach((a) => { a.enabled = true; a.reset(); a.play(); });
    S.tc = own ? SHOT_CONTACT : T_CONTACT;
    S.dur = own ? Math.max(...own.map((a) => a.getClip().duration)) : duration;
  }
  function deliver(kind, onCall, runs = 4) {
    if (!root) { onCall && onCall(); return; }
    applyPose(0, 0); useShot(kind === 'sweep' ? runs : 0); mixer.setTime(0.0001);
    const T_CONTACT = S.tc;
    S.mode = kind; S.clipT = 0; S.onCall = onCall; S.runs = runs; S.sim = null; S.raise = S.raiseTo = 0; S.yawTo = S.pitchTo = 0; S.glanceUntil = Infinity;
    // the moment to call the result: just after the ball is struck (a little later for the slower ones)
    S.callAt = kind === 'sweep' ? T_CONTACT + (runs >= 4 ? 0.28 : 0.42) : Infinity;
    mixer.setTime(T_CONTACT); root.updateMatrixWorld(true);
    const contact = sweet.getWorldPosition(V()); S.contact = contact.clone();
    const T_REL = T_CONTACT - 0.78, T_BOUNCE = T_CONTACT - 0.24;
    const release = contact.clone().addScaledVector(BOWLER, 7.5).setY(1.5);
    if (kind === 'sweep') {
      const bounce = contact.clone().addScaledVector(BOWLER, 2.1).setY(0.036);
      const l1 = arc(release, bounce, T_BOUNCE - T_REL), l2 = arc(bounce, contact, T_CONTACT - T_BOUNCE);
      // up to the bat: a fixed path; after it, the ball flies, bounces and rolls (see flight())
      S.ball = (t) => { if (t < T_REL) return null; if (t < T_BOUNCE) return l1(t - T_REL); if (t < T_CONTACT) return l2(t - T_REL - (T_BOUNCE - T_REL)); return null; };
    } else {
      // late on it: the ball beats the bat and goes on to hit the stumps
      const T_HIT = T_CONTACT + 0.12, target = stumpsAt.clone().setY(0.3);
      const bounce = release.clone().lerp(target, 0.72).setY(0.036);
      const l1 = arc(release, bounce, T_BOUNCE - T_REL), l2 = arc(bounce, target, T_HIT - T_BOUNCE);
      let hit = false;
      S.ball = (t) => {
        if (t < T_REL) return null; if (t < T_BOUNCE) return l1(t - T_REL);
        if (t < T_HIT) return l2(t - T_BOUNCE);
        if (!hit) { hit = true; knockBails(); if (S.onCall) { S.onCall(); S.onCall = null; } }
        const tt = t - T_HIT; const p = target.clone().addScaledVector(BOWLER.clone().negate(), tt * 2.5).add(V(0, -2.5 * tt * tt, 0)); if (p.y < 0.036) p.y = 0.036; return tt > 1.4 ? null : p;
      };
    }
  }
  // the struck ball: gravity, a low bounce off the outfield, then it rolls and slows
  function flight(sim, dt) {
    const v = sim.v, p = sim.p; sim.t += dt;
    v.y -= G * dt; p.addScaledVector(v, dt);
    if (p.y < BALL_R) {
      p.y = BALL_R;
      if (v.y < -1.2) { v.y = -v.y * 0.32; v.x *= 0.8; v.z *= 0.8; }
      else { v.y = 0; const sp = Math.hypot(v.x, v.z), k = sp > 0 ? Math.max(0, sp - 3.2 * dt) / sp : 0; v.x *= k; v.z *= k; }
    }
  }
  // settle out of the resting pose into his stance, then go
  function fromRest(go) { if (S.rest < 0.01 && S.restTo === 0) { go(); return; } S.restTo = 0; S.mode = 'idle'; const t0 = S.clock; const wait = () => { if (S.rest < 0.01) { S.idlePlaying = false; go(); } else later(0.05, wait); }; later(0.05, wait); void t0; }
  function knockBails() {
    bails.forEach((b, i) => { b.userData.v = BOWLER.clone().negate().multiplyScalar(2.2 + i * 0.6).add(V((i ? 1 : -1) * 0.8, 3.2 + i * 0.5, 0)); b.userData.w = V(8 + i * 5, 3, 11 - i * 4); });
    stumps.forEach((s, i) => { s.userData.tilt = { axis: V(BOWLER.z, 0, -BOWLER.x).normalize(), to: (i === 1 ? -0.32 : i === 0 ? -0.18 : -0.12), t: 0 }; });
  }
  function resetStumps() { bails.forEach((b) => { b.position.copy(b.userData.home.p); b.quaternion.copy(b.userData.home.q); b.userData.v = null; }); stumps.forEach((s) => { s.rotation.set(0, 0, 0); s.position.y = 0.355; s.userData.tilt = null; }); }

  /* ---------------- the loop ---------------- */
  let raf = 0, last = 0, visible = true, dirty = true, running = false, frameSkip = 0, gloveOnFist = null;
  const tmpM = new THREE.Matrix4(), tmpM2 = new THREE.Matrix4(), qW = new THREE.Quaternion(), qP = new THREE.Quaternion(), qR = new THREE.Quaternion();
  function turnWorld(bone, yaw, pitch) {
    if (!yaw && !pitch) return;
    bone.parent.getWorldQuaternion(qP); bone.getWorldQuaternion(qW);
    const right = V().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
    qR.setFromAxisAngle(V(0, 1, 0), yaw).multiply(new THREE.Quaternion().setFromAxisAngle(right, pitch));
    qW.premultiply(qR); bone.quaternion.copy(qP.invert().multiply(qW));
  }
  function step(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    S.clock += dt;
    for (let i = timeline.length - 1; i >= 0; i--) if (timeline[i].at <= S.clock) { const f = timeline[i].fn; timeline.splice(i, 1); f(); }
    const busy = S.mode !== 'idle' || S.idlePlaying || S.rest !== S.restTo || S.adjustT >= 0 || Math.abs(S.raise - S.raiseTo) > 0.002 || S.nodT >= 0 || timeline.length || Math.abs(S.yaw - S.yawTo) > 0.002 || Math.abs(S.pitch - S.pitchTo) > 0.002;
    // idle: 30 fps is plenty and saves battery
    if (!busy && !dirty && (frameSkip = (frameSkip + 1) % 2)) { schedule(); return; }
    if (S.mode === 'idle') {
      // between rest and his stance, at a natural pace (about 0.7 s)
      const dr = S.restTo - S.rest; S.rest = Math.abs(dr) < 0.002 ? S.restTo : S.rest + Math.sign(dr) * Math.min(Math.abs(dr), dt / 0.7);
      if (S.rest > 0.001) { S.idlePlaying = false; S.idleHold = 1.2; }
      else if (S.idlePlaying) { S.idleT += dt * S.tapSpeed; if (S.idleT >= S.tapEnd) { S.idleT = 0; S.idlePlaying = false; S.idleHold = 1.6 + Math.random() * 2.6; } }
      else if ((S.idleHold -= dt) <= 0) startTaps(Math.random() < 0.6 ? T_TAPS : T_TAP1, 0.9 + Math.random() * 0.25);
      // resting: now and then he adjusts the raised glove; in the feed he sometimes takes guard and taps the bat
      if (S.rest > 0.99 && S.adjustT < 0 && (S.nextAdjust -= dt) <= 0) { S.adjustT = 0; S.nextAdjust = 5 + Math.random() * 5; }
      if (S.guardEvery && S.restTo === 1 && S.rest > 0.99 && (S.nextGuard -= dt) <= 0) { S.nextGuard = S.guardEvery + Math.random() * 6; S.restTo = 0; later(0.8, () => startTaps(T_TAPS, 1)); later(4, () => { if (S.mode === 'idle') S.restTo = 1; }); }
      // glances round the ground, or follow the pointer
      if (S.clock > S.glanceUntil) {
        // now and then a short look round the ground, then back down the pitch
        if (Math.random() < dt / 7) { const k = Math.random(); [S.yawTo, S.pitchTo] = k < 0.45 ? [0, 0] : k < 0.7 ? [-0.28, 0.02] : k < 0.9 ? [0.24, -0.04] : [0.08, -0.12]; S.glanceUntil = S.clock + 1.6 + Math.random() * 1.4; }
        else if (S.clock > S.glanceUntil + 1.5) { S.yawTo = 0; S.pitchTo = 0; }
      }
      S.raise += (S.raiseTo - S.raise) * Math.min(1, dt * 6);
      S.lift += (S.liftTo - S.lift) * Math.min(1, dt * 6);
      applyPose(S.idlePlaying ? S.idleT : 0, S.raise > 0.001 ? smooth(clamp(S.raise, 0, 1)) : 0, smooth(clamp(S.rest, 0, 1)));
    } else {
      S.clipT += dt;
      mixer.setTime(Math.min(S.clipT, S.dur - 0.001));
      let p = S.ball && S.ball(S.clipT);
      if (S.mode === 'sweep' && S.clipT >= S.tc) {
        if (!S.sim && S.contact) {
          const k = STRIKES[S.runs] || STRIKES[4];
          S.sim = { p: S.contact.clone(), v: k.dir.clone().multiplyScalar(k.speed).setY(k.up), t: 0, live: true };
        }
        if (S.sim && S.sim.live) {
          flight(S.sim, dt); p = S.sim.p;
          const q = p.clone().project(camera);
          // gone once it leaves the picture, stops, or after a few seconds
          if (q.x < -1.15 || q.x > 1.15 || q.y > 1.15 || q.y < -1.15 || S.sim.t > 4 || (S.sim.t > 0.5 && Math.hypot(S.sim.v.x, S.sim.v.z) < 0.05)) S.sim.live = false;
        } else p = null;
      }
      if (S.onCall && S.clipT >= S.callAt) { S.onCall(); S.onCall = null; }
      ballMesh.visible = !!p; if (p) { ballMesh.position.copy(p); ballMesh.rotation.x -= dt * (S.sim ? Math.hypot(S.sim.v.x, S.sim.v.z) * 2.5 : 30); }
      for (const b of bails) if (b.userData.v) { b.userData.v.y -= G * dt; b.position.addScaledVector(b.userData.v, dt); b.rotation.x += b.userData.w.x * dt; b.rotation.z += b.userData.w.z * dt; if (b.position.y < 0.01) { b.position.y = 0.01; b.userData.v.multiplyScalar(0.35); b.userData.v.y = Math.abs(b.userData.v.y) * 0.4; b.userData.w.multiplyScalar(0.5); } }
      for (const s of stumps) if (s.userData.tilt) { const tl = s.userData.tilt; tl.t = Math.min(1, tl.t + dt * 5); s.quaternion.setFromAxisAngle(tl.axis, tl.to * (1 - Math.pow(1 - tl.t, 3))); s.position.y = 0.355 * Math.cos(tl.to * tl.t); }
      if (S.clipT > S.dur + 1.2 && S.mode !== 'held' && !(S.sim && S.sim.live)) { if (S.onCall) { S.onCall(); S.onCall = null; } S.mode = 'held'; ballMesh.visible = false; }
    }
    root.updateMatrixWorld(true);
    // small moves on top, with the bat kept in his hands
    handR.updateWorldMatrix(true, false); bat.updateWorldMatrix(true, false);
    const M0 = tmpM.copy(handR.matrixWorld), B0 = tmpM2.copy(bat.matrixWorld);
    if (S.mode === 'idle') {
      if (S.lift) { const wp = pelvis.getWorldPosition(V()); wp.y += S.lift; pelvis.parent.updateWorldMatrix(true, false); pelvis.position.copy(pelvis.parent.worldToLocal(wp)); pelvis.updateMatrixWorld(true); }
      turnWorld(spine2, 0, Math.sin(S.clock * 1.6) * 0.012);   // breathing
      root.updateMatrixWorld(true);
      handR.updateWorldMatrix(true, false);
      const fixed = handR.matrixWorld.clone().multiply(M0.clone().invert()).multiply(B0);
      bat.parent.updateWorldMatrix(true, false);
      bat.matrix.copy(bat.parent.matrixWorld.clone().invert().multiply(fixed)); bat.matrix.decompose(bat.position, bat.quaternion, bat.scale);
      if (S.adjustT >= 0) {   // a little tug on the glove: the wrist turns and comes back
        S.adjustT += dt; const k = S.adjustT / 0.9; if (k >= 1) S.adjustT = -1;
        else { const hl = root.getObjectByName('hand_l'); hl.rotateX(Math.sin(k * Math.PI) * 0.35); hl.rotateZ(Math.sin(k * Math.PI * 2) * 0.12); }
      }
      if (S.rest > 0.01 && gloveOnFist) {
        root.updateMatrixWorld(true); bat.updateMatrixWorld(true);
        const hl = root.getObjectByName('hand_l');
        for (const [o, off] of gloveOnFist) {
          const want = hl.matrixWorld.clone().multiply(off), cur = o.matrixWorld.clone();
          const wp = V(), wq = new THREE.Quaternion(), ws = V(), cp = V(), cq = new THREE.Quaternion(), cs = V();
          want.decompose(wp, wq, ws); cur.decompose(cp, cq, cs);
          const k = smooth(clamp(S.rest, 0, 1)); cp.lerp(wp, k); cq.slerp(wq, k);
          o.matrixWorld.compose(cp, cq, cs); o.matrix.copy(o.parent.matrixWorld.clone().invert().multiply(o.matrixWorld)); o.matrix.decompose(o.position, o.quaternion, o.scale);
        }
      }
      // the head: glances, the pointer, nods
      S.yaw += (S.yawTo - S.yaw) * Math.min(1, dt * 2.2); S.pitch += (S.pitchTo - S.pitch) * Math.min(1, dt * 2.2);
      let nodP = 0; if (S.nodT >= 0) { S.nodT += dt; nodP = Math.sin(S.nodT / 0.8 * Math.PI * 2) * 0.1 * (1 - S.nodT / 0.8); if (S.nodT > 0.8) S.nodT = -1; }
      turnWorld(neck, S.yaw * 0.4, (S.pitch + nodP) * 0.35); neck.updateMatrixWorld(true);
      turnWorld(head, S.yaw * 0.6, (S.pitch + nodP) * 0.65);
      root.updateMatrixWorld(true);
    }
    renderer.render(scene, camera); dirty = false;
    schedule();
  }
  function schedule() { if (!raf && visible && running) raf = requestAnimationFrame(step); }
  function setVisible(v) { visible = v; if (v) { last = 0; schedule(); } }
  if ('IntersectionObserver' in window) new IntersectionObserver((es) => setVisible(es[0].isIntersecting && !document.hidden)).observe(host);
  document.addEventListener('visibilitychange', () => setVisible(!document.hidden));
  let rz = 0;
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(fit, 80); }).observe(host);
  if (opts.followPointer && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => { const r = renderer.domElement.getBoundingClientRect(), g = region(); const cx = r.left + g.x + g.w / 2, cy = r.top + g.y + g.h * 0.3; S.pointer = { x: clamp((e.clientX - cx) / (innerWidth * 0.5), -1, 1), y: clamp((e.clientY - cy) / (innerHeight * 0.5), -1, 1) }; }, { passive: true });
    document.addEventListener('pointerleave', () => { S.pointer = null; });
  }

  const restData = fetch(REST).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const ready = Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(opts.model || MODEL), restData]).then(([gltf, rest]) => {
    root = gltf.scene;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.8; if (/crest/.test(o.name)) o.visible = false; } if (o.isBone) bones.push(o); });
    scene.add(root);
    mixer = new THREE.AnimationMixer(root); duration = 0;
    for (const c of gltf.animations) { duration = Math.max(duration, c.duration); const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); sweepActions.push(a); }
    S.tc = T_CONTACT; S.dur = duration;
    bat = root.getObjectByName('Bat'); handR = root.getObjectByName('hand_r'); head = root.getObjectByName('head'); neck = root.getObjectByName('neck_01');
    pelvis = root.getObjectByName('pelvis'); spine2 = root.getObjectByName('spine_02'); blade = root.getObjectByName('bat_blade'); sweet = root.getObjectByName('SweetSpot');
    cachePoses(rest); applyPose(0, 0, S.rest); root.updateMatrixWorld(true);
    if (restPose) {
      // where the raised glove sits on his left fist in the resting pose (kept there while he rests)
      applyPose(0, 0, 1); root.updateMatrixWorld(true);
      const hl = root.getObjectByName('hand_l'), inv = hl.matrixWorld.clone().invert();
      gloveOnFist = ['glove_bottom', 'glove_bottom_band', 'glove_bottom_knuckle'].map((n) => root.getObjectByName(n)).filter(Boolean).map((o) => [o, inv.clone().multiply(o.matrixWorld)]);
      applyPose(0, 0, S.rest); root.updateMatrixWorld(true);
    }
    buildGround(pelvis.getWorldPosition(V()));
    makeBall();
    fit();
    host.classList.add('ready');
    running = true; S.idleHold = 0.6; schedule();
    if (reduce) { running = false; renderer.render(scene, camera); }
  });
  // the built shots (Daily Monster): loaded with the batter, and the camera frames their reach too
  const shotsReady = !opts.shots ? Promise.resolve() : ready.then(() => Promise.all(Object.entries(SHOT_FILES).map(([runs, url]) =>
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then((g) => {
      shotActions[runs] = g.animations.map((c) => { const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.enabled = false; return a; });
    }).catch(() => {})))).then(() => {
      for (const runs of Object.keys(shotActions)) {
        useShot(+runs);
        for (const t of [0.36, 0.7, 1.0, 1.26, 1.4, 1.62, S.dur - 0.01]) { mixer.setTime(Math.min(t, S.dur - 0.01)); root.updateMatrixWorld(true); for (const b of bones) shotPts.push(b.getWorldPosition(V())); const bb = new THREE.Box3().setFromObject(blade); shotPts.push(bb.min.clone(), bb.max.clone()); }
      }
      useShot(0); mixer.setTime(0); applyPose(0, 0, S.rest); fit();
    });

  // test hook: how far the head is turned from the chest, in degrees (yaw, pitch)
  const headAngle = () => { if (!root) return null; const f = V(0, 0, 1), hq = head.getWorldQuaternion(new THREE.Quaternion()), cq = root.getObjectByName('spine_03').getWorldQuaternion(new THREE.Quaternion()); const rel = cq.invert().multiply(hq); const e = new THREE.Euler().setFromQuaternion(rel, 'YXZ'); void f; return [+(e.y * 57.3).toFixed(1), +(e.x * 57.3).toFixed(1), +(e.z * 57.3).toFixed(1)]; };
  const screenBottom = () => { if (!root) return null; root.updateMatrixWorld(true); let maxY = -Infinity; const r = renderer.domElement.getBoundingClientRect(); for (const b of bones) { const q = b.getWorldPosition(V()).project(camera); maxY = Math.max(maxY, r.top + (1 - q.y) / 2 * r.height); } const bb = new THREE.Box3().setFromObject(blade); for (const y of [bb.min.y]) { const q = V((bb.min.x + bb.max.x) / 2, y, (bb.min.z + bb.max.z) / 2).project(camera); maxY = Math.max(maxY, r.top + (1 - q.y) / 2 * r.height); } return Math.round(maxY); };
  // test hook: the batter and his bat on screen, in page pixels
  const screenBox = () => { if (!root) return null; root.updateMatrixWorld(true); const r = renderer.domElement.getBoundingClientRect(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const add = (v) => { const q = v.clone().project(camera); const x = r.left + (q.x + 1) / 2 * r.width, y = r.top + (1 - q.y) / 2 * r.height; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }; for (const b of bones) add(b.getWorldPosition(V())); const bb = new THREE.Box3().setFromObject(blade); for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) add(V(x, y, z)); const head = root.getObjectByName('head').getWorldPosition(V()); add(head.add(V(0, 0.2, 0))); return { left: x0, right: x1, top: y0, bottom: y1 }; };
  return {
    screenBox,
    screenBottom,
    headAngle,
    ready,
    react: (k) => { if (!reduce) { react(k); schedule(); } },
    // the result of a Daily Monster over: 0 runs and he is bowled; 1, 2, 4 or 6 and he sweeps it for that many.
    // onCall fires at the moment to show the result (the ball struck, or the bails flying)
    shot: (runs, onCall) => ready.then(() => shotsReady).then(() => { resetStumps(); if (reduce) { onCall && onCall(); return; } running = true; fromRest(() => deliver(runs ? 'sweep' : 'bowled', onCall, runs)); schedule(); }),
    rest: (on) => ready.then(() => { S.restTo = on ? 1 : 0; schedule(); }),
    state: () => ({ rest: +S.rest.toFixed(3), restTo: S.restTo, mode: S.mode, tapping: S.idlePlaying }),
    // test hook: centimetres between the raised glove and his left fist, and from the bat's toe to the ground
    gloveGap: () => { if (!root) return null; root.updateMatrixWorld(true); const g = root.getObjectByName('glove_bottom').getWorldPosition(V()), h = root.getObjectByName('hand_l').getWorldPosition(V()); return +(g.distanceTo(h) * 100).toFixed(1); },
    toeHeight: () => { if (!root) return null; root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(blade); return +(bb.min.y * 100).toFixed(1); },
    reset: () => ready.then(() => { resetStumps(); useShot(0); S.mode = 'idle'; S.ball = null; S.sim = null; S.onCall = null; ballMesh.visible = false; S.glanceUntil = 0; S.restTo = opts.resting ? 1 : 0; running = !reduce; schedule(); }),
    refit: () => fit(),
    pause: (p) => { running = !p && !reduce; if (running) schedule(); },
  };
}
