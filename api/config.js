// GET /api/config — returns the PUBLIC Supabase config the browser needs
// (project URL + anon key). The anon key is public by design and is protected
// by Row Level Security. The service role key is NEVER returned here.
const { ok, fail, env } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  var cfg = env();
  if (!cfg.url || !cfg.anonKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel (see backend/SETUP.md).',
    });
  }
  return ok(res, { url: cfg.url, anonKey: cfg.anonKey });
};
