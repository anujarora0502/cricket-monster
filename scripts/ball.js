/* Home page: the batter hits the ball, the ball flies out of the scene,
   lands on the hero, then travels down the page as you scroll, pitching
   at every section marker. Respects prefers-reduced-motion. */
(() => {
  const scene = document.getElementById('sceneSvg');
  if (!scene) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;

  /* ---------- Batter pictogram (scene coordinates, facing right before the mirror) ---------- */
  const el = { legBack: $('legBack'), legFront: $('legFront'), torso: $('torso'), arm: $('arm'), batHandle: $('batHandle'), batBlade: $('batBlade'), head: $('head'), peak: $('peak'), visor: $('visor'), ball: $('sceneBall'), crack: $('crack') };
  const set = (node, attrs) => { for (const k in attrs) node.setAttribute(k, attrs[k]); };

  // Pose keyframes: hands position, bat angle (deg; 0 = right, 90 = down), front-foot stride
  const POSES = {
    stance: { hx: 140, hy: 182, a: 100, stride: 0, lean: 0 },
    backlift: { hx: 132, hy: 124, a: 236, stride: 4, lean: -2 },
    contact: { hx: 176, hy: 190, a: 60, stride: 18, lean: 6 },
    follow: { hx: 186, hy: 104, a: -160, stride: 18, lean: 2 },
  };
  const mix = (p, q, t) => ({ hx: lerp(p.hx, q.hx, t), hy: lerp(p.hy, q.hy, t), a: lerp(p.a, q.a, t), stride: lerp(p.stride, q.stride, t), lean: lerp(p.lean, q.lean, t) });

  function drawBatter(p) {
    const hip = { x: 150 + p.lean * .4, y: 186 };
    const sh = { x: 158 + p.lean, y: 125 };
    const backFoot = { x: 128, y: 268 }, backKnee = { x: 137, y: 228 };
    const frontFoot = { x: 180 + p.stride, y: 268 }, frontKnee = { x: 170 + p.stride * .6, y: 226 };
    set(el.legBack, { d: `M${hip.x} ${hip.y} L${backKnee.x} ${backKnee.y} L${backFoot.x} ${backFoot.y} l-6 0` });
    set(el.legFront, { d: `M${hip.x} ${hip.y} L${frontKnee.x} ${frontKnee.y} L${frontFoot.x} ${frontFoot.y} l8 0` });
    set(el.torso, { x1: hip.x, y1: hip.y, x2: sh.x, y2: sh.y });
    const head = { x: sh.x + 10, y: sh.y - 27 };
    set(el.head, { cx: head.x, cy: head.y });
    set(el.peak, { x1: head.x - 6, y1: head.y - 9, x2: head.x + 22, y2: head.y - 5 });
    set(el.visor, { x1: head.x + 7, y1: head.y + 1, x2: head.x + 15, y2: head.y + 2 });
    // Two-bone arm with the elbow bending down
    const dx = p.hx - sh.x, dy = p.hy - sh.y, d = Math.min(Math.hypot(dx, dy), 67.5), L = 34;
    const mx = sh.x + dx / 2, my = sh.y + dy / 2, h = Math.sqrt(Math.max(0, L * L - (d / 2) ** 2));
    let nx = -dy / (Math.hypot(dx, dy) || 1), ny = dx / (Math.hypot(dx, dy) || 1);
    if (ny < 0) { nx = -nx; ny = -ny; }
    set(el.arm, { d: `M${sh.x} ${sh.y} L${mx + nx * h} ${my + ny * h} L${p.hx} ${p.hy}` });
    const r = (p.a * Math.PI) / 180, cx = Math.cos(r), cy = Math.sin(r);
    set(el.batHandle, { x1: p.hx - cx * 4, y1: p.hy - cy * 4, x2: p.hx + cx * 16, y2: p.hy + cy * 16 });
    set(el.batBlade, { x1: p.hx + cx * 18, y1: p.hy + cy * 18, x2: p.hx + cx * 70, y2: p.hy + cy * 70 });
  }

  const quad = (p0, c, p1, t) => ({ x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x, y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y });
  const RELEASE = { x: 440, y: 120 }, BOUNCE = { x: 292, y: 264 }, CONTACT = { x: 202, y: 235 };
  function placeSceneBall(pt, r, rot) { el.ball.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${rot}) scale(${r / 7})`); }

  /* ---------- Journey overlay (page coordinates) ---------- */
  const main = document.getElementById('main');
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'journey');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><clipPath id="trailClip"><rect id="trailRect" x="-50" y="0" width="5000" height="0"/></clipPath></defs>
    <path class="trail" id="trailPath" clip-path="url(#trailClip)"/>
    <path class="flight" id="flightPath" opacity="0"/>
    <g class="ball-g" id="jBall" opacity="0"><circle r="7" fill="#d93f3f"/><path class="seam" d="M-3.2 -6.2c2.2 3.2 2.2 9.2 0 12.4M3.2 -6.2c-2.2 3.2-2.2 9.2 0 12.4"/><ellipse class="shine" cx="-2.4" cy="-3" rx="2.2" ry="1.4"/></g>`;
  document.body.appendChild(svg);
  const trailPath = $('trailPath'), trailRect = $('trailRect'), flightPath = $('flightPath'), jBall = $('jBall');

  let table = [];      // samples along the journey: {y, x, len}
  let startY = 0, endY = 0, anchor = 0;
  let ballR = 7;
  let mode = 'intro';  // intro → flight → journey
  let curY = 0, curLen = 0;
  const pips = [];

  const docPos = (node) => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left + scrollX, right: r.right + scrollX }; };

  function buildPath() {
    const vw = document.documentElement.clientWidth;
    const wrap = document.querySelector('.hero .wrap');
    const wr = wrap.getBoundingClientRect();
    const padL = parseFloat(getComputedStyle(wrap).paddingLeft);
    const contentL = wr.left + padL, contentR = wr.right - padL;
    ballR = vw >= 900 ? 9 : 7;
    const room = Math.min(contentL, vw - contentR);
    const off = room >= 64 ? 36 : room / 2;
    const xL = contentL - off, xR = contentR + off;
    const pip = docPos($('landingPip'));
    const pts = [{ x: pip.x, y: pip.y }];
    pips.length = 0;
    const sections = [...document.querySelectorAll('[data-ball-section]')];
    sections.forEach((s, i) => {
      const side = s.dataset.ballSection;
      const b = docPos(s);
      const p = s.querySelector('.eyebrow .pip');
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
    svg.setAttribute('height', document.documentElement.scrollHeight);
    svg.setAttribute('width', vw);
    // Keep the ball where it landed on screen, but never lower than 58% of the viewport
    anchor = clamp(startY, 80, innerHeight * .58);
    jBall.querySelector('circle').setAttribute('r', ballR);
    jBall.querySelector('.seam').setAttribute('transform', `scale(${ballR / 7})`);
    jBall.querySelector('.shine').setAttribute('transform', `scale(${ballR / 7})`);
  }

  function lookup(y) {
    let lo = 0, hi = table.length - 1;
    if (!table.length) return { x: 0, y, len: 0 };
    if (y <= table[0].y) return table[0];
    if (y >= table[hi].y) return table[hi];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (table[mid].y < y) lo = mid; else hi = mid; }
    const a = table[lo], b = table[hi], t = (y - a.y) / ((b.y - a.y) || 1);
    return { x: lerp(a.x, b.x, t), y, len: lerp(a.len, b.len, t) };
  }

  function placeJourneyBall(x, y, rotDeg, squash = 1) {
    jBall.setAttribute('transform', `translate(${x} ${y}) rotate(${rotDeg}) scale(${1 / squash} ${squash})`);
  }

  /* ---------- Journey loop ---------- */
  let rafId = 0;
  function journeyTick() {
    const target = clamp(scrollY + anchor, startY, endY);
    curY += (target - curY) * .16;
    if (Math.abs(target - curY) < .2) curY = target;
    const p = lookup(curY);
    curLen = p.len;
    placeJourneyBall(p.x, curY, (curLen / ballR) * 57.3);
    trailRect.setAttribute('height', Math.max(0, curY));
    for (const pip of pips) pip.node.classList.toggle('reached', curY >= pip.y - 2);
    rafId = requestAnimationFrame(journeyTick);
  }
  function startJourney() {
    mode = 'journey';
    cancelAnimationFrame(rafId);
    curY = clamp(scrollY + anchor, startY, endY);
    jBall.setAttribute('opacity', '1');
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    journeyTick();
  }

  /* ---------- Intro timeline ---------- */
  const T = { deliverStart: 250, bounce: 800, contact: 1080, backliftStart: 380, backliftEnd: 760, downStart: 900, followEnd: 1420, flight: 1150 };
  let t0 = 0, flightFrom = null, flightCtrl = null, flightTo = null, flightStart = 0;

  function introFrame(now) {
    if (mode !== 'intro' && mode !== 'flight') return;
    const t = now - t0;
    // Batter
    let pose;
    if (t < T.backliftStart) pose = POSES.stance;
    else if (t < T.backliftEnd) pose = mix(POSES.stance, POSES.backlift, easeInOut((t - T.backliftStart) / (T.backliftEnd - T.backliftStart)));
    else if (t < T.downStart) pose = POSES.backlift;
    else if (t < T.contact) pose = mix(POSES.backlift, POSES.contact, easeIn((t - T.downStart) / (T.contact - T.downStart)));
    else if (t < T.followEnd) pose = mix(POSES.contact, POSES.follow, easeOut((t - T.contact) / (T.followEnd - T.contact)));
    else pose = POSES.follow;
    drawBatter(pose);

    // Scene ball: release → bounce → bat
    if (t < T.deliverStart) placeSceneBall(RELEASE, 4, 0);
    else if (t < T.bounce) { const k = (t - T.deliverStart) / (T.bounce - T.deliverStart); placeSceneBall(quad(RELEASE, { x: 370, y: 128 }, BOUNCE, k), lerp(4, 6.5, k), -k * 400); }
    else if (t < T.contact) { const k = (t - T.bounce) / (T.contact - T.bounce); placeSceneBall(quad(BOUNCE, { x: 246, y: 240 }, CONTACT, k), lerp(6.5, 7, k), -400 - k * 300); }
    else if (mode === 'intro') {
      // Crack of the bat, then hand over to the page-level ball
      el.crack.setAttribute('transform', `translate(${CONTACT.x + 6} ${CONTACT.y})`);
      el.crack.style.transition = 'opacity .45s ease-out';
      el.crack.setAttribute('opacity', '1');
      setTimeout(() => el.crack.setAttribute('opacity', '0'), 160);
      const r = el.ball.getBoundingClientRect();
      el.ball.setAttribute('opacity', '0');
      flightFrom = { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY };
      buildPath();
      flightTo = { x: table[0].x, y: table[0].y };
      const peak = Math.min(flightFrom.y, flightTo.y) - Math.max(170, Math.abs(flightFrom.x - flightTo.x) * .45);
      flightCtrl = { x: lerp(flightFrom.x, flightTo.x, .45), y: peak };
      flightPath.style.transition = 'none';
      flightStart = now;
      jBall.setAttribute('opacity', '1');
      mode = 'flight';
    }

    if (mode === 'flight') {
      const k = clamp((now - flightStart) / T.flight, 0, 1);
      const e = k < 1 ? 1 - Math.pow(1 - k, 1.6) : 1;
      const pt = quad(flightFrom, flightCtrl, flightTo, e);
      // Trail drawn up to the ball: the first part of the curve, split at e
      const c1 = { x: lerp(flightFrom.x, flightCtrl.x, e), y: lerp(flightFrom.y, flightCtrl.y, e) };
      flightPath.setAttribute('d', `M${flightFrom.x} ${flightFrom.y} Q${c1.x} ${c1.y} ${pt.x} ${pt.y}`);
      flightPath.setAttribute('opacity', '1');
      const scale = lerp(.7, 1, e) * (1 + Math.sin(Math.PI * e) * .5);
      placeJourneyBall(pt.x, pt.y, e * 900, 1);
      jBall.querySelector('circle').setAttribute('r', ballR * scale);
      if (k >= 1) {
        jBall.querySelector('circle').setAttribute('r', ballR);
        landBounce(pt);
        flightPath.style.transition = 'opacity 1.2s ease .4s';
        flightPath.setAttribute('opacity', '0');
        return;
      }
    }
    requestAnimationFrame(introFrame);
  }

  function landBounce(pt) {
    const start = performance.now();
    const pip = $('heroEyebrow');
    pip.classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    const step = (now) => {
      const k = clamp((now - start) / 420, 0, 1);
      const sq = 1 - Math.sin(k * Math.PI) * .22 * (1 - k);
      const hop = Math.sin(k * Math.PI) * 10 * (1 - k * .6);
      placeJourneyBall(pt.x, pt.y - hop, 900 + k * 90, sq);
      if (k < 1) requestAnimationFrame(step); else startJourney();
    };
    requestAnimationFrame(step);
  }

  function skipIntro() {
    drawBatter(POSES.follow);
    el.ball.setAttribute('opacity', '0');
    buildPath();
    startJourney();
  }

  /* ---------- Boot ---------- */
  drawBatter(POSES.stance);
  placeSceneBall(RELEASE, 4, 0);

  const ready = document.fonts?.ready || Promise.resolve();
  if (reduce) {
    // Still frame: the batter mid-shot, ball resting on the hero marker; no scroll-linked motion.
    drawBatter(POSES.follow);
    el.ball.setAttribute('opacity', '0');
    ready.then(() => { buildPath(); placeJourneyBall(table[0].x, table[0].y, 0); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); });
    return;
  }

  ready.then(() => {
    buildPath();
    // If the visitor arrives scrolled down (back navigation), skip straight to the journey.
    if (scrollY > 120) { skipIntro(); return; }
    t0 = performance.now();
    requestAnimationFrame(introFrame);
  });

  // Scrolling during the intro jumps straight to the journey
  addEventListener('scroll', () => { if (mode === 'intro' && scrollY > 60) { mode = 'skipped'; skipIntro(); } }, { passive: true });

  // Tap the batter to replay the shot (only while near the top)
  $('heroScene').addEventListener('click', () => {
    if (scrollY > 40 || mode === 'intro' || mode === 'flight') return;
    cancelAnimationFrame(rafId);
    trailRect.setAttribute('height', 0);
    jBall.setAttribute('opacity', '0');
    $('landingPip').style.visibility = '';
    $('heroEyebrow').classList.remove('reached');
    el.ball.setAttribute('opacity', '1');
    mode = 'intro';
    t0 = performance.now();
    requestAnimationFrame(introFrame);
  });

  // Rebuild the path when the layout changes (fonts, posts loading, rotation)
  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { if (mode === 'journey') { buildPath(); } }, 120); };
  addEventListener('resize', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
})();
