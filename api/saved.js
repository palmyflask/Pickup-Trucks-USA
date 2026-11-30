// /api/saved — the signed-in user's saved trucks, comparisons, builds and
// favorites. Requires a valid Supabase access token (Authorization: Bearer).
// Calls go to Supabase with the USER's token, so Row Level Security enforces
// that a user can only ever read/write their own rows.
//
// GET  /api/saved            -> { saved_trucks, saved_comparisons, saved_builds, favorites }
// POST /api/saved            -> body { type, ... } creates one item
//   type "truck":       { truck_id }
//   type "comparison":  { name, truck_ids: [uuid, ...] }
//   type "build":       { name, truck_id, config: {...} }
//   type "favorite":    { item_type: "truck"|"video"|"gallery"|"color", item_id }
// DELETE /api/saved         -> body { type, id } deletes one of the user's items
const { ok, fail, env, supaFetch, bearerToken, getUser, readBody } = require('./_lib');

var TABLES = {
  truck: 'saved_trucks',
  comparison: 'saved_comparisons',
  build: 'saved_builds',
  favorite: 'favorites',
};

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  var cfg = env();
  if (!cfg.url || !cfg.anonKey) {
    return fail(res, 503, 'backend_not_configured', {
      message: 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY in Vercel (see backend/SETUP.md).',
    });
  }

  var token = bearerToken(req);
  var user = await getUser(cfg, token);
  if (!user) return fail(res, 401, 'unauthorized', { message: 'Log in first — a valid session is required.' });

  try {
    if (req.method === 'GET') {
      var out = {};
      var lists = [
        ['saved_trucks', '/rest/v1/saved_trucks?select=*,trucks(name,brand,cls)&order=created_at.desc'],
        ['saved_comparisons', '/rest/v1/saved_comparisons?select=*&order=created_at.desc'],
        ['saved_builds', '/rest/v1/saved_builds?select=*,trucks(name,brand)&order=created_at.desc'],
        ['favorites', '/rest/v1/favorites?select=*&order=created_at.desc'],
      ];
      for (var i = 0; i < lists.length; i++) {
        var r = await supaFetch(cfg, lists[i][1], { key: 'user', token: token });
        out[lists[i][0]] = r.ok && Array.isArray(r.data) ? r.data : [];
      }
      return ok(res, out);
    }

    var body = readBody(req);
    var type = body.type;
    if (!TABLES[type]) {
      return fail(res, 400, 'invalid_type', { message: 'type must be "truck", "comparison", "build" or "favorite".' });
    }
    var table = TABLES[type];

    if (req.method === 'POST') {
      var row = { user_id: user.id };
      if (type === 'truck') {
        if (!body.truck_id) return fail(res, 400, 'missing_truck_id');
        row.truck_id = body.truck_id;
      } else if (type === 'comparison') {
        row.name = body.name || 'Comparison';
        row.truck_ids = Array.isArray(body.truck_ids) ? body.truck_ids : [];
      } else if (type === 'build') {
        if (!body.name) return fail(res, 400, 'missing_name', { message: 'Give your build a name.' });
        row.name = body.name;
        row.truck_id = body.truck_id || null;
        row.config = body.config && typeof body.config === 'object' ? body.config : {};
      } else if (type === 'favorite') {
        if (!body.item_type || !body.item_id) return fail(res, 400, 'missing_item');
        row.item_type = body.item_type;
        row.item_id = body.item_id;
      }
      var c = await supaFetch(cfg, '/rest/v1/' + table, {
        key: 'user', token: token, method: 'POST',
        body: row,
      });
      // PostgREST returns 201 with the created row when Prefer: return=representation.
      if (!c.ok) {
        return fail(res, c.status || 400, 'save_failed', {
          message: (c.data && (c.data.message || c.data.msg)) || 'Could not save that. It may already be saved.',
        });
      }
      return ok(res, { saved: true, item: c.data });
    }

    if (req.method === 'DELETE') {
      if (!body.id) return fail(res, 400, 'missing_id');
      var d = await supaFetch(cfg, '/rest/v1/' + table + '?id=eq.' + encodeURIComponent(body.id), {
        key: 'user', token: token, method: 'DELETE',
      });
      if (!d.ok) return fail(res, d.status || 400, 'delete_failed');
      return ok(res, { deleted: true });
    }

    return fail(res, 405, 'method_not_allowed');
  } catch (e) {
    return fail(res, 502, 'saved_unavailable', { message: 'Saved items could not be reached. Try again in a moment.' });
  }
};
