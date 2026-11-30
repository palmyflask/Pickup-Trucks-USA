// Shared helpers for WhatsApp code sign-in (api/whatsapp-send-code.js and
// api/whatsapp-verify-code.js). This file is NOT a route: Vercel ignores
// files starting with "_" in api/.
//
// How it works: WhatsApp has no official "Sign in with WhatsApp" widget
// like Telegram, so sign-in is a 6-digit code sent to the visitor's
// WhatsApp. Codes live in the `whatsapp_codes` table (see
// backend/schema.sql and backend/migrations/003-whatsapp-codes.sql) —
// only the SHA256 hash is stored, never the code itself. A code is
// single-use, expires after 10 minutes, and allows 5 verify attempts.
// Sending is rate-limited to 3 codes per phone number per hour.
//
// The codes are sent from Ji's WhatsApp Business number +1 850-716-5099
// (the sender is whichever number the WHATSAPP_PHONE_NUMBER_ID in Vercel
// belongs to — that ID must belong to this business number). Sending uses
// Meta's WhatsApp Business Cloud API (Graph API). By default it sends a
// plain text message; if WHATSAPP_TEMPLATE_NAME is set it sends that
// pre-approved template instead (a template is required to reach people
// who have never messaged the business — a plain text message outside
// the 24-hour window is rejected by Meta). The WhatsApp credentials live
// only in Vercel env vars (see backend/SETUP.md, step 10).
const crypto = require('crypto');
const { supaFetch } = require('./_lib');

var CODE_TTL_MS = 10 * 60 * 1000; // Codes live 10 minutes.
var MAX_VERIFY_ATTEMPTS = 5; // Wrong guesses per code before it is locked.
var MAX_SENDS_PER_HOUR = 3; // Codes sent per phone number per hour.
var GRAPH_VERSION = 'v19.0';

// The WhatsApp Business number the codes are sent from (Ji's business
// number). Informational only — the Cloud API sends from the number that
// owns WHATSAPP_PHONE_NUMBER_ID. Recorded here so the sender is never
// ambiguous; see backend/SETUP.md step 10.
var WHATSAPP_SENDER_NUMBER = '+1 850-716-5099';

// Normalize a phone number to E.164 ("+18507165099") or "" when invalid.
// Accepts spaces, dashes and parentheses; requires 7–15 digits.
function normalizePhone(input) {
  if (typeof input !== 'string') return '';
  var d = input.replace(/[^\d+]/g, '');
  if (d.charAt(0) === '+') d = d.slice(1);
  d = d.replace(/\D/g, '');
  if (d.length < 7 || d.length > 15) return '';
  return '+' + d;
}

// Digits without the leading "+" — the form the Cloud API and the
// database use (e.g. "18507165099").
function digitsOf(phone) {
  return String(phone || '').replace(/\D/g, '');
}

// A random 6-digit code, as a string ("042913" keeps its leading zero).
function generateCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

function hashCode(code) {
  return crypto.createHash('sha256').update(String(code)).digest('hex');
}

// Constant-time compare of two hex hashes. Returns false on any mismatch
// (including different lengths) instead of throwing.
function hashesEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  var ba = Buffer.from(a, 'hex');
  var bb = Buffer.from(b, 'hex');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

// ---------- whatsapp_codes table (service role only) ----------

function codesBase(cfg) {
  return cfg.url + '/rest/v1/whatsapp_codes';
}

// How many codes were sent to this phone in the last hour.
async function countRecentSends(cfg, digits, sinceIso) {
  try {
    var r = await supaFetch(cfg, '/rest/v1/whatsapp_codes?select=id&phone=eq.' + digits
      + '&created_at=gte.' + encodeURIComponent(sinceIso) + '&limit=100', { key: 'service' });
    if (!r.ok || !Array.isArray(r.data)) return 0;
    return r.data.length;
  } catch (e) {
    return 0;
  }
}

// The newest still-valid (unused, unexpired) code for this phone, or null.
async function findLatestCode(cfg, digits, nowIso) {
  try {
    var r = await supaFetch(cfg, '/rest/v1/whatsapp_codes?select=id,phone,code_hash,expires_at,attempts,used'
      + '&phone=eq.' + digits + '&used=eq.false'
      + '&expires_at=gt.' + encodeURIComponent(nowIso)
      + '&order=created_at.desc&limit=1', { key: 'service' });
    if (!r.ok || !Array.isArray(r.data) || !r.data.length) return null;
    return r.data[0];
  } catch (e) {
    return null;
  }
}

// Store a new code. Returns true when the row was created.
async function insertCode(cfg, digits, codeHash, expiresAtIso) {
  try {
    var r = await supaFetch(cfg, '/rest/v1/whatsapp_codes', {
      key: 'service',
      method: 'POST',
      body: { phone: digits, code_hash: codeHash, expires_at: expiresAtIso },
    });
    return !!r.ok;
  } catch (e) {
    return false;
  }
}

// Invalidate every unused code for a phone (so only the newest code ever
// works), or one code by its hash. Returns nothing.
async function invalidateCodes(cfg, digits, codeHash) {
  try {
    var q = '/rest/v1/whatsapp_codes?phone=eq.' + digits + '&used=eq.false';
    if (codeHash) q += '&code_hash=eq.' + codeHash;
    await supaFetch(cfg, q, { key: 'service', method: 'PATCH', body: { used: true } });
  } catch (e) {
    // Best effort: a stale code simply expires on its own in 10 minutes.
  }
}

async function markCodeUsed(cfg, id) {
  try {
    await supaFetch(cfg, '/rest/v1/whatsapp_codes?id=eq.' + encodeURIComponent(id), {
      key: 'service', method: 'PATCH', body: { used: true },
    });
  } catch (e) {}
}

async function bumpAttempts(cfg, id, attempts) {
  try {
    await supaFetch(cfg, '/rest/v1/whatsapp_codes?id=eq.' + encodeURIComponent(id), {
      key: 'service', method: 'PATCH', body: { attempts: attempts },
    });
  } catch (e) {}
}

// ---------- WhatsApp Business Cloud API ----------

// Send the code. Returns { ok: true } or { ok: false, error }.
// Text is the default; a pre-approved template (WHATSAPP_TEMPLATE_NAME)
// is used when one is configured — templates are the only way to reach
// someone who has never messaged the business.
async function sendWhatsAppMessage(phoneNumberId, token, toDigits, code, templateName) {
  var url = 'https://graph.facebook.com/' + GRAPH_VERSION + '/'
    + encodeURIComponent(phoneNumberId) + '/messages';
  var payload;
  if (templateName) {
    payload = {
      messaging_product: 'whatsapp',
      to: toDigits,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en_US' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: code }] }],
      },
    };
  } else {
    payload = {
      messaging_product: 'whatsapp',
      to: toDigits,
      type: 'text',
      body: { body: 'Your Pickup Trucks USA sign-in code is ' + code + '. It expires in 10 minutes. Never share it.' },
    };
  }
  try {
    var res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, error: 'graph_' + res.status };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'network' };
  }
}

// ---------- Find-or-create the Supabase user for a phone number ----------
// Mirrors api/telegram-auth.js: WhatsApp users get a synthetic email
// (whatsapp_<digits>@whatsapp.pickup-trucks-usa.local) no real person can
// own, and a fresh random password on every WhatsApp login — the password
// is never stored, shown, or logged; WhatsApp is the login.
// Returns { ok: true, user, session } or { ok: false, error }.
var SYNTHETIC_DOMAIN = 'whatsapp.pickup-trucks-usa.local';

async function signInWhatsAppUser(cfg, digits) {
  var email = 'whatsapp_' + digits + '@' + SYNTHETIC_DOMAIN;
  try {
    // 1. Is this phone already linked to a user? By phone first, then by
    //    the synthetic email (covers an account created before linking).
    var found = await supaFetch(cfg, '/rest/v1/profiles?select=id,email&phone=eq.' + digits, { key: 'service' });
    if (!found.ok || !Array.isArray(found.data) || !found.data.length) {
      found = await supaFetch(cfg, '/rest/v1/profiles?select=id,email&email=eq.' + encodeURIComponent(email), { key: 'service' });
    }
    var userId = null;
    if (found.ok && Array.isArray(found.data) && found.data.length) {
      userId = found.data[0].id;
      email = found.data[0].email || email;
      await supaFetch(cfg, '/rest/v1/profiles?id=eq.' + encodeURIComponent(userId), {
        key: 'service', method: 'PATCH', body: { phone: digits },
      });
    } else {
      // 2. Create the Supabase user (email confirmed; random password the
      //    user never sees — WhatsApp is the login from now on).
      var password = crypto.randomBytes(32).toString('base64');
      var created = await supaFetch(cfg, '/auth/v1/admin/users', {
        key: 'service',
        method: 'POST',
        body: {
          email: email,
          email_confirm: true,
          password: password,
          user_metadata: { provider: 'whatsapp', phone: digits },
        },
      });
      if (!created.ok || !created.data || !created.data.id) {
        return { ok: false, error: 'whatsapp_signup_failed' };
      }
      userId = created.data.id;
      var linked = await supaFetch(cfg, '/rest/v1/profiles?id=eq.' + encodeURIComponent(userId), {
        key: 'service', method: 'PATCH', body: { phone: digits },
      });
      if (!linked.ok || !Array.isArray(linked.data) || !linked.data.length) {
        await supaFetch(cfg, '/rest/v1/profiles', {
          key: 'service', method: 'POST', body: { id: userId, email: email, phone: digits },
        });
      }
    }

    // 3. Fresh one-time password, then sign in with it to get a session.
    var freshPassword = crypto.randomBytes(32).toString('base64');
    var pw = await supaFetch(cfg, '/auth/v1/admin/users/' + encodeURIComponent(userId), {
      key: 'service', method: 'PUT', body: { password: freshPassword },
    });
    if (!pw.ok) return { ok: false, error: 'whatsapp_signin_failed' };
    var login = await supaFetch(cfg, '/auth/v1/token?grant_type=password', {
      key: 'anon', method: 'POST', body: { email: email, password: freshPassword },
    });
    if (!login.ok || !login.data || !login.data.access_token) {
      return { ok: false, error: 'whatsapp_signin_failed' };
    }
    return {
      ok: true,
      user: login.data.user || null,
      session: {
        access_token: login.data.access_token,
        refresh_token: login.data.refresh_token,
        expires_in: login.data.expires_in,
        token_type: login.data.token_type || 'bearer',
      },
    };
  } catch (e) {
    return { ok: false, error: 'whatsapp_unavailable' };
  }
}

module.exports = {
  CODE_TTL_MS: CODE_TTL_MS,
  MAX_VERIFY_ATTEMPTS: MAX_VERIFY_ATTEMPTS,
  MAX_SENDS_PER_HOUR: MAX_SENDS_PER_HOUR,
  WHATSAPP_SENDER_NUMBER: WHATSAPP_SENDER_NUMBER,
  normalizePhone: normalizePhone,
  digitsOf: digitsOf,
  generateCode: generateCode,
  hashCode: hashCode,
  hashesEqual: hashesEqual,
  countRecentSends: countRecentSends,
  findLatestCode: findLatestCode,
  insertCode: insertCode,
  invalidateCodes: invalidateCodes,
  markCodeUsed: markCodeUsed,
  bumpAttempts: bumpAttempts,
  sendWhatsAppMessage: sendWhatsAppMessage,
  signInWhatsAppUser: signInWhatsAppUser,
};
