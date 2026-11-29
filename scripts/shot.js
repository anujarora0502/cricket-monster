// Page heroes: our dusk footage plays once and holds on the follow-through, the same finish as
// /sign-in/ but without the ball. Reduced motion, data saver and a second visit the same day
// (IST) get the held frame straight away. The page never waits for any of it.
(() => {
  const istDay = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  };
  document.querySelectorAll('[data-page-shot]').forEach((scene) => {
    const video = scene.querySelector('video');
    if (!video) return;
    const hold = parseFloat(scene.dataset.hold || '0');
    const key = `cm-shot-seen:${location.pathname}`;
    const still = () => { scene.classList.add('is-still'); video.pause(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData || store.get(key) === istDay()) {
      still();
      return;
    }
    const onTime = (t) => {
      if (t < hold) return true;
      video.pause();
      scene.classList.add('is-finished');
      store.set(key, istDay());
      return false;
    };
    if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
      const tick = (_now, meta) => { if (onTime(meta.mediaTime)) video.requestVideoFrameCallback(tick); };
      video.requestVideoFrameCallback(tick);
    } else {
      const onUpdate = () => { if (!onTime(video.currentTime)) video.removeEventListener('timeupdate', onUpdate); };
      video.addEventListener('timeupdate', onUpdate);
    }
    video.addEventListener('ended', () => { scene.classList.add('is-finished'); store.set(key, istDay()); });
    const start = () => {
      if (document.hidden) return document.addEventListener('visibilitychange', start, { once: true });
      video.play().then(() => scene.classList.add('is-playing')).catch(still);
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    if (document.readyState === 'complete') idle(start); else addEventListener('load', () => idle(start), { once: true });
  });
})();
