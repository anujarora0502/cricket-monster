/* Cricket Monster: the Monster Feed.
   An endless, playable feed: quick-fire questions on a clock, polls, hot takes, "guess the player",
   Match Monster picks, fan posts, challenges and leaderboard nudges. Every answer pays points that fly
   to your score as a red ball; a daily run (streak, level, five tasks) gives a reason to keep going.
   Sample content; state lives in this browser only. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const haptic = (p = 8) => { try { navigator.vibrate?.(p); } catch {} };
  const page = document.body.dataset.page;

  /* ---------------------------------------------------------------- state */
  const DAY = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);   // IST day
  const KEY = 'cm-run-v1';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
  let S = load();
  if (!S) S = { pts: 320, streak: 4, day: DAY, ans: {}, run: 0, best: 0, tasks: {}, bonus: false };
  if (S.day !== DAY) { S.streak = S.tasks && Object.keys(S.tasks).length ? S.streak + 1 : 1; S.day = DAY; S.ans = {}; S.tasks = {}; S.bonus = false; S.run = 0; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  try { if (JSON.parse(localStorage.getItem('cm-match-picks') || '{}').winner) S.tasks.pick = 1; } catch {}
  save();

  const LEVELS = [[0, 'Net Bowler'], [200, 'Club Cricketer'], [400, 'State Player'], [700, 'IPL Regular'], [1000, 'Test Cap'], [1500, 'Legend']];
  const levelOf = (p) => { let i = 0; while (i + 1 < LEVELS.length && p >= LEVELS[i + 1][0]) i++; return i; };
  const TASKS = [
    { id: 'quiz', label: 'Play Daily Monster', href: '/daily-monster/' },
    { id: 'pick', label: 'Make a Match Monster pick', href: '/match-monster/?view=match&m=brc' },
    { id: 'quick', label: 'Answer 3 quick-fires', need: 3 },
    { id: 'poll', label: 'Vote in a poll' },
    { id: 'take', label: 'Take a side on a hot take' },
  ];
  const taskDone = (t) => (t.need ? (S.tasks[t.id] || 0) >= t.need : !!S.tasks[t.id]);
  const doneCount = () => TASKS.filter(taskDone).length;

  /* ---------------------------------------------------------------- icons */
  const I = {
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c4.2 0 7-2.9 7-6.8 0-3.6-2.3-5.6-3.9-8.2-.3 1.9-1.2 3.1-2.4 3.7.3-3.2-1.2-6.4-4.2-8.7.2 3.4-1.6 5.6-3.1 7.6C4.3 11.5 5 13.6 5 15.2 5 19.1 7.8 22 12 22z"/><path d="M12 22c-1.9 0-3.2-1.3-3.2-3.1 0-1.9 1.6-2.8 2.4-4.4.8 1.3 1 2.1 1 2.1s.9-.6 1.4-1.6c1 1.2 1.6 2.3 1.6 3.9 0 1.8-1.3 3.1-3.2 3.1z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4.5 13.5H12L11 22l8.5-11.5H12z"/></svg>',
    poll: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    take: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 2.6 6 5.8 6 9.8A6 6 0 0 1 6 12.8C6 8.8 9 5.6 12 3z"/><path d="M12 21v-6"/></svg>',
    mask: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/><path d="M14.6 6.4c-.9.6-1.8.9-2.6.9s-1.8-.3-2.6-.9"/></svg>',
    stumps: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 21V8.5M12 21V8.5M17 21V8.5M5.5 6.5h5.6M12.9 6.5h5.6"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9.5 17h5"/></svg>',
    swords: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 21 18M3 18l3 3M5 16l3 3"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    like: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 21a5.5 5.5 0 0 1-5.5-5.5V10a1.4 1.4 0 0 1 2.8 0v2.5"/><path d="M6.8 10V6.5a1.4 1.4 0 0 1 2.8 0V11"/><path d="M9.6 9.5V5a1.4 1.4 0 0 1 2.8 0v6"/><path d="M12.4 8.5a1.4 1.4 0 0 1 2.8 0V15a6 6 0 0 1-5.7 6"/></svg>',
    reply: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/></svg>',
  };

  /* ---------------------------------------------------------------- content */
  const QUICK = [
    { id: 'q-lords', cat: 'Grounds', q: 'Which ground is known as the “Home of Cricket”?', o: ['Eden Gardens', 'Lord’s', 'MCG', 'The Oval'], a: 1, fans: 88 },
    { id: 'q-264', cat: 'Records', q: 'What is the highest individual score in men’s ODIs?', o: ['237*', '219', '264', '200*'], a: 2, fans: 63 },
    { id: 'q-murali', cat: 'Records', q: 'Who has taken the most wickets in Test cricket?', o: ['Shane Warne', 'Muttiah Muralitharan', 'James Anderson', 'Anil Kumble'], a: 1, fans: 74 },
    { id: 'q-abd31', cat: 'Records', q: 'The fastest ODI hundred came off how many balls?', o: ['31', '36', '37', '40'], a: 0, fans: 38 },
    { id: 'q-1975', cat: 'History', q: 'Who won the first men’s Cricket World Cup in 1975?', o: ['Australia', 'England', 'West Indies', 'India'], a: 2, fans: 71 },
    { id: 'q-22yd', cat: 'Rules', q: 'How long is a cricket pitch from stumps to stumps?', o: ['20 yards', '22 yards', '24 yards', '25 yards'], a: 1, fans: 64 },
    { id: 'q-warne', cat: 'Legends', q: 'Who bowled the “Ball of the Century” in 1993?', o: ['Abdul Qadir', 'Anil Kumble', 'Shane Warne', 'Mushtaq Ahmed'], a: 2, fans: 77 },
    { id: 'q-400', cat: 'Records', q: 'Who holds the record for the highest individual Test score?', o: ['Matthew Hayden', 'Brian Lara', 'Virender Sehwag', 'Don Bradman'], a: 1, fans: 70 },
    { id: 'q-golden', cat: 'Lingo', q: 'What is a “golden duck”?', o: ['Out without facing a ball', 'Out first ball', 'A duck in a final', 'A run-out for nought'], a: 1, fans: 81 },
    { id: 'q-kumble', cat: 'Legends', q: 'Who took all ten wickets in a Test innings for India?', o: ['Harbhajan Singh', 'Kapil Dev', 'Anil Kumble', 'R Ashwin'], a: 2, fans: 66 },
    { id: 'q-973', cat: 'IPL', q: 'Who scored 973 runs in a single IPL season?', o: ['Virat Kohli', 'David Warner', 'Shubman Gill', 'Jos Buttler'], a: 0, fans: 52 },
    { id: 'q-2007', cat: 'History', q: 'In which year did India win the first men’s T20 World Cup?', o: ['2005', '2007', '2009', '2011'], a: 1, fans: 69 },
    { id: 'q-drs', cat: 'Rules', q: 'What does DRS stand for?', o: ['Delivery Review System', 'Decision Review System', 'Direct Replay System', 'Decision Replay Service'], a: 1, fans: 92 },
    { id: 'q-100s', cat: 'Legends', q: 'Who is the only player with 100 international hundreds?', o: ['Virat Kohli', 'Ricky Ponting', 'Sachin Tendulkar', 'Kumar Sangakkara'], a: 2, fans: 95 },
    { id: 'q-cummins', cat: 'World Cups', q: 'Who captained Australia to the 2023 ODI World Cup title?', o: ['Aaron Finch', 'Steve Smith', 'Pat Cummins', 'Mitchell Marsh'], a: 2, fans: 83 },
    { id: 'q-lee', cat: 'World Cups', q: 'Who took the first hat-trick in T20 World Cup history?', o: ['Lasith Malinga', 'Brett Lee', 'Shane Bond', 'Umar Gul'], a: 1, fans: 41 },
    { id: 'q-overs', cat: 'Rules', q: 'How many overs can one bowler bowl in a T20 innings?', o: ['3', '4', '5', '6'], a: 1, fans: 86 },
    { id: 'q-6s', cat: 'Lingo', q: 'A “maiden” over is one in which…', o: ['A wicket falls', 'No runs are scored off the bat or as extras', 'Six dot balls are bowled by a debutant', 'The bowler takes a hat-trick'], a: 1, fans: 79 },
  ];
  const POLLS = [
    { id: 'p-finisher', q: 'Greatest ODI finisher of all time?', o: ['MS Dhoni', 'Michael Bevan', 'AB de Villiers', 'Jos Buttler'], v: [5210, 1430, 2380, 960] },
    { id: 'p-format', q: 'If you could only watch one format forever…', o: ['Tests', 'ODIs', 'T20s'], v: [3120, 1740, 4380] },
    { id: 'p-life', q: 'One innings to save your life. Who bats?', o: ['Sachin Tendulkar', 'Brian Lara', 'Virat Kohli', 'Steve Smith'], v: [4410, 2280, 3650, 870] },
    { id: 'p-shot', q: 'The most beautiful shot in cricket?', o: ['Cover drive', 'Pull', 'Sweep', 'Helicopter'], v: [5320, 1210, 890, 2140] },
    { id: 'p-bowler', q: 'Toughest bowler ever to face?', o: ['Wasim Akram', 'Shane Warne', 'Muttiah Muralitharan', 'Jasprit Bumrah'], v: [2610, 1980, 1450, 3720] },
    { id: 'p-impact', q: 'Impact-player rule: keep it or scrap it?', o: ['Keep it', 'Scrap it'], v: [3890, 4670] },
  ];
  const TAKES = [
    { id: 't-bumrah', t: 'Bumrah is the greatest all-format fast bowler of this era.', agree: 78, replies: 1240 },
    { id: 't-200', t: '200 is no longer a safe total in a T20.', agree: 64, replies: 860 },
    { id: 't-dn', t: 'Every Test series should have at least one day-night Test.', agree: 41, replies: 512 },
    { id: 't-super', t: 'Tied finals should be shared, not decided by a Super Over.', agree: 36, replies: 1930 },
    { id: 't-spin', t: 'Spinners should bowl more in the powerplay.', agree: 57, replies: 344 },
  ];
  const GUESS = [
    { id: 'g-lara', c: ['Left-handed batter', 'Holds the highest individual Test score', 'From Trinidad'], o: ['Chris Gayle', 'Brian Lara', 'Shivnarine Chanderpaul', 'Kumar Sangakkara'], a: 1 },
    { id: 'g-dhoni', c: ['Wicketkeeper and captain', 'Won the T20 World Cup, ODI World Cup and Champions Trophy', 'Finished the 2011 final with a six'], o: ['MS Dhoni', 'Adam Gilchrist', 'Kumar Sangakkara', 'Rishabh Pant'], a: 0 },
    { id: 'g-warne', c: ['Leg-spinner', '708 Test wickets', 'Bowled the “Ball of the Century”'], o: ['Anil Kumble', 'Shane Warne', 'Abdul Qadir', 'Stuart MacGill'], a: 1 },
    { id: 'g-abd', c: ['Right-handed batter', 'Nicknamed “Mr 360”', 'Fastest ODI hundred, off 31 balls'], o: ['AB de Villiers', 'Glenn Maxwell', 'Suryakumar Yadav', 'Faf du Plessis'], a: 0 },
    { id: 'g-bumrah', c: ['Fast bowler with a famously short run-up', 'Player of the Tournament at the 2024 T20 World Cup', 'From Ahmedabad'], o: ['Mohammed Shami', 'Mohammed Siraj', 'Jasprit Bumrah', 'Ishant Sharma'], a: 2 },
  ];
  const PICKS = [
    { id: 'k-winner', store: 'winner', q: 'Who wins tonight?', o: [['Bengaluru', '#c8102e'], ['Chennai', '#f2c230']], v: [58, 42] },
    { id: 'k-pp', store: 'powerplay', q: 'Does anyone score 50+ in the powerplay tonight?', o: [['Yes', '#127a52'], ['No', '#66716a']], v: [44, 56] },
    { id: 'k-top', store: 'topscorer', q: 'Tonight’s top run-scorer comes from…', o: [['Bengaluru', '#c8102e'], ['Chennai', '#f2c230']], v: [61, 39] },
  ];
  const POSTS = [
    { id: 'f-chase', i: 'RM', tone: 'a2', who: 'Riya M.', h: 'riya_bowls', m: 6, title: 'Chasing 190 used to feel impossible. Now it feels like par.', text: 'The impact player gives every chase a free extra batter. I’m not sure I like what it’s done to the game, but I can’t stop watching.', likes: 212, replies: 48 },
    { id: 'f-spell', i: 'AK', tone: 'a1', who: 'Arjun K.', h: 'arjun_k_42', m: 14, title: '4-0-19-3. The spell that turned it.', text: 'Two outswingers to set him up, then the yorker. Middle overs are where games are won.', likes: 86, replies: 21, img: '/assets/stadium.webp' },
    { id: 'f-dls', i: 'NK', tone: 'a3', who: 'Nikhil K.', h: 'nikhil_cover', m: 31, title: 'Me explaining DLS to my family', meme: ['Target revised to 147', 'from 31 balls. Trust me.'], likes: 642, replies: 58 },
    { id: 'f-field', i: 'DS', tone: 'a4', who: 'Dev S.', h: 'devsays', m: 47, title: 'A direct hit from deep midwicket is worth a fifty.', text: 'We celebrate big scores and five-fors, but saving fifteen runs in the field changes games just as often.', likes: 172, replies: 29 },
    { id: 'f-openers', i: 'PP', tone: 'a5', who: 'Priya P.', h: 'priya_pitchside', m: 66, title: 'Will India’s new opening pair work long term?', text: 'One aggressive, one anchor. The powerplay numbers look great, but I want to see them against swing in England.', likes: 214, replies: 312 },
    { id: 'f-stump', i: 'AS', tone: 'a3', who: 'Anish S.', h: 'anish_stumped', m: 92, title: 'That stumping took 0.08 seconds.', text: 'The bails were off before the batter even turned round. Best hands in world cricket right now.', likes: 391, replies: 44 },
    { id: 'f-nets', i: 'VK', tone: 'a4', who: 'Vikram K.', h: 'vik_yorker', m: 120, title: 'Net bowlers be like', meme: ['Bowled him once', 'in nets. Selection pending.'], likes: 523, replies: 37 },
    { id: 'f-tests', i: 'SG', tone: 'a2', who: 'Sneha G.', h: 'sneha_slip', m: 150, title: 'Test cricket is having its best era.', text: 'Results in almost every match, bold declarations and fourth-innings chases that go down to the wire.', likes: 157, replies: 63 },
  ];
  const CHALLENGES = [
    { id: 'c-riya', i: 'RM', tone: 'a2', who: 'Riya M.', score: 48, secs: 61, line: 'scored 48 in today’s Daily Monster in 61 seconds.' },
    { id: 'c-dev', i: 'DS', tone: 'a4', who: 'Dev S.', score: 45, secs: 74, line: 'just went 5 for 5 on rules questions. Bet you can’t.' },
    { id: 'c-vik', i: 'VK', tone: 'a4', who: 'Vikram K.', score: 40, secs: 52, line: 'is 30 points ahead of you this week. Close the gap.' },
  ];
  const BOARD = [['Riya M.', 'a2', 440], ['Dev S.', 'a3', 420], ['Priya S.', 'a4', 400], ['Vikram K.', 'a5', 390], ['Sneha G.', 'a1', 380], ['Rahul T.', 'a3', 372], ['Neha M.', 'a2', 365], ['Kabir A.', 'a4', 358], ['Isha R.', 'a5', 351], ['Om P.', 'a1', 344], ['Tara V.', 'a2', 340], ['Zoya H.', 'a3', 336], ['Manav J.', 'a4', 333], ['Aditi C.', 'a5', 330], ['Yash B.', 'a1', 327], ['Rohan D.', 'a2', 324]];

  // The order cards appear in: something to play every one or two cards, people in between.
  const RHYTHM = ['quick', 'post', 'poll', 'quick', 'take', 'post', 'guess', 'quick', 'challenge', 'post', 'pick', 'quick', 'poll', 'board', 'post', 'take', 'quick', 'guess', 'post', 'quick'];
  const POOLS = { quick: QUICK, poll: POLLS, take: TAKES, guess: GUESS, pick: PICKS, post: POSTS, challenge: CHALLENGES, board: [{ id: 'b-1' }, { id: 'b-2' }] };

  /* ---------------------------------------------------------------- points, flying ball, run bar */
  let chips = [];
  const paintPoints = () => {
    chips = $$('.points-chip');
    chips.forEach((c) => { const t = [...c.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()); if (t) t.textContent = S.pts; else c.append(String(S.pts)); c.setAttribute('aria-label', `Your points: ${S.pts}`); });
  };
  function flyBall(from, n) {
    const chip = chips.find((c) => c.getBoundingClientRect().width > 0) || $('[data-run-pts]');
    if (!chip || !from || reduce) return Promise.resolve();
    const a = from.getBoundingClientRect(), b = chip.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + 16, y1 = b.top + b.height / 2;
    const ball = document.createElement('img'); ball.src = '/assets/ball.svg'; ball.alt = ''; ball.className = 'fly-ball';
    const tag = document.createElement('span'); tag.className = 'fly-pts num'; tag.textContent = `+${n}`;
    tag.style.left = x0 + 'px'; tag.style.top = y0 + 'px';
    document.body.append(ball, tag);
    const mid = { x: (x0 + x1) / 2 + (x1 > x0 ? -60 : 60), y: Math.min(y0, y1) - 90 };
    const kf = [0, .25, .5, .75, 1].map((t) => { const u = 1 - t; const x = u * u * x0 + 2 * u * t * mid.x + t * t * x1, y = u * u * y0 + 2 * u * t * mid.y + t * t * y1; return { transform: `translate(${x - 9}px, ${y - 9}px) rotate(${t * 540}deg) scale(${1 + Math.sin(t * Math.PI) * .5})` }; });
    tag.animate([{ opacity: 0, transform: 'translate(-50%, -30%)' }, { opacity: 1, transform: 'translate(-50%, -120%)', offset: .25 }, { opacity: 0, transform: 'translate(-50%, -210%)' }], { duration: 1100, easing: 'ease-out' }).finished.then(() => tag.remove());
    return ball.animate(kf, { duration: 720, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.then(() => { ball.remove(); chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); });
  }
  function award(n, from, why) {
    const before = levelOf(S.pts);
    S.pts += n; save();
    flyBall(from, n).then(() => { countTo(S.pts); renderRun(); });
    if (levelOf(S.pts) > before) setTimeout(() => celebrate(`Level up: ${LEVELS[levelOf(S.pts)][1]}`, 'You climbed a level. Keep the answers coming.'), 800);
    if (why) toast(why);
  }
  let shown = S.pts;
  function countTo(v) {
    const from = shown; shown = v;
    if (reduce) { paintPoints(); return; }
    const t0 = performance.now();
    const step = (t) => { const k = Math.min(1, (t - t0) / 500); const cur = Math.round(from + (v - from) * (1 - (1 - k) ** 3)); chips.forEach((c) => { const tn = [...c.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); if (tn) tn.textContent = cur; }); if (k < 1) requestAnimationFrame(step); else paintPoints(); };
    requestAnimationFrame(step);
  }
  function tick(id) {
    S.tasks[id] = (S.tasks[id] || 0) + 1; save(); renderRun();
    if (!S.bonus && doneCount() === TASKS.length) { S.bonus = true; save(); setTimeout(() => { celebrate('Monster day complete', 'All five done. +50 bonus and your streak is safe.'); award(50, $('[data-run-ring]')); }, 900); }
  }

  let toastT = 0;
  function toast(msg) {
    $('.run-toast')?.remove();
    const t = document.createElement('div'); t.className = 'run-toast'; t.setAttribute('role', 'status'); t.innerHTML = `${I.flame}<span>${esc(msg)}</span>`;
    document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600);
  }
  function celebrate(title, sub) {
    haptic([10, 40, 18]);
    const c = document.createElement('div'); c.className = 'celebrate'; c.setAttribute('role', 'status');
    c.innerHTML = `<div class="celebrate-card"><img src="/assets/ball.svg" alt="" width="44" height="44"><strong>${esc(title)}</strong><span>${esc(sub)}</span></div>`;
    document.body.append(c);
    if (!reduce) for (let k = 0; k < 18; k++) { const s = document.createElement('i'); s.className = 'spark'; s.style.setProperty('--a', (k / 18) * 360 + 'deg'); s.style.setProperty('--d', 90 + Math.random() * 70 + 'px'); s.style.animationDelay = Math.random() * 120 + 'ms'; c.firstChild.append(s); }
    setTimeout(() => c.classList.add('out'), 2300); setTimeout(() => c.remove(), 2700);
  }

  function runBarHTML() {
    return `<div class="runbar" data-runbar>
      <button class="run-streak" type="button" data-run-open aria-label="${S.streak}-day streak. Open today’s run">${I.flame}<b class="num">${S.streak}</b><span>day streak</span></button>
      <div class="run-level"><div class="run-level-top"><strong data-run-level></strong><span class="num" data-run-pts></span></div><span class="run-xp"><i data-run-xp></i></span></div>
      <button class="run-ring" type="button" data-run-open data-run-ring aria-label="Today’s run"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="arc" cx="18" cy="18" r="15.5" pathLength="100" data-run-arc/></svg><span class="num" data-run-count></span></button>
    </div>`;
  }
  function renderRun() {
    const li = levelOf(S.pts), [lo, name] = LEVELS[li], hi = LEVELS[li + 1]?.[0];
    $$('[data-run-level]').forEach((n) => { n.textContent = name; });
    $$('[data-run-pts]').forEach((n) => { n.textContent = hi ? `${hi - S.pts} to ${LEVELS[li + 1][1]}` : `${S.pts} pts`; });
    $$('[data-run-xp]').forEach((n) => { n.style.width = (hi ? ((S.pts - lo) / (hi - lo)) * 100 : 100) + '%'; });
    const d = doneCount();
    $$('[data-run-count]').forEach((n) => { n.textContent = `${d}/${TASKS.length}`; });
    $$('[data-run-arc]').forEach((n) => { n.style.strokeDasharray = `${(d / TASKS.length) * 100} 100`; });
    const rb = $('[data-rail-board]');
    if (rb) {
      const rows = BOARD.map(([n, t, p]) => ({ n, t, p })).concat([{ n: 'You', t: 'a1', p: S.pts, me: 1 }]).sort((x, y) => y.p - x.p), me = rows.findIndex((r) => r.me);
      const li = (r, i) => `<li class="${i < 3 ? 'medal-' + (i + 1) : ''}${r.me ? ' me' : ''}"><span class="pos">${i + 1}</span><span class="avatar ${r.t}">${r.me ? 'AK' : r.n.split(' ').map((w) => w[0]).join('')}</span><span class="name">${esc(r.n)}</span><span class="pts">${r.p}</span></li>`;
      rb.innerHTML = rows.slice(0, 3).map(li).join('') + (me > 3 ? '<li class="gap" aria-hidden="true"><span>···</span></li>' : '') + (me >= 3 ? li(rows[me], me) : '');
    }
    $$('[data-run-ring]').forEach((n) => n.classList.toggle('full', d === TASKS.length));
    const list = $('[data-run-list]');
    if (list) list.innerHTML = TASKS.map((t) => { const ok = taskDone(t), prog = t.need ? ` <span class="num muted">${Math.min(S.tasks[t.id] || 0, t.need)}/${t.need}</span>` : ''; const inner = `<span class="tick">${ok ? I.check : ''}</span><span>${esc(t.label)}${prog}</span>`; return `<li class="${ok ? 'ok' : ''}">${t.href && !ok ? `<a href="${t.href}">${inner}${I.arrow}</a>` : `<div>${inner}</div>`}</li>`; }).join('');
  }
  function runSheet() {
    let sh = $('#runSheet');
    if (!sh) {
      sh = document.createElement('div'); sh.className = 'sheet'; sh.id = 'runSheet'; sh.hidden = true;
      sh.innerHTML = `<section class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="runTitle"><div class="sheet-head"><h2 id="runTitle">Today’s run</h2><button class="icon-btn" type="button" data-close aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
        <p class="muted run-sheet-sub">Finish all five for a <strong>+50 bonus</strong> and keep your <strong>${S.streak}-day streak</strong> alive. Resets at midnight IST.</p><ol class="run-list" data-run-list></ol></section>`;
      document.body.append(sh);
      sh.addEventListener('click', (e) => { if (e.target === sh || e.target.closest('[data-close]')) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sh.hidden) close(); });
    }
    function close() { sh.classList.remove('open'); setTimeout(() => { sh.hidden = true; }, 220); document.documentElement.style.overflow = ''; }
    renderRun(); sh.hidden = false; requestAnimationFrame(() => sh.classList.add('open')); document.documentElement.style.overflow = 'hidden';
    $('[data-close]', sh).focus();
  }

  /* ---------------------------------------------------------------- cards */
  const head = (ico, kind, label, extra = '') => `<div class="mf-head"><span class="mf-kind mf-k-${kind}">${ico}${esc(label)}</span>${extra}</div>`;
  const pct = (v, i) => Math.round((v[i] / v.reduce((a, b) => a + b, 0)) * 100);

  function quickCard(q) {
    const ans = S.ans[q.id];
    return `<article class="mf-card mf-quick" data-kind="quick" data-id="${q.id}" aria-labelledby="h-${q.id}">
      ${head(I.bolt, 'quick', 'Quick-fire · ' + q.cat, `<span class="mf-clock" data-clock aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"/><circle class="arc" cx="18" cy="18" r="15.5" pathLength="100"/></svg><b class="num">15</b></span>`)}
      <h3 class="mf-q" id="h-${q.id}">${esc(q.q)}</h3>
      <div class="options mf-options" role="group" aria-labelledby="h-${q.id}">${q.o.map((o, i) => `<button class="option" type="button" data-opt="${i}"><span class="key">${'ABCD'[i]}</span><span class="mf-otext">${esc(o)}</span><span class="mf-share num" aria-hidden="true"></span></button>`).join('')}</div>
      <p class="mf-foot" data-foot aria-live="polite">${ans === undefined ? '<span class="muted">10 points. Answer inside 5 seconds for +5.</span>' : ''}</p>
    </article>`;
  }
  function pollCard(p) {
    return `<article class="mf-card" data-kind="poll" data-id="${p.id}" aria-labelledby="h-${p.id}">
      ${head(I.poll, 'poll', 'Fan poll', `<span class="mf-meta num">${fmt(p.v.reduce((a, b) => a + b, 0))} votes</span>`)}
      <h3 class="mf-q" id="h-${p.id}">${esc(p.q)}</h3>
      <div class="mf-bars" role="group" aria-labelledby="h-${p.id}">${p.o.map((o, i) => `<button class="mf-bar" type="button" data-opt="${i}"><i></i><span>${esc(o)}</span><b class="num"></b></button>`).join('')}</div>
      <p class="mf-foot" data-foot aria-live="polite"><span class="muted">Vote to see how fans split. +5 points.</span></p>
    </article>`;
  }
  function takeCard(t) {
    return `<article class="mf-card mf-take-card" data-kind="take" data-id="${t.id}" aria-labelledby="h-${t.id}">
      ${head(I.take, 'take', 'Hot take', `<span class="mf-meta num">${fmt(t.replies)} replies</span>`)}
      <h3 class="mf-take" id="h-${t.id}">“${esc(t.t)}”</h3>
      <div class="mf-sides" role="group" aria-labelledby="h-${t.id}"><button class="mf-side agree" type="button" data-opt="0">Agree</button><button class="mf-side disagree" type="button" data-opt="1">Disagree</button></div>
      <div class="mf-split" hidden><div class="mf-split-bar"><i class="a"></i><i class="d"></i></div><div class="mf-split-lbl num"><span></span><span></span></div></div>
      <p class="mf-foot" data-foot aria-live="polite"><span class="muted">Pick a side. +5 points.</span></p>
    </article>`;
  }
  function guessCard(g) {
    return `<article class="mf-card mf-guess" data-kind="guess" data-id="${g.id}" aria-labelledby="h-${g.id}">
      ${head(I.mask, 'guess', 'Guess the player', '<span class="mf-meta num" data-worth>30 pts</span>')}
      <h3 class="sr-only" id="h-${g.id}">Guess the player from the clues</h3>
      <ol class="mf-clues">${g.c.map((c, i) => `<li${i ? ' hidden' : ''}><span class="num">${i + 1}</span>${esc(c)}</li>`).join('')}</ol>
      <button class="text-link mf-more" type="button" data-more>Show another clue <span class="muted">(−10)</span></button>
      <div class="mf-chips" role="group" aria-labelledby="h-${g.id}">${g.o.map((o, i) => `<button class="chip" type="button" data-opt="${i}">${esc(o)}</button>`).join('')}</div>
      <p class="mf-foot" data-foot aria-live="polite"></p>
    </article>`;
  }
  function pickCard(k) {
    return `<article class="mf-card mf-pick" data-kind="pick" data-id="${k.id}" aria-labelledby="h-${k.id}">
      ${head(I.stumps, 'pick', 'Match Monster · BRC v CSK', '<span class="tag tag-open">Picks open</span>')}
      <h3 class="mf-q" id="h-${k.id}">${esc(k.q)}</h3>
      <div class="pick-pair" role="group" aria-labelledby="h-${k.id}">${k.o.map(([o, c], i) => `<button class="pick-btn" type="button" data-opt="${i}" aria-pressed="false" style="--team:${c}">${esc(o)}</button>`).join('')}</div>
      <p class="mf-foot" data-foot aria-live="polite"><span class="muted">Locks at the first ball. 10 points if you’re right.</span></p>
    </article>`;
  }
  function postCard(p) {
    const media = p.img ? `<img class="post-image" src="${p.img}" alt="" loading="lazy" decoding="async">` : p.meme ? `<div class="post-meme" role="img" aria-label="${esc(p.meme.join(' '))}">${esc(p.meme[0])}<span>${esc(p.meme[1])}</span></div>` : '';
    return `<article class="post mf-post" data-kind="post" data-id="${p.id}" aria-labelledby="h-${p.id}">
      <div class="post-head"><span class="avatar ${p.tone}" aria-hidden="true">${p.i}</span><span class="post-who"><strong>${esc(p.who)}</strong><span>@${esc(p.h)} · ${p.m}m ago</span></span></div>
      <h3 class="post-title" id="h-${p.id}">${esc(p.title)}</h3>${p.text ? `<p class="post-text">${esc(p.text)}</p>` : ''}${media}
      <div class="post-actions"><button type="button" data-like aria-pressed="false" aria-label="Applaud">${I.like}<span>${fmt(p.likes)}</span></button><a class="mf-reply" href="/feed/">${I.reply}<span>${fmt(p.replies)}</span></a><a class="mf-join" href="/feed/">Join the debate ${I.arrow}</a></div>
    </article>`;
  }
  function challengeCard(c) {
    return `<article class="mf-card mf-challenge" data-kind="challenge" data-id="${c.id}">
      ${head(I.swords, 'challenge', 'Challenge')}
      <div class="mf-vs"><span class="avatar ${c.tone}" aria-hidden="true">${c.i}</span><p><strong>${esc(c.who)}</strong> ${esc(c.line)}</p></div>
      <div class="mf-vs-score"><div><b class="num">${c.score}</b><span>their score</span></div><div><b class="num">${c.secs}s</b><span>their time</span></div><div><b class="num">?</b><span>yours</span></div></div>
      <a class="btn btn-ball btn-block" href="/daily-monster/">Beat ${esc(c.who.split(' ')[0])} in Daily Monster</a>
    </article>`;
  }
  function boardCard() {
    const rows = BOARD.map(([n, t, p]) => ({ n, t, p })).concat([{ n: 'You', t: 'a1', p: S.pts, me: 1 }]).sort((a, b) => b.p - a.p);
    const me = rows.findIndex((r) => r.me), above = rows[me - 1];
    const slice = rows.slice(Math.max(0, me - 2), me + 2);
    return `<article class="mf-card mf-board" data-kind="board">
      ${head(I.trophy, 'board', 'This week’s table')}
      <h3 class="mf-q">${above ? (() => { const g = above.p - S.pts + 1; return `You’re <span class="num">#${me + 1}</span>. <span class="num">${g}</span> point${g === 1 ? '' : 's'} to pass ${esc(above.n.replace(/\.$/, ''))}.`; })() : 'You’re top of the table.'}</h3>
      <ol class="board mf-mini">${slice.map((r) => `<li class="${r.me ? 'me' : ''}"><span class="pos">${rows.indexOf(r) + 1}</span><span class="avatar ${r.t}">${r.me ? 'AK' : r.n.split(' ').map((w) => w[0]).join('')}</span><span class="name">${esc(r.n)}</span><span class="pts">${r.p}</span></li>`).join('')}</ol>
      <p class="mf-foot"><span class="muted">Every quick-fire is worth 10. Keep scrolling and climb.</span></p>
    </article>`;
  }
  const RENDER = { quick: quickCard, poll: pollCard, take: takeCard, guess: guessCard, pick: pickCard, post: postCard, challenge: challengeCard, board: boardCard };

  /* ---------------------------------------------------------------- card behaviour */
  const clocks = new Map();
  const seen = new IntersectionObserver((ents) => ents.forEach((e) => {
    const card = e.target, c = clocks.get(card);
    if (!c) return;
    if (e.isIntersecting && e.intersectionRatio >= .6 && !c.done) c.start(); else c.pause();
  }), { threshold: [0, .6] });

  function bind(card) {
    const kind = card.dataset.kind, id = card.dataset.id;
    if (kind === 'quick') {
      const q = QUICK.find((x) => x.id === id), foot = $('[data-foot]', card), clk = $('[data-clock]', card), arc = $('.arc', clk), num = $('b', clk);
      let left = 15000, last = 0, raf = 0;
      const c = {
        done: false,
        start() { if (c.done || raf) return; last = performance.now(); clk.classList.add('on'); const f = (t) => { left -= t - last; last = t; const s = Math.max(0, Math.ceil(left / 1000)); num.textContent = s; arc.style.strokeDasharray = `${Math.max(0, left / 150)} 100`; clk.classList.toggle('low', left < 5000); if (left <= 0) { raf = 0; reveal(-1); return; } raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); },
        pause() { cancelAnimationFrame(raf); raf = 0; },
      };
      clocks.set(card, c);
      const reveal = (pick, btn) => {
        c.done = true; c.pause(); clk.classList.add('done');
        const right = pick === q.a, fans = q.fans, rest = 100 - fans, others = q.o.map((_, i) => i).filter((i) => i !== q.a);
        const shares = q.o.map((_, i) => (i === q.a ? fans : Math.round(rest * [.5, .3, .2][others.indexOf(i)])));
        $$('[data-opt]', card).forEach((b) => { const i = +b.dataset.opt; b.disabled = true; b.classList.toggle('correct', i === q.a); b.classList.toggle('wrong', i === pick && !right); $('.mf-share', b).textContent = shares[i] + '%'; b.style.setProperty('--share', shares[i] + '%'); b.classList.add('shown'); });
        S.ans[id] = pick; save();
        if (pick === -1) { foot.innerHTML = `<strong class="mf-bad">Time’s up.</strong> <span class="muted">${fans}% of fans got this one.</span>`; S.run = 0; save(); return; }
        tick('quick');
        if (right) {
          S.run++; S.best = Math.max(S.best, S.run); save();
          const fast = 15000 - left < 5000, n = fast ? 15 : 10;
          foot.innerHTML = `<strong class="mf-good">Correct${fast ? ', and fast' : ''}.</strong> <span class="muted">${fans < 50 ? `Only ${fans}% of fans knew this.` : `${fans}% of fans got it.`}</span>${S.run > 1 ? ` <span class="mf-runpill">${I.flame}${S.run} in a row</span>` : ''}`;
          award(n, btn, S.run === 3 ? 'Three in a row. You’re on fire.' : S.run === 5 ? 'Five straight. Daily Monster is calling.' : S.run === 10 ? 'Ten in a row. That’s a century of points.' : '');
          haptic(12);
        } else {
          S.run = 0; save();
          foot.innerHTML = `<strong class="mf-bad">Not this time.</strong> <span class="muted">It’s ${esc(q.o[q.a])}. ${fans}% of fans got it.</span>`;
          haptic([20, 30, 20]);
        }
      };
      if (S.ans[id] !== undefined) { reveal(S.ans[id]); foot.innerHTML = `<span class="muted">You answered this one already.</span>`; }
      else { $$('[data-opt]', card).forEach((b) => b.addEventListener('click', () => reveal(+b.dataset.opt, b))); seen.observe(card); }
    }
    if (kind === 'poll') {
      const p = POLLS.find((x) => x.id === id), foot = $('[data-foot]', card);
      const show = (i, btn) => {
        const v = p.v.slice(); v[i]++;
        card.classList.add('voted');
        $$('[data-opt]', card).forEach((b) => { const k = +b.dataset.opt, s = pct(v, k); b.disabled = true; b.setAttribute('aria-pressed', String(k === i)); $('b', b).textContent = s + '%'; requestAnimationFrame(() => { $('i', b).style.width = s + '%'; }); });
        const mine = pct(v, i), top = v.indexOf(Math.max(...v));
        foot.innerHTML = top === i ? `<span class="mf-good">You’re with the majority.</span> <span class="muted">${mine}% agree with you.</span>` : `<span class="mf-bad">Bold call.</span> <span class="muted">Only ${mine}% picked ${esc(p.o[i])}. <a class="text-link" href="/feed/">Defend it in Fan Feed</a></span>`;
        if (btn) { S.ans[id] = i; save(); tick('poll'); award(5, btn); haptic(); }
      };
      if (S.ans[id] !== undefined) show(S.ans[id]);
      else $$('[data-opt]', card).forEach((b) => b.addEventListener('click', () => show(+b.dataset.opt, b)));
    }
    if (kind === 'take') {
      const t = TAKES.find((x) => x.id === id), foot = $('[data-foot]', card), split = $('.mf-split', card);
      const show = (i, btn) => {
        $$('[data-opt]', card).forEach((b) => { b.disabled = true; b.setAttribute('aria-pressed', String(+b.dataset.opt === i)); });
        split.hidden = false;
        const ag = t.agree, [la, ld] = $$('.mf-split-lbl span', card);
        la.textContent = `${ag}% agree`; ld.textContent = `${100 - ag}% disagree`;
        requestAnimationFrame(() => { $('.a', split).style.width = ag + '%'; $('.d', split).style.width = 100 - ag + '%'; });
        const withMe = i === 0 ? ag : 100 - ag;
        foot.innerHTML = `<span class="${withMe >= 50 ? 'mf-good' : 'mf-bad'}">${withMe >= 50 ? 'Most fans are with you.' : 'You’re in the minority.'}</span> <a class="text-link" href="/feed/">${fmt(t.replies)} fans are arguing it ${I.arrow}</a>`;
        if (btn) { S.ans[id] = i; save(); tick('take'); award(5, btn); haptic(); }
      };
      if (S.ans[id] !== undefined) show(S.ans[id]);
      else $$('[data-opt]', card).forEach((b) => b.addEventListener('click', () => show(+b.dataset.opt, b)));
    }
    if (kind === 'guess') {
      const g = GUESS.find((x) => x.id === id), foot = $('[data-foot]', card), more = $('[data-more]', card), worth = $('[data-worth]', card);
      let clues = 1;
      const pts = () => 40 - clues * 10;
      more.addEventListener('click', () => { const hid = $$('.mf-clues li[hidden]', card)[0]; if (!hid) return; hid.hidden = false; clues++; worth.textContent = pts() + ' pts'; if (!$('.mf-clues li[hidden]', card)) more.hidden = true; haptic(); });
      const show = (i, btn) => {
        $$('.mf-clues li', card).forEach((l) => { l.hidden = false; }); more.hidden = true;
        $$('[data-opt]', card).forEach((b) => { const k = +b.dataset.opt; b.disabled = true; b.classList.toggle('right', k === g.a); b.classList.toggle('miss', k === i && i !== g.a); });
        if (!btn) { foot.innerHTML = '<span class="muted">You’ve played this one.</span>'; return; }
        S.ans[id] = i; save();
        if (i === g.a) { foot.innerHTML = `<strong class="mf-good">It’s ${esc(g.o[g.a])}.</strong> <span class="muted">Got it in ${clues} clue${clues > 1 ? 's' : ''}.</span>`; award(pts(), btn); haptic(12); }
        else { foot.innerHTML = `<strong class="mf-bad">It was ${esc(g.o[g.a])}.</strong> <span class="muted">Next one’s yours.</span>`; haptic([20, 30, 20]); }
      };
      if (S.ans[id] !== undefined) show(S.ans[id]);
      else $$('[data-opt]', card).forEach((b) => b.addEventListener('click', () => show(+b.dataset.opt, b)));
    }
    if (kind === 'pick') {
      const k = PICKS.find((x) => x.id === id), foot = $('[data-foot]', card);
      let picks = {}; try { picks = JSON.parse(localStorage.getItem('cm-match-picks') || '{}'); } catch {}
      const show = (i, btn) => {
        $$('[data-opt]', card).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.opt === i)));
        foot.innerHTML = `<span class="mf-good">Saved: ${esc(k.o[i][0])}.</span> <span class="muted">${k.v[i]}% of fans agree. Change it any time before the first ball.</span> <a class="text-link" href="/match-monster/?view=match&amp;m=brc">All five picks ${I.arrow}</a>`;
        if (btn) { const first = picks[k.store] === undefined; picks[k.store] = k.o[i][0]; try { localStorage.setItem('cm-match-picks', JSON.stringify(picks)); } catch {} if (first) { S.tasks.pick = 1; save(); renderRun(); award(5, btn); } haptic(); }
      };
      const cur = k.o.findIndex(([o]) => o === picks[k.store]);
      if (cur >= 0) show(cur);
      $$('[data-opt]', card).forEach((b) => b.addEventListener('click', () => show(+b.dataset.opt, b)));
    }
    if (kind === 'post') {
      const b = $('[data-like]', card), p = POSTS.find((x) => x.id === id);
      b.addEventListener('click', () => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); $('span', b).textContent = fmt(p.likes + (on ? 1 : 0)); if (on) haptic(10); });
    }
  }

  /* ---------------------------------------------------------------- the endless stream */
  function cardAt(n) {
    const kind = RHYTHM[n % RHYTHM.length], pool = POOLS[kind];
    const used = RHYTHM.slice(0, n % RHYTHM.length).filter((k) => k === kind).length + Math.floor(n / RHYTHM.length) * RHYTHM.filter((k) => k === kind).length;
    if (used >= pool.length) return null;
    return { kind, item: pool[used] };
  }
  const TOTAL = (() => { let n = 0; while (n < 400 && (cardAt(n) || n < RHYTHM.length * 2)) n++; let last = 0; for (let k = 0; k < n; k++) if (cardAt(k)) last = k; return last + 1; })();

  function mountStream(box, { limit = Infinity, startAt = 0 } = {}) {
    let n = startAt, out = 0;
    const end = document.createElement('div'); end.className = 'mf-sentinel'; box.after(end);
    const more = () => {
      let added = 0;
      while (added < 6 && n < TOTAL && out < limit) {
        const c = cardAt(n++); if (!c) continue;
        box.insertAdjacentHTML('beforeend', RENDER[c.kind](c.item)); bind(box.lastElementChild); added++; out++;
      }
      if (n >= TOTAL || out >= limit) {
        io.disconnect(); end.remove();
        if (limit === Infinity) box.insertAdjacentHTML('beforeend', `<div class="mf-end"><img src="/assets/ball.svg" alt="" width="40" height="40"><h3>That’s stumps for today’s feed.</h3><p class="muted">New quick-fires, polls and takes drop at midnight. Don’t break your <strong class="num">${S.streak}-day</strong> streak.</p><div class="mf-end-actions"><a class="btn btn-ball" href="/daily-monster/">Play Daily Monster</a><a class="btn" href="/feed/">Open Fan Feed</a></div></div>`);
      }
    };
    const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) more(); }, { rootMargin: '900px 0px' });
    more(); io.observe(end);
  }

  // "New posts" pill: a couple of fresh takes arrive while you read
  function newPostsPill(box) {
    const fresh = [
      { id: 'f-new1', i: 'KA', tone: 'a5', who: 'Kabir A.', h: 'kabir_inswing', m: 0, title: 'Toss just happened in the women’s game. Batting first on a slow deck feels wrong.', likes: 12, replies: 4 },
      { id: 'f-new2', i: 'IR', tone: 'a3', who: 'Isha R.', h: 'isha_reverse', m: 1, title: 'Who else got the hat-trick question? I panicked and picked Malinga.', likes: 31, replies: 17 },
    ];
    POSTS.push(...fresh);
    setTimeout(() => {
      if (!box.isConnected) return;
      const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'mf-newpill';
      pill.innerHTML = `${I.up}<span class="faces"><span class="avatar a5">KA</span><span class="avatar a3">IR</span></span>2 new takes`;
      document.body.append(pill);
      const vis = () => { const r = box.getBoundingClientRect(); pill.classList.toggle('show', r.top < innerHeight * .4 && r.bottom > innerHeight); };
      addEventListener('scroll', vis, { passive: true }); vis();
      pill.addEventListener('click', () => {
        fresh.slice().reverse().forEach((p) => { box.insertAdjacentHTML('afterbegin', postCard(p)); const c = box.firstElementChild; bind(c); c.classList.add('mf-fresh'); });
        removeEventListener('scroll', vis); pill.remove();
        scrollTo({ top: box.getBoundingClientRect().top + scrollY - 140, behavior: reduce ? 'auto' : 'smooth' });
      });
    }, 22000);
  }

  // A line that keeps the room feeling full
  function liveTicker(node) {
    const lines = ['Riya M. just scored 48 in Daily Monster', 'Dev S. voted Dhoni as the greatest finisher', '312 fans are arguing about India’s openers', 'Priya P. is on a 7-answer run', 'Picks for BRC v CSK lock at 7:30 PM', 'Nikhil K.’s DLS meme just passed 600 applause'];
    let i = 0;
    const set = () => { node.classList.remove('in'); void node.offsetWidth; node.textContent = lines[i++ % lines.length]; node.classList.add('in'); };
    set(); if (!reduce) setInterval(set, 4200);
  }

  /* ---------------------------------------------------------------- mount per page */
  paintPoints();
  addEventListener('click', (e) => { if (e.target.closest('[data-run-open]')) runSheet(); });

  if (page === 'home') {
    const feed = $('#monsterFeed');
    if (feed) {
      $('[data-run-slot]')?.insertAdjacentHTML('beforeend', runBarHTML());
      // desktop: the run bar lives at the top of the side rail, so nothing floats over the feed column
      const bar = $('#monsterFeed').closest('.mf-wrap').querySelector('.runbar'), slot = $('[data-run-slot]'), rail = $('.mf-rail-in');
      const wide = matchMedia('(min-width: 1100px)');
      const place = () => { if (wide.matches && rail) rail.prepend(bar); else slot.append(bar); };
      place(); wide.addEventListener?.('change', place);
      mountStream(feed); newPostsPill(feed);
      const tk = $('[data-live-ticker]'); if (tk) liveTicker(tk);
    }
  }
  if (page === 'feed') {
    const list = $('#feedPosts');
    $('.feed-title')?.insertAdjacentHTML('afterend', runBarHTML());
    // weave playable cards between the fan posts whenever the feed (re)renders on "All"
    let n = 0;
    const weave = () => {
      if (!list || $('[data-filter="all"]')?.getAttribute('aria-pressed') !== 'true' || $('.mf-card', list)) return;
      const posts = $$(':scope > .post', list);
      if (posts.length < 2) return;
      const kinds = ['quick', 'poll', 'take', 'quick', 'guess', 'quick', 'pick'];
      const pools = { quick: QUICK.slice(6), poll: POLLS.slice(2), take: TAKES.slice(1), guess: GUESS.slice(2), pick: PICKS.slice(1) };
      const used = {};
      posts.forEach((p, i) => {
        if (i % 2 !== 1) return;
        const k = kinds[n++ % kinds.length], item = pools[k][(used[k] = (used[k] || 0) + 1) - 1];
        if (!item) return;
        p.insertAdjacentHTML('afterend', RENDER[k](item)); bind(p.nextElementSibling);
      });
      n = 0;
    };
    if (list) new MutationObserver(() => { if (!$('.mf-card', list)) setTimeout(weave, 0); }).observe(list, { childList: true });
  }
  if (page === 'daily') {
    // finishing Daily Monster ticks the run and hands you straight to the next thing to play
    const res = $('#dailyResult');
    if (res) {
      const done = () => {
        if (res.hidden || res.dataset.mfDone) return;
        res.dataset.mfDone = '1';
        if (!S.tasks.quiz) tick('quiz');
        res.insertAdjacentHTML('beforeend', `<section class="mf-next" aria-labelledby="nextTitle">${runBarHTML()}<span class="eyebrow">Keep your run going</span><h2 class="h2" id="nextTitle">The Monster Feed is waiting.</h2><div class="mf-stream" id="nextStream"></div><a class="btn btn-block" href="/">Open the full Monster Feed</a></section>`);
        renderRun(); mountStream($('#nextStream'), { limit: 3, startAt: 2 });
      };
      new MutationObserver(done).observe(res, { attributes: true, attributeFilter: ['hidden'] }); done();
    }
  }
  // the bar tucks away on scroll only while it's pinned; in its normal place it simply scrolls with the page
  $$('.runbar').forEach((bar) => {
    const check = () => {
      if (getComputedStyle(bar).position !== 'sticky') { bar.classList.remove('stuck'); return; }
      const top = parseFloat(getComputedStyle(bar).top) || 0;
      bar.classList.toggle('stuck', bar.getBoundingClientRect().top <= top + 1 && scrollY > 0);
    };
    addEventListener('scroll', check, { passive: true }); check();
  });
  renderRun();
  window.__cmRun = { state: () => S, total: TOTAL };
})();
