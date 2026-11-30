// /api/support — help-desk messages to a human (the team).
// Anyone can send one: signed-in visitors get user_id set; visitors who are
// not signed in leave an email so an admin can reply. Messages are stored
// in public.support_messages for an admin to read later (see /api/admin).
// Nothing here pretends a human answered instantly — the reply comes later
// from a real person.
//
// POST /api/support { message, email? } -> { sent: true }
//   (email required when not signed in; message max 2000 chars)
// GET  /api/support -> admin only, { messages: [...] } (latest 100)
const { ok, fail, env, supaFetch, bearerToken, getUser, isAdmin, readBody } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  var cfg = env();
  if (!cfg.url || !cfg.anonKey || !cfg.serviceKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'The help desk is not turned on yet. Add the Supabase keys in Vercel (see backend/SETUP.md).',
    });
  }

  try {
    if (req.method === 'GET') {
      var token = bearerToken(req);
      var user = await getUser(cfg, token);
      if (!user) return fail(res, 401, 'unauthorized', { message: 'Log in first.' });
      var admin = await isAdmin(cfg, user.id);
      if (!admin) return fail(res, 403, 'forbidden', { message: 'Support messages are for admins only.' });
      var status = (req.query && req.query.status) || '';
      var q = '/rest/v1/support_messages?select=*&order=created_at.desc&limit=100';
      if (status === 'open' || status === 'answered' || status === 'closed') q += '&status=eq.' + status;
      var r = await supaFetch(cfg, q, { key: 'service' });
      if (!r.ok) return fail(res, 502, 'support_unavailable');
      return ok(res, { messages: Array.isArray(r.data) ? r.data : [] });
    }

    if (req.method === 'POST') {
      var body = readBody(req);
      var text = typeof body.message === 'string' ? body.message.trim() : '';
      if (!text) return fail(res, 400, 'missing_message', { message: 'Write your message first.' });
      if (text.length > 2000) return fail(res, 400, 'message_too_long', { message: 'Keep it under 2000 characters.' });
      var t2 = bearerToken(req);
      var u2 = await getUser(cfg, t2);
      var email = typeof body.email === 'string' ? body.email.trim() : '';
      if (u2 && u2.email) email = u2.email;
      if (!email || email.indexOf('@') < 1) {
        return fail(res, 400, 'missing_email', { message: 'Leave an email so the team can reply to you.' });
      }
      var row = { user_id: u2 ? u2.id : null, email: email, message: text, status: 'open' };
      var c = await supaFetch(cfg, '/rest/v1/support_messages', { key: 'service', method: 'POST', body: row });
      if (!c.ok) {
        return fail(res, c.status || 400, 'support_send_failed', {
          message: (c.data && (c.data.message || c.data.msg)) || 'Could not send that message.',
        });
      }
      return ok(res, { sent: true });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    return fail(res, 502, 'support_unavailable', { message: 'The help desk could not be reached. Try again in a moment.' });
  }
};
