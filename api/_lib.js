// Shared helpers for the Pickup Trucks USA API functions.
// This file is NOT a route: Vercel ignores files starting with "_" in api/.
// Zero dependencies — Supabase is called over plain fetch (REST + GoTrue).

function json(res, status, data) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.status(status).json(data);
}

function ok(res, data) {
  return json(res, 200, data);
}

function fail(res, status, error, extra) {
  return json(res, status, Object.assign({ error }, extra || {}));
}

function env() {
  return {
    url: (process.env.SUPABASE_URL || '').replace(/\/$/, ''),
    anonKey: process.env.SUPABASE_ANON_KEY || '',
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  };
}

function hasPublicConfig(cfg) {
  return Boolean(cfg.url && cfg.anonKey);
}

function hasServiceConfig(cfg) {
  return Boolean(cfg.url && cfg.serviceKey);
}

function bearerToken(req) {
  var h = req.headers && req.headers.authorization;
  if (!h || typeof h !== 'string') return '';
  var m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

// Call a Supabase REST endpoint. key: 'anon' | 'service' | 'user'.
// With key 'user' the caller's token is forwarded so RLS applies to them.
async function supaFetch(cfg, path, opts) {
  opts = opts || {};
  var key = opts.key || 'anon';
  var headers = { 'Content-Type': 'application/json' };
  if (key === 'service') {
    headers.apikey = cfg.serviceKey;
    headers.Authorization = 'Bearer ' + cfg.serviceKey;
  } else if (key === 'user') {
    headers.apikey = cfg.anonKey;
    headers.Authorization = 'Bearer ' + (opts.token || '');
  } else {
    headers.apikey = cfg.anonKey;
    headers.Authorization = 'Bearer ' + cfg.anonKey;
  }
  var res = await fetch(cfg.url + path, {
    method: opts.method || 'GET',
    headers: headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  var text = await res.text();
  var data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { raw: text }; }
  return { ok: res.ok, status: res.status, data: data };
}

// Verify a user's access token with Supabase Auth. Returns the user or null.
async function getUser(cfg, token) {
  if (!token) return null;
  try {
    var r = await supaFetch(cfg, '/auth/v1/user', { key: 'user', token: token });
    if (!r.ok || !r.data || !r.data.id) return null;
    return r.data;
  } catch (e) {
    return null;
  }
}

// True when the given auth user id has is_admin on their profile row.
async function isAdmin(cfg, userId) {
  if (!userId) return false;
  try {
    var r = await supaFetch(cfg, '/rest/v1/profiles?select=is_admin&id=eq.' + encodeURIComponent(userId), { key: 'service' });
    if (!r.ok || !Array.isArray(r.data) || !r.data.length) return false;
    return r.data[0].is_admin === true;
  } catch (e) {
    return false;
  }
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body) {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  return {};
}

module.exports = { json, ok, fail, env, hasPublicConfig, hasServiceConfig, bearerToken, supaFetch, getUser, isAdmin, readBody };
