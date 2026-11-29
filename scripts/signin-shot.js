// Sign-in shot: our landing-page footage plays once; at the moment of contact a ball leaves the bat
// (the same rendered white ball in both clips) and carries out of the film to land as the full stop
// in the cricket.monster wordmark.
// The form never waits for any of it.
(() => {
  const scene = document.querySelector('[data-shot]');
  const video = scene?.querySelector('video');
  const dot = document.querySelector('[data-wordmark-ball]');
  if (!scene || !video || !dot) return;

  // Measured on the two encodes in /assets (see tools/hero-motion): frame size, the moment the
  // bat meets the ball, where that happens in the frame, and the
  // frame to hold on (the high follow-through, before the loop's fade), how lit the ball is there,
  // and how far it carries sideways.
  const CUTS = {
    desktop: { w: 1280, h: 720, contact: 1.87, at: { x: 650, y: 372 }, hold: 2.5, light: 0.45, swing: 0 },
  };
  const cut = () => CUTS.desktop; // one clip, the dusk silhouette, at every width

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

  // Screen-space projectile: x moves at a constant speed, y falls under constant gravity, through
  // a chosen apex. Returns y for t in 0..1 from start y0 to landing y3 with its top at yA.
  const parabola = (y0, y3, yA) => {
    const h = Math.max(1, y0 - yA), h3 = Math.max(1, y3 - yA);
    const a = (Math.sqrt(h) + Math.sqrt(h3)) ** 2;
    const b = -2 * Math.sqrt(h) * (Math.sqrt(h) + Math.sqrt(h3));
    return (t) => y0 + b * t + a * t * t;
  };

  const w = (el) => el.getBoundingClientRect().width;
  const FRAMES = 24; // ball-spin.webp: one turn of backspin, rendered in Blender (tools/ball)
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
    // The top of the flight stays above the start, the wordmark and the form, so it never crosses the form.
    // When the wordmark sits above the footage (phones), the ball climbs out of the frame and only just
    // tops out over the full stop; when it sits beside it (desktop), it carries in a high arc.
    const markAbove = d.top < scene.getBoundingClientRect().top + 24; // wordmark over the footage, not beside it
    const lift = markAbove ? 40 : Math.max(150, span * 0.3);
    // Above the footage the ball still leaves the bat up and to the left, as it does in the shot, then
    // carries back over the full stop.
    const swing = markAbove ? -Math.min(90, w(scene) * 0.18) : c.swing;
    const yA = Math.max(8, Math.min(p0.y, p3.y, form ? form.top : p3.y) - lift);
    const yAt = parabola(p0.y, p3.y, yA);
    const size = d.width || 14;
    const duration = Math.min(1300, Math.max(950, span * 1.1));

    const frames = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = p0.x + (p3.x - p0.x) * t + swing * 4 * t * (1 - t) * (1 - t) * 1.7;
      const y = yAt(t);
      // far away in the footage, full size as it reaches the wordmark
      const k = 0.3 + 0.7 * Math.pow(t, 0.8);
      // the ball comes out of the film's light and into the page's, blurred only while it is fastest
      const lift = Math.min(1, t / 0.28);
      const light = c.light + (1 - c.light) * lift;
      const blur = t < 0.14 ? (1 - t / 0.14) * 1.6 : 0;
      frames.push({
        transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${k})`,
        filter: `brightness(${light.toFixed(3)}) blur(${blur.toFixed(2)}px)`,
      });
    }

    const ball = document.createElement('span');
    ball.className = 'flying-ball';
    ball.setAttribute('aria-hidden', 'true');
    ball.style.width = ball.style.height = `${size}px`;
    ball.style.backgroundSize = `${size * FRAMES}px ${size}px`;
    (scene.closest('.shot-shell') || document.body).append(ball); // inside the shell, so the wordmark can sit above it
    const flight = ball.animate(frames, { duration, easing: 'linear', fill: 'forwards' });

    // Backspin that slows as the ball lands and ends on the still's face, so the hand-off is seamless.
    const TURNS = 3;
    const spin = () => {
      const t = Math.min(1, (flight.currentTime || 0) / duration);
      const eased = 1 - Math.pow(1 - t, 1.7);
      const f = Math.round(TURNS * FRAMES * eased) % FRAMES;
      ball.style.backgroundPositionX = `${-f * size}px`;
      if (t < 1) requestAnimationFrame(spin);
    };
    requestAnimationFrame(spin);
    flight.onfinish = () => {
      finish();
      requestAnimationFrame(() => ball.remove());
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
