// Pickup Trucks USA — "Sign in with WhatsApp" (code sign-in).
//
// WhatsApp has NO official "Sign in with WhatsApp" widget like Telegram,
// so sign-in is a 6-digit code: the visitor types their phone number, the
// site sends them a code in WhatsApp, and they type the code back. The
// codes are sent from the site owner's WhatsApp Business number
// (+1 850-716-5099) through Meta's WhatsApp Business Cloud API
// (api/whatsapp-send-code.js / api/whatsapp-verify-code.js).
//
// Flow: collapsed green button → phone form ("Send code via WhatsApp") →
// code form (6-digit input, "Verify code & sign in") → session via
// PTUAuth.setSession, then redirect. Every state is shown plainly inside
// this box; nothing is faked. Until the WhatsApp Business details are
// connected in Vercel, sending returns 503 and the box says so.
//
// *** SETUP ***
// No bot or number is hardcoded here: the sender is whichever number the
// WHATSAPP_PHONE_NUMBER_ID in Vercel belongs to (see backend/SETUP.md,
// step 10). The credentials live only in Vercel env vars, never in this
// file.
(function () {
  var currentOpts = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  // A WhatsApp-style mark for the button: a chat bubble with a phone
  // handset, drawn here (WhatsApp supplies no widget for sign-in).
  function whatsappIcon() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'currentColor');
    var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 2a8 8 0 1 1-4.1 14.9l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 0 1 12 4zm-3.4 4.1c-.2 0-.5.1-.7.3-.2.3-.8.8-.8 1.9s.8 2.1 1 2.3c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.7.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-2-.9c-.3-.1-.5-.2-.7.1l-.9 1.1c-.2.2-.3.2-.6.1-.3-.2-1.2-.5-2.3-1.5-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.5-.6c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.5-.4-.5-.7-.5z');
    svg.appendChild(path);
    return svg;
  }

  function postJson(path, body) {
    return fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {}),
    }).then(function (r) {
      return r.json().then(function (j) {
        return { ok: r.ok, status: r.status, data: j };
      }).catch(function () {
        return { ok: r.ok, status: r.status, data: {} };
      });
    });
  }

  function setStatus(box, text, kind) {
    var s = box.querySelector('.whatsapp-status');
    if (!s) return;
    if (!text) { s.hidden = true; s.textContent = ''; return; }
    s.hidden = false;
    s.textContent = text;
    s.className = 'whatsapp-status ' + (kind || 'info');
  }

  function showStep(box, step) {
    var steps = box.querySelectorAll('[data-wa-step]');
    Array.prototype.forEach.call(steps, function (n) {
      n.hidden = n.getAttribute('data-wa-step') !== step;
    });
  }

  function normalizePhone(input) {
    var d = String(input || '').replace(/[^\d+]/g, '');
    if (d.charAt(0) === '+') d = d.slice(1);
    d = d.replace(/\D/g, '');
    if (d.length < 7 || d.length > 15) return '';
    return '+' + d;
  }

  function buildBox(container, opts) {
    container.innerHTML = '';
    var box = el('div', 'whatsapp-box');
    box.id = 'whatsappBox';

    // Step 1: the green button (collapsed state).
    var start = el('div', 'whatsapp-step');
    start.setAttribute('data-wa-step', 'start');
    var openBtn = el('button', 'whatsapp-btn');
    openBtn.type = 'button';
    openBtn.appendChild(whatsappIcon());
    openBtn.appendChild(document.createTextNode('Sign in with WhatsApp'));
    start.appendChild(openBtn);
    box.appendChild(start);

    // Step 2: phone number + send the code.
    var phoneStep = el('div', 'whatsapp-step');
    phoneStep.setAttribute('data-wa-step', 'phone');
    phoneStep.hidden = true;
    phoneStep.appendChild(el('label', '', 'WhatsApp number'));
    var phoneInput = el('input', 'whatsapp-phone');
    phoneInput.type = 'tel';
    phoneInput.placeholder = '+1 850 716 5099';
    phoneInput.autocomplete = 'tel';
    phoneInput.setAttribute('aria-label', 'WhatsApp number');
    phoneStep.appendChild(phoneInput);
    var sendBtn = el('button', 'btn-primary whatsapp-send');
    sendBtn.type = 'button';
    sendBtn.textContent = 'Send code via WhatsApp';
    phoneStep.appendChild(sendBtn);
    var backLink = el('button', 'linklike');
    backLink.type = 'button';
    backLink.textContent = '← Back';
    phoneStep.appendChild(backLink);
    box.appendChild(phoneStep);

    // Step 3: the 6-digit code.
    var codeStep = el('div', 'whatsapp-step');
    codeStep.setAttribute('data-wa-step', 'code');
    codeStep.hidden = true;
    var sentNote = el('p', 'whatsapp-sent-note');
    codeStep.appendChild(sentNote);
    var codeInput = el('input', 'whatsapp-code');
    codeInput.type = 'text';
    codeInput.inputMode = 'numeric';
    codeInput.maxLength = 6;
    codeInput.placeholder = '123456';
    codeInput.autocomplete = 'one-time-code';
    codeInput.setAttribute('aria-label', '6-digit code from WhatsApp');
    codeStep.appendChild(codeInput);
    var verifyBtn = el('button', 'btn-primary whatsapp-verify');
    verifyBtn.type = 'button';
    verifyBtn.textContent = 'Verify code & sign in';
    codeStep.appendChild(verifyBtn);
    var links = el('div', 'whatsapp-links');
    var resend = el('button', 'linklike');
    resend.type = 'button';
    resend.textContent = 'Send a new code';
    var change = el('button', 'linklike');
    change.type = 'button';
    change.textContent = 'Use a different number';
    links.appendChild(resend);
    links.appendChild(change);
    codeStep.appendChild(links);
    box.appendChild(codeStep);

    var status = el('p', 'whatsapp-status info');
    status.hidden = true;
    box.appendChild(status);

    container.appendChild(box);

    var o = opts || {};
    function fail(text) {
      setStatus(box, text, 'err');
      if (typeof o.onError === 'function') o.onError(text);
    }

    var phone = '';
    function sendCode() {
      phone = normalizePhone(phoneInput.value);
      if (!phone) {
        fail('Enter your WhatsApp number in international format, e.g. +1 850 716 5099.');
        return;
      }
      if (typeof fetch !== 'function') {
        fail('WhatsApp sign-in needs a modern browser. Try again in another browser.');
        return;
      }
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      setStatus(box, '', '');
      postJson('/api/whatsapp-send-code', { phone: phone })
        .then(function (res) {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Send code via WhatsApp';
          if (!res.ok) {
            var msg = (res.data && res.data.message) || 'Could not send the code. Try again.';
            if (res.status === 503) {
              msg = 'WhatsApp sign-in is not turned on yet — the site owner still needs to add the WhatsApp Business details (see backend/SETUP.md).';
            }
            fail(msg);
            return;
          }
          sentNote.textContent = 'We sent a 6-digit code to ' + phone + ' in WhatsApp. It expires in 10 minutes.';
          codeInput.value = '';
          showStep(box, 'code');
          setStatus(box, 'Code sent — check WhatsApp.', 'ok');
          codeInput.focus();
        })
        .catch(function () {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Send code via WhatsApp';
          fail('Could not reach the sign-in service. Try again in a moment.');
        });
    }

    function verifyCode() {
      var code = String(codeInput.value || '').replace(/\D/g, '');
      if (code.length !== 6) {
        fail('Enter the 6-digit code from WhatsApp.');
        return;
      }
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Verifying…';
      setStatus(box, '', '');
      postJson('/api/whatsapp-verify-code', { phone: phone, code: code })
        .then(function (res) {
          verifyBtn.disabled = false;
          verifyBtn.textContent = 'Verify code & sign in';
          if (!res.ok) {
            var msg = (res.data && res.data.message) || 'That code did not work. Try again.';
            if (res.status === 503) {
              msg = 'WhatsApp sign-in is not turned on yet — the site owner still needs to add the WhatsApp Business details (see backend/SETUP.md).';
            }
            fail(msg);
            return;
          }
          if (res.data && res.data.session && window.PTUAuth) {
            PTUAuth.setSession(res.data.session);
            window.location.href = o.redirect || 'account.html';
          } else {
            fail('WhatsApp sign-in did not return a session. Try again.');
          }
        })
        .catch(function () {
          verifyBtn.disabled = false;
          verifyBtn.textContent = 'Verify code & sign in';
          fail('Could not reach the sign-in service. Try again in a moment.');
        });
    }

    openBtn.addEventListener('click', function () { showStep(box, 'phone'); phoneInput.focus(); });
    backLink.addEventListener('click', function () { setStatus(box, '', ''); showStep(box, 'start'); });
    sendBtn.addEventListener('click', sendCode);
    phoneInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendCode(); } });
    verifyBtn.addEventListener('click', verifyCode);
    codeInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
    resend.addEventListener('click', function () { showStep(box, 'phone'); setStatus(box, '', ''); sendCode(); });
    change.addEventListener('click', function () { setStatus(box, '', ''); showStep(box, 'phone'); phoneInput.focus(); });
  }

  // Disabled placeholder: honest about why it does not work yet.
  function renderComingSoon(container, note) {
    container.innerHTML = '';
    var btn = el('button', 'whatsapp-btn');
    btn.type = 'button';
    btn.disabled = true;
    btn.appendChild(whatsappIcon());
    btn.appendChild(document.createTextNode('Sign in with WhatsApp'));
    container.appendChild(btn);
    container.appendChild(el('p', 'whatsapp-note', note));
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
    if (currentOpts.backendReady === false) {
      renderComingSoon(container, 'WhatsApp sign-in turns on once the login system is connected (see backend/SETUP.md).');
      return;
    }
    buildBox(container, currentOpts);
  }

  window.PTUWhatsApp = {
    init: init,
    normalizePhone: normalizePhone,
  };
})();
