/* Match Monster's ground at night: no players, just the stadium under the floodlights, with a big LED screen in the
   stands that shows the question you are answering. The answers stay as real buttons on the page; the screen only
   shows them (aria-hidden), so nothing depends on WebGL.
     createStadium(host, { region }) -> { show(state), setRegion(fn), resize(), destroy() }
   state: { a, b (teams {code,color}), format, step, total, question, pick, locked, lockIn (seconds left), done, rows } */
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SCREEN_W = 40, SCREEN_H = 20;                // metres, 2:1
const SCREEN_C = V(0, 27, -88);                    // above the far stand
const CAM_DIR = V(0.14, 0.04, 1).normalize();      // from the screen back to the camera: a little to the side, looking up at it
const CAM_D = 84;
const TEX_W = 1600, TEX_H = 800;

export function createStadium(host, opts = {}) {
  let region = opts.region || (() => ({ x: 0, y: 0, w: host.clientWidth, h: host.clientHeight }));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = 'stadium-canvas';
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0d1430, 60, 260);
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1b3a22, 0.9));
  const sun = new THREE.DirectionalLight(0xfff3dc, 1.4); sun.position.set(-40, 80, 30); scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 600);

  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  /* ---------------- the ground: mowing stripes, the 30-yard circle, the rope and the square ---------------- */
  const R = 70;
  const groundTex = tex(2048, 2048, (g, w, h) => {
    const c = w / 2, px = w / (2 * (R + 4));
    g.fillStyle = '#123a1d'; g.fillRect(0, 0, w, h);
    g.save(); g.beginPath(); g.arc(c, c, R * px, 0, Math.PI * 2); g.clip();
    for (let i = 0, x = 0; x < w; i++, x += 7 * px) { g.fillStyle = i % 2 ? '#2a7a3a' : '#23692f'; g.fillRect(x, 0, 7 * px, h); }
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 3, 3); }
    const vig = g.createRadialGradient(c, c, R * px * 0.5, c, c, R * px); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = vig; g.fillRect(0, 0, w, h);
    g.restore();
    // 30-yard circle (two semicircles joined by straights, as on a real ground), dashed
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.22 * px; g.setLineDash([1.1 * px, 1.1 * px]);
    g.beginPath(); g.arc(c, c - 10 * px, 27.4 * px, Math.PI, 0); g.lineTo(c + 27.4 * px, c + 10 * px); g.arc(c, c + 10 * px, 27.4 * px, 0, Math.PI); g.closePath(); g.stroke();
    g.setLineDash([]);
    // the rope
    g.strokeStyle = '#e9edf5'; g.lineWidth = 0.5 * px; g.beginPath(); g.arc(c, c, (R - 3) * px, 0, Math.PI * 2); g.stroke();
    // the square and the pitch
    g.fillStyle = 'rgba(120,150,90,.35)'; g.fillRect(c - 9 * px, c - 13 * px, 18 * px, 26 * px);
    g.fillStyle = '#b79c6c'; g.fillRect(c - 1.52 * px, c - 10.06 * px, 3.05 * px, 20.12 * px);
    g.fillStyle = 'rgba(150,120,80,.5)'; g.fillRect(c - 1.52 * px, c - 8.5 * px, 3.05 * px, 1.6 * px); g.fillRect(c - 1.52 * px, c + 6.9 * px, 3.05 * px, 1.6 * px);
    g.fillStyle = '#f4f1e8';
    for (const k of [-1, 1]) { const y = c + k * 8.84 * px; g.fillRect(c - 1.83 * px, y - 0.04 * px, 3.66 * px, 0.08 * px); g.fillRect(c - 1.32 * px, c + k * 10.06 * px - 0.04 * px, 2.64 * px, 0.08 * px); }
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R + 4, 128).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: groundTex }));
  scene.add(ground);
  const wood = new THREE.MeshLambertMaterial({ color: 0xf3e7c8 });
  for (const z of [-10.06, 10.06]) for (const x of [-0.114, 0, 0.114]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.71, 8), wood); s.position.set(x, 0.355, z); scene.add(s); }

  /* ---------------- the stands: two tiers of crowd, the advertising boards, a roof ---------------- */
  let crowdTex = null, stands = [];
  const crowd = (a, b) => tex(2048, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a1028'); gr.addColorStop(1, '#141c3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let r = 8; r < h; r += 9) for (let x = 0; x < w; x += 3 + rnd() * 3) {
      const k = rnd();
      g.fillStyle = k < 0.07 ? a : k < 0.14 ? b : k < 0.17 ? 'rgba(255,224,150,.6)' : `rgba(175,190,235,${0.07 + rnd() * 0.16})`;
      g.globalAlpha = k < 0.14 ? 0.55 : 1; g.fillRect(x, r + rnd() * 2, 2.4, 3); g.globalAlpha = 1;
    }
    for (let i = 0; i < 16; i++) { const x = rnd() * w, y = 20 + rnd() * (h - 60); g.fillStyle = i % 2 ? a : b; g.globalAlpha = 0.75; g.fillRect(x, y, 26, 16); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y, 2, 40); }
    for (let r = 0; r < h; r += 36) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, r, w, 3); }
  });
  function buildStands(a, b) {
    stands.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
    if (crowdTex) crowdTex.dispose();
    crowdTex = crowd(a, b); crowdTex.wrapS = THREE.RepeatWrapping; crowdTex.repeat.set(5, 1);
    const tier = (r0, r1, y0, y1, rep) => { const t = crowdTex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 128, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, color: 0xd4daee })); m.position.y = (y0 + y1) / 2; scene.add(m); return m; };
    stands = [tier(R + 6, R + 26, 1.2, 15, 6), tier(R + 28, R + 46, 17, 33, 7)];
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(R + 28, R + 26, 2, 128, 1, true), new THREE.MeshBasicMaterial({ color: 0x0b1024, side: THREE.BackSide }));
    slab.position.y = 16; scene.add(slab); stands.push(slab);
  }
  const boardsTex = tex(2048, 64, (g, w, h) => {
    const cols = ['#c8261c', '#0f2a6b', '#f2c14e', '#0b6e4f', '#1d4fbf', '#e8e8e8'];
    for (let i = 0, x = 0; x < w; i++) { const cw = 160 + (i * 53) % 110; g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, cw, h); g.fillStyle = i % cols.length === 5 ? 'rgba(10,15,31,.7)' : 'rgba(255,255,255,.85)'; g.font = '800 30px Inter, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(['MONSTER', 'SIX!', 'CRICKET', 'PICK 5', 'LIVE', 'FOUR'][i % 6], x + 18, h / 2 + 2); x += cw + 3; }
  });
  boardsTex.wrapS = THREE.RepeatWrapping; boardsTex.repeat.set(-5, 1);   // seen from inside: flip so the words read the right way
  const boards = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.5, R + 1.5, 1.2, 128, 1, true), new THREE.MeshBasicMaterial({ map: boardsTex, side: THREE.BackSide, toneMapped: false }));
  boards.position.y = 0.6; scene.add(boards);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(R + 30, R + 47, 3, 128, 1, true), new THREE.MeshBasicMaterial({ color: 0x070b1a, side: THREE.DoubleSide }));
  roof.position.y = 35.5; scene.add(roof);
  const roofLights = new THREE.Mesh(new THREE.CylinderGeometry(R + 30.5, R + 30.5, 0.5, 128, 1, true), new THREE.MeshBasicMaterial({ map: tex(1024, 8, (g, w, h) => { g.fillStyle = '#05070f'; g.fillRect(0, 0, w, h); for (let x = 2; x < w; x += 8) { g.fillStyle = '#fff1d0'; g.fillRect(x, 1, 4, h - 2); } }), side: THREE.BackSide, toneMapped: false }));
  roofLights.position.y = 34; scene.add(roofLights);

  /* ---------------- floodlights ---------------- */
  const glowTex = tex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,248,226,1)'); gr.addColorStop(0.18, 'rgba(255,236,190,.55)'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
  const lampTex = tex(256, 128, (g, w, h) => { g.fillStyle = '#1a2140'; g.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 24 + c * 42, y = 24 + r * 40, gr = g.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#fff1cf'); gr.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr; g.fillRect(x - 19, y - 19, 38, 38); } });
  const steel = new THREE.MeshBasicMaterial({ color: 0x141a33 });
  const glares = [];
  // four round the ground, and one beside the screen to frame it
  const spots = [0.95, 2.55, 3.73, 5.33].map((a) => [Math.sin(a) * (R + 40), Math.cos(a) * (R + 40), 52]).concat([[-46, -140, 60]]);   // (none on the right: the answers sit there on desktop)
  for (const [x, z, H] of spots) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, H, 8), steel); mast.position.set(x, H / 2, z); scene.add(mast);
    const head = new THREE.Group(); head.position.set(x, H, z); head.lookAt(0, 0, 0);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: lampTex, toneMapped: false })); panel.position.z = 0.5;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(15, 8, 1), steel), panel); scene.add(head);
    const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: false }));
    glare.scale.set(46, 46, 1); glare.position.set(x * 0.985, H, z * 0.985); scene.add(glare); glares.push(glare);
  }

  // the glow the floodlights throw into the night air over the far stand
  const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6f86c8, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.28, fog: false }));
  haze.scale.set(260, 90, 1); haze.position.set(0, 46, -150); scene.add(haze);

  /* ---------------- the screen ---------------- */
  const sc = document.createElement('canvas'); sc.width = TEX_W; sc.height = TEX_H;
  const sg = sc.getContext('2d');
  const screenTex = new THREE.CanvasTexture(sc); screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, fog: false });
  const screen = new THREE.Group(); screen.position.copy(SCREEN_C);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), screenMat); face.position.z = 0.35;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(SCREEN_W + 1.6, SCREEN_H + 1.6, 0.6), new THREE.MeshBasicMaterial({ color: 0x05070f, fog: false }));
  const leg = (x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 20, 1.2), steel); m.position.set(x, -SCREEN_H / 2 - 10, -0.4); return m; };
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fb8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.32, fog: false }));
  halo.scale.set(SCREEN_W * 1.9, SCREEN_H * 2.6, 1); halo.position.z = -0.6;
  screen.add(halo, frame, face, leg(-SCREEN_W * 0.3), leg(SCREEN_W * 0.3));
  scene.add(screen);
  const camPos = SCREEN_C.clone().addScaledVector(CAM_DIR, CAM_D);
  screen.lookAt(camPos.x, SCREEN_C.y, camPos.z);

  // the LED look: a fine grid of dark gaps between the "pixels"
  const dots = (() => { const c = document.createElement('canvas'); c.width = c.height = 5; const g = c.getContext('2d'); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 4, 5, 1); g.fillRect(4, 0, 1, 5); return sg.createPattern(c, 'repeat'); })();
  const FONT = 'Inter, system-ui, -apple-system, sans-serif';
  const wrap = (text, size, maxW, weight = 800) => {
    sg.font = `${weight} ${size}px ${FONT}`;
    const words = String(text).split(/\s+/), lines = []; let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (sg.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line); return lines;
  };
  const fitText = (text, maxW, maxH, big, small, maxLines = 3, weight = 800) => {
    for (let s = big; s >= small; s -= 4) { const l = wrap(text, s, maxW, weight); if (l.length <= maxLines && l.length * s * 1.08 <= maxH) return { size: s, lines: l }; }
    return { size: small, lines: wrap(text, small, maxW, weight).slice(0, maxLines) };
  };
  const pill = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
  const hms = (s) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

  let state = null, shownAt = 0, opened = performance.now();
  function paint(g, st) {
    const W = TEX_W, H = TEX_H;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#060a18'); bg.addColorStop(1, '#0c1430'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (!st) return;
    // top bar: the two teams in their colours, the format and which question
    const top = 112;
    g.fillStyle = '#0f1838'; g.fillRect(0, 0, W, top);
    const team = (t, x, align) => { pill(g, align === 'left' ? x : x - 150, 22, 150, 68, 14, t.color); g.fillStyle = '#fff'; g.font = `900 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t.code, align === 'left' ? x + 75 : x - 75, 58); };
    team(st.a, 40, 'left'); g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `700 32px ${FONT}`; g.textAlign = 'left'; g.fillText('v', 208, 58); team(st.b, 236 + 150, 'right');
    g.textAlign = 'right'; g.fillStyle = '#ffd34d'; g.font = `800 40px ${FONT}`;
    g.fillText(st.done ? 'YOUR TEAM SHEET' : `QUESTION ${st.step + 1}/${st.total}`, W - 40, 58);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, top, W, 3);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    if (st.done) {
      // the five picks, one line each
      const rows = st.rows || [], y0 = top + 70, lh = (H - y0 - 120) / Math.max(1, rows.length);
      rows.forEach(([k, v], i) => {
        const y = y0 + i * lh + lh * 0.62;
        g.fillStyle = 'rgba(205,215,245,.75)'; g.font = `700 ${Math.min(46, lh * 0.5)}px ${FONT}`; g.fillText(k.toUpperCase(), 60, y);
        g.textAlign = 'right'; g.fillStyle = v ? '#fff' : 'rgba(255,255,255,.4)'; g.font = `900 ${Math.min(54, lh * 0.58)}px ${FONT}`; g.fillText(v || 'NOT PICKED', W - 60, y); g.textAlign = 'left';
      });
    } else {
      const { size, lines } = fitText(st.question.toUpperCase(), W - 140, H - top - 260, 112, 56, 3, 900);
      const blockH = lines.length * size * 1.08, y0 = top + (H - top - 170 - blockH) / 2 + size * 0.86;
      g.fillStyle = '#fff'; g.font = `900 ${size}px ${FONT}`; g.textAlign = 'center';
      lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * size * 1.08));
      g.textAlign = 'left';
    }
    // bottom bar: your pick, and when picks lock
    const by = H - 132;
    g.fillStyle = '#0f1838'; g.fillRect(0, by, W, H - by);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, by, W, 3);
    g.textBaseline = 'middle';
    if (!st.done) {
      if (st.pick) { pill(g, 40, by + 26, 82, 82, 41, '#2fbf71'); g.strokeStyle = '#fff'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(62, by + 68); g.lineTo(76, by + 82); g.lineTo(101, by + 52); g.stroke();
        g.fillStyle = '#fff'; g.font = `900 ${fitText(st.pick.toUpperCase(), W - 760, 70, 60, 34, 1, 900).size}px ${FONT}`; g.fillText((st.locked ? 'YOUR PICK: ' : 'PICKED: ') + st.pick.toUpperCase(), 148, by + 68); }
      else { g.fillStyle = 'rgba(220,228,250,.7)'; g.font = `700 46px ${FONT}`; g.fillText(st.locked ? 'NO PICK' : 'MAKE YOUR CALL BELOW', 40, by + 68); }
    }
    g.textAlign = 'right'; g.font = `800 46px ${FONT}`;
    if (st.locked) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('PICKS LOCKED', W - 40, by + 68); }
    else { const left = st.lockIn - (performance.now() - opened) / 1000; g.fillStyle = 'rgba(220,228,250,.7)'; const t = hms(left); g.fillText('LOCKS IN', W - 40 - 30 - g.measureText(t).width, by + 68); g.fillStyle = '#ffd34d'; g.fillText(t, W - 40, by + 68); }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  // two buffers so a new question can wipe across the old one, like a real screen changing
  const buf = [document.createElement('canvas'), document.createElement('canvas')]; buf.forEach((c) => { c.width = TEX_W; c.height = TEX_H; });
  let front = 0, wipe = 1, lastSec = -1, flash = 0;
  function compose() {
    sg.drawImage(buf[front ^ 1], 0, 0);
    if (wipe < 1) {
      const x = TEX_W * (1 - (1 - wipe) ** 3);
      sg.save(); sg.beginPath(); sg.rect(0, 0, x, TEX_H); sg.clip(); sg.drawImage(buf[front], 0, 0); sg.restore();
      const gr = sg.createLinearGradient(x - 60, 0, x + 6, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.7)'); sg.fillStyle = gr; sg.fillRect(x - 60, 0, 66, TEX_H);
    } else sg.drawImage(buf[front], 0, 0);
    sg.fillStyle = dots; sg.fillRect(0, 0, TEX_W, TEX_H);
    screenTex.needsUpdate = true;
  }
  function show(st) {
    const changed = !state || state.done !== st.done || state.step !== st.step || state.question !== st.question || state.a.code !== st.a.code;
    const picked = state && !changed && st.pick && st.pick !== state.pick;
    if (!state || state.a.code !== st.a.code) buildStands(st.a.color, st.b.color);
    state = st; shownAt = performance.now(); opened = performance.now();   // lockIn is the seconds left right now
    if (changed) { front ^= 1; wipe = reduce || !visibleOnce ? 1 : 0; }
    paint(buf[front].getContext('2d'), st);
    if (wipe >= 1) buf[front ^ 1].getContext('2d').drawImage(buf[front], 0, 0);
    if (picked && !reduce) flash = 1;
    compose(); kick();
  }

  /* ---------------- framing: the screen fills the region it is given ---------------- */
  let W = 1, H = 1, visibleOnce = false;
  function resize() {
    W = host.clientWidth || 1; H = host.clientHeight || 1;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const r = region();
    // the screen (with a little stadium round it) as large as fits the region
    const want = Math.max(40, Math.min(r.w * (r.w > 700 ? 0.8 : 0.94), r.h * 0.9 * 2, 760));
    const tanHalf = (SCREEN_H * H) / (2 * CAM_D * (want / 2));
    camera.fov = THREE.MathUtils.clamp((2 * Math.atan(tanHalf) * 180) / Math.PI, 14, 75);
    camera.position.copy(camPos); camera.lookAt(SCREEN_C);
    // shift the picture so the screen sits in the middle of the region
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    camera.updateProjectionMatrix();
    kick();
  }
  const ro = new ResizeObserver(resize); ro.observe(host);

  /* ---------------- the loop: a slow drift of the camera, twinkling flashes, the screen ---------------- */
  let raf = 0, last = 0, t = 0, visible = true;
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);
  function kick() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame_); }
  function frame_(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; t += dt;
    if (!reduce) {
      const sway = Math.sin(t * 0.18) * 0.035, bob = Math.sin(t * 0.13) * 0.012;
      camera.position.copy(SCREEN_C).addScaledVector(V(CAM_DIR.x + sway, CAM_DIR.y + bob, CAM_DIR.z).normalize(), CAM_D);
      camera.lookAt(SCREEN_C);
      glares.forEach((gl, i) => { gl.material.opacity = 0.84 + Math.sin(t * 2.1 + i * 1.7) * 0.05; });
    }
    if (wipe < 1) { wipe = Math.min(1, wipe + dt / 0.45); compose(); if (wipe >= 1) buf[front ^ 1].getContext('2d').drawImage(buf[front], 0, 0); }
    if (state && !state.locked && !state.done) { const s = Math.floor((now - opened) / 1000); if (s !== lastSec) { lastSec = s; paint(buf[front].getContext('2d'), state); if (wipe >= 1) buf[front ^ 1].getContext('2d').drawImage(buf[front], 0, 0); compose(); } }
    if (flash > 0) { flash = Math.max(0, flash - dt * 2.4); const k = 1 + flash * 0.5; screenMat.color.setRGB(k, k, k); halo.material.opacity = 0.32 + flash * 0.4; }
    renderer.render(scene, camera);
    if (!visibleOnce) { visibleOnce = true; host.classList.add('ready'); }
    if (visible && !document.hidden && (!reduce || wipe < 1 || flash > 0)) kick();
    else if (reduce && visible) setTimeout(kick, 1000);   // still keep the lock countdown ticking
  }
  resize();
  return {
    show, resize,
    setRegion(fn) { region = fn; resize(); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
