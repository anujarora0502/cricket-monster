/* Session. Runs in <head> before anything renders.
   Guests can browse everything: the feed, Daily Monster, Match Monster and the leaderboards.
   They are asked to sign in before they act: applaud, reply, post, play Daily Monster or make Match Monster picks.
   Nothing is ever scored or submitted for someone who is not signed in.
   Your own pages (profile, admin) need you signed in; signed in, /sign-in/ sends you on to where you were going.
   For now any email or username/password is accepted; the session lives in this browser. */
(function () {
  // the navbar logo animates in on the first page of a visit only
  try { if (!sessionStorage.getItem('cm-brand-intro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('brand-intro'); } catch (e) {}
  var s = null;
  try { s = JSON.parse(localStorage.getItem('cm-session')); } catch (e) {}
  var path = location.pathname;
  var onAuth = /^\/sign-in(\/|$)/.test(path);
  var personal = /^\/(profile|admin)(\/|$)/.test(path);
  var safe = function (n) { return n && n.charAt(0) === '/' && n.charAt(1) !== '/' && n.indexOf('/sign-in') !== 0 ? n : '/'; };
  if (!s && personal) { location.replace('/sign-in/?next=' + encodeURIComponent(path + location.search + location.hash)); return; }
  if (s && onAuth) { location.replace(safe(new URLSearchParams(location.search).get('next'))); return; }
  window.CM_SESSION = s;
  window.CM_SAFE_NEXT = safe;
})();
