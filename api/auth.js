// POST /api/auth — sign-up and login through Supabase Auth.
// Body: { "action": "signup" | "login", "email": "...", "password": "..." }
// Returns the Supabase session (access_token, refresh_token, user) on login,
// or the new user on signup. Passwords are never logged or stored here —
// they go straight to Supabase Auth over HTTPS and are never saved.
const { ok, fail, env, supaFetch, readBody } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');

  var cfg = env();
  if (!cfg.url || !cfg.anonKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel (see backend/SETUP.md).',
    });
  }

  var body = readBody(req);
  var action = body.action;
  var email = (body.email || '').trim();
  var password = body.password || '';

  if (action !== 'signup' && action !== 'login') {
    return fail(res, 400, 'invalid_action', { message: 'action must be "signup" or "login".' });
  }
  if (!email || email.indexOf('@') < 1) {
    return fail(res, 400, 'invalid_email', { message: 'Enter a valid email address.' });
  }
  if (!password || password.length < 6) {
    return fail(res, 400, 'invalid_password', { message: 'Password must be at least 6 characters.' });
  }

  try {
    if (action === 'signup') {
      var s = await supaFetch(cfg, '/auth/v1/signup', {
        key: 'anon',
        method: 'POST',
        body: { email: email, password: password },
      });
      if (!s.ok) {
        return fail(res, s.status === 422 ? 400 : s.status, 'signup_failed', {
          message: (s.data && (s.data.msg || s.data.message)) || 'Sign-up failed. That email may already be registered.',
        });
      }
      // If email confirmation is on, Supabase returns a user but no session.
      return ok(res, {
        user: s.data.user || null,
        session: s.data.session || null,
        needs_confirmation: !s.data.session,
        message: s.data.session
          ? 'Account created. You are signed in.'
          : 'Account created. Check your email for a confirmation link, then log in.',
      });
    }

    // login
    var l = await supaFetch(cfg, '/auth/v1/token?grant_type=password', {
      key: 'anon',
      method: 'POST',
      body: { email: email, password: password },
    });
    if (!l.ok) {
      return fail(res, 401, 'login_failed', {
        message: (l.data && (l.data.msg || l.data.message)) || 'Login failed. Check your email and password.',
      });
    }
    return ok(res, {
      user: l.data.user || null,
      session: {
        access_token: l.data.access_token,
        refresh_token: l.data.refresh_token,
        expires_in: l.data.expires_in,
        token_type: l.data.token_type || 'bearer',
      },
    });
  } catch (e) {
    return fail(res, 502, 'auth_unavailable', { message: 'The login service could not be reached. Try again in a moment.' });
  }
};
