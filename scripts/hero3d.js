/* Home hero: a realistic batter (built in Blender with MPFB, see tools/blender/).
   He waits in his stance, comes down the track, and drives the ball straight back
   into your face. The ball then drops onto the page and travels down every section. */
import { paintGrass, paintPitch } from './turf.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// All shots built by tools/blender (build_cover.py --shot <name>); pick one with ?shot=<name>
// The shot: the 6, lofted high over long-on (the batter, his animation, and how the ball leaves the bat:
// direction on the ground, speed along the ground and up, m/s). lead: seconds he waits in his stance first.
const SHOTS = {
  six: { model: '/assets/3d/sweep-9d1dd323.glb', anim: '/assets/3d/shot-loft-27649539.glb', contact: 1.0, lead: 0.7,
    launch: { dir: [0.493 + 0.87 * 0.25, 0.87 - 0.493 * 0.25], speed: 16, up: 17 } },
};
const SHOT = SHOTS.six;
const host = document.getElementById('heroScene');
const $ = (id) => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeIn = (t) => t * t;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { host?.classList.add('no-3d'); }

if (host && renderer) {
  const small = innerWidth < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cfb8, .55));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.2);
  key.position.set(-3.2, 9, 1.8); key.castShadow = true;   // front-side key, from the camera's side
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: .5, far: 25 });
  key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  scene.add(key);
  // Strong cool rim from behind the batter: outlines the silhouette against the page
  const rim = new THREE.DirectionalLight(0xdeebff, 1.45); rim.position.set(6, 5, -3.5); scene.add(rim);
  const kick = new THREE.DirectionalLight(0xffebd2, .65); kick.position.set(1.5, 2, 6); scene.add(kick);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: document.body.dataset.page === 'auth' ? .42 : .2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // the cast shadow fades out softly before the sides of the frame instead of being cut off by them
  const shadowRes = { value: new THREE.Vector2(1, 1) };
  floor.material.onBeforeCompile = (sh) => {
    sh.uniforms.uRes = shadowRes;
    sh.fragmentShader = 'uniform vec2 uRes;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>',
      'float fx = gl_FragCoord.x / uRes.x; gl_FragColor.a *= smoothstep(0.0, 0.1, fx) * smoothstep(1.0, 0.9, fx);\n#include <tonemapping_fragment>');
  };
  const spotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.55, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, depthWrite: false, opacity: 0 }));
  spot.rotation.x = -Math.PI / 2; spot.position.y = .002; scene.add(spot);
  // keep the whole glow inside the frame at the zoomed-in finish, on any screen shape (it fades out before the edges)
  function fitSpot() {
    if (!CAM_POS_END) return;
    spot.scale.setScalar(1); setCam(1); camera.updateMatrixWorld();
    let m = 0;
    for (const [x, z] of [[1.2, 0], [-1.2, 0], [0, .75], [0, -.75], [.85, .53], [-.85, .53], [.85, -.53], [-.85, -.53]]) {
      const q = new THREE.Vector3(spot.position.x + x, .002, spot.position.z + z).project(camera);
      m = Math.max(m, Math.abs(q.x), Math.abs(q.y));
    }
    spot.scale.setScalar(Math.min(1, .97 / m));
  }
  const themeSpot = () => { const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
    spot.material.color.set(dark ? 0xffffff : 0x000000); spot.userData.max = dark ? .06 : .05; floor.material.opacity = dark ? .55 : .2; };
  themeSpot(); new MutationObserver(themeSpot).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', themeSpot);

  // Sign-in: a real cricket field under the batter (mown outfield, the pitch, creases, stumps), fading into the night
  let fieldBuilt = false;
  function buildField(contact, dir, pelvis) {
    if (fieldBuilt) return; fieldBuilt = true;
    const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
    const yaw = Math.atan2(dir.x, dir.z);
    const side = V(dir.z, 0, -dir.x);   // across the pitch
    // the pitch runs along the line of the delivery; he has taken guard at the popping crease, the stumps right behind his legs
    void contact;
    const base = V(pelvis.x, 0, pelvis.z);
    const sPop = .15;
    const at = (s, l = 0) => base.clone().addScaledVector(dir, s).addScaledVector(side, l);
    // outfield: mown stripes along the pitch
    const grass = tex(512, 512, paintGrass);
    grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
    grass.repeat.set(36, 36);
    const flat = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);   // lies on the ground; its +v runs along -z
    const field = new THREE.Mesh(flat(400, 400), new THREE.MeshLambertMaterial({ map: grass, color: 0x93a093 }));
    field.rotation.y = yaw + Math.PI; field.position.copy(at(0)).setY(-.004); field.receiveShadow = true; scene.add(field);
    // the pitch: 3.05 m wide, worn at the batting end, creases painted on (64 px per metre)
    const PX = 96, W = 3.76, L0 = sPop - 2.8, L1 = sPop + 20.6, L = L1 - L0;
    const pitchTex = tex(W * PX, L * PX, (g, w, h) => paintPitch(g, w, h, PX, L1, sPop));
    const pitch = new THREE.Mesh(flat(W, L), new THREE.MeshLambertMaterial({ map: pitchTex, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    pitch.rotation.y = yaw + Math.PI;   // canvas top = the bowler's end
    pitch.position.copy(at((L0 + L1) / 2)).setY(-.002); pitch.receiveShadow = true; scene.add(pitch);
    // stumps and bails, 1.22 m behind the popping crease
    const wood = new THREE.MeshStandardMaterial({ color: 0xf1e6cc, roughness: .5 });
    for (const s0 of [sPop - 1.22, sPop - 1.22 + 20.12]) {
      for (const l of [-.095, 0, .095]) {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(.019, .019, .71, 16), wood);
        st.position.copy(at(s0, l)).setY(.355); st.castShadow = true; scene.add(st);
      }
      for (const l of [-.0475, .0475]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .095, 10), wood);
        b.quaternion.setFromUnitVectors(V(0, 1, 0), side); b.position.copy(at(s0, l)).setY(.716); b.castShadow = true; scene.add(b);
      }
    }
    // the stands all round the ground, a dark crowd, with a row of boundary boards in front
    const crowd = tex(1024, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b1129'); gr.addColorStop(1, '#141c3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let r = 6; r < h; r += 7) for (let x = 0; x < w; x += 3 + Math.random() * 3) { const k = Math.random(); g.fillStyle = k < .06 ? 'rgba(239,59,47,.5)' : k < .1 ? 'rgba(255,210,120,.45)' : `rgba(170,185,230,${.06 + Math.random() * .14})`; g.fillRect(x, r + Math.random() * 2, 2, 2); }
      g.fillStyle = '#05091a'; g.fillRect(0, 0, w, 5);   // roof edge
    });
    crowd.wrapS = THREE.RepeatWrapping; crowd.repeat.set(10, 1);
    const R = 78;
    const stands = new THREE.Mesh(new THREE.CylinderGeometry(R + 14, R, 6.5, 96, 1, true), new THREE.MeshBasicMaterial({ map: crowd, side: THREE.BackSide, fog: false }));
    stands.position.copy(at(0)).setY(3.25); scene.add(stands);
    const boardsTex = tex(1024, 32, (g, w, h) => {
      const cols = ['#c8261c', '#0f2a6b', '#f2c14e', '#0b6e4f', '#e8e8e8', '#1d4fbf'];
      for (let i = 0, x = 0; x < w; i++) { const cw = 90 + (i * 37) % 70; g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, cw, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 10, h * .38, cw - 20, h * .24); x += cw + 2; }
    });
    boardsTex.wrapS = THREE.RepeatWrapping; boardsTex.repeat.set(8, 1);
    const boards = new THREE.Mesh(new THREE.CylinderGeometry(R - 8, R - 8, 1, 96, 1, true), new THREE.MeshBasicMaterial({ map: boardsTex, side: THREE.BackSide, color: 0x8a8a8a, fog: false }));
    boards.position.copy(at(0)).setY(.5); scene.add(boards);
    // floodlight towers inside the ground, in front of the stands: a mast, a tilted bank of lamps, and their glare
    const lampTex = tex(384, 160, (g, w, h) => {
      g.fillStyle = '#1c2340'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
        const x = 26 + c * 41.5, y = 24 + r * 37, gr = g.createRadialGradient(x, y, 0, x, y, 17);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, '#fff4d6'); gr.addColorStop(.75, 'rgba(255,220,150,.5)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
        g.fillStyle = gr; g.fillRect(x - 18, y - 18, 36, 36);
      }
    });
    const glowTex = tex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,244,214,.9)'); gr.addColorStop(.25, 'rgba(255,226,160,.35)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const steel = new THREE.MeshBasicMaterial({ color: 0x161c38, fog: false, toneMapped: false });
    const towers = [0, 1, 2].map(() => {
      const t = new THREE.Group();
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(.22, .45, 1, 8), steel);
      const head = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.4, .5), steel);
      const lamps = new THREE.Mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshBasicMaterial({ map: lampTex, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      lamps.position.z = .4; lamps.renderOrder = 2;
      const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false, transparent: true, opacity: .85 }));
      glare.scale.set(13, 13, 1); glare.position.z = .6;
      head.add(frame, lamps, glare); head.scale.setScalar(.5); t.add(mast, head); scene.add(t);
      return { t, mast, head };
    });
    const RT = R - 12;
    placeTowers = () => {
      const hr = host.getBoundingClientRect(), region = host.closest('.auth-visual').getBoundingClientRect();
      const wide = innerWidth >= 900;
      // where across the screen each tower stands (fractions of the page width)
      const xs = wide ? [(region.left + region.width * .12) / hr.width, (region.left + region.width * .84) / hr.width, .86] : [.15, .85];
      const ray = new THREE.Raycaster(), poses = [0, 1];
      setCam(0); camera.updateMatrixWorld();
      towers.forEach((tw, i) => {
        tw.t.visible = i < xs.length; if (!tw.t.visible) return;
        ray.setFromCamera(new THREE.Vector2(xs[i] * 2 - 1, 0), camera);
        const o = ray.ray.origin.clone().setY(0), d = ray.ray.direction.clone().setY(0).normalize();
        // walk out along the sight line until we reach the ring the towers stand on
        const oc = o.clone().sub(at(0)); const bq = oc.dot(d), cq = oc.lengthSq() - RT * RT; const tt = -bq + Math.sqrt(Math.max(0, bq * bq - cq));
        const pos = o.addScaledVector(d, tt);
        tw.t.position.set(pos.x, 0, pos.z);
        // as tall as possible while the whole lamp bank stays in frame, at the start of the shot and after the zoom-in
        let lo = 2.5, hi = 30;
        const fits = (h) => poses.every((k) => { setCam(k); camera.updateMatrixWorld(); const q = new THREE.Vector3(pos.x, h + 1.4, pos.z).project(camera); return (1 - q.y) / 2 * hr.height > 14; });
        if (!fits(lo)) hi = lo; else for (let it = 0; it < 14; it++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
        const h = lo;
        tw.mast.scale.y = h; tw.mast.position.y = h / 2;
        tw.head.position.y = h;
        const toward = at(0).setY(0); tw.head.lookAt(toward.x, h, toward.z); tw.head.rotateX(.32);   // face the pitch, tilted down onto it
        setCam(0);
      });
      camera.updateMatrixWorld();
    };
    // the far field melts into the night sky
    scene.fog = new THREE.Fog(0x0f1636, 12, 70);
    floor.visible = false; spot.visible = false;
      }

  // Camera where the source footage was filmed from: in front of the batter, who faces you
  const camera = new THREE.PerspectiveCamera(24, 1, .3, 160);
  // Side-on, square of the wicket on the off side (the classic cover-drive photo angle)
  // TV angle from the bowler's end (slightly off side): a right-hander, front shoulder to camera
  const CAM_LOOK = V(.012, .95, .44), CAM_POS = CAM_LOOK.clone().add(V(-.043 * 6.6, .8, .999 * 6.6));
  camera.position.copy(CAM_POS); camera.lookAt(CAM_LOOK);
  let CAM_LOOK_END = CAM_LOOK.clone(), CAM_POS_END = CAM_POS.clone(), FIT = null;
  const camLook = CAM_LOOK.clone();
  // After the shot the camera eases in on the held finish
  // keep the batter centred: after framing, pan sideways so his body sits on the centre line
  let trackBody = null, placeTowers = null;
  function centreOnBody() {
    if (!trackBody) return;
    const fwd = camLook.clone().sub(camera.position).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const shift = right.multiplyScalar(trackBody().sub(camLook).dot(right));
    camLook.add(shift); camera.position.add(shift); camera.lookAt(camLook);
  }
  function setCam(k) { const e = k * k * (3 - 2 * k); camLook.lerpVectors(CAM_LOOK, CAM_LOOK_END, e); camera.position.lerpVectors(CAM_POS, CAM_POS_END, e); camera.lookAt(camLook); spot.material.opacity = (spot.userData.max || .13) * e;  centreOnBody(); }

  // The one ball (same look as /assets/ball.svg)
  const ballTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#d9372e'); grd.addColorStop(1, '#a51f18');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#7a120e'; g.fillRect(0, 62, 256, 4);
    g.fillStyle = '#f4e6c8'; for (let x = 0; x < 256; x += 6) { g.fillRect(x, 56, 3, 3); g.fillRect(x + 3, 69, 3, 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.036, 32, 20), new THREE.MeshStandardMaterial({ map: ballTex, roughness: .32, metalness: 0 }));
  ball.castShadow = true; ball.visible = false; scene.add(ball);
  ball.scale.setScalar(1.6);
  let flashed = false;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(.35, 'rgba(255,230,160,.6)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false, opacity: 0 }));
  scene.add(flash);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); renderer.getDrawingBufferSize(shadowRes.value);
    const region = host.closest('.auth-visual');
    if (region && document.body.dataset.page === 'auth') {
      const r = region.getBoundingClientRect(), hr = host.getBoundingClientRect();
      camera.aspect = r.width / r.height;
      // phones: lower the frame a little so there is sky (and floodlights) above the stands
      const drop = innerWidth < 900 ? Math.round(r.height * .14) : 0;
      camera.setViewOffset(r.width, r.height, hr.left - r.left, hr.top - r.top - drop, w, h);
    } else camera.aspect = w / h;
    camera.fov = camera.aspect < .9 ? 26 : camera.aspect < 1.3 ? 23 : 21;
    camera.updateProjectionMatrix();
  }
  resize();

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
    const wrap = document.querySelector('.section .wrap') || document.querySelector('.wrap') || document.querySelector('main') || document.body;
    const wr = wrap.getBoundingClientRect(), padL = parseFloat(getComputedStyle(wrap).paddingLeft);
    const cL = wr.left + padL, cR = wr.right - padL;
    // land at the size of the spot we land on (on the sign-in page that's the logo ball)
    const pipW = $('landingPip').getBoundingClientRect().width;
    ballR = pipW >= 12 ? pipW / 2 : (vw >= 900 ? 9 : 7);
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
    // sign-in page: once it has landed, the logo's own ball takes over, so it moves with the layout (errors, sign-up)
    if (document.body.dataset.page === 'auth') {
      jsvg.classList.remove('flying'); jBall.setAttribute('opacity', '0');
      $('heroEyebrow').classList.add('reached'); $('landingPip').style.visibility = 'visible';
      return;
    }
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
  // The motion is real: captured from footage of a real batter (see tools/blender/README.md).
  const LEAD = SHOT.lead, TC = LEAD + SHOT.contact;   // contact, seconds into the run
  const BOWLER = V(.493, 0, .87), COVER = V(-.453, 0, .891); // pitch line and cover, from the Blender build
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let mixer, sweet, contactPos, bowlDir, duration = 3, clipDur = 3;
  let animT = 0, lastNow = 0, running = false, raf = 0, exited = false;
  const G = 9.81;
  const arc = (a, b, dur) => { const vy = (b.y - a.y + .5 * G * dur * dur) / dur; return (tt) => V(lerp(a.x, b.x, tt / dur), a.y + vy * tt - .5 * G * tt * tt, lerp(a.z, b.z, tt / dur)); };
  let leg1, leg2, launch;
  const T_REL = TC - .78, T_BOUNCE = TC - .24;
  let guardAction;
  const sixActions = [];
  function setTime(t) {
    const shotTime = clamp(t - LEAD, 0, clipDur - .001);
    const guardWeight = 1 - smooth(clamp((t - LEAD + .25) / .55, 0, 1));
    for (const action of sixActions) {
      action.time = Math.min(shotTime, action.getClip().duration);
      action.setEffectiveWeight(1 - guardWeight);
    }
    guardAction.time = Math.min(t, LEAD + .3);
    guardAction.setEffectiveWeight(guardWeight);
    mixer.update(0);
    scene.updateMatrixWorld(true);
  }
  function ballAt(t) {
    if (t < T_REL) return null;
    if (t < T_BOUNCE) return leg1(t - T_REL);
    if (t < TC) return leg2(t - T_BOUNCE);
    const tt = t - TC; const p = contactPos.clone().addScaledVector(launch, tt).add(V(0, -.5 * G * tt * tt, 0));
    if (p.y < .036) p.y = .036 + Math.abs(p.y - .036) * .3;   // skims off the turf
    return p;
  }
  function onScreen(p) {
    const v = p.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width,
      y: r.top + (1 - v.y) / 2 * r.height, rect: r };
  }

  // The ball comes back out of the sky toward you and lands on the page
  // Seamless hand-off: the page ball takes over exactly where the 3D ball is (same spot, size, direction)
  // while it is still on screen, then curves down onto the page. The ball never leaves the frame.
  function returnToPage(h) {
    if (!table.length || document.body.dataset.page === 'auth') buildPath();   // the sign-in logo may have reflowed (web font)
    jsvg.classList.add('flying');
    const to = { x: table[0].x, y: table[0].y };
    const p0 = { x: h.x + scrollX, y: h.y + scrollY };
    const desktop = innerWidth >= 900;
    // sign-in: the ball flies into the O of MONSTER and pushes the letters apart
    const logo = document.querySelector('.auth-logo');
    const hit = !!(logo && logo.querySelector('.wm-o'));
    const aim = to, start = performance.now();
    placeJ(p0.x, p0.y, 0, h.r); jBall.setAttribute('opacity', '1');
    const arrive = () => (hit ? knock() : startJourney());

    if (desktop) {
      // desktop: straight to the login card's logo, no spin, gathering pace
      const dur = Math.max(520, Math.min(900, Math.hypot(aim.x - p0.x, aim.y - p0.y) * 1.1));
      const fly = (now) => {
        const k = clamp((now - start) / dur, 0, 1), e = k * (.55 + .45 * k);
        placeJ(lerp(p0.x, aim.x, e), lerp(p0.y, aim.y, e), 0, lerp(h.r, ballR, smooth(k)));
        if (k < 1) requestAnimationFrame(fly); else arrive();
      };
      requestAnimationFrame(fly);
    } else {
      // phone: the curving, spinning flight (keeps heading the way it was going, then sweeps round to the logo)
      const pad = 28, minX = scrollX + pad, maxX = scrollX + innerWidth - pad, minY = scrollY + pad;
      const p1 = { x: clamp(p0.x + (h.vx || 0) * .3, minX, maxX), y: clamp(p0.y + (h.vy || 0) * .3, minY, scrollY + innerHeight - pad) };
      const p2 = { x: clamp(lerp(p1.x, aim.x, .6), minX, maxX), y: Math.max(minY, Math.min(p1.y, aim.y) - 60) };
      const big = Math.max(h.r * 1.6, Math.min(52, innerWidth * .12)), dur = 1250;
      const fly = (now) => {
        const k = clamp((now - start) / dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, u = 1 - e;
        const x = u * u * u * p0.x + 3 * u * u * e * p1.x + 3 * u * e * e * p2.x + e * e * e * aim.x;
        const y = u * u * u * p0.y + 3 * u * u * e * p1.y + 3 * u * e * e * p2.y + e * e * e * aim.y;
        const r = k < .4 ? lerp(h.r, big, smooth(k / .4)) : lerp(big, ballR, smooth((k - .4) / .6));
        placeJ(x, y, k * 720, r);   // two full turns, so it arrives upright
        if (k < 1) requestAnimationFrame(fly); else arrive();
      };
      requestAnimationFrame(fly);
    }

    function knock() {
      // the O gives way to the ball; M springs left, NSTER springs right, both settle snug around it
      const fs = parseFloat(getComputedStyle(logo).fontSize);
      const L = logo.querySelector('.wm-l'), R = logo.querySelector('.wm-r'), O = logo.querySelector('.wm-oletter');
      logo.classList.add('reached');
      // each half starts closed up (as in the CSS), overshoots outward, then settles
      const push = (from, dir) => [{ transform: `translateX(${from}px)` }, { transform: `translateX(${dir * fs * .26}px)`, offset: .32 }, { transform: `translateX(${-dir * fs * .06}px)`, offset: .66 }, { transform: 'translateX(0)' }];
      const opt = { duration: 720, easing: 'cubic-bezier(.22,.8,.3,1)' };
      const em = (v) => parseFloat(getComputedStyle(logo).getPropertyValue(v)) * fs;
      L.animate(push(em('--in-l'), -1), opt); R.animate(push(em('--in-r'), 1), opt);
      O.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.4)' }], { duration: 140, easing: 'ease-in' });
      const t0 = performance.now();
      const settle = (now) => {
        const k = clamp((now - t0) / 520, 0, 1);
        const sq = 1 - .2 * Math.exp(-5 * k) * Math.cos(k * 3.2 * Math.PI);   // squashed wide by the impact, wobbles back to round
        placeJ(to.x, to.y, 0, ballR, sq);
        if (k < 1) requestAnimationFrame(settle); else startJourney();
      };
      requestAnimationFrame(settle);
    }
  }

  let prevS = null;
  function frame(now) {
    const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
    animT += dt;
    setTime(animT);
    if (animT >= TC && !flashed) { flashed = true; flash.position.copy(contactPos); flash.userData.t = 0; }
    if (flash.userData.t !== undefined && flash.userData.t < .25) { flash.userData.t += dt; const k = flash.userData.t / .25; flash.material.opacity = .9 * (1 - k); flash.scale.setScalar(.12 + k * .35); }
    const bp = exited ? null : ballAt(animT);
    ball.visible = !!bp;
    if (bp) {
      ball.position.copy(bp); if (animT < TC || innerWidth < 900) ball.rotation.x -= dt * 30;   // desktop: no spin once it's coming at you
      if (animT > TC) {
        const s = onScreen(bp), m = 70;
        const vw = innerWidth, vh = innerHeight;
        const r = (.036 * 1.6 / (camera.position.distanceTo(bp) * Math.tan(camera.fov * Math.PI / 360))) * (s.rect.height / 2);
        if (prevS) { s.vx = (s.x - prevS.x) / Math.max(dt, .001); s.vy = (s.y - prevS.y) / Math.max(dt, .001); }
        // hand over while still well inside the frame (near an edge, or once it's big and close)
        const R = s.rect, L = Math.max(0, R.left), T = Math.max(0, R.top), Rr = Math.min(vw, R.right), Bb = Math.min(vh, R.bottom), mm = Math.min(m, (Rr - L) * .12, (Bb - T) * .12);
        // hand over before it reaches the edge of the batter's stage (or of the screen, whichever is nearer)
        if (s.x < L + mm || s.x > Rr - mm || s.y < T + mm || s.y > Bb - mm || r > 26 || bp.distanceTo(camera.position) < 2.2) {
          exited = true; ball.visible = false;
          host.classList.add('six');
          returnToPage({ x: s.x, y: s.y, r: Math.max(r, 4), vx: s.vx || 400, vy: s.vy || -200 });
        }
        prevS = s;
      }
    }
    setCam(clamp((animT - (TC + .2)) / 1.4, 0, 1));
    renderer.render(scene, camera);
    if (animT < duration) raf = requestAnimationFrame(frame);
    else { running = false; host.classList.add('done'); }
  }
  function play() {
    animT = 0; exited = false; running = true; prevS = null; flashed = false; flash.material.opacity = 0; flash.userData.t = undefined;
    host.classList.remove('six', 'done');
    lastNow = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stillFrame() { setTime(duration - .01); ball.visible = false; setCam(1); renderer.render(scene, camera); host.classList.add('done'); }
  function skipToJourney() { running = false; cancelAnimationFrame(raf); stillFrame(); buildPath(); startJourney(); }

  // Sign-in: show the stadium straight away, framed exactly as it will be, while the batter downloads.
  // The framing only depends on the outer hull of the swing and where he stands; those are baked here
  // (from window.__cmBakeRaw), so when the model arrives the live framing comes out the same and nothing jumps.
  const BAKED = SHOT === SHOTS.six ? {"all":[[-0.5885,0.0867,-0.2448],[-0.6035,0.2288,-0.4269],[-0.6577,0.4108,-0.5642],[-0.7054,0.6016,-0.6519],[-0.7428,0.8136,-0.7017],[-0.7568,0.9498,-0.7138],[0.1724,0.0009,0.008],[0.156,0.9447,-0.0188],[0.0812,0.8519,-0.1057],[-0.0314,0.0754,-0.2231],[-0.7434,1.0146,-0.6934],[-0.2972,1.8901,0.0386],[-0.3012,1.9274,0.0702],[-0.3099,1.9371,0.0887],[-0.3233,1.9159,0.0922],[0.3201,0.0941,0.4451],[-0.7271,1.0222,-0.468],[0.3186,0.0756,0.4531],[0.2671,0.0256,0.5831],[-0.7827,0.8779,-0.5199],[-0.32,-0.0586,-0.3095],[0.243,0.0254,0.5822],[-0.6518,0.3154,-0.2472],[0.1535,-0.0033,0.3933],[-0.3265,-0.0557,-0.3151],[-0.2252,0.0253,0.5198],[0.1159,-0.0072,0.3904],[-0.3476,-0.047,-0.3208],[-0.2289,0.9183,0.6345],[-0.0395,0.368,0.8388],[0.3472,0.8758,1.4065],[-0.3989,-0.0381,-0.3191],[-0.129,1.0891,0.8199],[0.5709,1.1821,1.6245],[0.0228,-0.0101,0.3877],[-0.4545,-0.0263,-0.3104],[0.5427,1.7445,1.4358],[-0.4792,-0.0151,-0.2992],[0.3961,2.0556,1.1104],[0.0962,0.0255,0.5759],[0.2749,2.1789,0.8494],[0.2747,2.2127,0.7688],[-0.4934,-0.0073,-0.319],[-0.4948,-0.0058,-0.3215],[0.3896,1.3211,0.2972],[0.3892,1.3217,0.2958],[0.282,2.1347,0.4911]],"fin":[[-0.0624,0.0009,-0.0021],[0.1792,1.3442,0.1331],[0.3892,1.3217,0.2958],[0.3404,1.5061,0.5047],[-0.0881,1.2339,0.4251],[0.0377,1.4543,0.5068],[0.1766,0.0754,0.447],[0.1251,0.0255,0.5771],[-0.3943,0.0255,-0.1767],[-0.2169,1.5943,0.0648],[0.282,2.1347,0.4911],[-0.2637,1.3304,0.0947],[0.3103,0.617,0.6014],[-0.4757,-0.0014,-0.3255]],"body0":[-0.1737,0.9092,0.0603],"bodyEnd":[0.0521,0.9195,0.2442],"pelvis0":[-0.0449,0.8568,-0.0101]} : null;
  if (BAKED && document.body.dataset.page === 'auth') {
    const v3 = (a) => V(a[0], a[1], a[2]);
    const camDir0 = CAM_POS.clone().sub(CAM_LOOK).normalize();
    const fitHull = (pts, margin) => {
      const fwd = camDir0.clone().negate(), right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), up = V().crossVectors(right, fwd);
      const vf = camera.fov * Math.PI / 180, tv = Math.tan(vf / 2) / margin, th = Math.tan(vf / 2) * camera.aspect / margin;
      const c = new THREE.Box3().setFromPoints(pts).getCenter(V());
      for (let it = 0; it < 2; it++) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const q of pts) { const r = q.clone().sub(c); const x = r.dot(right), y = r.dot(up); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        c.addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
      }
      c.addScaledVector(right, V().sub(c).dot(right));
      let d = 0;
      for (const q of pts) { const r = q.clone().sub(c); const z = r.dot(fwd); d = Math.max(d, Math.abs(r.dot(right)) / th - z, Math.abs(r.dot(up)) / tv - z); }
      return { look: c, pos: c.clone().addScaledVector(camDir0, d) };
    };
    const ALL = BAKED.all.map(v3), FIN = BAKED.fin.map(v3);
    buildField(null, BOWLER, v3(BAKED.pelvis0));
    const early = () => {
      trackBody = () => v3(BAKED.bodyEnd);   // as during the live fit, which samples up to the finish
      const all = fitHull(ALL, 1.08), fin = fitHull(FIN, 1.3);
      CAM_LOOK.copy(all.look); CAM_POS.copy(all.pos); CAM_LOOK_END = fin.look; CAM_POS_END = fin.pos;
      fitSpot(); if (placeTowers) placeTowers();
      trackBody = () => v3(BAKED.body0);     // then centred on his stance
      setCam(0); renderer.render(scene, camera);
    };
    FIT = early; early();
    host.classList.add('ready');
  }

  Promise.all([SHOT.model, SHOT.anim, '/assets/3d/shot-tap-4426612a.glb'].map((u) => loader.loadAsync(u))).then(([gltf, anim, guard]) => {
    const root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        const m = o.material; if (m) m.envMapIntensity = .8;
        if (/crest/.test(o.name)) o.visible = false;
      }
    });
    scene.add(root);
    mixer = new THREE.AnimationMixer(root);
    clipDur = 0;
    for (const c of anim.animations) { // body and bat are separate clips; play them together
      clipDur = Math.max(clipDur, c.duration);
      const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.play(); a.paused = true; sixActions.push(a);
    }
    guardAction = mixer.clipAction(new THREE.AnimationClip('Raised guard', -1, guard.animations.flatMap(c => c.tracks)));
    guardAction.play(); guardAction.paused = true;
    duration = LEAD + clipDur;
    sweet = root.getObjectByName('SweetSpot');
    // The bowler is where the front shoulder points
    setTime(0);
    const ls = root.getObjectByName('upperarm_l').getWorldPosition(V()), rs = root.getObjectByName('upperarm_r').getWorldPosition(V());
    bowlDir = BOWLER.clone();
    setTime(TC);
    contactPos = sweet.getWorldPosition(V());
    // Along the pitch line: released 17 m away, pitched up 2.6 m short, rising onto the middle of the bat
    const release = contactPos.clone().addScaledVector(bowlDir, 7.5).setY(1.5);
    const bounceP = contactPos.clone().addScaledVector(bowlDir, 2.1).setY(.036);
    leg1 = arc(release, bounceP, T_BOUNCE - T_REL);
    leg2 = arc(bounceP, contactPos, TC - T_BOUNCE);
    const L = SHOT.launch;
    launch = V(L.dir[0], 0, L.dir[1]).normalize().multiplyScalar(L.speed).add(V(0, L.up, 0));
    if (document.body.dataset.page === 'auth') { setTime(0); buildField(contactPos, bowlDir, root.getObjectByName('pelvis').getWorldPosition(V())); }
    // Fit the camera to the whole movement (bat tip included) so nothing ever leaves the frame
    const blade = root.getObjectByName('bat_blade'), helmet = root.getObjectByName('helmet');
    const feet = [root.getObjectByName('pad_l'), root.getObjectByName('pad_r')];
    const camDir = CAM_POS.clone().sub(CAM_LOOK).normalize();
    // rel: express every point relative to where his body is at that moment (sideways only), because the
    // camera follows him; then the frame only has to hold the batter and bat around him, not his whole movement
    const sample = (t0, t1, withBat = true, rel = false) => {
      const pts = [], right = V().crossVectors(camDir.clone().negate(), V(0, 1, 0)).normalize();
      for (let t = t0; t <= t1 + 1e-6; t += .05) {
        setTime(t);
        const off = rel && trackBody ? right.clone().multiplyScalar(trackBody().dot(right)) : V();
        root.traverse((o) => { if (o.isBone) pts.push(o.getWorldPosition(V()).sub(off)); });
        for (const o of [withBat ? blade : null, helmet, ...feet]) { if (!o) continue; const bb = new THREE.Box3().setFromObject(o); pts.push(bb.min.clone().sub(off), bb.max.clone().sub(off)); }
      }
      return pts;
    };
    // visual centre of the batter: helmet, shoulders, hips and both pads, averaged over a stretch of the shot
    const bodyParts = ['helmet', 'upperarm_l', 'upperarm_r', 'pelvis', 'pad_l', 'pad_r'].map((n) => root.getObjectByName(n)).filter(Boolean);
    const bodyAt = (t0, t1 = t0) => {
      const c = V(); let n = 0;
      for (let t = t0; t <= t1 + 1e-6; t += .1) { setTime(t); for (const o of bodyParts) { (o.isBone ? c.add(o.getWorldPosition(V())) : c.add(new THREE.Box3().setFromObject(o).getCenter(V()))); n++; } }
      return c.divideScalar(n);
    };
    trackBody = () => { const c = V(); for (const o of bodyParts) c.add(o.isBone ? o.getWorldPosition(V()) : new THREE.Box3().setFromObject(o).getCenter(V())); return c.divideScalar(bodyParts.length); };
    window.__cmSize = () => { const bb = new THREE.Box3(); for (const o of [helmet, ...feet, ...bodyParts]) if (o) bb.expandByObject(o); const a = bb.min.clone().project(camera), b = bb.max.clone().project(camera); return +((Math.max(a.y, b.y) - Math.min(a.y, b.y)) / 2).toFixed(3); };
    window.__cmBlade = () => { const bb = new THREE.Box3().setFromObject(blade); let m = 0; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const q = V(x, y, z).project(camera); m = Math.max(m, Math.abs(q.x), Math.abs(q.y)); } return +m.toFixed(3); };
    // debug: where the batter's body sits in the frame right now (normalised -1..1)
    window.__cmBody = () => { const c = V(); for (const o of bodyParts) c.add(o.isBone ? o.getWorldPosition(V()) : new THREE.Box3().setFromObject(o).getCenter(V())); c.divideScalar(bodyParts.length).project(camera);
      const region = host.closest('.auth-visual');
      if (region && camera.view) { const r = region.getBoundingClientRect(), hr = host.getBoundingClientRect(); const px = (c.x + 1) / 2 * hr.width + hr.left, py = (1 - c.y) / 2 * hr.height + hr.top - (innerWidth < 900 ? Math.round(r.height * .14) : 0); c.x = (px - r.left) / r.width * 2 - 1; c.y = 1 - (py - r.top) / r.height * 2; }
      return [+c.x.toFixed(3), +c.y.toFixed(3)]; };
    const fitFor = (pts, margin, body) => {
      // Exact fit: project every sampled point into the camera's view and find the closest distance that keeps all of them in frame
      const fwd = camDir.clone().negate(), right = V().crossVectors(fwd, V(0, 1, 0)).normalize(), up = V().crossVectors(right, fwd);
      const vf = camera.fov * Math.PI / 180, tv = Math.tan(vf / 2) / margin, th = Math.tan(vf / 2) * camera.aspect / margin;
      const c = new THREE.Box3().setFromPoints(pts).getCenter(V());
      for (let it = 0; it < 2; it++) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const q of pts) { const r = q.clone().sub(c); const x = r.dot(right), y = r.dot(up); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        c.addScaledVector(right, (x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2);
      }
      if (body) c.addScaledVector(right, body.clone().sub(c).dot(right));   // batter in the middle of the frame
      let d = 0;
      for (const q of pts) { const r = q.clone().sub(c); const z = r.dot(fwd); d = Math.max(d, Math.abs(r.dot(right)) / th - z, Math.abs(r.dot(up)) / tv - z); }
      return { look: c, pos: c.clone().addScaledVector(camDir, d) };
    };
    FIT = () => {
      // whole-swing framing, then ease in on the finish
      // batter and bat always fully in frame, as large as that allows, centred on his body
      const all = fitFor(sample(0, duration - .01, true, true), 1.08, V());
      const fin = fitFor(sample(duration - .4, duration - .01, true, true), 1.3, V());
      CAM_LOOK.copy(all.look); CAM_POS.copy(all.pos); CAM_LOOK_END = fin.look; CAM_POS_END = fin.pos;
      fitSpot();
      if (placeTowers) placeTowers();
    };
    // dev: the numbers baked into BAKED below (outer hull of the swing, where the batter stands)
    window.__cmBakeRaw = () => { const P = (v) => [v.x, v.y, v.z]; setTime(0); const body0 = P(trackBody()), pelvis0 = P(root.getObjectByName('pelvis').getWorldPosition(V()));
      const all = sample(0, duration - .01, true, true).map(P), fin = sample(duration - .4, duration - .01, true, true).map(P); const bodyEnd = P(trackBody()); setTime(0); return { all, fin, body0, bodyEnd, pelvis0 }; };
    FIT(); setCam(0);
    // Final framing: centred on the finish pose, closer in
    setTime(duration - .01);
    const box = new THREE.Box3();
    root.traverse((o) => { if (o.isSkinnedMesh || (o.isMesh && /pad|helmet|bat_blade/.test(o.name))) box.expandByObject(o); });
    const ctr = box.getCenter(V());
    const pelvis = root.getObjectByName('pelvis').getWorldPosition(V());
    spot.position.x = pelvis.x; spot.position.z = pelvis.z;
    fitSpot(); setCam(0);
    void ctr;
    setTime(0);
    setCam(0);   // centre on the opening stance (the framing above was measured on the finish pose)
    renderer.render(scene, camera);
    host.classList.add('ready');
    // never hold the shot hostage to slow web fonts on a phone connection
    const ready = Promise.race([document.fonts?.ready || Promise.resolve(), new Promise((r) => setTimeout(r, 400))]);
    ready.then(() => {
      if (reduce) { stillFrame(); buildPath(); placeJ(table[0].x, table[0].y, 0, ballR); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); return; }
      // (home page only: on sign-in the shot always plays, even if the page is scrolled or a field is focused)
      if (scrollY > 120 && document.body.dataset.page !== 'auth') { skipToJourney(); return; }
      buildPath();                     // measure the ball's page path now, not mid-swing
      setTimeout(play, 250);
    });
  }).catch((e) => { console.error('hero model failed', e); host.classList.add('no-3d'); const pip = $('landingPip'); if (pip) pip.style.visibility = 'visible'; });

  addEventListener('scroll', () => { if (document.body.dataset.page !== 'auth' && running && !exited && scrollY > 80) skipToJourney(); }, { passive: true });
  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { resize(); if (FIT && mixer) { const keep = animT; FIT(); setTime(keep); setCam(clamp((animT - (TC + .2)) / 1.4, 0, 1)); } if (!running && mixer) renderer.render(scene, camera); if (journeyOn) buildPath(); }, 120); };
  let lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => { if (Math.abs(innerWidth - lastW) > 2 || Math.abs(innerHeight - lastH) > 120) { lastW = innerWidth; lastH = innerHeight; rebuild(); } });
  // keep the canvas matched to its box before the shot plays (fonts / layout settling); never during play or the exit
  let hz = 0;
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(hz); hz = setTimeout(() => { if (running) return; if (!mixer) { resize(); if (FIT) FIT(); return; } resize(); if (FIT) { FIT(); setTime(animT); setCam(clamp((animT - (TC + .2)) / 1.4, 0, 1)); } renderer.render(scene, camera); }, 100); }).observe(host);
  let pz = 0;
  if ('ResizeObserver' in window) new ResizeObserver(() => { clearTimeout(pz); pz = setTimeout(() => { if (journeyOn) buildPath(); }, 150); }).observe(document.getElementById('main'));
  window.__cmCam = () => [CAM_POS, CAM_LOOK, CAM_POS_END, CAM_LOOK_END].map((v) => v.toArray().map((n) => +n.toFixed(4)));
  window.__cmHero = { state: () => ({ animT, running, act: mixer ? mixer._actions.map(a => [a.time.toFixed(2), a.enabled, a.paused, a.isRunning()]) : null }), seek: (t) => { if (!mixer) return false; running = false; cancelAnimationFrame(raf); animT = t; setTime(t); setCam(clamp((t - (TC + .2)) / 1.4, 0, 1)); const bp = ballAt(t); ball.visible = !!bp; if (bp) ball.position.copy(bp); renderer.render(scene, camera); return true; } };
}
