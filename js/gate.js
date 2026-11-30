// Pickup Trucks USA — sign-in gating (js/gate.js).
// Public preview: the homepage shows the hero, the site's purpose, and a
// small preview of the truck lineup (first 4 trucks). The full site — the
// truck database, compare, customization, color vault, videos, gallery,
// wheels, pickup-trucks showcase, custom beds, trailers, and saved items —
// needs a free account. On those pages a signed-out visitor gets a proper
// sign-in gate screen, never a broken page or an error.
//
// Detection uses the existing auth state: the "ptu-session" localStorage
// entry written by PTUAuth (js/auth.js) — the same check the header auth
// link already uses. Sign-in itself is unchanged (email via js/auth.js,
// Telegram via js/telegram.js); this file only decides what to show.
//
// Honest scope note: this is a presentation gate for a static site, not a
// security boundary — the truck data lives in public data/*.json in the
// repo. The gate is about the experience (full browsing, compare, planner,
// saved items). Real account data (saved items, admin) is protected
// server-side by the /api endpoints.
(function () {
  var SESSION_KEY = 'ptu-session';
  var PREVIEW_COUNT = 4;

  function isSignedIn() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return !!(s && s.access_token);
    } catch (e) {
      return false;
    }
  }

  // Login/signup/account paths correct for THIS page (root, pages/, or
  // pages/manufacturers/).
  function pathsForThisPage() {
    var p = window.location.pathname || '';
    if (p.indexOf('/pages/manufacturers/') !== -1) {
      return { login: '../login.html', signup: '../signup.html', account: '../account.html' };
    }
    if (p.indexOf('/pages/') !== -1) {
      return { login: 'login.html', signup: 'signup.html', account: 'account.html' };
    }
    return { login: 'pages/login.html', signup: 'pages/signup.html', account: 'pages/account.html' };
  }

  function signOut() {
    if (window.PTUAuth && PTUAuth.signOut) PTUAuth.signOut();
    else {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    }
    window.location.reload();
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // Header: "My Account" + "Log out" when signed in, "Log in" when not.
  // This runs after js/auth.js's own refreshAuthLink (registered earlier),
  // so it wins on sub-pages where auth.js would set root-relative paths.
  function fixAuthLink() {
    var link = document.getElementById('authLink');
    if (!link) return;
    var paths = pathsForThisPage();
    var logout = document.getElementById('logoutLink');
    if (isSignedIn()) {
      link.textContent = 'My Account';
      link.href = paths.account;
      if (!logout) {
        logout = document.createElement('a');
        logout.id = 'logoutLink';
        logout.className = 'auth-link logout-link';
        logout.href = '#';
        logout.textContent = 'Log out';
        logout.addEventListener('click', function (e) {
          e.preventDefault();
          signOut();
        });
        link.parentNode.insertBefore(logout, link.nextSibling);
      }
    } else {
      link.textContent = 'Log in';
      link.href = paths.login;
      if (logout && logout.parentNode) logout.parentNode.removeChild(logout);
    }
  }

  // ---- Gated pages (body[data-gated]) ----

  function buildGate(paths, pageTitle) {
    var section = el('section', 'gate');
    section.id = 'gateScreen';
    section.setAttribute('aria-label', 'Sign in required');
    var card = el('div', 'gate-card');
    card.appendChild(el('p', 'kicker', 'Members only'));
    card.appendChild(el('h2', '', 'Sign in to see the full site'));
    var blurb = el('p', 'gate-blurb');
    blurb.textContent = 'The ' + pageTitle + ' is part of the full Pickup Trucks USA experience, for members. '
      + 'Create a free account or log in to unlock it — plus the full truck database, compare, '
      + 'customization, color vault, videos, gallery and more.';
    card.appendChild(blurb);
    var actions = el('div', 'gate-actions');
    var login = el('a', 'btn-primary', 'Log in');
    login.href = paths.login;
    var signup = el('a', 'btn-ghost', 'Sign up — it\u2019s free');
    signup.href = paths.signup;
    actions.appendChild(login);
    actions.appendChild(signup);
    card.appendChild(actions);
    var divider = el('div', 'gate-divider');
    divider.appendChild(el('span', '', 'or continue with'));
    card.appendChild(divider);
    var tw = el('div', 'telegram-wrap');
    tw.id = 'gateTelegramWrap';
    card.appendChild(tw);
    var wa = el('div', 'whatsapp-wrap');
    wa.id = 'gateWhatsAppWrap';
    card.appendChild(wa);
    var err = el('div', 'gate-error');
    err.id = 'gateError';
    err.hidden = true;
    card.appendChild(err);
    card.appendChild(el('p', 'gate-note',
      'Free — signing in just unlocks the full site. No payment, ever. '
      + 'Your saved trucks, comparisons and builds live on your account.'));
    section.appendChild(card);
    return section;
  }

  function hideGatedContent() {
    var main = document.querySelector('main');
    if (main) main.style.display = 'none';
    var toolbar = document.querySelector('.toolbar');
    if (toolbar) toolbar.style.display = 'none';
  }

  function initGatedPage() {
    fixAuthLink();
    if (isSignedIn()) return;
    var hero = document.querySelector('.page-hero');
    var h1 = document.querySelector('.page-hero h1') || document.querySelector('h1');
    var title = h1 ? h1.textContent.trim() : 'this page';
    var paths = pathsForThisPage();
    var gate = buildGate(paths, title);
    var anchor = hero || document.querySelector('.site-header');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(gate, anchor.nextSibling);
    else document.body.appendChild(gate);
    hideGatedContent();
    // Real Telegram sign-in, in place on the gate. (Falls back to an honest
    // disabled note when the login system / bot is not connected yet.)
    if (window.PTUTelegram && window.PTUAuth) {
      PTUAuth.getConfig().then(function (cfg) {
        PTUTelegram.init('gateTelegramWrap', {
          backendReady: cfg.configured,
          redirect: window.location.href,
          onError: function (text) {
            var e = document.getElementById('gateError');
            if (e) {
              e.hidden = false;
              e.textContent = text;
            }
          }
        });
      });
    }
    // Real WhatsApp code sign-in, in place on the gate too. (Falls back
    // to an honest disabled note when the login system / WhatsApp
    // Business details are not connected yet.)
    if (window.PTUWhatsApp && window.PTUAuth) {
      PTUAuth.getConfig().then(function (cfg) {
        PTUWhatsApp.init('gateWhatsAppWrap', {
          backendReady: cfg.configured,
          redirect: window.location.href,
          onError: function (text) {
            var e = document.getElementById('gateError');
            if (e) {
              e.hidden = false;
              e.textContent = text;
            }
          }
        });
      });
    }
  }

  // ---- Homepage preview (index.html) ----

  function ensurePreviewPrompt(paths) {
    if (document.getElementById('previewPrompt')) return;
    var grid = document.getElementById('truckGrid');
    if (!grid || !grid.parentNode) return;
    var bar = el('div', 'preview-prompt');
    bar.id = 'previewPrompt';
    var p = el('p', '');
    p.appendChild(el('strong', '', 'You\u2019re seeing a preview — 4 of 26 trucks.'));
    p.appendChild(document.createTextNode(' Sign in free to see the full lineup, compare trucks, and save your favorites.'));
    bar.appendChild(p);
    var actions = el('div', 'gate-actions');
    var login = el('a', 'btn-primary', 'Log in');
    login.href = paths.login;
    var signup = el('a', 'btn-ghost', 'Sign up — it\u2019s free');
    signup.href = paths.signup;
    actions.appendChild(login);
    actions.appendChild(signup);
    bar.appendChild(actions);
    grid.parentNode.insertBefore(bar, grid.nextSibling);
  }

  // Wrap the homepage's renderTrucks so signed-out visitors only ever see
  // the first PREVIEW_COUNT trucks. Installed before js/script.js runs.
  function installPreviewWrapper() {
    if (typeof window.renderTrucks !== 'function') return;
    if (isSignedIn()) return;
    var orig = window.renderTrucks;
    window.renderTrucks = function () {
      orig();
      var total = 0;
      try { total = filtered().length; } catch (e) { total = 0; }
      var grid = document.getElementById('truckGrid');
      if (!grid) return;
      var cards = grid.querySelectorAll('.card');
      var shown = 0;
      Array.prototype.forEach.call(cards, function (c, i) {
        if (i < PREVIEW_COUNT) {
          c.style.display = '';
          shown++;
        } else {
          c.style.display = 'none';
        }
      });
      var count = document.getElementById('count');
      if (count) {
        count.textContent = total > PREVIEW_COUNT
          ? 'Preview: showing ' + shown + ' of ' + total + ' trucks — sign in to see them all'
          : total + ' of ' + TRUCKS.length + ' trucks';
      }
      // Compare is a members feature: point its buttons at sign-in instead.
      // (Cloning drops the compare listener the original render attached.)
      var paths = pathsForThisPage();
      Array.prototype.forEach.call(document.querySelectorAll('[data-cmp]'), function (btn) {
        var clone = btn.cloneNode(true);
        clone.textContent = 'Sign in to compare';
        clone.addEventListener('click', function () {
          window.location.href = paths.login;
        });
        btn.parentNode.replaceChild(clone, btn);
      });
      var tray = document.getElementById('tray');
      if (tray) tray.style.display = 'none';
      ensurePreviewPrompt(paths);
    };
  }

  // ---- Boot ----

  function boot() {
    var body = document.body;
    if (!body) return;
    if (body.hasAttribute('data-gated')) {
      // Hide the gated content right away (no flash of the full page),
      // then build the gate screen once the DOM is ready.
      if (!isSignedIn()) hideGatedContent();
      document.addEventListener('DOMContentLoaded', initGatedPage);
      return;
    }
    if (document.getElementById('truckGrid')) {
      // Homepage: install the preview limit before js/script.js renders,
      // and keep the header auth link honest.
      installPreviewWrapper();
      fixAuthLink();
      document.addEventListener('DOMContentLoaded', fixAuthLink);
    }
  }

  window.PTUGate = {
    isSignedIn: isSignedIn,
    fixAuthLink: fixAuthLink,
    signOut: signOut,
  };

  boot();
})();
