/* dialogs.js — makes every pop-up on the page behave like a dialog.
 *
 * The pop-ups are built by eight different files. Rather than repeat this in
 * each, this file watches for one opening and gives it what a keyboard or
 * screen-reader user needs: the dialog role and a name, focus moved inside,
 * Tab kept inside, Escape to close, and focus back where it was afterwards.
 *
 * It never opens or removes a pop-up itself. Escape presses the pop-up's own
 * close or cancel button, so each module's clean-up still runs.
 *
 * New pop-up? Add its overlay to OVERLAYS (and its close button to CLOSE if it
 * uses a new class).
 */
(function () {
  'use strict';

  const OVERLAYS = [
    '#sb-modal', '.sb-delete-confirm-overlay', '.report-modal-overlay', '.trd-modal-overlay',
    '#disclaimer-confirm', '#mastery-modal', '#bank-overlay', '#bank-view-overlay',
    '#venia-tracker-overlay', '#petent-tracker-overlay', '#astra-tracker-overlay', '#amorus-tracker-overlay',
  ].join(',');

  const CLOSE = [
    '.sb-close', '.report-close', '.trd-modal-x', '.vt-close-btn[onclick*="Close"]', '.vt-close-btn:last-of-type',
    '.auth-btn-reject', '.auth-btn-out', '.mastery-modal-btn.cancel', '.disclaimer-confirm-btns button:last-child',
  ];

  const TITLE = 'h1,h2,h3,.vt-modal-title,.trd-modal-hdr span,#mastery-modal-name,.report-username,p';
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';

  const open = [];        // [{ el, back }] - the last one is on top
  let ids = 0;

  const shown = el => el.isConnected && getComputedStyle(el).display !== 'none' && el.childElementCount > 0;
  const stops = el => [...el.querySelectorAll(FOCUSABLE)].filter(n => n.getClientRects().length);

  function enter(el) {
    const box = el.firstElementChild;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.tabIndex = -1;
    const title = [...box.querySelectorAll(TITLE)].find(n => n.textContent.trim());
    if (title) {
      if (!title.id) title.id = 'dlg-title-' + (++ids);
      box.setAttribute('aria-labelledby', title.id);
    }
    // The × and ✕ buttons are read out as "multiplication sign" otherwise.
    for (const b of box.querySelectorAll('button')) {
      if (/^[×✕]$/.test(b.textContent.trim()) && !b.getAttribute('aria-label')) b.setAttribute('aria-label', 'Close');
    }
    if (el.contains(document.activeElement) && document.activeElement !== box) return;
    // A field first; failing that the box itself, so nothing is one Enter away
    // from being pressed by accident.
    // On a phone a focused field throws the keyboard up over the dialog.
    const touch = matchMedia('(pointer: coarse)').matches;
    const field = !touch && stops(box).find(n => /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName) && !/^(file|range|checkbox)$/.test(n.type));
    (field || box).focus({ preventScroll: true });
  }

  // Safari does not focus a button that is clicked, so remember it here.
  let pressed = null;
  document.addEventListener('click', e => { pressed = e.target.closest && e.target.closest('button, a[href], [tabindex]'); }, true);

  function sync() {
    for (let i = open.length - 1; i >= 0; i--) {
      if (shown(open[i].el)) continue;
      const { back } = open.splice(i, 1)[0];
      if (i === open.length && back && back.isConnected && back.getClientRects().length) back.focus({ preventScroll: true });
    }
    for (const el of document.querySelectorAll(OVERLAYS)) {
      if (!shown(el)) continue;
      const was = open.find(o => o.el === el);
      if (!was) {
        const from = document.activeElement;
        open.push({ el, box: el.firstElementChild, back: from && from !== document.body ? from : pressed });
        enter(el);
      } else if (was.box !== el.firstElementChild) {   // same overlay, new contents (Login -> Register)
        was.box = el.firstElementChild;
        enter(el);
      }
    }
  }

  document.addEventListener('keydown', e => {
    const top = open[open.length - 1];
    if (!top || !shown(top.el)) return;
    if (e.key === 'Escape') {
      const btn = CLOSE.map(s => top.el.querySelector(s)).find(Boolean);
      if (btn) { e.preventDefault(); btn.click(); }
    } else if (e.key === 'Tab') {
      const list = stops(top.el);
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0], last = list[list.length - 1], at = document.activeElement;
      const outside = !top.el.contains(at);
      if (e.shiftKey ? (outside || at === first || at === top.box) : (outside || at === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    }
  });

  // Pop-ups are either added to <body> or already there and shown by style, so
  // watching body's own children and those fixed ones covers both cheaply.
  const seen = new MutationObserver(sync);
  seen.observe(document.body, { childList: true });
  for (const el of document.querySelectorAll(OVERLAYS)) {
    seen.observe(el, { childList: true, attributes: true, attributeFilter: ['style', 'class'] });
  }
  sync();
})();
