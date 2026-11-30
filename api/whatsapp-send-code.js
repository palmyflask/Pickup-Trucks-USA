// POST /api/whatsapp-send-code — "Sign in with WhatsApp", step 1.
// Body: { phone } (international format, e.g. "+1 850 716 5099").
// Generates a random 6-digit code, stores only its hash (10-minute
// expiry, single-use), and sends it to the visitor in WhatsApp via
// Meta's WhatsApp Business Cloud API. Returns { sent: true }.
//
// WhatsApp has no official "Sign in with WhatsApp" widget like Telegram,
// so a code is the honest way to sign in with WhatsApp. The code is
// never returned or logged, and this endpoint never says whether a phone
// number exists — any well-formed number gets the same generic success
// once the message is accepted by Meta.
//
// Without WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN (or the
// Supabase keys) this returns 503 whatsapp_not_configured, exactly like
// the Telegram endpoint does when its bot is not connected. Sending is
// rate-limited to 3 codes per phone number per hour.
const { ok, fail, env, readBody } = require('./_lib');
const wa = require('./_whatsapp');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');

  var phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  var accessToken = process.env.WHATSAPP_ACCESS_TOKEN || '';
  var templateName = process.env.WHATSAPP_TEMPLATE_NAME || '';
  var cfg = env();
  if (!phoneNumberId || !accessToken || !cfg.url || !cfg.anonKey || !cfg.serviceKey) {
    return fail(res, 503, 'whatsapp_not_configured', {
      message: 'WhatsApp sign-in is not turned on yet — the site owner still needs to add the WhatsApp Business details (see backend/SETUP.md).',
    });
  }

  var body = readBody(req);
  var phone = wa.normalizePhone(body.phone);
  if (!phone) {
    return fail(res, 400, 'invalid_phone', {
      message: 'Enter your WhatsApp number in international format, e.g. +1 850 716 5099.',
    });
  }
  var digits = wa.digitsOf(phone);

  try {
    // Rate limit: at most 3 codes per phone number per hour.
    var since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    var recent = await wa.countRecentSends(cfg, digits, since);
    if (recent >= wa.MAX_SENDS_PER_HOUR) {
      return fail(res, 429, 'rate_limited', {
        message: 'Too many codes sent to this number. Try again in an hour.',
      });
    }

    // Only the newest code ever works — invalidate any older unused ones.
    await wa.invalidateCodes(cfg, digits);
    var code = wa.generateCode();
    var expiresAt = new Date(Date.now() + wa.CODE_TTL_MS).toISOString();
    var stored = await wa.insertCode(cfg, digits, wa.hashCode(code), expiresAt);
    if (!stored) {
      return fail(res, 502, 'whatsapp_unavailable', {
        message: 'Could not send the code. Try again in a moment.',
      });
    }

    var sent = await wa.sendWhatsAppMessage(phoneNumberId, accessToken, digits, code, templateName);
    if (!sent.ok) {
      // The code never reached the visitor — invalidate it so it can
      // never be used, and say so plainly.
      await wa.invalidateCodes(cfg, digits, wa.hashCode(code));
      return fail(res, 502, 'whatsapp_send_failed', {
        message: 'Could not send the WhatsApp message. Check the number and try again — the number must be on WhatsApp.',
      });
    }

    return ok(res, { sent: true, expires_in: Math.floor(wa.CODE_TTL_MS / 1000) });
  } catch (e) {
    return fail(res, 502, 'whatsapp_unavailable', {
      message: 'Could not send the code. Try again in a moment.',
    });
  }
};

// Exported for tests (node can require this file and call it directly).
module.exports.normalizePhone = wa.normalizePhone;
module.exports.digitsOf = wa.digitsOf;
