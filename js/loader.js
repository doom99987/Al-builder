/* loader.js — fetches the big scripts only when a page needs them.
 *
 * index.html marks them <script type="lazy/app"> (the Builder, Encyclopedia,
 * Banks, Lost Lore: they read each other's data) and <script type="lazy/qte">
 * (the trainers). Browsers ignore a type they do not know, so nothing is
 * fetched until _need() asks. Their order in index.html is the order they run
 * in. Their stylesheets carry data-lazy="app|qte" and media="not all": they
 * download without holding up the page, keep their place in the cascade, and
 * apply once the group is needed.
 *
 *   _need('qte')            a promise: the group is loaded and has run
 *   _warm('qte')            start the download only (a finger is on the button)
 *   _run('_bankOpen', ...)  call a function that lives in the app group
 *
 * A failed download rejects, and the next _need() goes on from the script that
 * failed, so "Try again" works and nothing runs twice.
 */
(function () {
  'use strict';

  // builder.js reads old share links from the address, which switchPage has
  // rewritten by the time builder.js runs.
  window._startHash = location.hash.slice(1);

  const loading = {};         // group -> promise
  const ran = new Set();      // the <script> tags already run
  const tags = g => [...document.querySelectorAll('script[type="lazy/' + g + '"]')];

  const warmed = new Set();
  window._warm = function (g) {
    if (warmed.has(g)) return;
    warmed.add(g);
    for (const t of tags(g)) {
      const l = document.createElement('link');
      l.rel = 'preload'; l.as = 'script'; l.href = t.src;
      document.head.appendChild(l);
    }
  };

  const run = tag => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = tag.src;
    s.onload = ok;
    s.onerror = () => { s.remove(); fail(new Error('Could not load ' + tag.src)); };
    document.body.appendChild(s);
  });

  const style = link => new Promise(ok => {
    const ready = !!link.sheet;
    if (!ready) link.onload = link.onerror = ok;   // a missing stylesheet is ugly, not fatal
    link.media = 'all';
    if (ready) ok();
  });

  // Lets the browser show the tap's result before a script takes the thread.
  // A tab in the background draws no frames, hence the timer.
  const breathe = () => new Promise(ok => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 100); });

  async function load(g) {
    window._warm(g);
    await breathe();
    await Promise.all([...document.querySelectorAll('link[data-lazy="' + g + '"]')].map(style));
    for (const t of tags(g)) {
      if (ran.has(t)) continue;
      await run(t);
      ran.add(t);
      await breathe();
    }
  }

  window._need = function (g) {
    return loading[g] || (loading[g] = load(g).catch(e => { delete loading[g]; warmed.delete(g); throw e; }));
  };

  window._run = function (name, ...args) {
    const slow = setTimeout(() => window._pageStatus('loading'), 300);
    return window._need('app').then(() => {
      clearTimeout(slow);
      // A page that failed to load earlier has its scripts now.
      const page = document.querySelector('.site-page.active');
      if (page && page.inert) window.showPage(page.id.slice(5)); else window._pageStatus(null);
      return window[name](...args);
    }, () => { clearTimeout(slow); window._pageStatus('failed', () => window._run(name, ...args)); });
  };

  // The overlay's key works before overlay.js (app group) is there, for someone who
  // has used the overlay. From then on overlay.js listens for itself.
  document.addEventListener('keydown', e => {
    if (window._overlayToggle || /^(INPUT|TEXTAREA)$/.test(document.activeElement && document.activeElement.tagName)) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('al_overlay')); } catch (_) {}
    if (!saved || e.key !== ((saved.overlay || {}).keybind || 'Tab')) return;
    e.preventDefault();
    window._run('_overlayToggle');
  });
})();
