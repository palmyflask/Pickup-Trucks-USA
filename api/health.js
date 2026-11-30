// GET /api/health — no auth. Proves the API is live.
const { ok } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  return ok(res, {
    ok: true,
    service: 'pickup-trucks-usa-api',
    timestamp: new Date().toISOString(),
    backend: 'supabase',
    configured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
  });
};
