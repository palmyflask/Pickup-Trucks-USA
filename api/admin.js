// /api/admin — admin-only content management.
// Requires a valid Supabase access token AND is_admin = true on the profile.
// Everyone else gets 403. All database calls use the service role key.
//
// GET  /api/admin?table=trucks|manufacturers|colors|wheels|videos|gallery_items
//      -> { table, count, rows }  (no table param -> counts for every table)
// POST /api/admin { table, row }        -> insert one row, returns it
// POST /api/admin { table, id, row }    -> update one row, returns it
// DELETE /api/admin { table, id }       -> delete one row
//
// Tables are allowlisted below — no other table can be touched through here.
const { ok, fail, env, supaFetch, bearerToken, getUser, isAdmin, readBody } = require('./_lib');

var ALLOWED = ['trucks', 'manufacturers', 'colors', 'wheels', 'videos', 'gallery_items', 'chat_messages', 'support_messages'];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  var cfg = env();
  if (!cfg.url || !cfg.anonKey || !cfg.serviceKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'Supabase is not configured yet. Add SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in Vercel (see backend/SETUP.md).',
    });
  }

  var token = bearerToken(req);
  var user = await getUser(cfg, token);
  if (!user) return fail(res, 401, 'unauthorized', { message: 'Log in first.' });
  var admin = await isAdmin(cfg, user.id);
  if (!admin) {
    return fail(res, 403, 'forbidden', {
      message: 'This area is for admins only. Ask the site owner to make your account an admin.',
    });
  }

  try {
    if (req.method === 'GET') {
      var table = (req.query && req.query.table) || '';
      var tables = table ? [table] : ALLOWED;
      var out = {};
      for (var i = 0; i < tables.length; i++) {
        var t = tables[i];
        if (ALLOWED.indexOf(t) < 0) return fail(res, 400, 'invalid_table');
        var r = await supaFetch(cfg, '/rest/v1/' + t + '?select=*&order=created_at.desc&limit=200', { key: 'service' });
        out[t] = r.ok && Array.isArray(r.data) ? r.data : [];
      }
      if (table) return ok(res, { table: table, count: out[table].length, rows: out[table] });
      var counts = {};
      ALLOWED.forEach(function (t2) { counts[t2] = out[t2].length; });
      return ok(res, { counts: counts, rows: out });
    }

    var body = readBody(req);
    var btable = body.table;
    if (!btable || ALLOWED.indexOf(btable) < 0) {
      return fail(res, 400, 'invalid_table', { message: 'table must be one of: ' + ALLOWED.join(', ') });
    }

    if (req.method === 'POST') {
      var row = body.row && typeof body.row === 'object' ? body.row : null;
      if (!row) return fail(res, 400, 'missing_row');
      delete row.id; // never let a client set the id on insert
      var method = 'POST';
      var path = '/rest/v1/' + btable;
      if (body.id) {
        method = 'PATCH';
        path += '?id=eq.' + encodeURIComponent(body.id);
      }
      var p = await supaFetch(cfg, path, { key: 'service', method: method, body: row });
      if (!p.ok) {
        return fail(res, p.status || 400, 'admin_write_failed', {
          message: (p.data && (p.data.message || p.data.msg)) || 'Could not save that row.',
        });
      }
      return ok(res, { saved: true, row: p.data });
    }

    if (req.method === 'DELETE') {
      if (!body.id) return fail(res, 400, 'missing_id');
      var d = await supaFetch(cfg, '/rest/v1/' + btable + '?id=eq.' + encodeURIComponent(body.id), {
        key: 'service', method: 'DELETE',
      });
      if (!d.ok) return fail(res, d.status || 400, 'admin_delete_failed');
      return ok(res, { deleted: true });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    return fail(res, 502, 'admin_unavailable', { message: 'The admin service could not be reached. Try again in a moment.' });
  }
};
