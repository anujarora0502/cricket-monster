/* Home hero: a pitch on the page. The batter waits in his stance, steps down the
   track, and lofts the ball straight back over your head for six. The ball then
   drops onto the page and travels down every section as you scroll.
   Respects prefers-reduced-motion. */
(() => {
  const host = document.getElementById('heroScene');
  if (!host) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  // The one ball, drawn at radius 10 (same design as /assets/ball.svg)
  const BALL = (gid) => `<circle r="10" fill="url(#${gid})"/><path d="M-9.8 .4Q0 5 9.8 .4" fill="none" stroke="#7a120e" stroke-width=".55"/><path d="M-9.67 -.87Q0 3.67 9.67 -.87M-9.6 1.67Q0 6.2 9.6 1.67" fill="none" stroke="#f7ecd4" stroke-width=".58" stroke-linecap="round" stroke-dasharray=".53 .8"/><ellipse cx="-3.3" cy="-4.7" rx="2.8" ry="1.7" fill="#fff" opacity=".34" transform="rotate(-24 -3.3 -4.7)"/><circle r="9.86" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".27"/>`;
  const BALL_GRAD = (id) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#ff8a78"/><stop offset=".42" stop-color="#dc3b30"/><stop offset=".8" stop-color="#9e1c16"/><stop offset="1" stop-color="#5c0b08"/></radialGradient>`;

  /* ---------- Scene: just the pitch ---------- */
  host.insertAdjacentHTML('afterbegin', `<svg id="sceneSvg" viewBox="96 20 208 228" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      ${BALL_GRAD('gBallS')}
      <linearGradient id="gPitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="pitch-far"/><stop offset="1" class="pitch-near"/></linearGradient>
      <linearGradient id="gFade" gradientUnits="userSpaceOnUse" x1="0" y1="30" x2="0" y2="262"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".14" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="mFade" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300"><rect width="400" height="300" fill="url(#gFade)"/></mask>
      <linearGradient id="gPad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9d4c3"/><stop offset=".45" stop-color="#fdfcf6"/><stop offset="1" stop-color="#cfc8b4"/></linearGradient>
      <linearGradient id="gJersey" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#16306f"/><stop offset=".6" stop-color="#2a56b8"/><stop offset="1" stop-color="#1a3a86"/></linearGradient>
      <linearGradient id="gHelmet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3159b4"/><stop offset="1" stop-color="#12275c"/></linearGradient>
      <linearGradient id="gWillow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d4b075"/><stop offset=".5" stop-color="#f3dfb1"/><stop offset="1" stop-color="#c39758"/></linearGradient>
      <filter id="fShadow" x="-50%" y="-200%" width="200%" height="500%"><feGaussianBlur stdDeviation="2.2"/></filter>
    </defs>
    <g mask="url(#mFade)">
      <path class="pitch" d="M168 30 L232 30 L310 340 L90 340 Z" fill="url(#gPitch)"/>
      <ellipse class="wear" cx="198" cy="140" rx="24" ry="5"/>
      <ellipse class="wear" cx="200" cy="250" rx="30" ry="9" opacity=".5"/>
      <g class="crease"><path d="M148 116 H252"/><path d="M138 140 H262"/><path d="M160 116 L152 140 M240 116 L248 140"/></g>
    </g>
    <g class="stumps"><rect x="207" y="80" width="3" height="36" rx="1.2"/><rect x="212.5" y="80" width="3" height="36" rx="1.2"/><rect x="218" y="80" width="3" height="36" rx="1.2"/><rect class="bail" x="206.5" y="78" width="7.5" height="2" rx="1"/><rect class="bail" x="214" y="78" width="7.5" height="2" rx="1"/></g>
    <ellipse id="bShadow" class="shadow" rx="22" ry="3.6" filter="url(#fShadow)"/>
    <g id="batter">
      <g id="legB"></g><path id="armB" class="arm"/><path id="torso" fill="url(#gJersey)"/><path id="sash" fill="#f2b632"/>
      <g id="head"></g><g id="legF"></g>
      <g id="bat"><g transform="translate(0 -3)">
        <rect x="-1.3" y="0" width="2.6" height="15" rx="1.1" fill="#8f1d22"/>
        <path d="M-1.4 14 Q-3.6 15.5 -3.6 18 L-3.6 52 Q-3.6 56 0 56.4 Q3.6 56 3.6 52 L3.6 18 Q3.6 15.5 1.4 14 Z" fill="url(#gWillow)"/>
        <path d="M2.2 18 V53" stroke="#9c7440" stroke-width="1" opacity=".5"/>
        <rect x="-3.6" y="19" width="7.2" height="5" fill="#13265a"/>
        <circle id="sweet" cx="0" cy="44" r=".2" fill="none"/>
      </g></g>
      <path id="armF" class="arm"/>
      <circle id="gloveB" class="glove" r="3.4"/><circle id="gloveT" class="glove" r="3.4"/>
    </g>
    <g id="sBall" opacity="0">${BALL('gBallS')}</g>
    <g id="crack" opacity="0" stroke="#e0a800" stroke-width="1.6" stroke-linecap="round"><path d="M0 -7 V-12 M6 -5 L10 -9 M7 1 H12 M-6 -5 L-10 -9 M-7 1 H-12"/></g>
  </svg>`);
  const svg = $('sceneSvg');
  const el = { batter: $('batter'), legB: $('legB'), legF: $('legF'), armB: $('armB'), armF: $('armF'), torso: $('torso'), sash: $('sash'), head: $('head'), bat: $('bat'), gT: $('gloveT'), gB: $('gloveB'), shadow: $('bShadow'), ball: $('sBall'), crack: $('crack') };
  const set = (n, a) => { for (const k in a) n.setAttribute(k, a[k]); };

  /* ---------- Batter rig (local units, ~108 tall, y down, faces screen-right, head turned to you) ---------- */
  const THIGH = 25, SHIN = 25, UPPER = 16, FORE = 15.5;
  function ik(a, b, l1, l2, side) {
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, d = Math.min(dist, l1 + l2 - .01);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const ux = dx / dist, uy = dy / dist;
    let nx = -uy, ny = ux;
    if (nx * side < 0) { nx = -nx; ny = -ny; }
    const end = { x: a.x + ux * d, y: a.y + uy * d };
    return { mid: { x: a.x + ux * x + nx * h, y: a.y + uy * x + ny * h }, end };
  }
  function leg(hip, ankle, shade) {
    const { mid: knee, end } = ik(hip, ankle, THIGH, SHIN, 1);
    const ax = end.x, ay = end.y;
    const ang = Math.atan2(ay - knee.y, ax - knee.x) * 57.3;
    return `<path d="M${hip.x} ${hip.y} L${knee.x} ${knee.y}" stroke="#a9a28f" stroke-width="9.8" stroke-linecap="round"/><path d="M${hip.x} ${hip.y} L${knee.x} ${knee.y}" stroke="${shade ? '#dcd7ca' : '#f6f4ec'}" stroke-width="8.4" stroke-linecap="round"/>
      <g transform="translate(${knee.x} ${knee.y}) rotate(${ang - 90})"><rect x="-4.4" y="-3" width="8.8" height="${Math.hypot(ax - knee.x, ay - knee.y) + 1}" rx="3.4" fill="url(#gPad)" stroke="#aaa38f" stroke-width=".7"/><path d="M-1.6 0 V${Math.hypot(ax - knee.x, ay - knee.y) - 2} M1.6 0 V${Math.hypot(ax - knee.x, ay - knee.y) - 2}" stroke="#d6d0bd" stroke-width=".7"/><path d="M-4.4 7 h8.8 M-4.4 15 h8.8" stroke="#1d3f8f" stroke-width="1.1"/><ellipse cx="0" cy="-2" rx="5" ry="3.6" fill="url(#gPad)" stroke="#aaa38f" stroke-width=".7"/></g>
      <path d="M${ax - 3} ${ay + 1.4} q0 -4.2 4.4 -4.2 h2.6 q3.2 0 3.2 3 v1.2 z" fill="#f7f6f1" stroke="#9f9884" stroke-width=".6"/><path d="M${ax - 3} ${ay + 1.6} h10.2" stroke="#2b2b2b" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  function headSvg(c, turn) {
    return `<rect x="${c.x - 2.6}" y="${c.y + 4}" width="5.2" height="5" rx="1.6" fill="#9c6b48"/>
      <ellipse cx="${c.x + 1.4 * turn}" cy="${c.y + 2.2}" rx="4.6" ry="5.2" fill="#b47d57"/>
      <path d="M${c.x - 7.8} ${c.y + 1} Q${c.x - 8.4} ${c.y - 8.6} ${c.x} ${c.y - 9} Q${c.x + 8.4} ${c.y - 8.6} ${c.x + 7.8} ${c.y + 1} Q${c.x + 4} ${c.y - 2.2} ${c.x} ${c.y - 2.2} Q${c.x - 4} ${c.y - 2.2} ${c.x - 7.8} ${c.y + 1} Z" fill="url(#gHelmet)"/>
      <path d="M${c.x - 8.6} ${c.y - 1} Q${c.x} ${c.y - 4.6} ${c.x + 8.6} ${c.y - 1}" stroke="#0c1a3e" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <g stroke="#c9cdd3" stroke-width=".75" fill="none" stroke-linecap="round"><path d="M${c.x - 5} ${c.y + 1.6} Q${c.x} ${c.y + 3.4} ${c.x + 5} ${c.y + 1.6}"/><path d="M${c.x - 4.4} ${c.y + 4.4} Q${c.x} ${c.y + 6} ${c.x + 4.4} ${c.y + 4.4}"/><path d="M${c.x + .4 * turn} ${c.y - .5} V${c.y + 7}"/></g>
      <path d="M${c.x - 5} ${c.y - 6.6} Q${c.x} ${c.y - 8.6} ${c.x + 5} ${c.y - 6.6}" stroke="#fff" stroke-opacity=".28" stroke-width="1.2" fill="none" stroke-linecap="round"/>`;
  }
  function arm(sh, hand, side) {
    const { mid } = ik(sh, hand, UPPER, FORE, side);
    return `M${sh.x} ${sh.y} L${mid.x} ${mid.y} L${hand.x} ${hand.y}`;
  }

  // Upper-body keyframes (local units)
  const UP = {
    stance: { sx: 1, sy: -80, open: .1, hx: 6, hy: -48, a: 100, f: 1 },
    backlift: { sx: 0, sy: -81, open: .25, hx: -7, hy: -85, a: 248, f: .92 },
    contact: { sx: 3, sy: -77, open: .5, hx: 8, hy: -44, a: 92, f: 1 },
    through: { sx: 4, sy: -79, open: .85, hx: 13, hy: -66, a: 22, f: .45 },
    follow: { sx: 3, sy: -82, open: 1, hx: 16, hy: -94, a: -64, f: .92 },
  };
  const mixUp = (p, q, t) => { const o = {}; for (const k in p) o[k] = lerp(p[k], q[k], t); return o; };

  // World (scene) positions for the body and feet as he dances down the track
  const W = {
    G0: { x: 196, y: 141, s: .95 }, G1: { x: 197, y: 150, s: .99 }, G2: { x: 198, y: 158, s: 1.03 }, G3: { x: 199, y: 167, s: 1.07 },
    B0: { x: 188, y: 140 }, B2: { x: 192, y: 158 },
    F0: { x: 205, y: 141 }, F1: { x: 207, y: 151 }, F3: { x: 211, y: 170 },
  };
  const T = { tap1: 120, tap2: 330, release: 420, s1: 560, s2: 740, s3: 900, plant: 1060, bl0: 640, bl1: 1010, contact: 1190, through: 1300, follow: 1580 };

  function pose(t) {
    // Body position
    let G, Bw, Fw, liftB = 0, liftF = 0;
    const k1 = seg(t, T.s1, T.s2), k2 = seg(t, T.s2, T.s3), k3 = seg(t, T.s3, T.plant);
    const mixP = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: lerp(a.s ?? 0, b.s ?? 0, k) });
    if (t < T.s1) { G = W.G0; Bw = W.B0; Fw = W.F0; }
    else if (t < T.s2) { G = mixP(W.G0, W.G1, easeInOut(k1)); Bw = W.B0; Fw = mixP(W.F0, W.F1, easeInOut(k1)); liftF = Math.sin(Math.PI * k1) * 5; }
    else if (t < T.s3) { G = mixP(W.G1, W.G2, easeInOut(k2)); Bw = mixP(W.B0, W.B2, easeInOut(k2)); Fw = W.F1; liftB = Math.sin(Math.PI * k2) * 5; }
    else if (t < T.plant) { G = mixP(W.G2, W.G3, easeInOut(k3)); Bw = W.B2; Fw = mixP(W.F1, W.F3, easeInOut(k3)); liftF = Math.sin(Math.PI * k3) * 6; }
    else { G = W.G3; Bw = W.B2; Fw = W.F3; }
    const s = G.s;
    const toL = (p, lift) => ({ x: (p.x - G.x) / s, y: (p.y - G.y) / s - lift / s });
    // Upper body
    let u;
    if (t < T.bl0) {
      u = { ...UP.stance };
      const tap = Math.max(0, Math.sin(clamp((t - T.tap1) / 160, 0, 1) * Math.PI), Math.sin(clamp((t - T.tap2) / 160, 0, 1) * Math.PI));
      u.a -= tap * 6; u.hy -= tap * 1.5;
    } else if (t < T.bl1) u = mixUp(UP.stance, UP.backlift, easeInOut(seg(t, T.bl0, T.bl1)));
    else if (t < T.plant) u = UP.backlift;
    else if (t < T.contact) u = mixUp(UP.backlift, UP.contact, easeIn(seg(t, T.plant, T.contact)));
    else if (t < T.through) u = mixUp(UP.contact, UP.through, easeOut(seg(t, T.contact, T.through)));
    else u = mixUp(UP.through, UP.follow, easeOut(seg(t, T.through, T.follow)));
    const bob = (t > T.s1 && t < T.plant) ? -Math.abs(Math.sin((t - T.s1) / 170 * Math.PI)) * 1.4 : 0;
    const crouch = t >= T.plant && t < T.follow ? 2 * Math.sin(seg(t, T.plant, T.follow) * Math.PI) : 0;
    return { G, B: toL(Bw, liftB), F: toL(Fw, liftF), u, hip: { x: 1 + u.open, y: -48 + bob + crouch }, bob };
  }

  function draw(p) {
    const { G, B, F, u, hip } = p;
    set(el.batter, { transform: `translate(${G.x} ${G.y}) scale(${G.s})` });
    set(el.shadow, { cx: G.x + 2 * G.s, cy: G.y + 1, rx: 20 * G.s, ry: 3.4 * G.s });
    const hipB = { x: hip.x - 3.5 - 1.5 * u.open, y: hip.y }, hipF = { x: hip.x + 3.5 + 1.5 * u.open, y: hip.y };
    el.legB.innerHTML = leg(hipB, B, true);
    el.legF.innerHTML = leg(hipF, F, false);
    const sh = { x: u.sx + u.open, y: u.sy + hip.y + 48 };
    const hw = 5 + 8 * u.open, shL = { x: sh.x - hw, y: sh.y + 2 }, shR = { x: sh.x + hw, y: sh.y + 2 };
    const hl = { x: hip.x - 6 - 2 * u.open, y: hip.y + 1 }, hr = { x: hip.x + 6 + 2 * u.open, y: hip.y + 1 };
    set(el.torso, { d: `M${hl.x} ${hl.y} L${shL.x - 1} ${shL.y + 4} Q${shL.x - 1} ${shL.y - 2} ${shL.x + 3} ${shL.y - 2} L${shR.x - 3} ${shR.y - 2} Q${shR.x + 1} ${shR.y - 2} ${shR.x + 1} ${shR.y + 4} L${hr.x} ${hr.y} Q${hip.x} ${hip.y + 3} ${hl.x} ${hl.y} Z` });
    set(el.sash, { d: `M${hl.x + .5} ${lerp(hl.y, shL.y, .55)} L${shR.x} ${lerp(hr.y, shR.y, .75)} L${shR.x + .4} ${lerp(hr.y, shR.y, .75) + 3} L${hl.x + .8} ${lerp(hl.y, shL.y, .55) + 3} Z` });
    el.head.innerHTML = headSvg({ x: sh.x + 1.2, y: sh.y - 10.5 }, 1);
    const r = (u.a * Math.PI) / 180, ux = Math.cos(r), uy = Math.sin(r);
    const T1 = { x: u.hx + u.open, y: u.hy + hip.y + 48 }, T2 = { x: T1.x + ux * 6 * u.f, y: T1.y + uy * 6 * u.f };
    set(el.bat, { transform: `translate(${T1.x} ${T1.y}) rotate(${u.a - 90}) scale(1 ${u.f})` });
    set(el.armB, { d: arm(shL, T2, -1) });
    set(el.armF, { d: arm(shR, T1, 1) });
    set(el.gT, { cx: T1.x, cy: T1.y }); set(el.gB, { cx: T2.x, cy: T2.y });
  }

  /* ---------- Journey overlay (page coordinates) ---------- */
  const main = $('main');
  const jsvg = document.createElementNS(NS, 'svg');
  jsvg.setAttribute('class', 'journey');
  jsvg.setAttribute('aria-hidden', 'true');
  jsvg.innerHTML = `<defs><clipPath id="trailClip"><rect id="trailRect" x="-50" y="0" width="5000" height="0"/></clipPath>${BALL_GRAD('gBallJ')}</defs>
    <path class="trail" id="trailPath" clip-path="url(#trailClip)"/><g id="ghosts"></g>
    <g class="ball-g" id="jBall" opacity="0">${BALL('gBallJ')}</g>`;
  document.body.appendChild(jsvg);
  const trailPath = $('trailPath'), trailRect = $('trailRect'), jBall = $('jBall'), ghosts = $('ghosts');

  let table = [], startY = 0, endY = 0, anchor = 0, ballR = 7, mode = 'intro', curY = 0, rafId = 0;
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
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], dy = b.y - a.y;
      d += a.x === b.x ? ` L${b.x} ${b.y}` : ` C${a.x} ${a.y + dy * .55} ${b.x} ${b.y - dy * .55} ${b.x} ${b.y}`;
    }
    trailPath.setAttribute('d', d);
    const total = trailPath.getTotalLength();
    table = [];
    for (let l = 0; l <= total; l += 3) { const pt = trailPath.getPointAtLength(l); table.push({ x: pt.x, y: pt.y, len: l }); }
    const last = trailPath.getPointAtLength(total); table.push({ x: last.x, y: last.y, len: total });
    startY = pts[0].y; endY = pts[pts.length - 1].y;
    jsvg.setAttribute('height', document.documentElement.scrollHeight);
    jsvg.setAttribute('width', vw);
    anchor = clamp(startY, 80, innerHeight * .58);
  }
  function lookup(y) {
    if (!table.length) return { x: 0, len: 0 };
    let lo = 0, hi = table.length - 1;
    if (y <= table[0].y) return table[0];
    if (y >= table[hi].y) return table[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m].y < y) lo = m; else hi = m; }
    const a = table[lo], b = table[hi], t = (y - a.y) / ((b.y - a.y) || 1);
    return { x: lerp(a.x, b.x, t), len: lerp(a.len, b.len, t) };
  }
  const placeJ = (x, y, rot, r, sq = 1) => jBall.setAttribute('transform', `translate(${x} ${y}) rotate(${rot}) scale(${(r / 10) / sq} ${(r / 10) * sq})`);

  function journeyTick() {
    const target = clamp(scrollY + anchor, startY, endY);
    curY += (target - curY) * .16;
    if (Math.abs(target - curY) < .2) curY = target;
    const p = lookup(curY);
    placeJ(p.x, curY, (p.len / ballR) * 57.3, ballR);
    trailRect.setAttribute('height', Math.max(0, curY));
    for (const pip of pips) pip.node.classList.toggle('reached', curY >= pip.y - 2);
    rafId = requestAnimationFrame(journeyTick);
  }
  function startJourney() {
    mode = 'journey';
    jsvg.classList.remove('flying');
    cancelAnimationFrame(rafId);
    ghosts.innerHTML = '';
    curY = clamp(scrollY + anchor, startY, endY);
    jBall.setAttribute('opacity', '1');
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    journeyTick();
  }

  /* ---------- Intro ---------- */
  const RELEASE = { x: 202, y: 372 };
  const quad = (p0, c, p1, t) => ({ x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x, y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y });
  const sweetScene = () => { const m = $('sweet').getCTM(), pt = svg.createSVGPoint(); pt.x = 0; pt.y = 44; const q = pt.matrixTransform(m); return { x: q.x, y: q.y }; };
  const toPage = (x, y) => { const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const m = svg.getScreenCTM(); const q = pt.matrixTransform(m); return { x: q.x + scrollX, y: q.y + scrollY, s: m.a }; };
  const APEX = 640, FALL = 680;
  let t0 = 0, from = null, apex = null, landing = null, sixed = false;

  function frame(now) {
    if (mode !== 'intro' && mode !== 'flight') return;
    const t = now - t0;
    draw(pose(t));
    // Flighted delivery from you: loops up, dips onto the bat (taken on the full)
    if (t < T.release) el.ball.setAttribute('opacity', '0');
    else if (t < T.contact) {
      const k = seg(t, T.release, T.contact), tgt = sweetScene();
      const pt = quad(RELEASE, { x: 204, y: 70 }, tgt, k);
      el.ball.setAttribute('opacity', '1');
      el.ball.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${k * 900}) scale(${lerp(1.1, .3, easeOut(k))})`);
    } else if (mode === 'intro') {
      const c = sweetScene();
      el.crack.setAttribute('transform', `translate(${c.x} ${c.y})`);
      el.crack.style.transition = 'opacity .45s ease-out';
      el.crack.setAttribute('opacity', '1');
      setTimeout(() => el.crack.setAttribute('opacity', '0'), 120);
      el.ball.setAttribute('opacity', '0');
      const pc = toPage(c.x, c.y);
      from = { x: pc.x, y: pc.y, r: 3 * pc.s };
      const hr = host.getBoundingClientRect();
      apex = { x: hr.left + hr.width * .56 + scrollX, y: Math.max(scrollY + 8, hr.top + scrollY - 30), r: Math.min(46, hr.width * .12) };
      buildPath();
      landing = { x: table[0].x, y: table[0].y };
      jsvg.classList.add('flying');
      jBall.setAttribute('opacity', '1');
      mode = 'flight';
    }
    if (mode === 'flight') {
      const ft = t - T.contact;
      if (ft < APEX) {
        // Rising straight back over the bowler, coming at you
        const k = ft / APEX, e = easeOut(k);
        const pt = quad(from, { x: lerp(from.x, apex.x, .3), y: apex.y - 10 }, apex, e);
        placeJ(pt.x, pt.y, k * 900, from.r * Math.pow(apex.r / from.r, easeIn(k)));
        ghosts.innerHTML = k > .15 ? [.86, .72, .58].map((g, i) => { const kk = k * g, p2 = quad(from, { x: lerp(from.x, apex.x, .3), y: apex.y - 10 }, apex, easeOut(kk)); return `<circle cx="${p2.x}" cy="${p2.y}" r="${from.r * Math.pow(apex.r / from.r, easeIn(kk))}" fill="#d4302a" opacity="${.16 - i * .045}"/>`; }).join('') : '';
        if (k > .45 && !sixed) { sixed = true; host.classList.add('six'); }
      } else {
        ghosts.innerHTML = '';
        const k = clamp((ft - APEX) / FALL, 0, 1), e = easeIn(k);
        const pt = quad(apex, { x: lerp(apex.x, landing.x, .75), y: apex.y }, landing, e);
        placeJ(pt.x, pt.y, 900 + e * 500, lerp(apex.r, ballR, e));
        if (k >= 1) { land(landing); return; }
      }
    }
    requestAnimationFrame(frame);
  }
  function land(pt) {
    const start = performance.now();
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    const step = (now) => {
      const k = clamp((now - start) / 440, 0, 1);
      const sq = 1 - Math.sin(k * Math.PI) * .22 * (1 - k), hop = Math.sin(k * Math.PI) * 14 * (1 - k * .6);
      placeJ(pt.x, pt.y - hop, 1400 + k * 90, ballR, sq);
      if (k < 1) requestAnimationFrame(step); else startJourney();
    };
    requestAnimationFrame(step);
  }

  const finalFrame = () => { draw(pose(T.follow + 100)); el.ball.setAttribute('opacity', '0'); };
  const skip = () => { finalFrame(); host.classList.add('done'); buildPath(); startJourney(); };

  draw(pose(0));
  const ready = document.fonts?.ready || Promise.resolve();
  if (reduce) {
    finalFrame();
    ready.then(() => { buildPath(); placeJ(table[0].x, table[0].y, 0, ballR); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); });
    return;
  }
  ready.then(() => {
    buildPath();
    if (scrollY > 120) { skip(); return; }
    setTimeout(() => { t0 = performance.now(); requestAnimationFrame(frame); }, 350);
  });
  addEventListener('scroll', () => { if (mode === 'intro' && scrollY > 60) { mode = 'skipped'; skip(); } }, { passive: true });

  const replay = () => {
    if (scrollY > 40 || mode === 'intro' || mode === 'flight') return;
    cancelAnimationFrame(rafId);
    trailRect.setAttribute('height', 0);
    jBall.setAttribute('opacity', '0');
    $('landingPip').style.visibility = '';
    $('heroEyebrow').classList.remove('reached');
    host.classList.remove('six', 'done');
    void host.offsetWidth;
    sixed = false;
    mode = 'intro';
    t0 = performance.now();
    requestAnimationFrame(frame);
  };
  host.addEventListener('click', replay);

  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { if (mode === 'journey') buildPath(); }, 120); };
  addEventListener('resize', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
})();
