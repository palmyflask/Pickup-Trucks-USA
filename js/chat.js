// Pickup Trucks USA — community chat + AI help desk (vanilla JS).
// Real messaging only: community messages go to /api/chat (stored in
// Supabase), AI answers come from /api/helpdesk (Google Gemini), and human
// help-desk messages go to /api/support (stored for an admin to read later).
// Nothing is faked: when the backend or the Gemini key is not configured,
// the panels say so plainly and the forms stay disabled.
//
// THIRD-PARTY LIVE CHAT (Tidio, optional): the built-in AI help desk above
// is the primary help desk. Tidio is a SEPARATE entry point for live human
// support, and it only appears once a real public key is pasted below.
//   TIDIO_PUBLIC_KEY: paste your Tidio public key here (see backend/SETUP.md
//   for how to get one free from tidio.com). Leave it '' and Tidio stays
//   hidden — the built-in AI help desk is what visitors use. This is a
//   PUBLIC key (it is meant to be embedded in the page); it is not a secret.
//   Do NOT invent a key — without a real one from Tidio, leave it empty.
var TIDIO_PUBLIC_KEY = '';
//
// Depends on js/auth.js (PTUAuth) for the session + backend config; it
// degrades gracefully when PTUAuth is absent (treated as signed out and
// not configured).
(function () {
  var POLL_MS = 10000;
  var configured = false;
  var aiConfigured = false;
  var pollTimer = null;
  var lastSeenId = null;
  var aiHistory = [];

  // Load the Tidio live-chat widget (third-party, bottom-left — see
  // css/chat.css — so it never overlaps the built-in chat buttons).
  // Only runs when a real public key is set above.
  function loadTidio() {
    if (!TIDIO_PUBLIC_KEY || TIDIO_PUBLIC_KEY === 'YOUR_TIDIO_PUBLIC_KEY') return;
    if (document.querySelector('script[data-tidio]')) return;
    var s = document.createElement('script');
    s.src = '//code.tidiochat.com/' + encodeURIComponent(TIDIO_PUBLIC_KEY) + '.js';
    s.async = true;
    s.setAttribute('data-tidio', 'true');
    document.body.appendChild(s);
  }

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function session() {
    try { return window.PTUAuth ? window.PTUAuth.getSession() : null; } catch (e) { return null; }
  }
  function signedIn() {
    var s = session();
    return !!(s && s.access_token);
  }
  function authHeaders() {
    var s = session();
    var h = { 'Content-Type': 'application/json' };
    if (s && s.access_token) h.Authorization = 'Bearer ' + s.access_token;
    return h;
  }
  function timeStr(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  function show(el, html) { if (el) { el.innerHTML = html; el.hidden = false; } }
  function hide(el) { if (el) el.hidden = true; }

  // ---------- panels ----------
  function openPanel(which) {
    closePanels();
    var p = which === 'help' ? $('helpPanel') : $('chatPanel');
    if (p) p.classList.add('open');
    if (which === 'community') loadCommunity(true);
  }
  function closePanels() {
    var c = $('chatPanel'), h = $('helpPanel');
    if (c) c.classList.remove('open');
    if (h) h.classList.remove('open');
    stopPolling();
  }
  function togglePanel(which) {
    var p = which === 'help' ? $('helpPanel') : $('chatPanel');
    if (p && p.classList.contains('open')) closePanels();
    else openPanel(which);
  }

  // ---------- community chat ----------
  function renderCommunity(messages) {
    var list = $('chatMessages');
    if (!list) return;
    if (!messages.length) {
      list.innerHTML = '<div class="chat-msg sys">No messages yet — say hi to the other truck fans here.</div>';
      return;
    }
    var me = session();
    var myId = me && me.user ? me.user.id : null;
    list.innerHTML = messages.map(function (m) {
      var mine = !!(myId && m.user_id && m.user_id === myId);
      return '<div class="chat-msg ' + (mine ? 'mine' : 'other') + '"><span class="who">' + esc(m.author || 'truck fan') + '</span>' + esc(m.message) + '<span class="when">' + esc(timeStr(m.created_at)) + '</span></div>';
    }).join('');
    list.scrollTop = list.scrollHeight;
    lastSeenId = messages[messages.length - 1].id;
  }
  function loadCommunity(first) {
    if (!configured) return;
    fetch('/api/chat').then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
      if (d && Array.isArray(d.messages)) renderCommunity(d.messages);
      else if (first) show($('chatNotice'), 'Community chat could not be reached right now. Try again in a moment.');
    }).catch(function () {
      if (first) show($('chatNotice'), 'Community chat could not be reached right now. Try again in a moment.');
    });
  }
  function startPolling() {
    stopPolling();
    pollTimer = setInterval(function () { loadCommunity(false); }, POLL_MS);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }
  function refreshCommunityState() {
    var notice = $('chatNotice'), form = $('chatForm');
    if (!configured) {
      show(notice, 'Community chat is not turned on yet — the site owner still needs to connect the database (see backend/SETUP.md).');
      hide(form);
      return;
    }
    hide(notice);
    if (!signedIn()) {
      show(notice, 'Sign in to chat with other truck fans. <a href="pages/login.html">Log in</a> or <a href="pages/signup.html">create an account</a>.');
      hide(form);
      return;
    }
    hide(notice);
    if (form) form.hidden = false;
  }

  // ---------- help desk: Ask AI ----------
  function aiNotice(html) { show($('aiNotice'), html); }
  function appendAi(role, text) {
    var list = $('aiMessages');
    if (!list) return;
    var div = document.createElement('div');
    div.className = 'chat-msg ' + (role === 'user' ? 'mine' : role === 'ai' ? 'ai' : 'sys');
    if (role !== 'sys') div.innerHTML = '<span class="who">' + (role === 'user' ? 'You' : 'Pickup Trucks USA AI') + '</span>' + esc(text);
    else div.textContent = text;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
  }
  function askAi(question) {
    appendAi('user', question);
    aiHistory.push({ role: 'user', text: question });
    var btn = $('aiSendBtn');
    if (btn) btn.disabled = true;
    fetch('/api/helpdesk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: question, history: aiHistory.slice(0, -1) }),
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); }).then(function (out) {
      if (btn) btn.disabled = false;
      if (out.status === 503) {
        aiNotice('The AI help desk is not turned on yet — the site owner still needs to add the free Gemini API key in Vercel (see backend/SETUP.md). You can still message the team below.');
        return;
      }
      if (out.status !== 200 || !out.data || !out.data.answer) {
        appendAi('sys', 'The AI help desk could not answer right now. Try again in a moment, or message the team below and a human will help.');
        return;
      }
      appendAi('ai', out.data.answer);
      aiHistory.push({ role: 'model', text: out.data.answer });
      if (aiHistory.length > 12) aiHistory = aiHistory.slice(-12);
    }).catch(function () {
      if (btn) btn.disabled = false;
      appendAi('sys', 'The AI help desk could not answer right now. Try again in a moment, or message the team below and a human will help.');
    });
  }
  function refreshAiState() {
    var form = $('aiForm');
    if (!aiConfigured) {
      aiNotice('The AI help desk is not turned on yet — the site owner still needs to add the free Gemini API key in Vercel (see backend/SETUP.md). You can still message the team below.');
      if (form) form.hidden = true;
      return;
    }
    hide($('aiNotice'));
    if (form) form.hidden = false;
  }

  // ---------- help desk: message the team ----------
  function refreshSupportState() {
    var form = $('supportForm'), emailRow = $('supportEmailRow');
    if (!configured) {
      show($('supportNotice'), 'Messaging the team is not turned on yet — the site owner still needs to connect the database (see backend/SETUP.md).');
      if (form) form.hidden = true;
      return;
    }
    hide($('supportNotice'));
    if (form) form.hidden = false;
    if (emailRow) emailRow.hidden = signedIn(); // signed-in users are identified by their account
  }

  // ---------- tabs ----------
  function showHelpTab(tab) {
    var aiTab = $('helpTabAi'), teamTab = $('helpTabTeam');
    var aiPane = $('aiPane'), teamPane = $('teamPane');
    if (aiTab) aiTab.setAttribute('aria-pressed', tab === 'ai' ? 'true' : 'false');
    if (teamTab) teamTab.setAttribute('aria-pressed', tab === 'team' ? 'true' : 'false');
    if (aiPane) aiPane.hidden = tab !== 'ai';
    if (teamPane) teamPane.hidden = tab !== 'team';
    if (tab === 'ai') refreshAiState();
    else refreshSupportState();
  }

  // ---------- init ----------
  function init() {
    loadTidio();
    var chatBtn = $('chatFab'), helpBtn = $('helpFab');
    if (chatBtn) chatBtn.addEventListener('click', function () { togglePanel('community'); refreshCommunityState(); if ($('chatPanel').classList.contains('open')) startPolling(); });
    if (helpBtn) helpBtn.addEventListener('click', function () { togglePanel('help'); });
    var cc = $('chatClose'), hc = $('helpClose');
    if (cc) cc.addEventListener('click', closePanels);
    if (hc) hc.addEventListener('click', closePanels);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanels(); });

    var navHelp = $('helpNavBtn'), footHelp = $('helpFootBtn');
    if (navHelp) navHelp.addEventListener('click', function () { openPanel('help'); });
    if (footHelp) footHelp.addEventListener('click', function () { openPanel('help'); });

    var aiTab = $('helpTabAi'), teamTab = $('helpTabTeam');
    if (aiTab) aiTab.addEventListener('click', function () { showHelpTab('ai'); });
    if (teamTab) teamTab.addEventListener('click', function () { showHelpTab('team'); });

    var chatForm = $('chatForm');
    if (chatForm) chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('chatInput');
      var text = input.value.trim();
      if (!text || !signedIn()) return;
      input.value = '';
      fetch('/api/chat', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ message: text }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); })
        .then(function (out) {
          if (out.status !== 200) {
            show($('chatNotice'), (out.data && out.data.message) || 'That message could not be sent. Try again.');
            return;
          }
          loadCommunity(false);
        })
        .catch(function () { show($('chatNotice'), 'That message could not be sent. Try again.'); });
    });

    var aiForm = $('aiForm');
    if (aiForm) aiForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('aiInput');
      var q = input.value.trim();
      if (!q) return;
      input.value = '';
      hide($('aiNotice'));
      askAi(q);
    });

    var supportForm = $('supportForm');
    if (supportForm) supportForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('supportMsg').value.trim();
      var email = $('supportEmail') ? $('supportEmail').value.trim() : '';
      if (!msg) return;
      var btn = $('supportSendBtn');
      if (btn) btn.disabled = true;
      fetch('/api/support', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ message: msg, email: email }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { status: r.status, data: d }; }); })
        .then(function (out) {
          if (btn) btn.disabled = false;
          if (out.status !== 200) {
            show($('supportNotice'), (out.data && out.data.message) || 'That message could not be sent. Try again.');
            return;
          }
          $('supportMsg').value = '';
          if ($('supportEmail')) $('supportEmail').value = '';
          show($('supportNotice'), 'Message sent — the team will reply. This is not instant; a real person reads these and gets back to you.');
        })
        .catch(function () {
          if (btn) btn.disabled = false;
          show($('supportNotice'), 'That message could not be sent. Try again.');
        });
    });

    // Backend / AI availability (honest states, never faked).
    var cfgP = (window.PTUAuth && window.PTUAuth.getConfig)
      ? window.PTUAuth.getConfig().catch(function () { return { configured: false }; })
      : Promise.resolve({ configured: false });
    cfgP.then(function (cfg) {
      configured = !!(cfg && cfg.configured);
      refreshCommunityState();
      refreshSupportState();
    });
    if (typeof fetch === 'function') {
      fetch('/api/helpdesk').then(function (r) { return r.json().catch(function () { return {}; }); }).then(function (d) {
        aiConfigured = !!(d && d.configured);
        refreshAiState();
      }).catch(function () { aiConfigured = false; refreshAiState(); });
    } else {
      // No fetch (very old browser / test environment): the AI help desk
      // cannot be reached. Say so plainly instead of throwing.
      aiConfigured = false;
      refreshAiState();
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  window.PTUChat = { openCommunity: function () { openPanel('community'); refreshCommunityState(); startPolling(); }, openHelp: function () { openPanel('help'); }, closeAll: closePanels };
})();
