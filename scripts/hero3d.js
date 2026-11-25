/* Home hero: a realistic batter (built in Blender with MPFB, see tools/blender/).
   He waits in his stance, comes down the track, and drives the ball straight back
   into your face. The ball then drops onto the page and travels down every section. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9cfb8, .55));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.2);
  key.position.set(-4, 7, 6); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: .5, far: 25 });
  key.shadow.bias = -.0005; key.shadow.normalBias = .02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe9ff, .9); rim.position.set(5, 4, -6); scene.add(rim);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: .2 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // Camera stands where the bowler would: in front of the batter, a little to the off side
  const camera = new THREE.PerspectiveCamera(24, 1, .05, 100);
  const CAM_POS = V(-1.5, 1.4, 7.4), CAM_LOOK = V(-.05, 1.12, .75);
  camera.position.copy(CAM_POS); camera.lookAt(CAM_LOOK);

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

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < .9 ? 23 : camera.aspect < 1.3 ? 21 : 19;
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
  const TC = 2.12;           // contact time in the Blender animation (seconds)
  const AT_FACE = .34;       // seconds (animation time) for the ball to reach your face
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let mixer, clip, sweet, contactPos, releasePos, bouncePos, duration = 3.4;
  let animT = 0, lastNow = 0, running = false, raf = 0, handedOff = false, sixed = false;
  const timeScale = (t) => 1 - .55 * smooth(clamp((t - 1.92) / .12, 0, 1)) * (1 - smooth(clamp((t - 2.5) / .15, 0, 1)));

  function setTime(t) { mixer.setTime(Math.min(t, duration - .001)); scene.updateMatrixWorld(true); }
  const G = 9.81;
  const arc = (a, b, dur) => { const vy = (b.y - a.y + .5 * G * dur * dur) / dur; return (tt) => V(lerp(a.x, b.x, tt / dur), a.y + vy * tt - .5 * G * tt * tt, lerp(a.z, b.z, tt / dur)); };
  let leg1, leg2, toFace;
  const T_REL = TC - .8, T_BOUNCE = TC - .24;
  function ballAt(t) {
    if (t < T_REL) return null;
    if (t < T_BOUNCE) return leg1(t - T_REL);
    if (t < TC) return leg2(t - T_BOUNCE);
    const k = clamp((t - TC) / AT_FACE, 0, 1);
    return toFace(k);
  }
  function project(p) {
    const v = p.clone().project(camera), r = renderer.domElement.getBoundingClientRect();
    const dist = camera.position.distanceTo(p);
    const px = (.036 / (dist * Math.tan((camera.fov * Math.PI) / 360))) * (r.height / 2);
    return { x: r.left + (v.x + 1) / 2 * r.width + scrollX, y: r.top + (1 - v.y) / 2 * r.height + scrollY, r: Math.max(2, px) };
  }

  function frame(now) {
    const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
    animT += dt * timeScale(animT);
    setTime(animT);
    const bp = handedOff ? null : ballAt(animT);
    ball.visible = !!bp;
    if (bp) { ball.position.copy(bp); ball.rotation.x -= dt * 25; }
    if (!sixed && animT > TC + .05) { sixed = true; host.classList.add('six'); }
    if (!handedOff && animT >= TC + AT_FACE) {
      handedOff = true;
      const from = project(ball.position);
      ball.visible = false;
      host.classList.add('shake');
      setTimeout(() => host.classList.remove('shake'), 420);
      dropToPage(from);
    }
    renderer.render(scene, camera);
    if (animT < duration) raf = requestAnimationFrame(frame);
    else { running = false; host.classList.add('done'); }
  }
  function play() {
    animT = 0; handedOff = false; sixed = false; running = true;
    host.classList.remove('six', 'done');
    lastNow = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stillFrame() { setTime(2.7); ball.visible = false; renderer.render(scene, camera); host.classList.add('done'); }
  function skipToJourney() { running = false; cancelAnimationFrame(raf); stillFrame(); buildPath(); startJourney(); }

  loader.load('/assets/3d/batter.glb', (gltf) => {
    const root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false;
        const m = o.material; if (!m) return; m.envMapIntensity = .8;
        if (/helmet/.test(m.name)) { m.color.set(0x13254f); m.roughness = .25; m.metalness = .15; }
        if (/strap|glove_trim|sticker/.test(m.name)) m.color.set(0x16306b);
      }
    });
    scene.add(root);
    mixer = new THREE.AnimationMixer(root);
    duration = 0;
    for (const c of gltf.animations) { // body and bat are separate clips; play them together
      duration = Math.max(duration, c.duration);
      const action = mixer.clipAction(c); action.setLoop(THREE.LoopOnce); action.clampWhenFinished = true; action.play();
    }
    sweet = root.getObjectByName('SweetSpot');
    // Work out the delivery so the ball meets the middle of the bat exactly at contact
    setTime(TC);
    contactPos = sweet.getWorldPosition(V());
    releasePos = camera.position.clone().add(V(.25, -.35, -.6));
    bouncePos = V(contactPos.x + .05, .036, contactPos.z + 2.6);
    leg1 = arc(releasePos, bouncePos, T_BOUNCE - T_REL);
    leg2 = arc(bouncePos, contactPos, TC - T_BOUNCE);
    const face = camera.position.clone().add(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(.42)).add(V(0, .03, 0));
    const ctrl = contactPos.clone().lerp(face, .5).add(V(0, .9, 0));
    toFace = (k) => { const e = easeIn(k) * .35 + k * .65; const a = contactPos.clone().lerp(ctrl, e), b = ctrl.clone().lerp(face, e); return a.lerp(b, e); };
    setTime(0);
    renderer.render(scene, camera);
    host.classList.add('ready');
    const ready = document.fonts?.ready || Promise.resolve();
    ready.then(() => {
      if (reduce) { stillFrame(); buildPath(); placeJ(table[0].x, table[0].y, 0, ballR); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); return; }
      if (scrollY > 120) { skipToJourney(); return; }
      setTimeout(play, 500);
    });
  }, undefined, (e) => { console.error('hero model failed', e); host.classList.add('no-3d'); });

  addEventListener('scroll', () => { if (running && !handedOff && scrollY > 80) skipToJourney(); }, { passive: true });
  host.addEventListener('click', () => {
    if (running || !mixer || scrollY > 40) return;
    cancelAnimationFrame(jRaf); journeyOn = false;
    trailRect.setAttribute('height', 0); jBall.setAttribute('opacity', '0');
    $('landingPip').style.visibility = ''; $('heroEyebrow').classList.remove('reached');
    play();
  });
  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { resize(); if (!running && mixer) renderer.render(scene, camera); if (journeyOn) buildPath(); }, 120); };
  addEventListener('resize', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(document.getElementById('main'));
  window.__cmHero = { seek: (t) => { if (!mixer) return false; running = false; cancelAnimationFrame(raf); animT = t; setTime(t); const bp = ballAt(t); ball.visible = !!bp && t < TC + AT_FACE; if (bp) ball.position.copy(bp); renderer.render(scene, camera); return true; } };
}
