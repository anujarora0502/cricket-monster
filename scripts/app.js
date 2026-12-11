(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const isGuest = !window.CM_SESSION;
  const batter = (k) => dispatchEvent(new CustomEvent('cm:batter', { detail: k }));   // the batter at the crease reacts (feed)
  if ($('.site-header .brand')) { try { sessionStorage.setItem('cm-brand-intro', '1'); } catch (e) {} }
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // readable lettering on a team colour: dark on light colours (e.g. CSK yellow), white on dark ones
  const teamInk = (hex) => { const n = parseInt(String(hex).slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.3 ? '#1a1400' : '#fff'; };
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtCount = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'K' : String(n));
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (s) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(pad).join(':');
  const mmss = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  const haptic = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    lock: '<svg class="lock-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    ball: '<img src="/assets/ball.svg" alt="" width="44" height="44">',
  };
  const ME = (() => {
    const x = window.CM_SESSION || {};
    const name = (x.name || '').trim() || 'Cricket fan';
    const ini = name.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'CM';
    return { name, handle: x.username || 'fan', email: x.email || '', initials: ini };
  })();
  const paintMe = () => {
    if (isGuest) return;
    $$('.account-link .avatar, .tab-avatar, .composer .avatar, .board .me .avatar, .profile-head .avatar').forEach((n) => { n.textContent = ME.initials; });
    $$('.account-link').forEach((a) => a.setAttribute('aria-label', `Your profile, ${ME.name}`));
    const h = $('.profile-head h1'); if (h) h.textContent = ME.name;
  };
  /* ---------- Guests: browse freely, sign in at the moment you act ---------- */
  const here = () => location.pathname + location.search + location.hash;
  const signInUrl = (why, signup) => `/sign-in/?${signup ? 'mode=signup&' : ''}next=${encodeURIComponent(here())}${why ? '&why=' + why : ''}`;
  const GATE = {
    applaud: ['Back this take', 'Log in to applaud posts you agree with.'],
    reply: ['Join the conversation', 'Log in to reply to posts.'],
    post: ['Share your take', 'Log in to post to the feed.'],
    report: ['Report this post', 'Log in so we can review your report.'],
    daily: ['Play today’s Daily Monster', 'Log in to play. Six questions, one over, ninety seconds, and your runs go straight onto today’s leaderboard.'],
    picks: ['Make your picks', 'Log in to make your picks. They lock at the first ball and score you points.'],
  };
  function gate(why) {
    let sheet = $('#gateSheet');
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'sheet'; sheet.id = 'gateSheet'; sheet.hidden = true;
      sheet.innerHTML = `<section class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="gateTitle"><div class="sheet-head"><h2 id="gateTitle"></h2><button class="icon-btn" type="button" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><p class="gate-text"></p><div class="gate-actions"><a class="btn btn-ball btn-lg btn-block" data-gate-login>Log in</a><a class="btn btn-lg btn-block" data-gate-signup>Create an account</a></div><p class="gate-note">It takes ten seconds. Any email works for now.</p></section>`;
      document.body.appendChild(sheet);
      sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) closeSheet(sheet); });
    }
    const [title, text] = GATE[why] || ['Log in to continue', 'Log in to do that.'];
    $('#gateTitle', sheet).textContent = title; $('.gate-text', sheet).textContent = text;
    $('[data-gate-login]', sheet).href = signInUrl(why); $('[data-gate-signup]', sheet).href = signInUrl(why, true);
    openSheet(sheet);
  }
  if (isGuest) {
    $$('.account-link').forEach((a) => { a.href = signInUrl(); a.classList.add('as-login'); a.setAttribute('aria-label', 'Log in'); a.innerHTML = '<span class="login-pill">Log in</span>'; });
    $$('.points-chip').forEach((n) => { n.hidden = true; });
    $$('[data-nav="profile"]').forEach((a) => { a.href = signInUrl(); a.setAttribute('aria-label', 'Log in'); const l = $('.lbl', a); if (l) l.textContent = 'Log in'; const av = $('.tab-avatar', a); if (av) { av.textContent = ''; av.classList.add('guest'); } });
    $$('.board .me').forEach((n) => { n.hidden = true; });
    const lb = $('.today-lb'); if (lb) { lb.innerHTML = '<img src="/assets/ball.svg" alt="" width="30" height="30">'; const meta = lb.parentElement.querySelector('.today-meta'); if (meta) meta.textContent = 'Play today to get ranked'; }
  }
  const initials = (name) => name.replace(/^You · /, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const tone = (name) => 'a' + ((name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 5) + 1);

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  const effectiveTheme = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const syncThemeLabel = () => $$('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-label', effectiveTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'));
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('cm-theme', next); } catch {}
    syncThemeLabel();
  }));
  syncThemeLabel();

  /* ---------- Header ---------- */
  const header = $('.site-header');
  const onScroll = () => header?.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(message) {
    $('.toast')?.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.innerHTML = `${ICON.check}<span>${esc(message)}</span>`;
    document.body.appendChild(t);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.remove(), 2200);
  }

  /* ---------- Sheets (bottom sheet on phones, dialog on desktop) ---------- */
  let lastFocus = null;
  function openSheet(sheet) {
    if (!sheet) return;
    lastFocus = document.activeElement;
    sheet.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => sheet.querySelector('textarea, input:not([type=radio]), .btn-primary')?.focus(), 60);
  }
  function closeSheet(sheet) {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    document.body.style.overflow = '';
    lastFocus?.focus?.();
  }
  $$('.sheet').forEach((sheet) => {
    sheet.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('[data-close]')) closeSheet(sheet); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.sheet:not([hidden])').forEach(closeSheet);
  });
  $('[data-submit-report]')?.addEventListener('click', () => { closeSheet($('#reportSheet')); toast('Report sent. Thanks for keeping it clean.'); });

  /* ---------- Clocks ---------- */
  const opened = Date.now();
  const istNow = () => new Date(Date.now() + 5.5 * 3600 * 1000);
  const istDate = istNow().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const secsToIstMidnight = () => { const n = istNow(); return 86400 - (n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds()); };
  $$('[data-ist-date]').forEach((n) => { n.textContent = istDate; });
  const tick = () => {
    $$('[data-countdown]').forEach((n) => { n.textContent = hms(Math.max(0, Number(n.dataset.countdown) - Math.floor((Date.now() - opened) / 1000))); });
    $$('[data-closes]').forEach((n) => { n.textContent = hms(secsToIstMidnight()); });
  };
  tick();
  setInterval(tick, 1000);

  /* =========================================================
     FEED
     ========================================================= */
  const TYPE_LABELS = { discussion: 'Discussion', performance: 'Performance', opinion: 'Opinion', meme: 'Meme' };
  const TYPE_ICONS = {
    discussion: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.3 4.4c2.2 2.4 2.2 12.8 0 15.2M15.7 4.4c-2.2 2.4-2.2 12.8 0 15.2"/></svg>',
    performance: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 3.2l6.2 6.2-8.6 8.6a2 2 0 0 1-2.8 0L6 14.6a2 2 0 0 1 0-2.8z"/><path d="M7.4 16.6 3.2 20.8"/></svg>',
    opinion: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 12V4.5a1.5 1.5 0 0 1 3 0V12"/><path d="M13.5 10.5a1.5 1.5 0 0 1 3 0V12a1.5 1.5 0 0 1 3 0v2.5A6.5 6.5 0 0 1 13 21h-1a6 6 0 0 1-5.3-3.2L5 14.5a1.5 1.5 0 0 1 2.5-1.6l3 2.6"/></svg>',
    meme: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
  };
  const FEED_ICONS = {
    comment: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/></svg>',
    like: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 21a5.5 5.5 0 0 1-5.5-5.5V10a1.4 1.4 0 0 1 2.8 0v2.5"/><path d="M6.8 10V6.5a1.4 1.4 0 0 1 2.8 0V11"/><path d="M9.6 9.5V5a1.4 1.4 0 0 1 2.8 0v6"/><path d="M12.4 8.5a1.4 1.4 0 0 1 2.8 0V15a6 6 0 0 1-5.7 6"/><path d="M17 3.5l.8-1.3M19.6 6.2l1.4-.6M19.5 9.8h1.5"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
  };
  const PROMPTS = ['Who’s your player of the match?', 'Best spell you’ve seen this week?', 'Your XI for the next Test?', 'Which chase will you remember?', 'Hot take on the impact-player rule?'];
  const posts = [
    { id: 'impact-player', initials: 'RM', tone: 'a2', author: 'Riya M.', handle: 'riya_bowls', minutes: 18, type: 'discussion', title: 'Has the impact-player rule changed the soul of the IPL?', text: 'Teams are more flexible and chases feel open till the last over, but are we losing the genuine all-rounder? Where do you stand?', likes: 128, comments: 47 },
    { id: 'spell', initials: 'AK', tone: 'a1', author: 'Arjun K.', handle: 'arjun_k_42', minutes: 52, type: 'performance', title: 'The spell that turned the match.', text: '4-0-19-3 through the middle overs. Set the batter up with two outswingers, then the yorker. Masterclass.', likes: 86, comments: 21, image: '/assets/stadium.webp', alt: 'A floodlit cricket ground at night' },
    { id: 'meme-dls', initials: 'NK', tone: 'a3', author: 'Nikhil K.', handle: 'nikhil_cover', minutes: 95, type: 'meme', title: 'Me explaining DLS to my family', text: 'Every single rain delay.', meme: ['Target revised to 147', 'from 31 balls. Trust me.'], likes: 642, comments: 58 },
    { id: 'fielding', initials: 'DS', tone: 'a4', author: 'Dev S.', handle: 'devsays', minutes: 140, type: 'opinion', title: 'Fielding is still the most underrated skill.', text: 'We celebrate big scores and five-fors, but a direct hit from deep midwicket changes games just as often. Saving 15 runs is a fifty.', likes: 72, comments: 29 },
    { id: 'openers', initials: 'PP', tone: 'a5', author: 'Priya P.', handle: 'priya_pitchside', minutes: 210, type: 'discussion', title: 'Will India’s new opening pair work long term?', text: 'One aggressive, one anchor. Powerplay numbers look great but I want to see them against quality swing in England.', likes: 214, comments: 312 },
    { id: 'keeper', initials: 'AS', tone: 'a3', author: 'Anish S.', handle: 'anish_stumped', minutes: 320, type: 'performance', title: 'That stumping was 0.08 seconds.', text: 'Ball hit the gloves, bails were off before the batter even turned. Best hands in world cricket right now.', likes: 391, comments: 44 },
    { id: 'test-cricket', initials: 'SG', tone: 'a2', author: 'Sneha G.', handle: 'sneha_slip', minutes: 460, type: 'opinion', title: 'Test cricket is having its best era.', text: 'Results in almost every match, aggressive declarations, and fourth-innings chases that actually go down to the wire.', likes: 157, comments: 63 },
    { id: 'meme-nets', initials: 'VK', tone: 'a4', author: 'Vikram K.', handle: 'vik_yorker', minutes: 600, type: 'meme', title: 'Net bowlers be like', text: 'One good ball and you start practising your celebration.', meme: ['Bowled him once', 'in nets. Selection pending.'], likes: 523, comments: 37 },
  ];
  const timeAgo = (m) => (m < 1 ? 'now' : m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ago`);

  // A feed of cards, each type with its own character: a question to answer, a performance with its
  // figures on a scoreboard strip and the photo edge to edge, a hot take as a pull-quote, a meme that looks like one.
  function postMarkup(p) {
    const fig = p.type === 'performance' ? /\b(\d{1,2})-(\d{1,2})-(\d{1,3})-(\d{1,2})\b/.exec(`${p.title} ${p.text || ''}`) : null;
    const stat = fig ? `<div class="fp-stat" role="img" aria-label="Bowling figures ${fig[1]} overs, ${fig[2]} maidens, ${fig[3]} runs, ${fig[4]} wickets">${['Overs', 'Maidens', 'Runs', 'Wickets'].map((l, i) => `<span><b class="num">${fig[i + 1]}</b><small>${l}</small></span>`).join('')}</div>` : '';
    const media = p.image
      ? `<figure class="fp-media"><img src="${p.image}" alt="${esc(p.alt || '')}" loading="lazy" decoding="async"></figure>`
      : p.meme ? `<div class="fp-memeimg" role="img" aria-label="Meme: ${esc(p.meme.join(' '))}"><span>${esc(p.meme[0])}</span><span>${esc(p.meme[1])}</span></div>` : '';
    const text = p.text && p.text !== p.title ? `<p class="post-text">${esc(p.text)}</p>` : '';
    return `<article class="post fp fp-${p.type}" id="${p.id}" data-post-id="${p.id}" aria-labelledby="t-${p.id}">
      <header class="fp-head">
        <span class="avatar ${p.tone}" aria-hidden="true">${esc(p.initials)}</span>
        <span class="fp-who"><strong>${esc(p.author)}</strong><span>@${esc(p.handle)} · ${timeAgo(p.minutes).replace(' ago', '')}</span></span>
        <span class="fp-tag fp-tag-${p.type}">${TYPE_LABELS[p.type]}</span>
        <button class="post-menu" type="button" data-report aria-label="Report post by ${esc(p.author)}">${FEED_ICONS.more}</button>
      </header>
      <div class="fp-body"><h3 class="post-title" id="t-${p.id}">${esc(p.title)}</h3>${p.type === 'meme' ? '' : text}</div>
      ${stat}${media}${p.type === 'meme' ? text : ''}
      <footer class="post-actions">
        <button type="button" data-like aria-pressed="${p.liked ? 'true' : 'false'}" aria-label="Applaud, ${p.likes} applause">${FEED_ICONS.like}<span>${fmtCount(p.likes)}</span></button>
        <button type="button" data-comments aria-haspopup="dialog" aria-expanded="false" aria-label="${p.comments} replies">${FEED_ICONS.comment}<span>${fmtCount(p.comments)}</span></button>
        <button type="button" class="fp-share" data-share aria-label="Share post">${FEED_ICONS.share}</button>
      </footer>
      ${teaser(p)}
    </article>`;
  }

  /* ---------- replies: a thread that opens over the feed (a sheet on phones, a side panel on desktop) ---------- */
  const R_ = (initials, tone, author, handle, minutes, text, likes = 0, replies = []) => ({ initials, tone, author, handle, minutes, text, likes, replies });
  const REPLIES = {
    'impact-player': [
      R_('DS', 'a4', 'Dev S.', 'devsays', 12, 'It’s killed the genuine all-rounder. Why bowl your number seven when you can bring in a specialist?', 41, [
        R_('RM', 'a2', 'Riya M.', 'riya_bowls', 9, 'Exactly my worry. Hardik types become a luxury, not a need.', 12),
        R_('AK', 'a1', 'Arjun K.', 'arjun_k_42', 6, 'Counterpoint: it’s why 220 chases are alive now. I’m not complaining.', 8),
      ]),
      R_('PP', 'a5', 'Priya P.', 'priya_pitchside', 15, 'Keep it for the IPL, keep it away from internationals. Different formats, different jobs.', 27),
      R_('NK', 'a3', 'Nikhil K.', 'nikhil_cover', 31, 'Death overs are a batting party now. Bowlers need something back. Two bouncers an over, maybe?', 19),
      R_('SG', 'a2', 'Sneha G.', 'sneha_slip', 44, 'Fans wanted runs. Fans got runs. Nobody asked the bowlers.', 33),
    ],
    spell: [
      R_('DS', 'a4', 'Dev S.', 'devsays', 12, 'The planning was spot on. Pressure built over several overs, then the yorker.', 24, [
        R_('NM', 'a2', 'Neha M.', 'neha_m', 9, 'That was the moment the game turned for me.', 7),
      ]),
      R_('VK', 'a4', 'Vikram K.', 'vik_yorker', 20, 'Two outswingers and then the one that comes back. Textbook set-up.', 15),
      R_('AS', 'a3', 'Anish S.', 'anish_stumped', 37, 'Nineteen runs in four overs in this era is absurd. Best spell of the season.', 11),
    ],
    'meme-dls': [
      R_('PP', 'a5', 'Priya P.', 'priya_pitchside', 30, 'My dad still thinks it’s a conspiracy.', 88, [
        R_('NK', 'a3', 'Nikhil K.', 'nikhil_cover', 24, 'Every family has one. Mine has three.', 40),
      ]),
      R_('RM', 'a2', 'Riya M.', 'riya_bowls', 52, 'Resources remaining. Wickets in hand. Trust me.', 61),
      R_('DS', 'a4', 'Dev S.', 'devsays', 70, 'Me nodding like I understood the par score.', 37),
    ],
    fielding: [
      R_('AS', 'a3', 'Anish S.', 'anish_stumped', 25, 'A direct hit from deep midwicket is worth more than a fifty in a chase. Fully agree.', 18),
      R_('AK', 'a1', 'Arjun K.', 'arjun_k_42', 48, 'Fielding stats are still terrible. Runs saved should be on every scorecard.', 22, [
        R_('SG', 'a2', 'Sneha G.', 'sneha_slip', 40, 'Some broadcasters show it now. Needs to be standard.', 6),
      ]),
      R_('VK', 'a4', 'Vikram K.', 'vik_yorker', 90, 'Jonty would like a word.', 30),
    ],
    openers: [
      R_('RM', 'a2', 'Riya M.', 'riya_bowls', 18, 'Great in India. England in May is the real exam.', 54, [
        R_('PP', 'a5', 'Priya P.', 'priya_pitchside', 14, 'That’s exactly my point. Duke ball, overcast, 10:30 start.', 21),
        R_('DS', 'a4', 'Dev S.', 'devsays', 10, 'The anchor has the technique. The other one has to survive the first hour.', 9),
      ]),
      R_('NK', 'a3', 'Nikhil K.', 'nikhil_cover', 40, 'One aggressive, one anchor is the right shape. Give them a full series.', 33),
      R_('AS', 'a3', 'Anish S.', 'anish_stumped', 75, 'Powerplay average is great but look at the dismissals: all edges to the slips.', 17),
    ],
    keeper: [
      R_('SG', 'a2', 'Sneha G.', 'sneha_slip', 20, 'Watched it frame by frame. The bails were off before the back foot even lifted.', 45),
      R_('VK', 'a4', 'Vikram K.', 'vik_yorker', 60, 'Best hands in the world right now. Not close.', 28, [
        R_('AK', 'a1', 'Arjun K.', 'arjun_k_42', 55, 'Standing up to the quicks too. Absurd.', 10),
      ]),
    ],
    'test-cricket': [
      R_('PP', 'a5', 'Priya P.', 'priya_pitchside', 33, 'Fourth-innings chases going down to the last hour. Nothing in sport beats it.', 39),
      R_('DS', 'a4', 'Dev S.', 'devsays', 80, 'Results in every match because teams finally attack on day one.', 21),
      R_('NM', 'a2', 'Neha M.', 'neha_m', 120, 'Now schedule more than two-match series, please.', 47),
    ],
    'meme-nets': [
      R_('AS', 'a3', 'Anish S.', 'anish_stumped', 45, 'Bowled the captain once in 2019. Still bring it up.', 72, [
        R_('VK', 'a4', 'Vikram K.', 'vik_yorker', 40, 'As you should.', 25),
      ]),
      R_('RM', 'a2', 'Riya M.', 'riya_bowls', 90, 'The celebration practised more than the run-up.', 38),
    ],
  };
  // more replies for "Show more", shared by every post
  const MORE = [
    R_('KT', 'a1', 'Kabir T.', 'kabir_t', 150, 'Saving this thread. Good takes all round.', 4),
    R_('MJ', 'a5', 'Meera J.', 'meera_j', 190, 'Late to this but I agree with the top reply.', 2),
    R_('RS', 'a3', 'Rohan S.', 'rohan_s', 240, 'Watched the highlights twice because of this post.', 3),
    R_('TA', 'a2', 'Tara A.', 'tara_a', 300, 'Strong take. Not sure I agree, but strong.', 1),
  ];
  const ICON_SEND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>';
  const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ago = (m) => (m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`);
  const thread = { post: null, list: [], sort: 'top', replyTo: null, shownMore: 0, el: null, lastFocus: null };

  function replyHTML(r, depth = 0) {
    const kids = r.replies || [];
    const hide = kids.length > 1 && !r.open ? kids.length - 1 : 0;
    return `<li class="reply${r.fresh ? ' fresh' : ''}" data-rid="${r.id}">
      <span class="avatar ${r.tone}" aria-hidden="true">${esc(r.initials)}</span>
      <div class="reply-body">
        <p class="reply-meta"><strong>${esc(r.author)}</strong><span>@${esc(r.handle)} · ${ago(r.minutes)}</span></p>
        <p class="reply-text">${esc(r.text)}</p>
        <div class="reply-actions">
          <button type="button" data-clap aria-pressed="${r.liked ? 'true' : 'false'}" aria-label="Applaud ${esc(r.author)}’s reply, ${r.likes} applause">${FEED_ICONS.like}<span>${r.likes ? fmtCount(r.likes) : ''}</span></button>
          ${depth ? '' : `<button type="button" data-reply-to aria-label="Reply to ${esc(r.author)}">Reply</button>`}
        </div>
        ${kids.length ? `<ol class="reply-kids">${kids.slice(0, kids.length - hide).map((k) => replyHTML(k, 1)).join('')}</ol>${hide ? `<button type="button" class="reply-expand" data-expand>View ${hide} more ${hide === 1 ? 'reply' : 'replies'}</button>` : ''}` : ''}
      </div>
    </li>`;
  }
  let ridSeq = 0;
  const withIds = (arr) => arr.map((r) => ({ ...r, id: 'r' + ++ridSeq, replies: withIds(r.replies || []) }));
  const findReply = (arr, id) => { for (const r of arr) { if (r.id === id) return r; const k = findReply(r.replies || [], id); if (k) return k; } return null; };

  function ensureThread() {
    if (thread.el) return thread.el;
    const el = document.createElement('div');
    el.className = 'thread'; el.id = 'thread'; el.hidden = true;
    el.innerHTML = `<div class="thread-scrim" data-close></div>
      <section class="thread-panel" role="dialog" aria-modal="true" aria-labelledby="threadTitle">
        <header class="thread-head"><span class="thread-grab" aria-hidden="true"></span><h2 id="threadTitle">Replies <span class="num" id="threadCount"></span></h2><button class="icon-btn" type="button" data-close aria-label="Close replies">${ICON_CLOSE}</button></header>
        <div class="thread-scroll" id="threadScroll">
          <div class="thread-post" id="threadPost"></div>
          <div class="thread-sort" role="group" aria-label="Sort replies"><button type="button" data-sort="top" aria-pressed="true">Top</button><button type="button" data-sort="new" aria-pressed="false">Newest</button></div>
          <ol class="thread-list" id="threadList" aria-live="polite"></ol>
          <div class="thread-end" id="threadEnd"></div>
        </div>
        <form class="thread-compose" id="threadCompose" novalidate>
          <div class="replying" id="replying" hidden><span></span><button type="button" data-cancel-reply aria-label="Stop replying to this person">${ICON_CLOSE}</button></div>
          <div class="compose-row">
            <span class="avatar a1" aria-hidden="true">${esc(ME.initials)}</span>
            <label class="sr-only" for="threadInput">Write a reply</label>
            <textarea id="threadInput" rows="1" maxlength="500" placeholder="Add a reply" enterkeyhint="send"></textarea>
            <button class="send" type="submit" aria-label="Send reply" disabled>${ICON_SEND}</button>
          </div>
          <button class="btn btn-primary btn-block guest-join" type="button" data-join>Log in to reply</button>
        </form>
      </section>`;
    document.body.appendChild(el);
    thread.el = el;
    const input = $('#threadInput', el), send = $('.send', el);
    el.classList.toggle('as-guest', isGuest);
    const fit = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 132) + 'px'; send.disabled = !input.value.trim(); };
    input.addEventListener('input', fit);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover: hover)').matches) { e.preventDefault(); $('#threadCompose', el).requestSubmit(); } });
    $('#threadCompose', el).addEventListener('submit', (e) => {
      e.preventDefault();
      if (requireSignIn('reply')) return;
      const v = input.value.trim(); if (!v) return;
      const mine = { id: 'r' + ++ridSeq, initials: ME.initials, tone: 'a1', author: ME.name, handle: ME.handle, minutes: 0, text: v, likes: 0, replies: [], fresh: true, mine: true };
      const parent = thread.replyTo && findReply(thread.list, thread.replyTo);
      if (parent) { parent.replies.push(mine); parent.open = true; } else thread.list.unshift(mine);
      input.value = ''; fit(); setReplyTo(null);
      thread.post.comments += 1; updateCounts();
      thread.sortLocked = true; renderThread();
      const n = $(`[data-rid="${mine.id}"]`, el); n?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      setTimeout(() => { mine.fresh = false; n?.classList.remove('fresh'); }, 1600);
      haptic(10); batter('nod');
    });
    $('[data-join]', el).addEventListener('click', () => gate('reply'));
    $('[data-cancel-reply]', el).addEventListener('click', () => { setReplyTo(null); input.focus(); });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { closeThread(); return; }
      const s = e.target.closest('[data-sort]');
      if (s) { thread.sort = s.dataset.sort; thread.sortLocked = false; $$('[data-sort]', el).forEach((b) => b.setAttribute('aria-pressed', String(b === s))); renderThread(); return; }
      const li = e.target.closest('.reply'), r = li && findReply(thread.list, li.dataset.rid);
      if (e.target.closest('[data-clap]') && r) {
        if (requireSignIn('applaud')) return;
        r.liked = !r.liked; r.likes += r.liked ? 1 : -1; haptic(8);
        const b = e.target.closest('[data-clap]'); b.setAttribute('aria-pressed', String(r.liked)); $('span', b).textContent = r.likes ? fmtCount(r.likes) : '';
        return;
      }
      if (e.target.closest('[data-reply-to]') && r) { if (requireSignIn('reply')) return; setReplyTo(r.id); input.focus(); return; }
      if (e.target.closest('[data-expand]') && r) { r.open = true; renderThread(); return; }
      if (e.target.closest('[data-more]')) { thread.list.push(...withIds(MORE.slice(thread.shownMore, thread.shownMore + 2))); thread.shownMore += 2; renderThread(); }
    });
    // capture phase: runs before the login sheet's own Escape, so one press closes only the top sheet
    document.addEventListener('keydown', (e) => {
      if (el.hidden) return;
      if (e.key === 'Escape' && $('#gateSheet') && !$('#gateSheet').hidden) return;
      if (e.key === 'Escape' && !($('#gateSheet') && !$('#gateSheet').hidden)) { e.preventDefault(); closeThread(); }
      if (e.key === 'Tab') {   // keep focus inside the panel
        const f = $$('button:not([disabled]), textarea, [href]', $('.thread-panel', el)).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    }, true);
    // phones: pull the sheet down by its top to close it
    const panel = $('.thread-panel', el), head = $('.thread-head', el);
    let y0 = null, dy = 0;
    head.addEventListener('pointerdown', (e) => { if (matchMedia('(min-width: 900px)').matches || e.target.closest('button')) return; y0 = e.clientY; dy = 0; head.setPointerCapture(e.pointerId); panel.style.transition = 'none'; });
    head.addEventListener('pointermove', (e) => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 === null) return; y0 = null; panel.style.transition = ''; if (dy > 110) closeThread(); else panel.style.transform = ''; };
    head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);
    return el;
  }
  function setReplyTo(id) {
    thread.replyTo = id;
    const box = $('#replying', thread.el), r = id && findReply(thread.list, id);
    box.hidden = !r;
    if (r) $('span', box).innerHTML = `Replying to <strong>${esc(r.author)}</strong>`;
  }
  function updateCounts() {
    const p = thread.post;
    $('#threadCount', thread.el).textContent = fmtCount(p.comments);
    $$(`.post[data-post-id="${p.id}"] [data-comments] > span`).forEach((s) => { s.textContent = fmtCount(p.comments); });
    $$(`.post[data-post-id="${p.id}"] [data-comments]`).forEach((b) => b.setAttribute('aria-label', `${p.comments} replies`));
  }
  function renderThread() {
    const el = thread.el, p = thread.post;
    const list = [...thread.list];
    // your new reply stays on top until you change the sort
    if (!thread.sortLocked) list.sort(thread.sort === 'top' ? (a, b) => b.likes - a.likes : (a, b) => a.minutes - b.minutes);
    $('#threadList', el).innerHTML = list.length ? list.map((r) => replyHTML(r)).join('') : '';
    const left = MORE.length - thread.shownMore;
    $('#threadEnd', el).innerHTML = !list.length
      ? `<div class="thread-empty"><span class="state-ball">${ICON.ball}</span><p><strong>No replies yet.</strong><br>Take strike: be the first.</p></div>`
      : left > 0 ? '<button type="button" class="thread-more" data-more>Show more replies</button>' : '<p class="thread-done">That’s every reply so far</p>';
  }
  function openThread(postId, opener) {
    const p = posts.find((x) => x.id === postId); if (!p) return;
    const el = ensureThread();
    thread.post = p; thread.list = withIds(REPLIES[p.id] || []); thread.sort = 'top'; thread.sortLocked = false; thread.shownMore = 0; thread.lastFocus = opener || document.activeElement;
    $$('[data-sort]', el).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sort === 'top')));
    $('#threadPost', el).innerHTML = `<span class="avatar ${p.tone}" aria-hidden="true">${esc(p.initials)}</span><div><p class="reply-meta"><strong>${esc(p.author)}</strong><span>@${esc(p.handle)} · ${ago(p.minutes)}</span></p><p class="thread-post-title">${esc(p.title)}</p></div>`;
    setReplyTo(null); updateCounts(); renderThread();
    $('#threadScroll', el).scrollTop = 0;
    $('.thread-panel', el).style.transform = '';
    el.hidden = false; el.classList.remove('closing');
    document.documentElement.classList.add('thread-open');
    opener?.setAttribute('aria-expanded', 'true');
    // a keyboard or mouse user goes straight to writing; on a phone the keyboard waits until they tap
    setTimeout(() => (matchMedia('(hover: hover)').matches && !isGuest ? $('#threadInput', el) : $('.thread-head [data-close]', el)).focus({ preventScroll: true }), 60);
  }
  function closeThread() {
    const el = thread.el; if (!el || el.hidden || el.classList.contains('closing')) return;
    el.classList.add('closing');
    const done = () => { el.hidden = true; el.classList.remove('closing'); document.documentElement.classList.remove('thread-open'); thread.lastFocus?.setAttribute?.('aria-expanded', 'false'); thread.lastFocus?.focus?.({ preventScroll: true }); };
    if (reduceMotion) done(); else setTimeout(done, 220);
  }
  // the top reply under each post, as a way in
  const teaser = (p) => {
    const top = [...(REPLIES[p.id] || [])].sort((a, b) => b.likes - a.likes)[0];
    return top ? `<button type="button" class="fp-teaser" data-comments-teaser><span class="avatar ${top.tone}" aria-hidden="true">${esc(top.initials)}</span><span class="t"><strong>${esc(top.author)}</strong> ${esc(top.text)}</span><span class="all">View all ${fmtCount(p.comments)}</span></button>` : '';
  };

  const promoDaily = `<aside class="promo" aria-label="Daily Monster"><span class="eyebrow">Daily Monster · Today</span><h3>Six questions. One over.</h3><div class="row"><span>Closes in <span class="num" data-closes>${hms(secsToIstMidnight())}</span></span><a class="btn btn-sm" href="/daily-monster/">Play</a></div></aside>`;
  const welcome = `<div class="welcome"><span class="eyebrow">Welcome to Cricket Monster</span><h2>Every fan has a take. What’s yours?</h2><p class="muted">Reading is free. Log in to post, applaud and reply, and to play Daily Monster and Match Monster.</p><div class="actions"><a class="btn btn-primary" href="/sign-in/">Join free</a><a class="btn" href="/daily-monster/">Try today’s quiz</a></div></div>`;
  const skeletons = Array.from({ length: 3 }, () => '<div class="skeleton" aria-hidden="true"><div class="sk-row"><span class="sk sk-a"></span><span class="sk" style="width:40%"></span></div><span class="sk" style="width:90%;height:16px"></span><span class="sk" style="width:70%"></span></div>').join('');
  const EMPTY = { all: 'No posts yet. Open the batting.', discussion: 'No discussions yet. Start one.', performance: 'Seen a special innings or spell? Be the first to post it.', opinion: 'No hot takes yet. Got one?', meme: 'No memes yet. The dressing room is waiting.' };

  let filter = 'all', sort = 'newest', feedBox = null, feedLimit = 0;

  function renderFeed({ loading = false } = {}) {
    if (!feedBox) return;
    feedBox.setAttribute('aria-busy', String(loading));
    if (loading) { feedBox.innerHTML = skeletons; return; }
    if (params.get('state') === 'error') {
      feedBox.innerHTML = `<div class="state" role="alert"><span class="state-ball">${ICON.ball}</span><h2>Rain delay</h2><p>We couldn’t load the feed. Check your connection and try again.</p><div class="actions"><button class="btn btn-primary" type="button" data-retry>Try again</button></div></div>`;
      $('[data-retry]', feedBox).addEventListener('click', () => { params.delete('state'); history.replaceState(null, '', location.pathname + (params.toString() ? '?' + params : '')); renderFeed({ loading: true }); setTimeout(renderFeed, 450); });
      return;
    }
    let list = filter === 'all' ? [...posts] : posts.filter((p) => p.type === filter);
    if (params.get('state') === 'empty') list = [];
    list.sort(sort === 'liked' ? (a, b) => b.likes - a.likes : (a, b) => a.minutes - b.minutes);
    if (!list.length) {
      feedBox.innerHTML = `<div class="state"><span class="state-ball">${ICON.ball}</span><h2>Bad light</h2><p>${EMPTY[filter]}</p><div class="actions"><button class="btn btn-primary" type="button" data-open-composer>Write a post</button>${filter === 'all' ? '' : '<button class="btn" type="button" data-filter-reset>Show all posts</button>'}</div></div>`;
    } else {
      if (feedLimit) list = list.slice(0, feedLimit);
      const parts = list.map(postMarkup);
      if (filter === 'all' && !feedLimit && parts.length > 2 && !document.body.hasAttribute('data-home')) parts.splice(2, 0, promoDaily);
      feedBox.innerHTML = (isGuest && !feedLimit ? welcome : '') + parts.join('') + (feedLimit ? '' : '<p class="end-of-feed">You’re all caught up</p>');
    }
    bindFeed(feedBox);
    const end = $('.end-of-feed', feedBox);
    if (end && 'IntersectionObserver' in window && !window.__cmEndSeen) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { window.__cmEndSeen = true; io.disconnect(); batter('breather'); } }, { threshold: 1 });
      io.observe(end);
    }
  }
  const requireSignIn = (why) => { if (!isGuest) return false; gate(why); return true; };

  function bindFeed(box) {
    $$('[data-like]', box).forEach((b) => b.addEventListener('click', () => {
      if (requireSignIn('applaud')) return;
      const p = posts.find((x) => x.id === b.closest('.post').dataset.postId);
      p.liked = !p.liked; p.likes += p.liked ? 1 : -1;
      b.setAttribute('aria-pressed', String(p.liked));
      b.setAttribute('aria-label', `Applaud, ${p.likes} applause`);
      $('span', b).textContent = fmtCount(p.likes);
      if (p.liked) { haptic(10); batter('raise'); }
    }));
    $$('[data-comments], [data-comments-teaser]', box).forEach((b) => b.addEventListener('click', () => openThread(b.closest('.post').dataset.postId, $('[data-comments]', b.closest('.post')))));
    $$('[data-share]', box).forEach((b) => b.addEventListener('click', async () => {
      const a = b.closest('.post');
      const title = $('.post-title', a)?.textContent || 'Cricket Monster';
      const url = location.origin + '/#' + a.dataset.postId;
      try {
        if (navigator.share) await navigator.share({ title, url });
        else { await navigator.clipboard.writeText(url); toast('Link copied'); }
      } catch {}
    }));
    $$('[data-report]', box).forEach((b) => b.addEventListener('click', () => { if (!requireSignIn('report')) openSheet($('#reportSheet')); }));
    $$('[data-open-composer]', box).forEach((b) => b.addEventListener('click', openComposer));
    $('[data-filter-reset]', box)?.addEventListener('click', () => setFilter('all'));
  }

  function setFilter(f) {
    filter = f;
    $$('[data-filter]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.filter === f)));
    renderFeed();
  }

  function initFeed(selector) {
    feedBox = $(selector);
    if (!feedBox) return;
    if (isGuest) $$('.composer').forEach((n) => { n.hidden = true; });
    $$('[data-filter]').forEach((c) => c.addEventListener('click', () => setFilter(c.dataset.filter)));
    const prompt = $('[data-prompt]');
    if (prompt && !reduceMotion) {
      let i = 0;
      setInterval(() => { i = (i + 1) % PROMPTS.length; prompt.textContent = PROMPTS[i]; $('#postText')?.setAttribute('placeholder', PROMPTS[i]); }, 4000);
    }
    $$('[data-sort]').forEach((b) => b.addEventListener('click', () => {
      sort = sort === 'newest' ? 'liked' : 'newest';
      const label = sort === 'newest' ? 'Newest' : 'Top';
      $('span', b).textContent = label;
      b.setAttribute('aria-label', `Sort posts: ${sort === 'newest' ? 'Newest' : 'Most applauded'}`);
      renderFeed();
    }));
    renderFeed({ loading: true });
    setTimeout(renderFeed, 450);
  }

  function openComposer() { if (!requireSignIn('post')) openSheet($('#composerSheet')); }
  function initComposer() {
    const sheet = $('#composerSheet');
    if (!sheet) return;
    $$('[data-open-composer]').forEach((b) => b.addEventListener('click', openComposer));
    const ta = $('#postText', sheet), count = $('[data-char-count]', sheet);
    ta.addEventListener('input', () => { count.textContent = `${ta.value.length} / 1000`; ta.setCustomValidity(''); });
    $$('[data-type]', sheet).forEach((c) => c.addEventListener('click', () => $$('[data-type]', sheet).forEach((x) => x.setAttribute('aria-pressed', String(x === c)))));
    $('#publishPost', sheet).addEventListener('click', () => {
      const v = ta.value.trim();
      if (!v) { ta.setCustomValidity('Write something before posting.'); ta.reportValidity(); return; }
      const type = $('[data-type][aria-pressed="true"]', sheet)?.dataset.type || 'discussion';
      const lines = v.split(/\n/);
      posts.unshift({ id: 'local-' + Date.now(), initials: ME.initials, tone: 'a1', author: ME.name, handle: ME.handle, minutes: 0, type, title: lines[0].slice(0, 120), text: lines.slice(1).join(' ').trim(), likes: 0, comments: 0 });
      ta.value = ''; count.textContent = '0 / 1000';
      closeSheet(sheet);
      sort = 'newest';
      $$('[data-sort] span').forEach((s) => { s.textContent = 'Newest'; });
      setFilter('all');
      toast('Posted to the feed'); batter('nod');
      feedBox?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  /* =========================================================
     Leaderboard helpers (shared by Daily and Match)
     ========================================================= */
  // Rows from 4th place down. "You" sits at its real rank: inside the list when it falls there, otherwise after a gap row.
  function boardHTML(board, unit) {
    const pts = (n) => `${n}<small>${unit}</small>`;
    const [rank, score, time] = board.me;
    const rows = board.rows.map(([n, s, t]) => [n, s, t, false]);
    const me = ['You', score, time, true];
    const inList = rank <= rows.length + 1;
    if (inList) rows.splice(rank - 1, 0, me);
    const top = rows.slice(0, 3);
    const podium = [[2, top[1]], [1, top[0]], [3, top[2]]].map(([pos, [name, s, t, isMe]]) => `<li class="p-${pos}"><span class="avatar ${isMe ? 'a1' : tone(name)}" aria-hidden="true">${isMe ? esc(ME.initials) : initials(name)}</span><span class="p-name">${esc(name)}</span><span class="p-score">${pts(s)}</span>${t ? `<span class="p-time">${t}</span>` : ''}<span class="p-step" aria-label="Rank ${pos}">${pos}</span></li>`).join('');
    const row = (pos, name, s, t, isMe) => `<li${isMe ? ' class="me" aria-current="true"' : ''}><span class="pos">${pos}</span><span class="avatar ${isMe ? 'a1' : tone(name)}" aria-hidden="true">${isMe ? esc(ME.initials) : initials(name)}</span><span class="name">${esc(name)}${isMe ? `<small>${esc(ME.name)}</small>` : t ? `<small>${t}</small>` : ''}</span><span class="pts">${pts(s)}</span></li>`;
    let list = rows.slice(3).map(([n, s, t, m], i) => row(i + 4, n, s, t, m)).join('');
    if (!inList) list += '<li class="gap" aria-hidden="true"><span>···</span></li>' + row(rank, ...me);
    return { podium, list };
  }

  /* =========================================================
     HOME
     ========================================================= */
  paintMe();
  if (page === 'feed') { initFeed('#feedPosts'); initComposer(); }

  /* =========================================================
     AUTH
     ========================================================= */
  if (page === 'auth') {
    const next = () => (window.CM_SAFE_NEXT ? window.CM_SAFE_NEXT(params.get('next')) : '/');
    const WHY = { applaud: 'Log in to applaud posts.', reply: 'Log in to reply.', post: 'Log in to post your take.', report: 'Log in to report a post.', daily: 'Log in to play today’s Daily Monster.', picks: 'Log in to make your Match Monster picks.' };
    const why = WHY[params.get('why')];
    if (why) { const sub = $('.auth-sub[data-when=login]'); if (sub) sub.textContent = why; }
    $$('[data-browse]').forEach((a) => { a.href = next(); if (params.get('next')) a.textContent = 'Not now, take me back'; });
    const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    const titleCase = (v) => v.split(/[\s._-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
    const handleOf = (v) => v.toLowerCase().replace(/@.*/, '').replace(/[^a-z0-9_.]/g, '').slice(0, 30) || 'fan';
    // accepted for now: any email, or any username + password. A short beat on the button, then in.
    const signIn = (form, who) => {
      const btn = $('.auth-submit', form); btn.classList.add('busy'); btn.disabled = true;
      store.set('cm-session', { ...who, since: Date.now() }); haptic(10);
      setTimeout(() => location.replace(next()), 420);
    };
    const fail = (form, msg, input) => {
      const p = $('.auth-error', form); p.textContent = msg; p.hidden = false;
      $$('[aria-invalid]', form).forEach((n) => n.removeAttribute('aria-invalid'));
      if (input) { input.setAttribute('aria-invalid', 'true'); input.focus(); }
      const g = $('.fgroup:not([hidden])', form); g?.classList.remove('shake'); void g?.offsetWidth; g?.classList.add('shake');
      haptic([12, 40, 12]);
    };
    $$('.auth-form input').forEach((i) => i.addEventListener('input', () => { i.removeAttribute('aria-invalid'); const p = $('.auth-error', i.closest('form')); if (p) p.hidden = true; }));

    let method = 'password';
    const setMode = (m, focus = true) => {
      $$('[data-when]').forEach((n) => { n.hidden = n.dataset.when !== m; });
      document.title = (m === 'signup' ? 'Create an account' : 'Log in') + ' · Cricket Monster';
      if (focus) $(m === 'signup' ? '#suEmail' : (method === 'email' ? '#loginEmail' : '#loginId'))?.focus({ preventScroll: true });
    };
    $$('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

    // username + password, or email only
    $('[data-method-toggle]').addEventListener('click', (e) => {
      method = method === 'password' ? 'email' : 'password';
      $('#methodPassword').hidden = method !== 'password'; $('#methodEmail').hidden = method !== 'email';
      $('span', e.currentTarget).textContent = method === 'email' ? 'Use username and password' : 'Continue with email only';
      e.currentTarget.classList.toggle('to-password', method === 'email');
      $('.auth-error', $('#loginForm')).hidden = true;
      $(method === 'email' ? '#loginEmail' : '#loginId').focus();
    });
    $$('[data-pw-toggle]').forEach((b) => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.classList.toggle('on', show); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); i.focus();
    }));

    $('#loginForm').addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.currentTarget;
      if (method === 'email') {
        const em = $('#loginEmail').value.trim();
        if (!isEmail(em)) return fail(f, 'Enter a valid email address.', $('#loginEmail'));
        return signIn(f, { name: titleCase(em.split('@')[0]), username: handleOf(em), email: em });
      }
      const id = $('#loginId').value.trim(), pw = $('#loginPw').value;
      if (!id) return fail(f, 'Enter your username or email.', $('#loginId'));
      if (!pw) return fail(f, 'Enter your password.', $('#loginPw'));
      signIn(f, { name: titleCase(isEmail(id) ? id.split('@')[0] : id), username: handleOf(id), email: isEmail(id) ? id : '' });
    });
    $('#signupForm').addEventListener('submit', (e) => {
      e.preventDefault(); const f = e.currentTarget;
      const em = $('#suEmail').value.trim(), nm = $('#suName').value.trim(), un = $('#suUser').value.trim(), pw = $('#suPw').value;
      if (!isEmail(em)) return fail(f, 'Enter a valid email address.', $('#suEmail'));
      if (!nm) return fail(f, 'Enter your name.', $('#suName'));
      if (!/^[A-Za-z0-9_.]{3,30}$/.test(un)) return fail(f, 'Usernames are 3–30 letters, numbers, dots or underscores.', $('#suUser'));
      if (pw.length < 8) return fail(f, 'Use at least 8 characters for your password.', $('#suPw'));
      signIn(f, { name: nm, username: un.toLowerCase(), email: em });
    });
    setMode(params.get('mode') === 'signup' ? 'signup' : 'login', false);   // no focus on load: it would pop the phone keyboard over the animation
  }

  /* =========================================================
     PROFILE
     ========================================================= */
  if (page === 'profile') {
    const u = $('#username'), em = $('#profileEmail');
    u.value = ME.handle; if (em) em.value = ME.email || 'Signed in with a username';
    $('#profileForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = u.value.trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,30}$/.test(v)) { toast('Usernames are 3–30 letters, numbers, dots or underscores'); return; }
      store.set('cm-session', { ...(window.CM_SESSION || {}), username: v }); toast('Username saved');
    });
  }

  /* =========================================================
     DAILY MONSTER
     ========================================================= */
  if (page === 'daily') {
    const Q = [
      { q: 'How many legal deliveries make up a standard over?', options: ['4', '5', '6', '8'], answer: 2, explanation: 'A standard over has six legal deliveries.' },
      { q: 'What does LBW stand for?', options: ['Leg Before Wicket', 'Long Ball Wicket', 'Last Batter Wins', 'Leg By Wide'], answer: 0, explanation: 'LBW is short for Leg Before Wicket.' },
      { q: 'How many overs does each side normally get in a T20 innings?', options: ['10', '20', '40', '50'], answer: 1, explanation: 'Each side normally gets 20 overs in a T20 innings.' },
      { q: 'Which dismissal is not credited to the bowler?', options: ['Bowled', 'Caught', 'LBW', 'Run out'], answer: 3, explanation: 'A run out is a fielding dismissal, so the bowler doesn’t get the wicket.' },
      { q: 'Which method revises a target after rain in limited-overs cricket?', options: ['Boundary count', 'DLS method', 'Net run rate', 'Super Over'], answer: 1, explanation: 'The Duckworth–Lewis–Stern (DLS) method revises targets after interruptions.' },
      { q: 'How many overs can one bowler bowl in a T20 innings?', options: ['2', '4', '5', '10'], answer: 1, explanation: 'In a T20 innings each bowler can bowl at most four overs.' },
    ];
    // six questions are six balls: how many you get right decides the shot at the end of the over
    const RUNS = [0, 0, 0, 1, 2, 4, 6];
    const TOTAL = 90, KEYS = ['A', 'B', 'C', 'D'];
    const V = { intro: $('#dailyIntro'), quiz: $('#dailyQuiz'), result: $('#dailyResult'), board: $('#dailyBoard') };
    const show = (v) => {
      Object.values(V).forEach((n) => { n.hidden = n !== v; });
      document.body.classList.toggle('immersive', v === V.quiz);
      // Daily Monster is played at the crease: the intro, the quiz and the result sit in the floodlit stadium
      document.body.classList.toggle('dm-night', v !== V.board);
      dispatchEvent(new CustomEvent('cm:dm-view', { detail: Object.keys(V).find((k) => V[k] === v) }));
      scrollTo({ top: 0 });
    };
    $('#dmDate').textContent = `Daily Monster · ${istDate}`;

    let index = 0, answers = [], startedAt = 0, timer = 0, reviewing = false, finished = false;
    const body = $('#quizBody');

    const renderClock = () => {
      const remaining = Math.max(0, TOTAL - Math.floor((Date.now() - startedAt) / 1000));
      const low = remaining <= 10;
      $('#quizClock').innerHTML = `${ICON.clock}<span>${mmss(remaining)}</span>`;
      $('#quizClock').classList.toggle('low', low);
      const bar = $('#timebar');
      bar.style.transform = `scaleX(${(Date.now() - startedAt) / 1000 >= TOTAL ? 0 : 1 - (Date.now() - startedAt) / 1000 / TOTAL})`;
      bar.classList.toggle('low', low);
      $('#quizClock').setAttribute('aria-label', `${remaining} seconds left`);
      if (remaining === 0 && !finished) finish();
    };
    const renderDots = () => {
      $('#quizOver').innerHTML = Q.map((_, i) => `<button type="button" class="${i === index && !reviewing ? 'now' : answers[i] !== null ? 'done' : ''}" data-jump="${i}" aria-label="Ball ${i + 1}${answers[i] !== null ? ', answered' : ''}"></button>`).join('');
      $$('[data-jump]').forEach((b) => b.addEventListener('click', () => { index = Number(b.dataset.jump); reviewing = false; renderQ(); }));
    };
    const allAnswered = () => answers.every((a) => a !== null);

    function renderQ() {
      renderDots();
      if (reviewing) {
        body.innerHTML = `<h2 class="quiz-q">Lock in your answers?</h2>
          <div class="review-list">${Q.map((q, i) => `<button type="button" data-jump="${i}" aria-label="Ball ${i + 1}: ${esc(q.q)} Your answer: ${esc(q.options[answers[i]])}. Change"><span class="n">B${i + 1}</span><span class="q">${esc(q.q)}</span><strong>${esc(q.options[answers[i]])}</strong>${ICON.chevron}</button>`).join('')}</div>
          <div style="margin-top:auto;padding-top:24px"><button class="btn btn-primary btn-lg btn-block" type="button" id="submitQuiz">Submit answers</button></div>`;
        $$('[data-jump]', body).forEach((b) => b.addEventListener('click', () => { index = Number(b.dataset.jump); reviewing = false; renderQ(); }));
        $('#submitQuiz').addEventListener('click', finish);
        $('#quizFoot').hidden = true;
        document.body.classList.add('dm-review'); dispatchEvent(new Event('cm:dm-layout'));
        $('#submitQuiz').focus({ preventScroll: true });
        return;
      }
      $('#quizFoot').hidden = false;
      if (document.body.classList.contains('dm-review')) { document.body.classList.remove('dm-review'); dispatchEvent(new Event('cm:dm-layout')); }
      const q = Q[index];
      body.classList.remove('enter'); void body.offsetWidth; if (!reduceMotion) body.classList.add('enter');
      body.innerHTML = `<span class="eyebrow">Ball ${index + 1} of ${Q.length}</span>
        <h2 class="quiz-q" id="quizQ">${esc(q.q)}</h2>
        <div class="options" role="group" aria-labelledby="quizQ">${q.options.map((o, i) => `<button class="option" type="button" data-answer="${i}" aria-pressed="${answers[index] === i}"><span class="key">${KEYS[i]}</span>${esc(o)}</button>`).join('')}</div>`;
      $$('[data-answer]', body).forEach((b) => b.addEventListener('click', () => choose(Number(b.dataset.answer))));
      $('#quizNote').innerHTML = allAnswered() ? '' : 'Tap an answer to move on. <span class="kbd-hint">Or press <kbd>A</kbd>–<kbd>D</kbd>.</span>';
      $('#toReview').hidden = !allAnswered();
    }

    let advancing = false;
    function choose(i) {
      if (advancing || finished) return;
      answers[index] = i;
      haptic(); batter('ready');
      $$('[data-answer]', body).forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.answer) === i)));
      renderDots();
      advancing = true;
      setTimeout(() => {
        advancing = false;
        if (finished) return;
        const next = [...Q.keys()].find((k) => k > index && answers[k] === null) ?? [...Q.keys()].find((k) => answers[k] === null);
        if (next === undefined) reviewing = true; else index = next;
        renderQ();
      }, reduceMotion ? 120 : 340);
    }

    function start() {
      index = 0; answers = Array(Q.length).fill(null); reviewing = false; finished = false;
      const cd = $('#countdown');
      const go = () => {
        cd.hidden = true; document.body.classList.remove('dm-counting');
        startedAt = Date.now();
        show(V.quiz);
        renderQ(); renderClock();
        clearInterval(timer); timer = setInterval(renderClock, 250);
      };
      if (reduceMotion) { go(); return; }
      // the start screen goes away while the countdown runs, so only the stadium sits behind the numbers
      show(null); document.body.classList.add('dm-counting');
      cd.hidden = false;
      const steps = ['3', '2', '1', 'Play'];
      let k = 0;
      const step = () => {
        if (k === steps.length) { go(); return; }
        cd.querySelector('.n').outerHTML = `<span class="n${steps[k] === 'Play' ? ' go' : ''}">${steps[k]}</span>`;
        haptic(steps[k] === 'Play' ? 18 : 6);
        k++;
        setTimeout(step, k === steps.length ? 520 : 620);
      };
      step();
    }

    function finish() {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      document.body.classList.remove('dm-review');
      const res = Q.map((q, i) => answers[i] === q.answer);
      const correct = res.filter(Boolean).length, runs = RUNS[correct];
      const elapsed = Math.min(TOTAL, Math.round((Date.now() - startedAt) / 1000));
      const VERDICT = { 0: 'Bowled. Tough day at the crease.', 1: 'Pushed into the off side for one.', 2: 'Clipped off the pads for two.', 4: 'Swept away for four.', 6: 'Six! Lofted out of the ground.' };
      const RANK = [1980, 1760, 1610, 1120, 540, 18, 4];
      $('#resVerdict').textContent = VERDICT[runs];
      $('#resMeta').textContent = `${correct} of 6 right · ${mmss(elapsed)}`;
      $('#resUnit').textContent = runs === 1 ? 'run' : 'runs';
      $('#resOver').innerHTML = res.map((g) => `<span class="${g ? 'good' : 'bad'}"></span>`).join('');
      $('#resOver').setAttribute('aria-label', res.map((g, i) => `Ball ${i + 1} ${g ? 'right' : 'wrong'}`).join(', '));
      $('#resRank').textContent = `#${RANK[correct]}`;
      $('#resTime').textContent = mmss(elapsed);
      $('#resAnswers').innerHTML = Q.map((q, i) => {
        const g = res[i], yours = answers[i] === null ? 'No answer' : q.options[answers[i]];
        return `<details class="${g ? 'good' : 'bad'}"><summary><span class="dot" aria-label="${g ? 'Right' : 'Wrong'}"></span><span>${esc(q.q)}</span>${ICON.chevron}</summary><div class="body">${g ? '' : `<p>You said <strong>${esc(yours)}</strong></p>`}<p>Answer: <strong>${esc(q.options[q.answer])}</strong></p><p class="muted">${esc(q.explanation)}</p></div></details>`;
      }).join('');
      const el = $('#resScore');
      el.textContent = '0'; $('.score-hero').classList.remove('called');
      // the runs land when the batter plays the shot (or is bowled); without the 3D scene, straight away
      let landed = false;
      const land = () => {
        if (landed) return; landed = true; removeEventListener('cm:dm-called', land);
        $('.score-hero').classList.add('called');
        if (reduceMotion || runs === 0) el.textContent = String(runs);
        else { const t0 = performance.now(); const stepf = (now) => { const p = Math.min(1, (now - t0) / 600); el.textContent = String(Math.round(runs * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(stepf); }; requestAnimationFrame(stepf); }
        if (runs === 6 && !reduceMotion) confetti($('.score-hero'));
      };
      addEventListener('cm:dm-called', land);
      setTimeout(land, document.querySelector('#dmCrease.ready') ? 6500 : 300);
      show(V.result);
      dispatchEvent(new CustomEvent('cm:dm-outcome', { detail: { runs, correct } }));
      $('#shareDaily').dataset.share = `Daily Monster ${istDate}: ${runs === 6 ? 'SIX' : runs === 4 ? 'FOUR' : runs ? runs + (runs === 1 ? ' run' : ' runs') : 'Bowled'} · ${correct}/6 in ${mmss(elapsed)}\n${res.map((g) => (g ? '🟢' : '🔴')).join('')}`;
    }

    function confetti(host) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.innerHTML = Array.from({ length: 22 }, (_, i) => {
        const x = Math.random() * 100, d = 600 + Math.random() * 900, s = 6 + Math.random() * 8, col = ['#e23b3b', '#2f5bea', '#f4b740'][i % 3];
        return `<span style="position:absolute;left:${x}%;top:-12px;width:${s}px;height:${s}px;border-radius:50%;background:${col};animation:fall ${d}ms ${Math.random() * 300}ms cubic-bezier(.2,.6,.4,1) forwards"></span>`;
      }).join('') + '<style>@keyframes fall{to{transform:translateY(340px) rotate(360deg);opacity:0}}</style>';
      host.appendChild(c);
      setTimeout(() => c.remove(), 2200);
    }

    // Keyboard: A–D or 1–4 to answer, Enter to submit on review
    document.addEventListener('keydown', (e) => {
      if (V.quiz.hidden || e.metaKey || e.ctrlKey || e.altKey) return;
      if ($('#exitSheet') && !$('#exitSheet').hidden) return;
      const k = e.key.toLowerCase();
      const i = 'abcd'.indexOf(k) !== -1 ? 'abcd'.indexOf(k) : '1234'.indexOf(k);
      if (!reviewing && i !== -1 && Q[index].options[i] !== undefined) { e.preventDefault(); choose(i); }
    });

    // the quiz is timed and scored: you log in before it starts, never after
    $('#startDaily').addEventListener('click', () => { if (requireSignIn('daily')) return; start(); });
    $('#toReview').addEventListener('click', () => { reviewing = true; renderQ(); });
    $('#exitQuiz').addEventListener('click', () => openSheet($('#exitSheet')));
    $('#confirmExit').addEventListener('click', () => { closeSheet($('#exitSheet')); finish(); });
    $('#dailyAgain').addEventListener('click', () => show(V.intro));
    $('#shareDaily').addEventListener('click', async (e) => {
      const text = e.currentTarget.dataset.share || 'Daily Monster';
      try {
        if (navigator.share) await navigator.share({ title: 'Daily Monster', text, url: location.origin + '/daily-monster/' });
        else { await navigator.clipboard.writeText(`${text}\n${location.origin}/daily-monster/`); toast('Score copied. Paste it anywhere.'); }
      } catch {}
    });

    const BOARDS = {
      day: { unit: ' runs', note: 'Most runs first. Ties go to the faster time.', rows: [['Riya M.', 6, '01:03'], ['Dev S.', 6, '01:07'], ['Nikhil K.', 6, '01:09'], ['Anish S.', 6, '01:12'], ['Priya P.', 6, '01:14'], ['Sneha G.', 6, '01:19'], ['Vikram K.', 6, '01:22'], ['Neha M.', 4, '00:58']], me: [18, 4, '01:27'] },
      week: { unit: ' runs', note: 'Monday to Sunday. Ties go to the faster total time.', rows: [['Dev S.', 40, '07:41'], ['Riya M.', 38, '07:12'], ['Priya P.', 37, '08:03'], ['Nikhil K.', 36, '07:55'], ['Anish S.', 34, '08:20'], ['Sneha G.', 34, '08:41'], ['Vikram K.', 32, '08:02'], ['Neha M.', 31, '07:30']], me: [24, 26, '08:44'] },
      month: { unit: ' runs', note: 'This calendar month (IST).', rows: [['Riya M.', 164, ''], ['Dev S.', 160, ''], ['Priya P.', 152, ''], ['Anish S.', 149, ''], ['Nikhil K.', 146, ''], ['Neha M.', 141, ''], ['Sneha G.', 138, ''], ['Vikram K.', 133, '']], me: [31, 118, ''] },
      all: { unit: ' runs', note: 'Every Daily Monster you’ve played.', rows: [['Dev S.', 1210, ''], ['Riya M.', 1190, ''], ['Priya P.', 1150, ''], ['Nikhil K.', 1110, ''], ['Anish S.', 1090, ''], ['Sneha G.', 1060, ''], ['Neha M.', 1040, ''], ['Vikram K.', 1020, '']], me: [112, 560, ''] },
    };
    const renderBoard = (period) => {
      const b = BOARDS[period], h = boardHTML(b, b.unit);
      $('#dmPodium').innerHTML = h.podium;
      $('#dmList').innerHTML = h.list;
      $('#dmNote').textContent = b.note;
    };
    $$('[data-period]').forEach((c) => c.addEventListener('click', () => { $$('[data-period]').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); renderBoard(c.dataset.period); }));
    renderBoard('day');
    const openBoard = () => show(V.board);
    $('#showBoard').addEventListener('click', openBoard);
    $('#resBoard').addEventListener('click', openBoard);
    $('#boardBack').addEventListener('click', () => show(V.intro));
    if (params.get('view') === 'leaderboard') openBoard();
  }

  /* =========================================================
     MATCH MONSTER
     ========================================================= */
  if (page === 'match') {
    const MATCHES = {
      brc: { format: 'T20', a: { code: 'BRC', name: 'Bengaluru', color: '#c8102e' }, b: { code: 'CSK', name: 'Chennai', color: '#e0a800' }, when: 'Today · 7:30 PM IST', venue: 'Bengaluru', status: 'upcoming', lockIn: 4356,
        questions: [
          { key: 'winner', q: 'Who will win?', short: 'Winner', options: ['Bengaluru', 'Chennai'] },
          { key: 'team-total', q: 'How many runs will Bengaluru score?', short: 'Bengaluru total', options: ['<140', '140–164', '165–189', '190–214', '215+'] },
          { key: 'wickets', q: 'How many wickets will fall in the match?', short: 'Total wickets', options: ['0–9', '10–12', '13–15', '16+'] },
          { key: 'top-scorer', q: 'Who will be the top run scorer?', short: 'Top run scorer', options: ['Virat Kohli', 'Rajat Patidar', 'Ruturaj Gaikwad', 'Shivam Dube', 'Someone else'] },
          { key: 'player-runs', q: 'How many runs will Virat Kohli score?', short: 'Kohli’s runs', options: ['0–9', '10–29', '30–49', '50–74', '75+'] },
        ] },
      ind: { format: 'ODI', a: { code: 'IND', name: 'India', color: '#1f6fd1' }, b: { code: 'SA', name: 'South Africa', color: '#2f8a4f' }, when: 'Started 1:30 PM IST', venue: 'Ranchi', status: 'live',
        questions: [
          { key: 'winner', q: 'Who will win?', short: 'Winner', options: ['India', 'South Africa'] },
          { key: 'team-total', q: 'How many runs will India score?', short: 'India total', options: ['<240', '240–269', '270–299', '300–329', '330+'] },
          { key: 'wickets', q: 'How many wickets will fall in the match?', short: 'Total wickets', options: ['0–9', '10–12', '13–15', '16+'] },
          { key: 'top-scorer', q: 'Who will be the top run scorer?', short: 'Top run scorer', options: ['Shubman Gill', 'Rohit Sharma', 'Aiden Markram', 'Quinton de Kock', 'Someone else'] },
          { key: 'player-runs', q: 'How many runs will Shubman Gill score?', short: 'Gill’s runs', options: ['0–9', '10–29', '30–49', '50–74', '75+'] },
        ],
        picks: { winner: 'India', 'team-total': '300–329', wickets: '13–15', 'top-scorer': 'Shubman Gill', 'player-runs': '50–74' } },
      mi: { format: 'T20', a: { code: 'MI', name: 'Mumbai', color: '#2a6fd6' }, b: { code: 'KKR', name: 'Kolkata', color: '#6b3fa0' }, when: 'Yesterday', venue: 'Mumbai', status: 'result', score: 'MI 186/6 · KKR 172/8', points: 30, available: 40,
        results: [
          ['Who will win?', 'Mumbai', 'Mumbai', 'correct'],
          ['How many runs will Mumbai score?', '165–189', '186', 'correct'],
          ['How many wickets will fall in the match?', '10–12', '14', 'wrong'],
          ['Who will be the top run scorer?', 'Someone else', 'Someone else', 'correct'],
          ['How many runs will the selected batter score?', '30–49', 'Did not bat', 'void'],
        ] },
    };
    const STATUS = { upcoming: '<span class="tag tag-open">Picks open</span>', live: '<span class="tag tag-live">Live</span>', result: '<span class="tag">Result</span>' };
    const picks = store.get('cm-match-picks', {});
    const save = () => store.set('cm-match-picks', picks);
    const valid = (m) => { const out = {}; m.questions.forEach((q) => { const v = (m.picks || picks)[q.key]; if (q.options.includes(v)) out[q.key] = v; }); return out; };
    const lockLeft = (m) => hms(Math.max(0, m.lockIn - Math.floor((Date.now() - opened) / 1000)));
    const S = { matches: $('#mmMatches'), picks: $('#mmPicks'), match: $('#mmMatch'), results: $('#mmResults'), leaderboard: $('#mmBoard') };
    const show = (name, tab = name) => {
      Object.entries(S).forEach(([k, s]) => { s.hidden = k !== name; });
      $$('[data-match-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.matchView === tab)));
      const flow = name === 'match';
      $('#mmWrap').hidden = flow;
      document.body.classList.toggle('immersive', flow);
      scrollTo({ top: 0 });
    };
    const over = (n) => `<span class="over" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<span class="${i < n ? 'good' : ''}"></span>`).join('')}</span>`;

    const fixtureCard = (key) => {
      const m = MATCHES[key];
      let meta, progress, action;
      if (m.status === 'upcoming') {
        const n = Object.keys(valid(m)).length;
        meta = `<span>${m.when}</span><span>Locks in <strong data-countdown="${m.lockIn}">${lockLeft(m)}</strong></span>`;
        progress = `${over(n)}<span>${n} of 5 picked</span>`;
        action = `<button class="btn ${n === 5 ? '' : 'btn-primary'} btn-lg btn-block" type="button" data-open-match="${key}">${n === 0 ? 'Make your picks' : n === 5 ? 'Review picks' : `Finish your picks · ${5 - n} left`}</button>`;
      } else if (m.status === 'live') {
        meta = `<span>${m.when}</span><span>${ICON.lock}Picks locked</span>`;
        progress = `${over(5)}<span>5 of 5 picked</span>`;
        action = `<button class="btn btn-block" type="button" data-open-match="${key}">View my picks</button>`;
      } else {
        meta = `<span class="num">${m.score}</span>`;
        progress = `<span class="fx-points">+${m.points}</span><span>points of ${m.available} available</span>`;
        action = `<button class="btn btn-block" type="button" data-open-results="${key}">See how you did</button>`;
      }
      return `<article class="fixture" style="--a:${m.a.color};--b:${m.b.color}">
        <div class="fx-top"><span class="eyebrow">${m.format} · ${m.venue}</span>${STATUS[m.status]}</div>
        <div class="fx-teams"><div class="fx-team"><span class="code">${m.a.code}</span><span>${m.a.name}</span></div><span class="fx-vs">vs</span><div class="fx-team right"><span class="code">${m.b.code}</span><span>${m.b.name}</span></div></div>
        <div class="fx-progress">${progress}</div>
        ${action}
        <div class="fx-meta">${meta}</div>
      </article>`;
    };
    const bindCards = (r) => {
      $$('[data-open-match]', r).forEach((b) => b.addEventListener('click', () => openMatch(b.dataset.openMatch)));
      $$('[data-open-results]', r).forEach((b) => b.addEventListener('click', () => { renderResults(); show('results'); }));
    };
    const renderLists = () => {
      $('#mmList').innerHTML = ['brc', 'ind', 'mi'].map(fixtureCard).join('');
      bindCards($('#mmList'));
      $('#mmPickList').innerHTML = ['brc', 'ind'].map((key) => {
        const m = MATCHES[key], p = valid(m), locked = m.status !== 'upcoming';
        return `<article class="fixture" style="--a:${m.a.color};--b:${m.b.color}">
          <div class="fx-top"><span><span class="team" style="--team:${m.a.color}">${m.a.code}</span> <span class="vs">vs</span> <span class="team" style="--team:${m.b.color}">${m.b.code}</span></span>${locked ? `<span class="tag">${ICON.lock}Locked</span>` : STATUS[m.status]}</div>
          <ol class="sheet-rows">${m.questions.map((q) => `<li><span>${q.short}</span><strong>${p[q.key] ? esc(p[q.key]) : '<span class="muted">Not picked</span>'}</strong></li>`).join('')}</ol>
          <button class="btn btn-block" type="button" data-open-match="${key}">${locked ? 'View' : 'Edit picks'}</button>
        </article>`;
      }).join('') + fixtureCard('mi');
      bindCards($('#mmPickList'));
    };

    let current = 'brc', step = 0, showDone = false;
    const openMatch = (key) => { current = key; const m = MATCHES[key]; const p = valid(m); const first = m.questions.findIndex((q) => !p[q.key]); step = m.status === 'upcoming' && first !== -1 ? first : 0; showDone = false; renderMatch(); show('match', 'matches'); };

    function renderMatch() {
      const m = MATCHES[current], locked = m.status !== 'upcoming', p = valid(m), q = m.questions[step];
      const count = Object.keys(p).length;
      const two = q.options.length === 2;
      const teamColor = (o) => (o === m.a.name ? m.a.color : o === m.b.name ? m.b.color : '');
      const teamCode = (o) => (o === m.a.name ? m.a.code : o === m.b.name ? m.b.code : '');
      const top = `<div class="pick-top">
          <button class="icon-btn" type="button" data-back aria-label="Back to all matches">${ICON.back}</button>
          <span class="bug"><span><span class="team" style="--team:${m.a.color}">${m.a.code}</span> <span class="vs">vs</span> <span class="team" style="--team:${m.b.color}">${m.b.code}</span></span>${locked ? `<span>${ICON.lock}Locked</span>` : `<span>Locks <span class="lock-time" data-countdown="${m.lockIn}">${lockLeft(m)}</span></span>`}</span>
        </div>
        <div class="steps" role="group" aria-label="Questions">${m.questions.map((qq, i) => `<button type="button" class="${i === step && !showDone ? 'now' : p[qq.key] ? 'done' : ''}" data-step="${i}" aria-label="Question ${i + 1}${p[qq.key] ? ', picked' : ''}"${i === step && !showDone ? ' aria-current="step"' : ''}></button>`).join('')}</div>`;

      if (showDone) {
        S.match.innerHTML = `<div class="wrap wrap-narrow pick">${top}
          <div class="pick-body">
            <div class="done-card"><span class="ball-check">${ICON.ball}</span><span class="eyebrow">All five in</span><h2 class="quiz-q" style="margin:0">Your team sheet</h2><p class="muted">Change any pick until the first ball.</p></div>
            <ol class="sheet-rows card" style="padding:4px 16px">${m.questions.map((qq, i) => `<li><button type="button" data-step="${i}"><span>${qq.short}</span><strong>${esc(p[qq.key] || 'Not picked')}</strong></button></li>`).join('')}</ol>
            <div style="margin-top:auto;padding-top:24px"><button class="btn btn-primary btn-lg btn-block" type="button" data-back>Done</button></div>
          </div></div>`;
      } else {
        S.match.innerHTML = `<div class="wrap wrap-narrow pick">${top}
          <div class="pick-body">
            <span class="eyebrow">Question ${step + 1} of 5 · ${count} picked</span>
            <h2 class="quiz-q" id="pickQ">${esc(q.q)}</h2>
            ${locked ? `<div class="locked-note">${ICON.lock}<span><strong>Picks are locked.</strong> They closed at the first ball. Results arrive after the match.</span></div>` : ''}
            <div class="pick-opts ${two ? 'two' : ''}" role="group" aria-labelledby="pickQ">
              ${q.options.map((o, i) => `<button class="option" type="button" data-value="${esc(o)}" aria-pressed="${p[q.key] === o}" ${locked ? 'disabled' : ''} ${two && teamColor(o) ? `style="--team:${teamColor(o)};--team-ink:${teamInk(teamColor(o))}"` : ''}><span class="key">${two && teamCode(o) ? teamCode(o) : 'ABCDE'[i]}</span>${esc(o)}</button>`).join('')}
            </div>
            <p class="saved ${p[q.key] && !locked ? 'ok' : ''}" aria-live="polite">${p[q.key] ? (locked ? 'Your pick: ' : 'Saved: ') + esc(p[q.key]) : locked ? 'No pick' : 'Tap an option. It saves straight away.'}</p>
            <div class="quiz-foot"><button class="btn btn-ghost" type="button" data-prev ${step === 0 ? 'disabled' : ''}>${ICON.back}Back</button><button class="btn" type="button" data-next>${step === 4 ? (locked ? 'Close' : 'Review') : 'Next'}</button></div>
          </div></div>`;
      }
      // the big screen in the stadium shows the same thing (scripts/stadium.js)
      const st = { a: m.a, b: m.b, format: m.format, step, total: 5, question: q.q, pick: p[q.key] || null, locked, lockIn: locked ? 0 : Math.max(0, m.lockIn - Math.floor((Date.now() - opened) / 1000)), done: showDone, rows: m.questions.map((qq) => [qq.short, p[qq.key] || null]) };
      window.__mmState = st; window.__mmStadium?.show(st);
      const r = S.match;
      $$('[data-back]', r).forEach((b) => b.addEventListener('click', () => { renderLists(); show('matches'); }));
      $$('[data-step]', r).forEach((b) => b.addEventListener('click', () => { step = Number(b.dataset.step); showDone = false; renderMatch(); }));
      $('[data-prev]', r)?.addEventListener('click', () => { if (step > 0) { step--; renderMatch(); } });
      $('[data-next]', r)?.addEventListener('click', () => {
        if (step < 4) { step++; renderMatch(); return; }
        if (locked) { renderLists(); show('matches'); return; }
        showDone = true; renderMatch();
      });
      if (!locked) $$('.pick-opts .option', r).forEach((b) => b.addEventListener('click', () => {
        if (requireSignIn('picks')) return;   // picks are only ever made by someone signed in
        picks[q.key] = b.dataset.value; save(); haptic();
        $$('.pick-opts .option', r).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        const sv = $('.saved', r); sv.textContent = `Saved: ${b.dataset.value}`; sv.classList.add('ok');
        if (window.__mmState) { window.__mmState = { ...window.__mmState, pick: b.dataset.value, lockIn: Math.max(0, m.lockIn - Math.floor((Date.now() - opened) / 1000)) }; window.__mmStadium?.show(window.__mmState); }
        const pp = valid(m);
        const next = m.questions.findIndex((qq, i) => i > step && !pp[qq.key]);
        const anyLeft = m.questions.findIndex((qq) => !pp[qq.key]);
        setTimeout(() => {
          if (S.match.hidden) return;
          if (next !== -1) step = next; else if (anyLeft !== -1) step = anyLeft; else showDone = true;
          renderMatch();
        }, reduceMotion ? 120 : 380);
      }));
    }

    const renderResults = () => {
      const m = MATCHES.mi;
      const BADGE = { correct: 'Correct', wrong: 'Wrong', void: 'Void' };
      S.results.innerHTML = `
        <div class="score-hero" style="margin-bottom:14px">
          <span class="eyebrow">${m.format} · ${m.venue} · ${m.when}</span>
          <div style="display:flex;justify-content:center;gap:14px;align-items:center;margin-top:14px"><span class="team" style="--team:${m.a.color}">${m.a.code}</span><span class="vs">vs</span><span class="team" style="--team:${m.b.color}">${m.b.code}</span></div>
          <p class="meta num">${m.score} · Mumbai won by 14 runs</p>
          <div class="score-big"><strong>${m.points}</strong><span>/${m.available}</span></div>
          <p class="meta">One question was voided, so 40 points were available instead of 50.</p>
        </div>
        <ol class="res-list">${m.results.map(([q, yours, actual, st]) => `<li class="res ${st}"><span class="q">${q}</span><span class="pts">${st === 'correct' ? '+10' : st === 'void' ? 'Void' : '0'}</span><span class="line">You: <strong>${esc(yours)}</strong> · Result: <strong>${esc(actual)}</strong> · <span class="sr-only">${BADGE[st]}</span>${BADGE[st]}</span>${st === 'void' ? '<span class="why">The selected batter didn’t bat, so this question doesn’t count.</span>' : ''}</li>`).join('')}</ol>`;
    };

    const BOARDS = {
      overall: { note: 'All featured matches this season.', rows: [['Riya M.', 440], ['Dev S.', 420], ['Priya S.', 400], ['Vikram K.', 390], ['Sneha G.', 380], ['Nikhil K.', 370], ['Neha M.', 360], ['Anish S.', 350]], me: [17, 320] },
      mi: { note: 'MI v KKR only. 40 points were available after one void.', rows: [['Dev S.', 40], ['Neha M.', 40], ['Riya M.', 30], ['Priya S.', 30], ['Anish S.', 30], ['Sneha G.', 20], ['Vikram K.', 20], ['Nikhil K.', 20]], me: [5, 30] },
    };
    const renderBoard = (scope) => { const b = BOARDS[scope], h = boardHTML(b, ' pts'); $('#mmPodium').innerHTML = h.podium; $('#mmRankList').innerHTML = h.list; $('#mmBoardNote').textContent = b.note; };
    $$('[data-scope]').forEach((c) => c.addEventListener('click', () => { $$('[data-scope]').forEach((x) => x.setAttribute('aria-pressed', String(x === c))); renderBoard(c.dataset.scope); }));
    $$('[data-match-view]').forEach((b) => b.addEventListener('click', () => {
      const v = b.dataset.matchView;
      if (v === 'results') renderResults();
      if (v === 'matches' || v === 'picks') renderLists();
      show(v);
    }));
    renderLists();
    renderBoard('overall');
    const view = params.get('view');
    if (view === 'match') openMatch(MATCHES[params.get('m')] ? params.get('m') : 'brc');
    else if (view === 'results') { renderResults(); show('results'); }
    else if (view === 'leaderboard' || view === 'picks') show(view);
  }

  /* =========================================================
     ADMIN
     ========================================================= */
  if (page === 'admin') {
    const S = { questions: $('#adminQuestions'), preview: $('#adminPreview'), attention: $('#adminAttention'), moderation: $('#adminModeration') };
    $$('[data-admin-tab]').forEach((t) => t.addEventListener('click', (e) => {
      e.preventDefault();
      Object.entries(S).forEach(([k, s]) => { s.hidden = k !== t.dataset.adminTab; });
      $$('[data-admin-tab]').forEach((x) => { x.classList.toggle('active', x === t); x.toggleAttribute('aria-current', x === t); });
    }));
    $('#regenerateQuiz')?.addEventListener('click', () => openSheet($('#regenSheet')));
    $('#confirmRegen')?.addEventListener('click', () => { closeSheet($('#regenSheet')); toast('Quiz regenerated'); });
  }
})();

/* Scrolling down hides the chrome (header and run bar on phones, the compose button everywhere) so nothing sits on
   what you're reading; any scroll up brings it straight back, as in Instagram and X. */
(() => {
  let last = scrollY, acc = 0;
  const root = document.documentElement;
  addEventListener('scroll', () => {
    const y = scrollY, d = y - last; last = y;
    if (y < 80) { acc = 0; root.classList.remove('scrolling-down'); return; }
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
    if (acc > 24) root.classList.add('scrolling-down');
    else if (acc < -12) root.classList.remove('scrolling-down');
  }, { passive: true });
  // a focused field (or an open sheet) always keeps the chrome visible
  addEventListener('focusin', () => root.classList.remove('scrolling-down'));
})();

// Fan Feed: no floating compose button while the inline composer is on screen
(() => {
  const fab = document.querySelector('.fab'), box = document.querySelector('.composer');
  if (!fab || !box || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(([e]) => fab.classList.toggle('away', e.isIntersecting || e.boundingClientRect.top > 0), { threshold: 0 }).observe(box);
})();

// Mark where you are in the header nav and the tab bar
(() => {
  const q = new URLSearchParams(location.search), path = location.pathname.replace(/index\.html$/, '');
  const key = q.get('view') === 'leaderboard' ? 'leaderboard'
    : path.startsWith('/daily-monster') ? 'daily'
    : path.startsWith('/match-monster') ? 'match'
    : path.startsWith('/profile') ? 'profile'
    : path === '/' ? 'home' : '';
  document.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelector('[data-focus-email]')?.addEventListener('click', (e) => { e.preventDefault(); document.getElementById('email')?.focus(); });
})();

// Signed-in identity everywhere, and log out
(() => {
  document.querySelectorAll('[data-signout]').forEach((b) => b.addEventListener('click', () => {
    try { localStorage.removeItem('cm-session'); } catch (e) {}
    location.replace('/');
  }));
})();
