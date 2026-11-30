// /api/helpdesk — REAL AI help desk (Google Gemini, free tier).
// A visitor asks a question; this sends it to Gemini with a system prompt
// grounded in the site's REAL data (data/trucks.json + data/manufacturers.json
// bundled via vercel.json includeFiles, plus how the site works) and returns
// the AI's answer. The AI is instructed to answer ONLY from that data — it
// must never invent truck specs, prices, horsepower, MPG, trims or features
// that do not exist, and must say plainly when it does not know.
//
// POST /api/helpdesk { question, history? } -> { answer }
//   history: optional [{ role: "user"|"model", text }] (max 6, for follow-ups)
//   No sign-in needed. Question max 500 chars.
//   Requires GEMINI_API_KEY in Vercel env vars (see backend/SETUP.md).
//   Without the key it returns 503 'ai_not_configured' — it never fakes an
//   answer. Only works on Vercel; GitHub Pages never serves api/.
//
// This is the AI help desk. The human option is /api/support (a message
// stored for the team to read later). The community chat (/api/chat) stays
// human-to-human.
const fs = require('fs');
const path = require('path');
const { ok, fail, readBody } = require('./_lib');

var MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';

function readJson(name) {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', name), 'utf8'));
  } catch (e) {
    return null;
  }
}

function fmt(n) {
  return typeof n === 'number' ? n.toLocaleString('en-US') : n;
}

function buildSystemPrompt() {
  var trucks = readJson('trucks.json');
  var brands = readJson('manufacturers.json');
  var lines = [];
  lines.push('You are the AI help desk for the website "Pickup Trucks USA" (pickup-trucks-usa.vercel.app).');
  lines.push('Answer the visitor\'s question in a friendly, short way (a few sentences, plain language).');
  lines.push('STRICT RULES:');
  lines.push('1. Answer ONLY from the facts below. Never invent a truck spec, price, horsepower, torque, MPG, 0-60 time, trim, cab, bed, color, or feature that is not listed.');
  lines.push('2. Towing and payload numbers below are MAXIMUM factory ratings for recent model years. They change with cab, bed, engine and axle. Always say so when you quote one, and tell the visitor to confirm the exact configuration with the manufacturer.');
  lines.push('3. If the answer is not in the facts below, say plainly "I don\'t have that on this site" and point the visitor to the closest thing that IS here (the buying guide on the homepage, or the manufacturer). Never guess.');
  lines.push('4. The site has no prices, no dealer listings, no financing, and no way to buy a truck. If asked about those, say so plainly.');
  lines.push('5. Never claim to be a human. You are the site\'s AI help desk.');
  lines.push('');
  lines.push('ABOUT THE SITE:');
  lines.push('Pickup Trucks USA is a guide to every pickup truck brand sold in the United States. Homepage sections: hero, search, all truck brands, the full lineup, truck size classes explained, a 5-step buying guide, a short history of the American pickup, and a featured section for the YouTube channel Gabe Farrell Productions (https://youtube.com/@gabefarrellproductions).');
  lines.push('Site features: live search (try "diesel", "Raptor", "electric"), size-class filter pills (All, Compact, Midsize, Full-size, Heavy Duty, Electric), brand filter (tap a brand card to show only its trucks), sort (Name A-Z, Most towing, Most payload), compare up to 3 trucks side by side (size class, power, max towing, max payload, known for), photo lightbox (tap a truck photo to enlarge it).');
  lines.push('Accounts: visitors can sign up and log in (Log in link in the header) to save trucks, comparisons and builds and see them on My Account. There is an admin dashboard for the site owner. The community chat lets signed-in visitors talk to other truck fans. The help desk is this AI chat, plus a "Message the team" form that stores a message for a human to read later.');
  lines.push('Size classes: Compact (Maverick, Santa Cruz), Midsize (Tacoma, Colorado, Ranger, Gladiator), Full-size (F-150, Silverado 1500, Ram 1500, Tundra), Heavy Duty (2500/3500-series, diesel torque over 1,000 lb-ft), Electric (Cybertruck, Rivian R1T, F-150 Lightning, Hummer EV, Silverado EV).');
  if (brands && Array.isArray(brands) && brands.length) {
    lines.push('');
    lines.push('BRANDS (' + brands.length + '): ' + brands.map(function (b) { return b.name; }).join(', ') + '.');
  }
  if (trucks && Array.isArray(trucks) && trucks.length) {
    lines.push('');
    lines.push('TRUCKS (' + trucks.length + ' — name | brand | class | fuel | max towing | max payload | known for):');
    trucks.forEach(function (t) {
      lines.push('- ' + t.name + ' | ' + t.brand + ' | ' + t.cls + ' | ' + t.fuel + ' | ' + fmt(t.tow) + ' lb towing | ' + fmt(t.payload) + ' lb payload | ' + (t.best || ''));
    });
  } else {
    lines.push('');
    lines.push('NOTE: the truck list could not be loaded for this answer. Do NOT quote any truck spec. If asked about a specific truck, say the truck details are unavailable right now and point to the homepage lineup.');
  }
  return lines.join('\n');
}

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') return res.status(204).end();
  // GET returns only whether the AI is configured (no Gemini call, no key
  // exposed) so the help panel can show an honest state up front.
  if (req.method === 'GET') {
    return ok(res, { configured: Boolean(process.env.GEMINI_API_KEY || '') });
  }
  if (req.method !== 'POST') return fail(res, 405, 'method_not_allowed');

  var key = process.env.GEMINI_API_KEY || '';
  if (!key) {
    return fail(res, 503, 'ai_not_configured', {
      message: 'The AI help desk is not turned on yet. The site owner still needs to add the free Gemini API key in Vercel (see backend/SETUP.md).',
    });
  }

  var body = readBody(req);
  var question = typeof body.question === 'string' ? body.question.trim() : '';
  if (!question) return fail(res, 400, 'missing_question', { message: 'Ask a question first.' });
  if (question.length > 500) return fail(res, 400, 'question_too_long', { message: 'Keep your question under 500 characters.' });

  var history = Array.isArray(body.history) ? body.history.slice(-6) : [];
  var contents = history
    .filter(function (h) { return h && typeof h.text === 'string' && (h.role === 'user' || h.role === 'model'); })
    .map(function (h) { return { role: h.role, parts: [{ text: h.text.slice(0, 500) }] }; });
  contents.push({ role: 'user', parts: [{ text: question }] });

  try {
    var r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(MODEL) + ':generateContent',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: buildSystemPrompt() }] },
          contents: contents,
          generationConfig: { temperature: 0.3, maxOutputTokens: 400 },
        }),
      }
    );
    var data = null;
    try { data = await r.json(); } catch (e) { data = null; }
    if (!r.ok) {
      return fail(res, 502, 'ai_unavailable', {
        message: 'The AI help desk could not answer right now. Try again in a moment, or message the team instead.',
      });
    }
    var parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    var answer = Array.isArray(parts) ? parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
    if (!answer) {
      return ok(res, { answer: 'I don\'t have an answer for that on this site. Try the buying guide on the homepage, or message the team and a human will help.' });
    }
    return ok(res, { answer: answer });
  } catch (e) {
    return fail(res, 502, 'ai_unavailable', {
      message: 'The AI help desk could not answer right now. Try again in a moment, or message the team instead.',
    });
  }
};
