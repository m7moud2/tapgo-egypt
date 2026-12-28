(() => {
  'use strict';

  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();
  let announceTimer;
  let announcedField;

  const isRTL = document.documentElement.dir === 'rtl';

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const syncAria = (el, announce = false) => {
    if (!el || !el.matches?.('input, select, textarea')) return;
    if (el.getAttribute('aria-hidden') === 'true' || el.tabIndex === -1) return;

    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const updateFallback = (el) => {
    const valid = el.validity.valid;
    el.classList.toggle('user-invalid-fallback', !valid);
    el.classList.toggle('user-valid-fallback', valid);
    syncAria(el, !valid);
  };

  document.querySelectorAll('input, select, textarea').forEach((el) => {
    if (el.getAttribute('aria-hidden') !== 'true' && el.tabIndex !== -1) {
      el.setAttribute('aria-invalid', 'false');
    }
  });

  document.addEventListener('blur', (e) => {
    const el = e.target;
    if (!el.matches?.('input, select, textarea') || el.tabIndex === -1) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.blurred = true;
      dirtyState.set(el, state);
      if (state.interacted) updateFallback(el);
    } else {
      syncAria(el, true);
    }
  }, true);

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!el.matches?.('input, select, textarea') || el.tabIndex === -1) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(el, state);
      if (state.blurred) updateFallback(el);
    } else if (el.hasAttribute('aria-invalid')) {
      syncAria(el);
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (!el.matches?.('input, select, textarea') || el.tabIndex === -1) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(el) || { interacted: false, blurred: false };
      state.interacted = true;
      dirtyState.set(el, state);
      updateFallback(el);
    } else {
      syncAria(el, true);
    }
  }, true);

  document.addEventListener('invalid', (e) => {
    const el = e.target;
    announced.add(el);
    if (!supportsUserInvalid) {
      dirtyState.set(el, { interacted: true, blurred: true });
      updateFallback(el);
    } else {
      syncAria(el);
    }
  }, true);

  document.addEventListener('reset', (e) => {
    setTimeout(() => {
      [...e.target.elements].forEach((el) => {
        dirtyState.delete(el);
        el.classList?.remove('user-invalid-fallback', 'user-valid-fallback');
        syncAria(el);
      });
    });
  }, true);

  document.querySelectorAll('form[data-waitlist-form]').forEach((form) => {
    const statusBox = form.querySelector('.form-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    const brandName = form.dataset.brand || 'Project';
    const recipient = form.dataset.recipient || 'm7moud3bdelkawy@gmail.com';
    const linkedinUrl = form.dataset.linkedin || '';
    const storageKey = `waitlist_${brandName.replace(/\s+/g, '_').toLowerCase()}`;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Silent honeypot check
      const hp = form.querySelector('input[name="company_website"]');
      if (hp && hp.value.trim() !== '') return;

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;

      const data = new FormData(form);
      const entries = [];
      for (const [k, v] of data.entries()) {
        if (k === 'company_website') continue;
        const cleanVal = String(v).trim();
        if (cleanVal) entries.push([k, cleanVal]);
      }

      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
        saved.push({ submittedAt: new Date().toISOString(), fields: Object.fromEntries(entries) });
        localStorage.setItem(storageKey, JSON.stringify(saved));
      } catch (_) {
        // Ignore storage errors in private browsing
      }

      const subject = encodeURIComponent(
        isRTL ? `طلب جديد عبر صفحة ${brandName}` : `New inquiry from ${brandName} landing page`
      );
      const bodyLines = entries.map(([k, v]) => `${k}: ${v}`);
      const mailtoHref = `mailto:${recipient}?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`;

      if (statusBox) {
        statusBox.textContent = '';
        const p = document.createElement('p');
        p.textContent = isRTL
          ? `تم تجهيز طلبك لـ ${brandName} بنجاح. لإرساله مباشرة الآن (قبل ربط السيرفر/Formspree)، اضغط الزر أدناه لفتحه في بريدك أو راسلنا على LinkedIn.`
          : `Your ${brandName} request is ready! To send it directly right now (before connecting a backend/Formspree endpoint), click below to open it in your email app or message us on LinkedIn.`;

        const actions = document.createElement('div');
        actions.className = 'status-actions';

        const mailLink = document.createElement('a');
        mailLink.href = mailtoHref;
        mailLink.className = 'btn btn-primary';
        mailLink.textContent = isRTL ? 'إرسال الطلب عبر البريد الآن' : 'Send via Email Now';
        actions.append(mailLink);

        if (linkedinUrl) {
          const liLink = document.createElement('a');
          liLink.href = linkedinUrl;
          liLink.target = '_blank';
          liLink.rel = 'noopener noreferrer';
          liLink.className = 'btn btn-secondary';
          liLink.textContent = isRTL ? 'مراسلة الصفحة على LinkedIn' : 'Message on LinkedIn';
          actions.append(liLink);
        }

        statusBox.append(p, actions);
        statusBox.hidden = false;
        statusBox.focus();
      }

      if (submitBtn) {
        setTimeout(() => {
          submitBtn.disabled = false;
        }, 1200);
      }
    });
  });
})();
