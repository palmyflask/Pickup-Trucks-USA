// Pickup Trucks USA — "Sign in with Telegram" (Telegram Login Widget).
// https://telegram.org/blog/login — the official widget. When a visitor
// signs in through it, Telegram calls the global onTelegramAuth(user) below
// with the auth data; we POST that data to /api/telegram-auth.js, which
// verifies the hash against the bot token and returns a session, and we
// sign the visitor in exactly like an email login (PTUAuth.setSession).
//
// *** SETUP ***
// The Telegram bot is named "Pickup Trucks USA" and its @username is
// pickuptrucksusa_bot (confirmed). That username is what the widget needs
// for data-telegram-login — it is the single config value: if the bot ever
// changes, update this one line. Until a username is set here, the button
// renders DISABLED with a "coming soon" note — it never pretends to work.
// The bot token itself is never in this file: it lives only in the
// TELEGRAM_BOT_TOKEN Vercel env var (see backend/SETUP.md, step 9).
var TELEGRAM_BOT_USERNAME = 'pickuptrucksusa_bot';

(function () {
  var WIDGET_SRC = 'https://telegram.org/js/telegram-widget.js?22';
  var currentOpts = null;

  function isConfigured() {
    return typeof TELEGRAM_BOT_USERNAME === 'string' && TELEGRAM_BOT_USERNAME.trim().length > 0;
  }

  // Telegram calls this global function with the auth data when a visitor
  // signs in through the widget. It must stay on window: the widget looks
  // it up by name (data-onauth="onTelegramAuth(user)").
  function onTelegramAuth(user) {
    var o = currentOpts || {};
    function fail(text) {
      if (typeof o.onError === 'function') o.onError(text);
    }
    if (typeof fetch !== 'function') {
      fail('Telegram sign-in needs a modern browser. Try again in another browser.');
      return;
    }
    fetch('/api/telegram-auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user || {}),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, status: r.status, data: j };
        }).catch(function () {
          return { ok: r.ok, status: r.status, data: {} };
        });
      })
      .then(function (res) {
        if (!res.ok) {
          var msg = (res.data && res.data.message) || 'Telegram sign-in failed. Try again.';
          if (res.status === 503) {
            msg = 'Telegram sign-in is not turned on yet — the site owner still needs to add the bot (see backend/SETUP.md).';
          }
          fail(msg);
          return;
        }
        if (res.data && res.data.session && window.PTUAuth) {
          PTUAuth.setSession(res.data.session);
          window.location.href = o.redirect || 'account.html';
        } else {
          fail('Telegram sign-in did not return a session. Try again.');
        }
      })
      .catch(function () {
        fail('Could not reach the sign-in service. Try again in a moment.');
      });
  }
  window.onTelegramAuth = onTelegramAuth;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // A paper-plane mark for the placeholder button (drawn here, not
  // Telegram's logo — the real widget supplies its own button once the
  // bot is connected).
  function planeIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'currentColor');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M21.9 3.3 2.7 10.7c-1.3.5-1.2 1.9-.2 2.3l4.9 1.5 1.9 5.9c.2.7.4 1 .9 1 .4 0 .6-.2.9-.5l2.7-2.6 5 3.7c.9.5 1.6.2 1.8-.8l3.3-15.4c.3-1.3-.5-1.9-1.9-1.5zM8.9 13.7l9.7-6.1c.5-.3.9-.1.6.2l-8.2 7.4-.3 3.1-1.8-4.6z');
    svg.appendChild(path);
    return svg;
  }

  // Disabled placeholder: honest about why it does not work yet.
  function renderComingSoon(container, note) {
    container.innerHTML = '';
    var btn = el('button', 'telegram-btn');
    btn.type = 'button';
    btn.disabled = true;
    btn.appendChild(planeIcon());
    btn.appendChild(document.createTextNode('Sign in with Telegram'));
    container.appendChild(btn);
    container.appendChild(el('p', 'telegram-note', note));
  }

  // The real widget: Telegram replaces this script tag with its own
  // sign-in button. Only injected when a bot username is configured.
  function renderWidget(container) {
    container.innerHTML = '';
    var s = document.createElement('script');
    s.async = true;
    s.src = WIDGET_SRC;
    s.setAttribute('data-telegram-login', TELEGRAM_BOT_USERNAME.trim());
    s.setAttribute('data-size', 'large');
    s.setAttribute('data-radius', '10');
    s.setAttribute('data-onauth', 'onTelegramAuth(user)');
    container.appendChild(s);
  }

  // init(containerId, opts)
  // opts.backendReady (bool): false while the login system itself is not
  //   connected — the button stays disabled and says so.
  // opts.redirect (string): where to go after a successful sign-in.
  // opts.onError (function): called with a plain-words error to show.
  function init(containerId, opts) {
    var container = document.getElementById(containerId);
    if (!container) return;
    currentOpts = opts || {};
    if (!isConfigured()) {
      renderComingSoon(container, 'Telegram sign-in is coming soon — the site owner still needs to connect a Telegram bot.');
      return;
    }
    if (currentOpts.backendReady === false) {
      renderComingSoon(container, 'Telegram sign-in turns on once the login system is connected (see backend/SETUP.md).');
      return;
    }
    renderWidget(container);
  }

  window.PTUTelegram = {
    init: init,
    isConfigured: isConfigured,
    onTelegramAuth: onTelegramAuth,
  };
})();
