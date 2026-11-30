// Pickup Trucks USA — browser auth helper (vanilla JS, no SDK).
// Talks to Supabase Auth directly over its REST API, and to our /api/*
// endpoints. Config (project URL + public anon key) comes from /api/config,
// so no keys are hardcoded in the repo. If the backend is not configured,
// every call reports { configured: false } and the pages say so plainly
// instead of pretending to work.
//
// The session is kept in localStorage under "ptu-session". Only the
// access/refresh tokens and the user object are stored — never a password.
(function () {
  var SESSION_KEY = 'ptu-session';
  var configPromise = null;

  function getConfig() {
    if (!configPromise) {
      if (typeof fetch !== 'function') {
        // Very old browser (or a test environment) without fetch: the
        // backend simply cannot be reached. Report not-configured instead
        // of throwing, so callers show the honest "not turned on yet" state.
        configPromise = Promise.resolve({ ok: false, configured: false, data: null });
      } else {
        configPromise = fetch('/api/config')
          .then(function (r) {
            return r.json().then(function (j) {
              return { ok: r.ok, configured: r.ok, data: j };
            });
          })
          .catch(function () {
            return { ok: false, configured: false, data: null };
          });
      }
    }
    return configPromise;
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    } catch (e) {
      return null;
    }
  }

  function setSession(session) {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }

  function headers(cfg, token) {
    var h = { 'Content-Type': 'application/json', apikey: cfg.anonKey };
    if (token) h.Authorization = 'Bearer ' + token;
    return h;
  }

  function authError(res, data) {
    var msg = (data && (data.message || data.msg)) || 'Something went wrong. Try again.';
    if (res.status === 400 && data && data.error === 'invalid_email') msg = 'Enter a valid email address.';
    if (res.status === 400 && data && data.error === 'invalid_password') msg = 'Password must be at least 6 characters.';
    if (res.status === 401) msg = 'Wrong email or password. Try again.';
    return msg;
  }

  // Sign up through our API (which calls Supabase Auth). Returns
  // { ok, needs_confirmation, message } — never throws for bad input.
  async function signUp(email, password) {
    var res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'signup', email: email, password: password }),
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) return { ok: false, message: authError(res, data) };
    if (data.session) setSession(data.session);
    return { ok: true, needs_confirmation: !!data.needs_confirmation, message: data.message || 'Account created.' };
  }

  // Log in through our API. Stores the session on success.
  async function signIn(email, password) {
    var res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email: email, password: password }),
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) return { ok: false, message: authError(res, data) };
    if (data.session) setSession(data.session);
    return { ok: true, user: data.user || null };
  }

  function signOut() {
    setSession(null);
  }

  // Who is signed in right now? Returns the user object or null.
  // Calls Supabase Auth directly; a stale/expired token returns null.
  async function getUser() {
    var session = getSession();
    if (!session || !session.access_token) return null;
    var cfgRes = await getConfig();
    if (!cfgRes.configured) return null;
    var cfg = cfgRes.data;
    try {
      var res = await fetch(cfg.url + '/auth/v1/user', { headers: headers(cfg, session.access_token) });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  // True when the signed-in user is an admin (asks our /api/admin).
  async function isAdmin() {
    var session = getSession();
    if (!session || !session.access_token) return false;
    try {
      var res = await fetch('/api/admin', {
        headers: { Authorization: 'Bearer ' + session.access_token },
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  // Call one of our API endpoints with the session token attached.
  async function api(path, opts) {
    opts = opts || {};
    var session = getSession();
    var h = { 'Content-Type': 'application/json' };
    if (session && session.access_token) h.Authorization = 'Bearer ' + session.access_token;
    var res = await fetch(path, {
      method: opts.method || 'GET',
      headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    var data = await res.json().catch(function () { return {}; });
    return { ok: res.ok, status: res.status, data: data };
  }

  // Keep the "Log in / My Account" link in the site header honest.
  function refreshAuthLink() {
    var link = document.getElementById('authLink');
    if (!link) return;
    var session = getSession();
    if (session && session.access_token) {
      link.textContent = 'My Account';
      link.href = 'pages/account.html';
    } else {
      link.textContent = 'Log in';
      link.href = 'pages/login.html';
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', refreshAuthLink);
  }

  window.PTUAuth = {
    getConfig: getConfig,
    getSession: getSession,
    setSession: setSession,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    getUser: getUser,
    isAdmin: isAdmin,
    api: api,
    refreshAuthLink: refreshAuthLink,
  };
})();
