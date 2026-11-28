/* Session gate. Runs in <head> before anything renders.
   Signed out: every page sends you to /sign-in/ (and back afterwards).
   Signed in: /sign-in/ sends you on to the page you wanted, or home.
   For now any email or username/password is accepted; the session lives in this browser. */
(function () {
  var s = null;
  try { s = JSON.parse(localStorage.getItem('cm-session')); } catch (e) {}
  var onAuth = /^\/sign-in(\/|$)/.test(location.pathname);
  var safe = function (n) { return n && n.charAt(0) === '/' && n.charAt(1) !== '/' && n.indexOf('/sign-in') !== 0 ? n : '/'; };
  if (!s && !onAuth) { location.replace('/sign-in/?next=' + encodeURIComponent(location.pathname + location.search + location.hash)); return; }
  if (s && onAuth) { location.replace(safe(new URLSearchParams(location.search).get('next'))); return; }
  window.CM_SESSION = s;
  window.CM_SAFE_NEXT = safe;
})();
