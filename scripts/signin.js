// Full sign-in page: demo email sign-in, review states, and the return trip to ?next.
(() => {
  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const next = window.cmSession.safeNext(params.get('next'));
  document.querySelectorAll('[data-back], [data-next]').forEach((a) => a.setAttribute('href', next));

  const formView = $('#authForm');
  const signedIn = $('#signedInView');
  const expired = $('#expiredView');
  const show = (view) => [formView, signedIn, expired].forEach((v) => { v.hidden = v !== view; });

  const state = params.get('state');
  if (state === 'expired' || state === 'invalid') {
    if (state === 'invalid') {
      $('#linkTitle').textContent = 'This link doesn’t work';
      $('#linkText').textContent = 'It may have been used already or copied incompletely. Get a new one to continue.';
    }
    show(expired);
    $('#newLink').addEventListener('click', () => { show(formView); $('#email').focus(); });
  } else if (window.cmSession.get() && !params.has('guest')) {
    $('[data-session-email]').textContent = window.cmSession.get().email;
    show(signedIn);
  }

  const form = $('#magicLinkForm');
  const email = $('#email');
  const error = $('#emailError');
  const valid = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
  email.addEventListener('input', () => {
    if (!error.hidden && valid(email.value)) { error.hidden = true; email.removeAttribute('aria-invalid'); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!valid(email.value)) {
      error.hidden = false;
      email.setAttribute('aria-invalid', 'true');
      email.focus();
      return;
    }
    window.cmSession.signIn(email.value);
    location.assign(next);
  });
})();
