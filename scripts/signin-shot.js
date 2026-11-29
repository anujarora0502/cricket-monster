// Sign-in shot: our landing-page footage plays once; at the moment of contact a ball leaves the bat
// and carries out of the film to land as the full stop in the cricket.monster wordmark.
// The form never waits for any of it.
(() => {
  const scene = document.querySelector('[data-shot]');
  const video = scene?.querySelector('video');
  const dot = document.querySelector('[data-wordmark-dot]');
  if (!scene || !video || !dot) return;

  // Measured on the two encodes in /assets (see tools/hero-motion): frame size, the moment the
  // bat meets the ball, where that happens in the frame, which way the ball leaves, and the
  // frame to hold on (the high follow-through, before the loop's fade).
  const CUTS = {
    desktop: { w: 1280, h: 720, contact: 1.87, at: { x: 650, y: 372 }, dir: { x: -0.62, y: -0.78 }, hold: 2.5 },
    mobile: { w: 720, h: 1080, contact: 2.93, at: { x: 300, y: 900 }, dir: { x: 0.55, y: -0.83 }, hold: 5.2 },
  };
  const cut = () => (video.currentSrc.includes('mobile') ? CUTS.mobile : CUTS.desktop);

  const SEEN_KEY = 'cm-shot-seen';
  const SOUND_KEY = 'cm-shot-sound';
  const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  const finish = () => {
    scene.classList.add('is-finished');
    dot.classList.remove('is-waiting');
    dot.classList.add('is-set');
  };

  // Reduced motion, and a second visit the same day: the held finish, the dot already in place.
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || store.get(SEEN_KEY) === istDay()) {
    scene.classList.add('is-still');
    finish();
    return;
  }
  dot.classList.add('is-waiting'); // visible by default, so the wordmark is whole without script

  // Optional bat-on-ball sound, off by default.
  const soundBtn = scene.querySelector('[data-sound]');
  let soundOn = store.get(SOUND_KEY) === 'on';
  let hit = null;
  const syncSound = () => {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    soundBtn.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
  };
  syncSound();
  soundBtn?.addEventListener('click', () => {
    soundOn = !soundOn;
    store.set(SOUND_KEY, soundOn ? 'on' : 'off');
    syncSound();
  });
  const playHit = () => {
    if (!soundOn) return;
    hit = hit || new Audio('/assets/bat-hit.mp3');
    hit.currentTime = 0;
    hit.play().catch(() => {});
  };

  // A film pixel on the page, for a video drawn with object-fit: cover and the CSS object-position.
  const filmToPage = (c, fx, fy) => {
    const r = video.getBoundingClientRect();
    const s = Math.max(r.width / c.w, r.height / c.h);
    const [px, py] = getComputedStyle(video).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
    const ox = (r.width - c.w * s) * (Number.isFinite(px) ? px : 0.5);
    const oy = (r.height - c.h * s) * (Number.isFinite(py) ? py : 0.5);
    return { x: r.left + ox + fx * s, y: r.top + oy + fy * s };
  };

  const bezier = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  };

  let launched = false;
  const launch = () => {
    if (launched) return;
    launched = true;
    store.set(SEEN_KEY, istDay());
    playHit();
    const c = cut();
    const p0 = filmToPage(c, c.at.x, c.at.y);
    const d = dot.getBoundingClientRect();
    const p3 = { x: d.left + d.width / 2, y: d.top + d.height / 2 };
    const form = document.querySelector('[data-auth-form]')?.getBoundingClientRect();
    const span = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    // Leave along the bat's real direction, climb, then drop onto the dot from above.
    // The highest point stays above the wordmark and the form, so the flight never crosses the form.
    const ceiling = Math.min(p0.y, p3.y, form ? form.top : p3.y) - Math.max(90, span * 0.28);
    const p1 = { x: p0.x + c.dir.x * span * 0.45, y: Math.max(ceiling, p0.y + c.dir.y * span * 0.6) };
    const p2 = { x: p3.x - (p3.x - p0.x) * 0.12, y: ceiling };
    const size = d.width || 12;
    const frames = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = bezier(p0, p1, p2, p3, t);
      // small off the bat (it is far away in the footage), full size as it reaches the wordmark
      const k = 0.55 + 0.45 * t;
      frames.push({ transform: `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${k})` });
    }
    const duration = Math.min(1100, Math.max(700, span * 0.9));
    const make = (cls) => {
      const el = document.createElement('span');
      el.className = cls;
      el.setAttribute('aria-hidden', 'true');
      el.style.width = el.style.height = `${size}px`;
      document.body.append(el);
      return el;
    };
    // two faint ghosts a frame or two behind read as speed without a cartoon trail
    const ghosts = [make('flying-ball ghost'), make('flying-ball ghost')];
    ghosts.forEach((g, i) => {
      g.animate(frames, { duration, delay: 18 * (i + 1), easing: 'linear', fill: 'both' }).onfinish = () => g.remove();
    });
    const ball = make('flying-ball');
    ball.animate(frames, { duration, easing: 'linear', fill: 'forwards' }).onfinish = () => {
      ball.remove();
      finish();
    };
  };

  // Follow the film frame by frame where supported.
  const onTime = (t) => {
    const c = cut();
    if (t >= c.contact) launch();
    if (t >= c.hold) {
      video.pause();
      scene.classList.add('is-finished');
      return false;
    }
    return true;
  };
  if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
    const tick = (_now, meta) => { if (onTime(meta.mediaTime)) video.requestVideoFrameCallback(tick); };
    video.requestVideoFrameCallback(tick);
  } else {
    const onUpdate = () => { if (!onTime(video.currentTime)) video.removeEventListener('timeupdate', onUpdate); };
    video.addEventListener('timeupdate', onUpdate);
  }
  video.addEventListener('ended', () => { launch(); });

  // Start once the form is interactive and the page is idle; never on a hidden tab.
  const start = () => {
    if (document.hidden) return document.addEventListener('visibilitychange', start, { once: true });
    video.play().then(() => scene.classList.add('is-playing')).catch(() => { scene.classList.add('is-still'); finish(); });
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(start); else addEventListener('load', () => idle(start), { once: true });
})();
