// GET /api/trucks — list trucks.
// Reads from the Supabase database when it is configured and has rows.
// Falls back to the static data/trucks.json (bundled via vercel.json
// includeFiles) when the database is not configured yet, so the site keeps
// working. No auth needed — truck data is public.
const fs = require('fs');
const path = require('path');
const { ok, fail, env, supaFetch } = require('./_lib');

function readStaticTrucks() {
  try {
    var p = path.join(process.cwd(), 'data', 'trucks.json');
    var trucks = JSON.parse(fs.readFileSync(p, 'utf8'));
    return Array.isArray(trucks) ? trucks : null;
  } catch (e) {
    return null;
  }
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return fail(res, 405, 'method_not_allowed');

  var cfg = env();
  if (cfg.url && cfg.anonKey) {
    try {
      var r = await supaFetch(cfg, '/rest/v1/trucks?select=*,manufacturers(name)&order=name.asc', { key: 'anon' });
      if (r.ok && Array.isArray(r.data) && r.data.length) {
        var trucks = r.data.map(function (t) {
          return {
            id: t.id,
            name: t.name,
            brand: (t.manufacturers && t.manufacturers.name) || t.brand || '',
            cls: t.cls,
            fuel: t.fuel,
            tow: t.tow,
            payload: t.payload,
            img: t.img,
            alt: t.alt,
            note: t.note,
            best: t.best,
            verified: t.verified === true,
          };
        });
        return ok(res, { source: 'database', count: trucks.length, trucks: trucks });
      }
    } catch (e) {
      // Fall through to the static file below.
    }
  }

  var staticTrucks = readStaticTrucks();
  if (!staticTrucks) {
    return fail(res, 503, 'trucks_unavailable', {
      message: 'Truck data is not available right now. The database is not configured and the static file could not be read.',
    });
  }
  return ok(res, { source: 'static', count: staticTrucks.length, trucks: staticTrucks });
};
