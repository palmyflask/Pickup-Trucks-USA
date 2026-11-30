// POST /api/whatsapp-verify-code — "Sign in with WhatsApp", step 2.
// Body: { phone, code } — the 6-digit code from WhatsApp.
// Verifies the code (single-use, 10-minute expiry, 5 attempts), then
// finds or creates a Supabase user linked by profiles.phone and returns
// a session in the same shape as POST /api/auth login
// ({ user, session: { access_token, refresh_token, expires_in } }).
//
// How the account works: WhatsApp users get a synthetic email
// (whatsapp_<digits>@whatsapp.pickup-trucks-usa.local) that no real
// person can own, and a fresh random password on every WhatsApp login —
// the password is never stored, shown, or logged; WhatsApp is the login.
// The code itself is never stored (only its SHA256 hash) and never
// returned or logged.
//
// Without WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN (or the
// Supabase keys) this returns 503 whatsapp_not_configured. A wrong,
// expired, reused or over-attempted code returns 401
// whatsapp_code_invalid — the message never says which one, so a code
// cannot be probed.
const { ok, fail, env, readBody } = require('./_lib');
const wa = require('./_whatsapp');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');

  var phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  var accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
  var cfg = env();
  if (!phoneNumberId || !accessToken || !cfg.url || !cfg.anonKey || !cfg.serviceKey) {
    return fail(res, 503, 'whatsapp_not_configured', {
      message: 'WhatsApp sign-in is not turned on yet — the site owner still needs to add the WhatsApp Business details (see backend/SETUP.md).',
    });
  }

  var body = readBody(req);
  var phone = wa.normalizePhone(body.phone);
  var code = String(body.code || '').replace(/\D/g, '');
  if (!phone) {
    return fail(res, 400, 'invalid_phone', {
      message: 'Enter your WhatsApp number in international format, e.g. +1 850 716 5099.',
    });
  }
  if (code.length !== 6) {
    return fail(res, 400, 'invalid_code', { message: 'Enter the 6-digit code from WhatsApp.' });
  }
  var digits = wa.digitsOf(phone);
  var invalid = function () {
    return fail(res, 401, 'whatsapp_code_invalid', {
      message: 'That code is wrong or has expired. Ask for a new one.',
    });
  };

  try {
    var now = new Date().toISOString();
    var row = await wa.findLatestCode(cfg, digits, now);
    if (!row) return invalid();
    if ((row.attempts || 0) >= wa.MAX_VERIFY_ATTEMPTS) {
      // Too many wrong guesses — lock this code so it can never be used.
      await wa.markCodeUsed(cfg, row.id);
      return invalid();
    }
    if (!wa.hashesEqual(wa.hashCode(code), row.code_hash)) {
      await wa.bumpAttempts(cfg, row.id, (row.attempts || 0) + 1);
      return fail(res, 401, 'whatsapp_code_invalid', {
        message: 'That code is wrong. Check WhatsApp and try again.',
      });
    }

    // Correct code — consume it (single-use) before signing in.
    await wa.markCodeUsed(cfg, row.id);
    var result = await wa.signInWhatsAppUser(cfg, digits);
    if (!result.ok) {
      if (result.error === 'whatsapp_signup_failed') {
        return fail(res, 502, 'whatsapp_signup_failed', {
          message: 'Could not create your account. Try again in a moment.',
        });
      }
      return fail(res, 502, 'whatsapp_signin_failed', {
        message: 'Could not sign you in. Try again in a moment.',
      });
    }
    return ok(res, { user: result.user, session: result.session });
  } catch (e) {
    return fail(res, 502, 'whatsapp_unavailable', {
      message: 'WhatsApp sign-in could not be reached. Try again in a moment.',
    });
  }
};
