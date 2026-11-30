// /api/chat — community chat (visitors talking to other visitors).
// Messages are stored in public.chat_messages and readable by anyone.
// Only signed-in users can post (their token is forwarded so RLS enforces
// user_id = auth.uid()). No fake messages: this returns only rows that
// were actually posted and stored.
//
// GET  /api/chat            -> { messages: [{ id, author, message, created_at }] } (latest 50, oldest first)
// POST /api/chat { message } -> { posted: true, message: {...} } (requires Authorization: Bearer)
const { ok, fail, env, supaFetch, bearerToken, getUser, readBody } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  var cfg = env();
  if (!cfg.url || !cfg.anonKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'Chat is not turned on yet. Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel (see backend/SETUP.md).',
    });
  }

  try {
    if (req.method === 'GET') {
      var r = await supaFetch(cfg, '/rest/v1/chat_messages?select=id,user_id,author,message,created_at&order=created_at.asc&limit=50', { key: 'anon' });
      if (!r.ok) return fail(res, 502, 'chat_unavailable', { message: 'Community chat could not be reached. Try again in a moment.' });
      return ok(res, { messages: Array.isArray(r.data) ? r.data : [] });
    }

    if (req.method === 'POST') {
      var token = bearerToken(req);
      var user = await getUser(cfg, token);
      if (!user) return fail(res, 401, 'unauthorized', { message: 'Log in first to chat with other truck fans.' });
      var body = readBody(req);
      var text = typeof body.message === 'string' ? body.message.trim() : '';
      if (!text) return fail(res, 400, 'missing_message', { message: 'Write a message first.' });
      if (text.length > 1000) return fail(res, 400, 'message_too_long', { message: 'Keep it under 1000 characters.' });
      // Display name: profile display_name when set, else the email prefix.
      var author = (user.email || 'truck fan').split('@')[0];
      try {
        var prof = await supaFetch(cfg, '/rest/v1/profiles?select=display_name&id=eq.' + encodeURIComponent(user.id), { key: 'service' });
        if (prof.ok && Array.isArray(prof.data) && prof.data.length && prof.data[0].display_name) {
          author = prof.data[0].display_name;
        }
      } catch (e) { /* fall back to the email prefix */ }
      var c = await supaFetch(cfg, '/rest/v1/chat_messages', {
        key: 'user', token: token, method: 'POST',
        body: { user_id: user.id, author: author, message: text },
      });
      if (!c.ok) {
        return fail(res, c.status || 400, 'chat_post_failed', {
          message: (c.data && (c.data.message || c.data.msg)) || 'Could not send that message.',
        });
      }
      return ok(res, { posted: true, message: Array.isArray(c.data) ? c.data[0] : c.data });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    return fail(res, 502, 'chat_unavailable', { message: 'Community chat could not be reached. Try again in a moment.' });
  }
};
