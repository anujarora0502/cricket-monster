// Demo session kept in this browser only. The real app signs in by a one-time email link
// and keeps the session for 2 days; this demo mirrors the 2 days and accepts any email.
(() => {
  const KEY = 'cmonster:demo-session';
  const TWO_DAYS = 2 * 24 * 3600e3;
  const read = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Date.now() - s.since < TWO_DAYS) return s;
    } catch { /* storage blocked */ }
    return null;
  };
  const params = new URLSearchParams(location.search);
  const forced = params.get('as') === 'member' ? 'member' : null; // ?as=member: the demo member, for reviews
  const nameFrom = (email) => {
    const local = String(email).split('@')[0].replace(/[._-]+/g, ' ').trim();
    const word = local.split(' ')[0] || 'Fan';
    return word.charAt(0).toUpperCase() + word.slice(1, 14);
  };
  const api = {
    get() {
      if (forced === 'member') return read() || { email: 'arjun@example.com', name: 'Arjun', since: Date.now() };
      return read();
    },
    signIn(email) {
      const s = { email: String(email).trim(), name: nameFrom(email), since: Date.now() };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ }
      document.documentElement.dataset.session = 'member';
      document.dispatchEvent(new CustomEvent('cm:session', { detail: s }));
      return s;
    },
    signOut() {
      try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
      document.documentElement.dataset.session = 'guest';
      document.dispatchEvent(new CustomEvent('cm:session', { detail: null }));
    },
    // Only same-site paths are allowed as a return target.
    safeNext(raw) {
      if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/';
      return raw;
    },
  };
  window.cmSession = api;
  document.documentElement.dataset.session = api.get() ? 'member' : 'guest';

  // Sign-in is required: a signed-out visitor to any other page goes to /sign-in/ first,
  // and signing in brings them back to the page they asked for.
  if (!api.get() && !location.pathname.startsWith('/sign-in')) {
    document.documentElement.dataset.redirecting = '';
    location.replace('/sign-in/?next=' + encodeURIComponent(location.pathname + location.search + location.hash));
  }
})();
