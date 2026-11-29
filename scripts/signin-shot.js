// The sign-in shot: our batter's film plays once, then the ball carries out of the film and
// settles as the full stop in the cricket.monster wordmark. The form never waits for any of it.
(() => {
  const scene = document.querySelector('[data-shot]');
  const video = scene?.querySelector('video');
  const dot = document.querySelector('[data-wordmark-dot]');
  if (!scene || !video || !dot) return;

  // Film facts, kept in step with tools/signin-film/src/scene.ts: 30 fps, 1080x1080 frames.
  // After the 2-frame hold the ball leaves the blade at CONTACT with velocity V (px/frame), gravity G.
  const FILM = { fps: 30, size: 1080, contact: 22, hold: 2, at: { x: 352 + 4, y: 800 }, v: { x: 78, y: -64 }, g: 1.2 };
  const ballInFilm = (f) => {
    const k = f - FILM.contact - FILM.hold;
    return { x: FILM.at.x - 4 + FILM.v.x * k, y: FILM.at.y + FILM.v.y * k + FILM.g * k * k };
  };
  const SEEN_KEY = 'cm-shot-seen';
  const SOUND_KEY = 'cm-shot-sound';
  const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seenToday = store.get(SEEN_KEY) === istDay();
  const finish = () => {
    scene.classList.add('is-finished');
    dot.classList.remove('is-waiting');
    dot.classList.add('is-set');
  };

  // Reduced motion and same-day returns: the finished pose, the dot already in place.
  if (reduce || seenToday) {
    scene.classList.add('is-still');
    finish();
    return;
  }

  // The dot waits for the ball (it is visible by default, so the wordmark is whole without script).
  dot.classList.add('is-waiting');

  // Optional bat-on-ball sound, off by default.
  const soundBtn = scene.querySelector('[data-sound]');
  let soundOn = store.get(SOUND_KEY) === 'on';
  let hit = null;
  const syncSound = () => {
    soundBtn?.setAttribute('aria-pressed', String(soundOn));
    if (soundBtn) soundBtn.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
  };
  syncSound();
  soundBtn?.addEventListener('click', () => {
    soundOn = !soundOn;
    store.set(SOUND_KEY, soundOn ? 'on' : 'off');
    syncSound();
  });

  // Where a film pixel sits on the page, for a video drawn with object-fit: cover.
  const filmToPage = (fx, fy) => {
    const r = video.getBoundingClientRect();
    const s = Math.max(r.width / FILM.size, r.height / FILM.size);
    const ox = (r.width - FILM.size * s) / 2;
    const oy = (r.height - FILM.size * s) / 2;
    return { x: r.left + ox + fx * s, y: r.top + oy + fy * s };
  };

  // Is a film point inside the visible (cropped) part of the video?
  const visible = (p) => {
    const r = video.getBoundingClientRect();
    return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  };

  let launched = false;
  const launchBall = (f) => {
    if (launched) return;
    launched = true;
    store.set(SEEN_KEY, istDay());
    const vr = video.getBoundingClientRect();
    const fp = ballInFilm(f);
    const from = filmToPage(fp.x, fp.y);
    from.x = Math.min(Math.max(from.x, vr.left), vr.right);
    from.y = Math.min(Math.max(from.y, vr.top), vr.bottom);
    const d = dot.getBoundingClientRect();
    const to = { x: d.left + d.width / 2, y: d.top + d.height / 2 };
    const form = document.querySelector('[data-auth-form]')?.getBoundingClientRect();
    // Arc apex sits above both the start and the dot, and above the form's top edge.
    const apexY = Math.min(from.y, to.y, form ? form.top : to.y) - Math.max(60, Math.abs(to.x - from.x) * 0.18);
    const ball = document.createElement('span');
    ball.className = 'flying-ball';
    ball.setAttribute('aria-hidden', 'true');
    document.body.append(ball);
    const steps = 24;
    const frames = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = (from.x + to.x) / 2;
      const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t * t * to.x;
      const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * apexY + t * t * to.y;
      frames.push({ transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${1.35 - 0.35 * t})` });
    }
    const flight = ball.animate(frames, { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' });
    flight.onfinish = () => {
      ball.remove();
      finish();
    };
  };

  const playHit = () => {
    if (!soundOn) return;
    hit = hit || new Audio('/assets/bat-hit.mp3');
    hit.currentTime = 0;
    hit.play().catch(() => {});
  };

  // Follow the film frame by frame where supported; fall back to timeupdate.
  let contactDone = false;
  const onTime = (t) => {
    const f = t * FILM.fps;
    if (!contactDone && f >= FILM.contact) { contactDone = true; playHit(); }
    // Hand over the moment the film's ball reaches the edge of what this screen shows of the film.
    if (f > FILM.contact + FILM.hold) {
      const fp = ballInFilm(f + 1);
      if (!visible(filmToPage(fp.x, fp.y))) launchBall(f);
    }
  };
  if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
    const tick = (_now, meta) => { onTime(meta.mediaTime); if (!launched) video.requestVideoFrameCallback(tick); };
    video.requestVideoFrameCallback(tick);
  } else {
    video.addEventListener('timeupdate', () => onTime(video.currentTime));
  }
  video.addEventListener('ended', () => { launchBall(FILM.contact + FILM.hold + 10); scene.classList.add('is-finished'); });

  // Start after the form is interactive and the page is idle; never on a hidden tab.
  const start = () => {
    if (document.hidden) return document.addEventListener('visibilitychange', start, { once: true });
    video.play().then(() => scene.classList.add('is-playing')).catch(() => { scene.classList.add('is-still'); finish(); });
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  if (document.readyState === 'complete') idle(start); else addEventListener('load', () => idle(start), { once: true });
})();
