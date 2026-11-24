/* Home hero: a floodlit night match seen from the bowler's end.
   You bowl, the batter drives it straight back at you, the ball rushes at the
   screen (SIX!), then drops into the page and travels down every section as you scroll.
   Respects prefers-reduced-motion. */
(() => {
  const host = document.getElementById('stadium');
  if (!host) return;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const rand = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

  /* ---------- Crowd ---------- */
  const CROWD = ['#f4f1e6', '#ffd34d', '#3f7bd8', '#e0453c', '#f08a2b', '#9fd3ff', '#c8102e', '#e0a800'];
  let crowd = '';
  for (let i = 0; i < 1100; i++) {
    const y = 104 + Math.pow(rand(), .8) * 140;
    const x = rand() * 800;
    const r = .7 + rand() * (y > 200 ? 1.9 : 1.2);
    crowd += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="${CROWD[(rand() * CROWD.length) | 0]}" opacity="${(.18 + rand() * .5).toFixed(2)}"/>`;
  }
  let flashes = '';
  for (let i = 0; i < 70; i++) {
    flashes += `<circle class="flash" cx="${(rand() * 800).toFixed(1)}" cy="${(110 + rand() * 130).toFixed(1)}" r="${(1.2 + rand() * 1.6).toFixed(2)}" style="animation-delay:${(rand() * 6).toFixed(2)}s"/>`;
  }

  /* ---------- Outfield stripes (perspective wedges from the vanishing point) ---------- */
  let stripes = '';
  for (let i = -12; i < 12; i++) {
    if (i % 2) continue;
    const x0 = 400 + i * 90, x1 = 400 + (i + 1) * 90;
    stripes += `<path d="M${400 + (x0 - 400) * .09} 270 L${400 + (x1 - 400) * .09} 270 L${x1} 700 L${x0} 700 Z"/>`;
  }

  const LED = 'CRICKET MONSTER  •  DAILY QUIZ · 90 SECONDS  •  PREDICT EVERY MATCH  •  FOUR  •  SIX  •  ';

  /* ---------- Batter (local units: feet at y = 0, about 420 tall) ---------- */
  const pad = (x) => `<g>
      <rect x="${x}" y="-168" width="60" height="156" rx="22" fill="url(#gPad)"/>
      <path d="M${x + 15} -150 V-26 M${x + 30} -154 V-22 M${x + 45} -150 V-26" stroke="#d9d4c4" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="${x + 30}" cy="-150" rx="31" ry="18" fill="url(#gPad)" stroke="#d6d0bd" stroke-width="2"/>
      <path d="M${x + 2} -110 h56 M${x + 2} -60 h56" stroke="#1d3f8f" stroke-width="5"/>
    </g>`;
  const BATTER = `
    <g id="batter" transform="translate(372 432) scale(.7)">
      <ellipse cx="0" cy="4" rx="135" ry="18" fill="#000" opacity=".45" filter="url(#fBlur)"/>
      <!-- shoes -->
      <path d="M-92 -2 q0 -22 24 -24 h24 q16 0 16 14 v12 z" fill="#f6f5f0"/><path d="M-92 -2 h64" stroke="#2a2a2a" stroke-width="5" stroke-linecap="round"/>
      <path d="M92 -2 q0 -22 -24 -24 h-24 q-16 0 -16 14 v12 z" fill="#f6f5f0"/><path d="M92 -2 h-64" stroke="#2a2a2a" stroke-width="5" stroke-linecap="round"/>
      <!-- thighs -->
      <path d="M-64 -258 L-4 -258 L-16 -152 L-80 -152 Z" fill="url(#gTrouser)"/>
      <path d="M64 -258 L4 -258 L16 -152 L80 -152 Z" fill="url(#gTrouserR)"/>
      ${pad(-90)}${pad(30)}
      <!-- torso -->
      <path d="M-64 -252 L-74 -340 Q-76 -370 -46 -376 L46 -376 Q76 -370 74 -340 L64 -252 Q0 -240 -64 -252 Z" fill="url(#gJersey)"/>
      <path d="M-70 -300 L70 -330 L72 -312 L-68 -282 Z" fill="#f2b632" opacity=".95"/>
      <path d="M-22 -376 L0 -350 L22 -376" fill="none" stroke="#f2b632" stroke-width="5" stroke-linejoin="round"/>
      <g transform="translate(-34 -334)"><circle r="9" fill="#d93f3f"/><path d="M-4 -8c3 4 3 12 0 16M4 -8c-3 4-3 12 0 16" stroke="#fff" stroke-width="1.4" fill="none" stroke-dasharray="2 1.6"/></g>
      <path d="M60 -258 L70 -342 Q74 -366 50 -374" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="6" stroke-linecap="round"/>
      <!-- head -->
      <rect x="-14" y="-392" width="28" height="22" rx="6" fill="#9c6b48"/>
      <path d="M-34 -396 Q0 -380 34 -396 L30 -378 Q0 -366 -30 -378 Z" fill="#14295e"/>
      <ellipse cx="0" cy="-418" rx="27" ry="31" fill="#b47d57"/>
      <ellipse cx="0" cy="-430" rx="27" ry="12" fill="#000" opacity=".35"/>
      <path d="M-44 -432 Q-46 -478 0 -482 Q46 -478 44 -432 Q22 -444 0 -444 Q-22 -444 -44 -432 Z" fill="url(#gHelmet)"/>
      <path d="M-48 -434 Q0 -452 48 -434 Q50 -424 46 -422 Q0 -438 -46 -422 Q-50 -424 -48 -434 Z" fill="#0c1a3e"/>
      <g stroke="#c9cdd3" stroke-width="3" fill="none" stroke-linecap="round">
        <path d="M-30 -416 Q0 -406 30 -416"/><path d="M-28 -402 Q0 -392 28 -402"/><path d="M-22 -389 Q0 -381 22 -389"/><path d="M0 -424 V-382"/>
      </g>
      <path d="M-30 -462 Q0 -474 30 -462" stroke="#fff" stroke-opacity=".22" stroke-width="5" fill="none" stroke-linecap="round"/>
      <!-- bat, arms and gloves are positioned every frame -->
      <path id="armBackUnder" class="arm-under"/><path id="armBack" class="arm"/>
      <g id="bat">
        <g transform="translate(0 -12)">
          <rect x="-6" y="0" width="12" height="66" rx="5" fill="#8f1d22"/>
          <path d="M-6 8 l12 -6 M-6 20 l12 -6 M-6 32 l12 -6 M-6 44 l12 -6 M-6 56 l12 -6" stroke="#5e1014" stroke-width="2"/>
          <path d="M-8 64 Q-20 70 -20 84 L-20 218 Q-20 232 0 234 Q20 232 20 218 L20 84 Q20 70 8 64 Z" fill="url(#gWillow)"/>
          <path d="M12 84 L12 222" stroke="#9c7440" stroke-width="5" opacity=".55"/>
          <rect x="-20" y="92" width="40" height="30" fill="#111a3a"/>
          <text x="0" y="112" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="14" fill="#f2b632">CM</text>
          <path d="M-14 140 V210 M-6 136 V214 M4 138 V212" stroke="#c49a62" stroke-width="1" opacity=".5"/>
          <circle id="sweetSpot" cx="0" cy="186" r=".5" fill="none"/>
        </g>
      </g>
      <path id="armFrontUnder" class="arm-under"/><path id="armFront" class="arm"/>
      <g id="gloveB" class="glove"><rect x="-17" y="-17" width="34" height="34" rx="11"/><path d="M-10 -9 h20 M-10 -1 h20 M-10 7 h20"/><rect class="cuff" x="-17" y="13" width="34" height="9" rx="3"/></g>
      <g id="gloveT" class="glove"><rect x="-17" y="-17" width="34" height="34" rx="11"/><path d="M-10 -9 h20 M-10 -1 h20 M-10 7 h20"/><rect class="cuff" x="-17" y="13" width="34" height="9" rx="3"/></g>
    </g>`;

  // Keeper and two slips, far behind the stumps
  const crouch = (x, y, s, keeper) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".92">
      <ellipse cx="0" cy="2" rx="38" ry="6" fill="#000" opacity=".35"/>
      <path d="M-22 0 L-14 -40 L14 -40 L22 0" stroke="#efeee8" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-24 -38 Q0 -50 24 -38 L20 -86 Q0 -96 -20 -86 Z" fill="#d8a400"/>
      <circle cx="0" cy="-104" r="14" fill="${keeper ? '#14295e' : '#7a5236'}"/>
      ${keeper ? '<rect x="-30" y="-52" width="18" height="16" rx="5" fill="#f2efe4"/><rect x="12" y="-52" width="18" height="16" rx="5" fill="#f2efe4"/>' : '<path d="M-20 -80 L-26 -46 M20 -80 L26 -46" stroke="#d8a400" stroke-width="9" stroke-linecap="round"/>'}
    </g>`;

  host.innerHTML = `<svg id="sceneSvg" viewBox="0 0 800 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030812"/><stop offset="1" stop-color="#0d2236"/></linearGradient>
      <linearGradient id="gGrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d5a2c"/><stop offset=".5" stop-color="#2a7a3a"/><stop offset="1" stop-color="#1c5a2b"/></linearGradient>
      <linearGradient id="gPitch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a89464"/><stop offset="1" stop-color="#cdb684"/></linearGradient>
      <radialGradient id="gGlare"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset=".12" stop-color="#fff3c4" stop-opacity=".55"/><stop offset=".45" stop-color="#ffe9a8" stop-opacity=".12"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
      <radialGradient id="gPool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#d8ffd0" stop-opacity=".22"/><stop offset="1" stop-color="#d8ffd0" stop-opacity="0"/></radialGradient>
      <radialGradient id="gVignette" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
      <linearGradient id="gBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0" stop-opacity=".16"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient>
      <linearGradient id="gPad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8d3c3"/><stop offset=".35" stop-color="#fbfaf4"/><stop offset="1" stop-color="#cfc9b6"/></linearGradient>
      <linearGradient id="gTrouser" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfcabb"/><stop offset="1" stop-color="#f6f4ec"/></linearGradient>
      <linearGradient id="gTrouserR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#d9d4c5"/><stop offset="1" stop-color="#f6f4ec"/></linearGradient>
      <linearGradient id="gJersey" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#16306f"/><stop offset=".55" stop-color="#2450b0"/><stop offset="1" stop-color="#1a3a86"/></linearGradient>
      <linearGradient id="gHelmet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4fa6"/><stop offset="1" stop-color="#14295e"/></linearGradient>
      <linearGradient id="gWillow" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9b77c"/><stop offset=".5" stop-color="#f1dcac"/><stop offset="1" stop-color="#c69c5e"/></linearGradient>
      <radialGradient id="gBall" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff7a6a"/><stop offset=".45" stop-color="#d4302a"/><stop offset="1" stop-color="#6e0f0d"/></radialGradient>
      <filter id="fBlur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="fSoft"><feGaussianBlur stdDeviation="1.2"/></filter>
    </defs>
    <rect width="800" height="700" fill="url(#gSky)"/>
    <!-- floodlights -->
    <g class="towers">
      <path d="M96 52 L84 180 M124 52 L136 180 M90 110 L130 110" stroke="#0b1622" stroke-width="5"/>
      <path d="M704 52 L716 180 M676 52 L664 180 M670 110 L710 110" stroke="#0b1622" stroke-width="5"/>
      <rect x="72" y="26" width="76" height="30" rx="3" fill="#fff8dc"/><path d="M72 36 h76 M72 46 h76 M91 26 v30 M110 26 v30 M129 26 v30" stroke="#c9b98a" stroke-width="1.4"/>
      <rect x="652" y="26" width="76" height="30" rx="3" fill="#fff8dc"/><path d="M652 36 h76 M652 46 h76 M671 26 v30 M690 26 v30 M709 26 v30" stroke="#c9b98a" stroke-width="1.4"/>
    </g>
    <path d="M60 50 L330 700 L-200 700 Z" fill="url(#gBeam)"/><path d="M740 50 L470 700 L1000 700 Z" fill="url(#gBeam)"/>
    <!-- stands -->
    <path d="M0 96 Q400 70 800 96 L800 250 L0 250 Z" fill="#0b1520"/>
    <path d="M0 96 Q400 70 800 96 L800 104 Q400 80 0 104 Z" fill="#1b2a3a"/>
    <path d="M0 150 Q400 132 800 150 M0 200 Q400 188 800 200" stroke="#1a2735" stroke-width="2" fill="none"/>
    <g class="crowd">${crowd}</g>
    <g class="flashes">${flashes}</g>
    <!-- LED boundary boards -->
    <rect x="0" y="248" width="800" height="24" fill="#05090c"/>
    <rect x="0" y="248" width="800" height="1.5" fill="#2b3b48"/>
    <g class="led-wrap"><g class="led-run"><text x="0" y="265.5" class="led-text">${LED.repeat(4)}</text></g></g>
    <text x="400" y="266" text-anchor="middle" class="led-six">S I X   ·   S I X   ·   S I X   ·   S I X   ·   S I X   ·   S I X</text>
    <!-- outfield -->
    <rect x="0" y="272" width="800" height="428" fill="url(#gGrass)"/>
    <g fill="#ffffff" opacity=".045">${stripes}</g>
    <ellipse cx="400" cy="420" rx="420" ry="160" fill="url(#gPool)"/>
    <!-- pitch -->
    <path d="M356 284 L444 284 L566 700 L234 700 Z" fill="url(#gPitch)"/>
    <ellipse cx="374" cy="446" rx="52" ry="11" fill="#8e7a4c" opacity=".45"/>
    <ellipse cx="400" cy="560" rx="40" ry="16" fill="#8e7a4c" opacity=".25"/>
    <g stroke="#fbfaf2" stroke-width="2.6" opacity=".92" fill="none">
      <path d="M292 440 H508"/><path d="M326 398 H474"/><path d="M338 398 L326 440 M462 398 L474 440"/>
    </g>
    <!-- fielders behind the wicket -->
    ${crouch(476, 352, .44, true)}${crouch(526, 344, .37, false)}${crouch(564, 340, .35, false)}
    <!-- stumps -->
    <g class="stumps">
      <rect x="420" y="318" width="5.5" height="80" rx="2" fill="#f4efe0"/><rect x="430" y="318" width="5.5" height="80" rx="2" fill="#f4efe0"/><rect x="440" y="318" width="5.5" height="80" rx="2" fill="#f4efe0"/>
      <rect x="419" y="314" width="13" height="3.8" rx="1.5" class="bail"/><rect x="433" y="314" width="13" height="3.8" rx="1.5" class="bail"/>
    </g>
    ${BATTER}
    <!-- delivered ball -->
    <g id="sBall" opacity="0"><circle r="7" fill="url(#gBall)"/><path d="M-6 -2 Q0 2 6 -2" stroke="#f7efe0" stroke-width="1.3" fill="none" stroke-dasharray="1.6 1.2"/></g>
    <g id="crack" opacity="0" stroke="#fff4c2" stroke-width="3" stroke-linecap="round"><path d="M0 -16 V-26 M12 -10 L20 -17 M14 2 H24 M-12 -10 L-20 -17 M-14 2 H-24"/></g>
    <rect width="800" height="700" fill="url(#gVignette)" pointer-events="none"/>
    <circle cx="110" cy="40" r="210" fill="url(#gGlare)" class="glare"/>
    <circle cx="690" cy="40" r="210" fill="url(#gGlare)" class="glare"/>
  </svg>`;

  const svg = $('sceneSvg');
  const el = {
    armF: $('armFront'), armFU: $('armFrontUnder'), armB: $('armBack'), armBU: $('armBackUnder'),
    bat: $('bat'), gT: $('gloveT'), gB: $('gloveB'), ball: $('sBall'), crack: $('crack'),
  };
  const set = (n, a) => { for (const k in a) n.setAttribute(k, a[k]); };

  /* ---------- Batter pose ---------- */
  // h = top-hand position (local units), a = bat angle (deg, 90 = pointing straight down), f = foreshortening
  const POSES = {
    stance: { hx: 16, hy: -236, a: 94, f: 1 },
    backlift: { hx: 46, hy: -350, a: -64, f: .86 },
    contact: { hx: 8, hy: -226, a: 90, f: 1 },
    through: { hx: -6, hy: -320, a: 168, f: .42 },
    follow: { hx: -34, hy: -386, a: 238, f: .82 },
  };
  const mix = (p, q, t) => ({ hx: lerp(p.hx, q.hx, t), hy: lerp(p.hy, q.hy, t), a: lerp(p.a, q.a, t), f: lerp(p.f, q.f, t) });
  const SH_F = { x: -56, y: -358 }, SH_B = { x: 56, y: -358 }, ARM = 76;
  function armPath(sh, h, outward) {
    const dx = h.x - sh.x, dy = h.y - sh.y, dist = Math.hypot(dx, dy) || 1, d = Math.min(dist, ARM * 2 - .5);
    const mx = sh.x + dx * (d / dist) / 2, my = sh.y + dy * (d / dist) / 2, k = Math.sqrt(Math.max(0, ARM * ARM - (d / 2) ** 2));
    let nx = -dy / dist, ny = dx / dist;
    if (nx * outward < 0) { nx = -nx; ny = -ny; }
    return `M${sh.x} ${sh.y} L${mx + nx * k} ${my + ny * k} L${h.x} ${h.y}`;
  }
  function drawBatter(p) {
    const r = (p.a * Math.PI) / 180, ux = Math.cos(r), uy = Math.sin(r);
    const top = { x: p.hx, y: p.hy }, bot = { x: p.hx + ux * 30 * p.f, y: p.hy + uy * 30 * p.f };
    set(el.bat, { transform: `translate(${p.hx} ${p.hy}) rotate(${p.a - 90}) scale(1 ${p.f})` });
    const fa = armPath(SH_F, top, -1), ba = armPath(SH_B, bot, 1);
    set(el.armF, { d: fa }); set(el.armFU, { d: fa }); set(el.armB, { d: ba }); set(el.armBU, { d: ba });
    set(el.gT, { transform: `translate(${top.x} ${top.y}) rotate(${p.a - 90})` });
    set(el.gB, { transform: `translate(${bot.x} ${bot.y}) rotate(${p.a - 90})` });
  }

  /* ---------- Broadcast overlay ---------- */
  const bug = { score: $('bugScore'), over: $('bugOver'), need: $('bugNeed'), box: $('scoreBug'), six: $('sixPop'), stage: $('stage') };
  function setBug(won) {
    if (!bug.box) return;
    bug.score.textContent = won ? '186/4' : '180/4';
    bug.over.textContent = won ? '20.0' : '19.5';
    bug.need.textContent = won ? 'SIX! BRC win by 6 wkts' : 'Need 6 off 1';
    bug.box.classList.toggle('won', won);
  }

  /* ---------- Journey overlay (page coordinates) ---------- */
  const main = $('main');
  const jsvg = document.createElementNS(NS, 'svg');
  jsvg.setAttribute('class', 'journey');
  jsvg.setAttribute('aria-hidden', 'true');
  jsvg.innerHTML = `<defs><clipPath id="trailClip"><rect id="trailRect" x="-50" y="0" width="5000" height="0"/></clipPath>
      <radialGradient id="jBallGrad" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff7a6a"/><stop offset=".45" stop-color="#d4302a"/><stop offset="1" stop-color="#6e0f0d"/></radialGradient></defs>
    <path class="trail" id="trailPath" clip-path="url(#trailClip)"/>
    <g id="ghosts"></g>
    <g class="ball-g" id="jBall" opacity="0"><circle r="10" fill="url(#jBallGrad)"/><path d="M-9.9 .6 Q0 5 9.9 .6" class="seam-line"/><path class="stitch" d="M-9.7 -.6 Q0 3.6 9.7 -.6"/><path class="stitch" d="M-9.7 1.9 Q0 6.4 9.7 1.9"/><ellipse class="shine" cx="-3.4" cy="-4.6" rx="3.2" ry="1.9"/><circle r="10" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".5"/></g>`;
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
    cancelAnimationFrame(rafId);
    ghosts.innerHTML = '';
    curY = clamp(scrollY + anchor, startY, endY);
    jBall.setAttribute('opacity', '1');
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    journeyTick();
  }

  /* ---------- Intro timeline ---------- */
  const T = { release: 350, pitch: 900, contact: 1120, backliftA: 520, backliftB: 900, down: 1000, through: 1250, follow: 1560, atYou: 1560, drop: 2380 };
  const RELEASE = { x: 404, y: 720 }, PITCH = { x: 382, y: 486 };
  const quad = (p0, c, p1, t) => ({ x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x, y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y });
  let t0 = 0, contactScene = null, from = null, peak = null, landing = null, flashed = false;

  function sceneToClient(x, y) { const pt = svg.createSVGPoint(); pt.x = x; pt.y = y; const m = svg.getScreenCTM(); const q = pt.matrixTransform(m); return { x: q.x, y: q.y, s: m.a }; }
  function sweetSpotScene() {
    const n = $('sweetSpot'), m = n.getCTM(), pt = svg.createSVGPoint(); pt.x = 0; pt.y = 186;
    const q = pt.matrixTransform(m); return { x: q.x, y: q.y };
  }

  function frame(now) {
    if (mode !== 'intro' && mode !== 'flight') return;
    const t = now - t0;
    let pose;
    if (t < T.backliftA) pose = POSES.stance;
    else if (t < T.backliftB) pose = mix(POSES.stance, POSES.backlift, easeInOut((t - T.backliftA) / (T.backliftB - T.backliftA)));
    else if (t < T.down) pose = POSES.backlift;
    else if (t < T.contact) pose = mix(POSES.backlift, POSES.contact, easeIn((t - T.down) / (T.contact - T.down)));
    else if (t < T.through) pose = mix(POSES.contact, POSES.through, easeOut((t - T.contact) / (T.through - T.contact)));
    else if (t < T.follow) pose = mix(POSES.through, POSES.follow, easeOut((t - T.through) / (T.follow - T.through)));
    else pose = POSES.follow;
    drawBatter(pose);

    // The delivery: from you, away down the pitch, bounce, onto the bat
    if (t < T.release) el.ball.setAttribute('opacity', '0');
    else if (t < T.pitch) {
      const k = (t - T.release) / (T.pitch - T.release);
      const pt = quad(RELEASE, { x: 396, y: 520 }, PITCH, k);
      el.ball.setAttribute('opacity', '1');
      el.ball.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${k * 500}) scale(${lerp(2.1, .78, easeOut(k))})`);
    } else if (t < T.contact) {
      if (!contactScene) contactScene = sweetSpotScene();
      const k = (t - T.pitch) / (T.contact - T.pitch);
      const tgt = sweetSpotScene();
      const pt = quad(PITCH, { x: (PITCH.x + tgt.x) / 2, y: PITCH.y - 26 }, tgt, k);
      el.ball.setAttribute('transform', `translate(${pt.x} ${pt.y}) rotate(${500 + k * 300}) scale(${lerp(.78, .66, k)})`);
    } else if (mode === 'intro') {
      // Crack of the bat: hand over to the page-level ball, which comes straight at you
      const c = sweetSpotScene();
      el.crack.setAttribute('transform', `translate(${c.x} ${c.y}) scale(.9)`);
      el.crack.style.transition = 'opacity .5s ease-out';
      el.crack.setAttribute('opacity', '1');
      setTimeout(() => el.crack.setAttribute('opacity', '0'), 140);
      el.ball.setAttribute('opacity', '0');
      const cc = sceneToClient(c.x, c.y);
      from = { x: cc.x + scrollX, y: cc.y + scrollY, r: 7 * .66 * cc.s };
      const sr = host.getBoundingClientRect();
      peak = { x: sr.left + sr.width * .5 + scrollX, y: sr.top + sr.height * .56 + scrollY, r: Math.min(sr.width, innerHeight) * .36 };
      buildPath();
      landing = { x: table[0].x, y: table[0].y };
      jBall.setAttribute('opacity', '1');
      mode = 'flight';
    }

    if (mode === 'flight') {
      if (t < T.atYou + 260) {
        // Straight back at the camera: tiny to huge, accelerating
        const k = clamp((t - T.contact) / (T.atYou - T.contact), 0, 1), e = easeIn(k);
        const x = lerp(from.x, peak.x, easeOut(k)), y = lerp(from.y, peak.y, easeOut(k)) - Math.sin(k * Math.PI) * 30;
        const r = from.r * Math.pow(peak.r / from.r, e);
        placeJ(x, y, k * 720, r);
        if (k > .25 && k < 1) {
          ghosts.innerHTML = [.82, .64, .46].map((g, i) => { const kk = k * g, rr = from.r * Math.pow(peak.r / from.r, easeIn(kk)); return `<circle cx="${lerp(from.x, peak.x, easeOut(kk))}" cy="${lerp(from.y, peak.y, easeOut(kk)) - Math.sin(kk * Math.PI) * 30}" r="${rr}" fill="#d4302a" opacity="${.18 - i * .05}"/>`; }).join('');
        }
        if (k >= 1 && !flashed) { flashed = true; ghosts.innerHTML = ''; six(); }
      } else {
        // Drop onto the page and roll to the hero marker
        const k = clamp((t - T.atYou - 260) / (T.drop - T.atYou - 260), 0, 1), e = easeInOut(k);
        const c = { x: lerp(peak.x, landing.x, .6), y: Math.min(peak.y, landing.y) - 40 };
        const pt = quad(peak, c, landing, e);
        placeJ(pt.x, pt.y, 720 + e * 540, lerp(peak.r, ballR, easeOut(k)));
        if (k >= 1) { land(landing); return; }
      }
    }
    requestAnimationFrame(frame);
  }

  function six() {
    try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([20, 40, 30]); } catch {}
    bug.stage?.classList.add('shake', 'six');
    setTimeout(() => bug.stage?.classList.remove('shake'), 450);
    setBug(true);
  }
  function land(pt) {
    const start = performance.now();
    $('heroEyebrow').classList.add('reached');
    $('landingPip').style.visibility = 'hidden';
    const step = (now) => {
      const k = clamp((now - start) / 420, 0, 1);
      const sq = 1 - Math.sin(k * Math.PI) * .2 * (1 - k), hop = Math.sin(k * Math.PI) * 12 * (1 - k * .6);
      placeJ(pt.x, pt.y - hop, 1260 + k * 90, ballR, sq);
      if (k < 1) requestAnimationFrame(step); else startJourney();
    };
    requestAnimationFrame(step);
  }

  function finalFrame() {
    drawBatter(POSES.follow);
    el.ball.setAttribute('opacity', '0');
    setBug(true);
    bug.stage?.classList.add('six');
  }
  function skip() { finalFrame(); buildPath(); startJourney(); }

  /* ---------- Boot ---------- */
  drawBatter(POSES.stance);
  setBug(false);
  const ready = document.fonts?.ready || Promise.resolve();
  if (reduce) {
    finalFrame();
    ready.then(() => { buildPath(); placeJ(table[0].x, table[0].y, 0, ballR); jBall.setAttribute('opacity', '1'); $('landingPip').style.visibility = 'hidden'; document.querySelectorAll('.eyebrow').forEach((n) => n.classList.add('reached')); });
    return;
  }
  ready.then(() => {
    buildPath();
    if (scrollY > 120) { skip(); return; }
    t0 = performance.now();
    requestAnimationFrame(frame);
  });
  addEventListener('scroll', () => { if (mode === 'intro' && scrollY > 60) { mode = 'skipped'; skip(); } }, { passive: true });

  // Tap the pitch to bowl again
  const replay = () => {
    if (scrollY > 40 || mode === 'intro' || mode === 'flight') return;
    cancelAnimationFrame(rafId);
    trailRect.setAttribute('height', 0);
    jBall.setAttribute('opacity', '0');
    $('landingPip').style.visibility = '';
    $('heroEyebrow').classList.remove('reached');
    bug.stage?.classList.remove('six');
    setBug(false);
    flashed = false; contactScene = null;
    mode = 'intro';
    t0 = performance.now();
    requestAnimationFrame(frame);
  };
  host.addEventListener('click', replay);
  $('bowlAgain')?.addEventListener('click', replay);

  let rz = 0;
  const rebuild = () => { clearTimeout(rz); rz = setTimeout(() => { if (mode === 'journey') buildPath(); }, 120); };
  addEventListener('resize', rebuild);
  if ('ResizeObserver' in window) new ResizeObserver(rebuild).observe(main);
})();
