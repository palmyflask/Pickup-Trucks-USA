// POST /api/telegram-auth — "Sign in with Telegram" (Telegram Login Widget).
// Body: the Telegram auth object { id, first_name, last_name, username,
// photo_url, auth_date, hash }.
// Verifies the hash against TELEGRAM_BOT_TOKEN (HMAC-SHA256, per
// https://core.telegram.org/widgets/login#checking-authorization), then
// finds or creates a Supabase user linked by profiles.telegram_id and
// returns a session in the same shape as POST /api/auth login
// ({ user, session: { access_token, refresh_token, expires_in } }).
//
// How the account works: Telegram users get a synthetic email
// (telegram_<id>@telegram.pickup-trucks-usa.local) that no real person
// can own, and a fresh random password on every Telegram login — the
// password is never stored, shown, or logged; Telegram is the login.
// The bot token lives only in the TELEGRAM_BOT_TOKEN Vercel env var.
// Without TELEGRAM_BOT_TOKEN (or the Supabase env vars) this returns 503
// telegram_not_configured, exactly like the other endpoints do when the
// backend is not set up.
const crypto = require('crypto');
const { ok, fail, env, supaFetch, readBody } = require('./_lib');

var MAX_AUTH_AGE_SECONDS = 24 * 60 * 60; // Telegram data older than a day is rejected.
var SYNTHETIC_DOMAIN = 'telegram.pickup-trucks-usa.local';

// Verify Telegram's login hash. Returns true when the data is genuine.
// data-check-string: every field except `hash`, sorted by key, as
// "key=value" lines joined by "\n". secret_key = SHA256(bot token).
// HMAC-SHA256(secret_key, data-check-string), hex, must equal `hash`.
function verifyTelegramAuth(data, botToken) {
  if (!data || typeof data !== 'object') return false;
  var hash = data.hash;
  if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/i.test(hash)) return false;
  var authDate = Number(data.auth_date);
  if (!authDate || Date.now() / 1000 - authDate > MAX_AUTH_AGE_SECONDS) return false;
  var keys = Object.keys(data)
    .filter(function (k) { return k !== 'hash' && data[k] !== undefined && data[k] !== null; })
    .sort();
  var checkString = keys.map(function (k) { return k + '=' + String(data[k]); }).join('\n');
  var secret = crypto.createHash('sha256').update(botToken).digest();
  var hmac = crypto.createHmac('sha256', secret).update(checkString).digest();
  var expected = Buffer.from(hash, 'hex');
  if (expected.length !== hmac.length) return false;
  return crypto.timingSafeEqual(hmac, expected);
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');

  var botToken = process.env.TELEGRAM_BOT_TOKEN || '';
  var cfg = env();
  if (!botToken || !cfg.url || !cfg.anonKey || !cfg.serviceKey) {
    return fail(res, 503, 'telegram_not_configured', {
      message: 'Telegram sign-in is not turned on yet. Add TELEGRAM_BOT_TOKEN in Vercel (and the Supabase keys) — see backend/SETUP.md.',
    });
  }

  var body = readBody(req);
  if (!verifyTelegramAuth(body, botToken)) {
    return fail(res, 401, 'telegram_auth_invalid', {
      message: 'That Telegram sign-in could not be verified. Try again.',
    });
  }

  var telegramId = Number(body.id);
  var firstName = String(body.first_name || '');
  var lastName = String(body.last_name || '');
  var username = String(body.username || '');
  var displayName = (firstName + ' ' + lastName).trim() || username || ('Telegram user ' + telegramId);
  var email = 'telegram_' + telegramId + '@' + SYNTHETIC_DOMAIN;

  try {
    // 1. Is this Telegram id already linked to a user? By Telegram id
    //    first, then by the synthetic email (covers an account created
    //    before it was linked).
    var found = await supaFetch(cfg, '/rest/v1/profiles?select=id,email&telegram_id=eq.' + telegramId, { key: 'service' });
    if (!found.ok || !Array.isArray(found.data) || !found.data.length) {
      found = await supaFetch(cfg, '/rest/v1/profiles?select=id,email&email=eq.' + encodeURIComponent(email), { key: 'service' });
    }
    var userId = null;
    if (found.ok && Array.isArray(found.data) && found.data.length) {
      userId = found.data[0].id;
      email = found.data[0].email || email;
      // Make sure the link is set (it may have been found by email only).
      await supaFetch(cfg, '/rest/v1/profiles?id=eq.' + encodeURIComponent(userId), {
        key: 'service',
        method: 'PATCH',
        body: { telegram_id: telegramId },
      });
    } else {
      // 2. Create the Supabase user (email confirmed; random password the
      //    user never sees — Telegram is the login from now on).
      var password = crypto.randomBytes(32).toString('base64');
      var created = await supaFetch(cfg, '/auth/v1/admin/users', {
        key: 'service',
        method: 'POST',
        body: {
          email: email,
          email_confirm: true,
          password: password,
          user_metadata: {
            provider: 'telegram',
            telegram_id: telegramId,
            first_name: firstName,
            last_name: lastName,
            username: username,
          },
        },
      });
      if (!created.ok || !created.data || !created.data.id) {
        return fail(res, 502, 'telegram_signup_failed', {
          message: 'Could not create your account. Try again in a moment.',
        });
      }
      userId = created.data.id;
      // 3. Link the profile row (the trigger creates it when the user is
      //    inserted; fall back to inserting it directly if it is missing).
      var linked = await supaFetch(cfg, '/rest/v1/profiles?id=eq.' + encodeURIComponent(userId), {
        key: 'service',
        method: 'PATCH',
        body: { telegram_id: telegramId, display_name: displayName },
      });
      if (!linked.ok || !Array.isArray(linked.data) || !linked.data.length) {
        await supaFetch(cfg, '/rest/v1/profiles', {
          key: 'service',
          method: 'POST',
          body: { id: userId, email: email, telegram_id: telegramId, display_name: displayName },
        });
      }
    }

    // 4. Fresh one-time password, then sign in with it to get a session.
    //    The password is random per login, never stored or shown.
    var freshPassword = crypto.randomBytes(32).toString('base64');
    var pw = await supaFetch(cfg, '/auth/v1/admin/users/' + encodeURIComponent(userId), {
      key: 'service',
      method: 'PUT',
      body: { password: freshPassword },
    });
    if (!pw.ok) {
      return fail(res, 502, 'telegram_signin_failed', {
        message: 'Could not sign you in. Try again in a moment.',
      });
    }
    var login = await supaFetch(cfg, '/auth/v1/token?grant_type=password', {
      key: 'anon',
      method: 'POST',
      body: { email: email, password: freshPassword },
    });
    if (!login.ok || !login.data || !login.data.access_token) {
      return fail(res, 502, 'telegram_signin_failed', {
        message: 'Could not sign you in. Try again in a moment.',
      });
    }
    return ok(res, {
      user: login.data.user || null,
      session: {
        access_token: login.data.access_token,
        refresh_token: login.data.refresh_token,
        expires_in: login.data.expires_in,
        token_type: login.data.token_type || 'bearer',
      },
    });
  } catch (e) {
    return fail(res, 502, 'telegram_unavailable', {
      message: 'Telegram sign-in could not be reached. Try again in a moment.',
    });
  }
};

// Exported for tests (node can require this file and call it directly).
module.exports.verifyTelegramAuth = verifyTelegramAuth;
