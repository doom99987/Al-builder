#!/usr/bin/env node
/* Walks the main journeys in real browsers, headless, against a local copy.
   Nothing reaches the live database or the ads: those requests are answered or
   refused here, and the accounts and rows are made up.
     npm install playwright && npx playwright install      (anywhere outside this repo)
     python -m http.server 8000                            (in the repo)
     node tools/site/journeys.js <that folder>/node_modules/playwright [chromium|firefox|webkit] [http://localhost:8000/] [flow]
   WebKit is Safari's engine. About 40 seconds a browser. */
'use strict';
const fs = require('fs'), path = require('path');
const ENGINE = process.argv[3] || 'chromium', SITE = process.argv[4] || 'http://localhost:8000/', ONLY = process.argv[5];
const playwright = require(/[\\/]/.test(process.argv[2] || '') ? path.resolve(process.argv[2]) : process.argv[2] || 'playwright');
const CONSENT = /CHAT_CONSENT_VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'trades.js'), 'utf8'))[1];
const PAGES = ['home', 'builder', 'builds', 'qte', 'leaderboards', 'encyclopedia', 'banks', 'lore'];

let ok = 0, bad = 0;
const T = (name, pass, got) => { pass ? ok++ : bad++; console.log((pass ? '  ok   ' : '  FAIL ') + name + (pass ? '' : '\n         ' + JSON.stringify(got))); };
const wait = ms => new Promise(r => setTimeout(r, ms));

// ── a made-up account ──
const ID = '11111111-1111-4111-8111-111111111111';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const USER = { id: ID, aud: 'authenticated', role: 'authenticated', email: 'someone@example.com', user_metadata: { username: 'tester' }, app_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
const SESSION = () => { const exp = Math.floor(Date.now() / 1000) + 3600; return { access_token: b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: ID, exp, role: 'authenticated' }) + '.x', token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r', user: USER }; };

// ── rows in which everything a player can type is an attack ──
const X = `"><img src=x onerror="window.__xss=1">'<script>window.__xss=1</scr` + `ipt>`, NOW = new Date().toISOString();
const SLOTS = [{ id: 's1', name: X, public: true, items: [{ name: X, qty: 2, category: X, type: X, note: X }] }];
const HOSTILE = {
  profiles: [{ id: ID, username: X, avatar_url: `https://x.example/a.png" onerror="window.__xss=1`, created_at: NOW }],
  leaderboard: [{ user_id: ID, username: X, qte_type: 'dagger', score: 9, platform: X, score_month: NOW.slice(0, 7) }],
  leaderboard_records: [{ user_id: ID, username: X, qte_type: 'dagger', score: 9, platform: X, achieved_at: NOW }],
  personal_bests: [{ user_id: ID, username: X, qte_type: 'dagger', score: 9 }],
  player_vaults: [{ user_id: ID, slots: SLOTS, updated_at: NOW }], player_vaults_full: [{ user_id: ID, slots: SLOTS, updated_at: NOW }],
  player_builds: [{ user_id: ID, builds: [{ id: 'b1', name: X, summary: X, notes: X, savedAt: NOW, d: X }], updated_at: NOW }],
  shared_builds: [{ id: 'aaaa1111', created_at: NOW, payload: { _community: 'true', _displayName: X, n: X, summ: X, _submittedBy: X, _fp: X, d: X } }],
  notifications: [{ id: 1, user_id: ID, type: X, title: X, text: X, body: X, message: X, meta: { username: X, title: X }, read: false, created_at: NOW }],
};

(async () => {
  const browser = await playwright[ENGINE].launch();
  // db: 'empty' answers every query with nothing, 'down' drops the connection,
  // 'hostile' answers with the rows above. A login always succeeds.
  async function open(width, db = 'empty', { consent = true, js = true, touch = width < 769 } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height: touch ? 800 : 900 }, hasTouch: touch, javaScriptEnabled: js, ...(ENGINE === 'firefox' ? {} : { isMobile: touch }) });
    const p = await ctx.newPage(); p.errs = []; p.asked = []; p.block = null;
    // Notices, not faults. The second: supabase-js skips a background token refresh while the lock is
    // taken and catches its own error, but Firefox has reported it by then.
    const notice = m => /^ResizeObserver loop/.test(m) || ENGINE === 'firefox' && /^Acquiring an exclusive Navigator LockManager lock "[^"]+" immediately failed$/.test(m);
    p.on('pageerror', e => { if (!notice(e.message)) p.errs.push(e.message); });
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::|NS_ERROR|WebSocket|Cross-Origin|access control|due to|\[(sb|builds|bank|lore)\]/i.test(m.text())) p.errs.push('console: ' + m.text()); });
    await ctx.route(() => true, async route => {
      const r = route.request(), u = r.url();
      p.asked.push(u);
      if (p.block && p.block.test(u)) return route.abort();
      if (u.startsWith(SITE) || /^(data|blob):|fonts\.g/.test(u)) return route.continue();
      if (!/supabase\.co/.test(u) || db === 'down') return route.abort();
      const table = (/\/rest\/v1\/(\w+)/.exec(u) || [])[1], rows = db === 'hostile' && r.method() === 'GET' && HOSTILE[table] || [];
      const one = /vnd\.pgrst\.object/.test(r.headers().accept || '');
      const body = r.method() === 'OPTIONS' ? '' : /\/auth\/v1\/token/.test(u) ? SESSION() : /\/auth\/v1\/user/.test(u) ? USER : /\/rpc\//.test(u) ? null : one ? rows[0] || null : rows;
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*', 'content-range': '0-0/' + rows.length };
      return route.fulfill({ status: 200, headers, contentType: 'application/json', body: body === '' ? '' : JSON.stringify(body) }).catch(() => {});
    });
    await ctx.addInitScript(([v, yes]) => { try { if (yes) localStorage.setItem('alb_consent_version', v); } catch (e) { /* no storage */ } }, [CONSENT, consent]);
    return p;
  }
  const login = async p => { await p.evaluate(() => window._openAuthModal('login')); await p.fill('#sb-email', 'someone@example.com'); await p.fill('#sb-pass', 'made-up-pass-1'); await p.click('.sb-submit'); await p.waitForFunction(() => window._sbGetUserId()); };
  // until fn() is true in the page, or not in time
  const soon = (p, fn, arg, ms = 8000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
  const usable = p => soon(p, () => { const g = document.querySelector('.site-page.active'); return !g.inert && document.getElementById('page-status').hidden; });
  const active = p => p.evaluate(() => document.querySelector('.site-page.active').id.slice(5));
  const go = async (p, hash) => { await p.goto('about:blank'); await p.goto(SITE + hash, { waitUntil: 'load' }); if (!/^(guides|about|help|contact|changelog)/.test(hash)) await usable(p); await wait(300); };
  const set = (p, sel, v) => p.evaluate(([sel, v]) => { const e = document.querySelector(sel); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);

  const RACE = 'Estella (24%)';
  const flows = {
    async navigation() {
      const p = await open(1280); await go(p, '');
      await p.click('.site-nav [data-page="builder"]'); await p.click('.site-nav [data-page="encyclopedia"]'); await p.goBack(); await wait(200);
      T('Back returns to the page before', await active(p) === 'builder', await active(p));
      await p.goForward(); await wait(200); T('Forward goes on again', await active(p) === 'encyclopedia', await active(p));
      T('the tab title names the page', /^Encyclopedia \|/.test(await p.title()), await p.title());
      await p.reload(); await usable(p); T('a refresh stays on the page', await active(p) === 'encyclopedia');
      await go(p, '#nonsense'); T('an unknown address goes Home', await active(p) === 'home');
      await go(p, '#trades'); T('a disabled page goes Home', await active(p) === 'home');
      await go(p, '?id=abc#home'); T('a shared build opens the Builder', await active(p) === 'builder');
      T('no errors', !p.errs.length, p.errs);
    },
    async login() {
      const p = await open(1280); await go(p, '');
      await p.click('#auth-bar button'); await wait(150);
      T('login is a dialog and focuses its first field', await p.evaluate(() => !!document.querySelector('#sb-modal [role=dialog][aria-labelledby]') && document.activeElement.id === 'sb-email'));
      for (let i = 0; i < 12; i++) await p.keyboard.press('Tab');
      T('Tab stays inside it', await p.evaluate(() => document.getElementById('sb-modal').contains(document.activeElement)));
      const err = () => p.evaluate(() => document.getElementById('sb-err').textContent);
      await p.evaluate(() => window._submitAuth('login')); T('an empty form says what is missing', /Fill in/.test(await err()), await err());
      await p.keyboard.press('Escape'); await wait(100);
      T('Escape closes it and focus goes back to the button', await p.evaluate(() => getComputedStyle(document.getElementById('sb-modal')).display === 'none' && document.activeElement.closest('#auth-bar') !== null));
      await p.evaluate(() => window._openAuthModal('register'));
      await p.fill('#sb-uname', 'tester'); await p.fill('#sb-email', 'someone@example.com'); await p.fill('#sb-pass', 'longenough1'); await p.fill('#sb-pass2', 'different');
      await p.evaluate(() => window._submitAuth('register')); T('two different passwords are refused', /do not match/.test(await err()), await err());
      T('no errors', !p.errs.length, p.errs);
    },
    async consent() {   // the choice is made in the app; the ads are on the guides
      const p = await open(1280, 'empty', { consent: false }), ads = async () => { await go(p, 'guides/bosses/'); return p.evaluate(() => window.adsbygoogle.requestNonPersonalizedAds); };
      T('before a choice, ads are not personalised', await ads() === 1);
      await go(p, ''); await wait(1500);
      T('the app itself loads no ads', await p.evaluate(() => !document.querySelector('script[src*="adsbygoogle"]')));
      T('the privacy prompt is shown', await p.evaluate(() => !!document.getElementById('chat-consent-modal')));
      await p.evaluate(() => document.querySelector('#chat-consent-modal .auth-btn-reject').click()); T('nor after declining', await ads() === 1);
      await go(p, ''); await wait(1500); await p.evaluate(() => window._grantChatConsent()); T('they are after accepting', await ads() === 0);
    },
    async guides() {
      const p = await open(375); await go(p, '');
      await p.click('.site-nav a[href="guides/"]'); await p.waitForURL(/guides\/$/); T('Guides opens from the app', /\/guides\/$/.test(p.url()), p.url());
      await p.click('.cards a >> nth=0'); await p.waitForURL(/guides\/\w/); T('and a guide from there', /damage-formula/.test(p.url()), p.url());
      const out = () => p.evaluate(() => document.getElementById('dmg-out').textContent);
      await p.evaluate(() => { const f = document.getElementById('dmg-calc').elements; f.boss.selectedIndex = [...f.boss.options].findIndex(o => o.text === 'Thorian'); f.cc.value = 100; f.cc.dispatchEvent(new Event('input', { bubbles: true })); });
      T('the calculator ends where the worked example does', /Average 75\.4/.test(await out()), await out());
      await p.selectOption('#dmg-calc [name=type]', 'Holy'); T('and follows the damage type', /×1\.35 from the target/.test(await out()), await out());
      await go(p, 'guides/bosses/'); const first = () => p.evaluate(() => document.querySelector('table tbody th').textContent);
      await p.click('table thead th:nth-child(2) button'); T('a table sorts by its largest number', await first() === "Metrom's Vessel", await first());
      await p.click('table thead th:nth-child(2) button'); T('and back', await first() === 'Shadeblade', await first());
      await go(p, 'guides/bosses/#seraphon'); T('a link to one boss lands on it', await p.evaluate(() => { const y = document.getElementById('seraphon').getBoundingClientRect().top; return y >= 40 && y < 200; }));
      await p.click('.top a[href="/#qte"]'); await p.waitForURL(/#qte/); await usable(p); T('a guide leads back into the app', await active(p) === 'qte');
      const q = await open(375, 'empty', { js: false }); await q.goto(SITE + 'guides/races/'); T('the text and tables are there without scripts', await q.locator('tbody tr').count() === 21);
      T('no errors', !p.errs.length, p.errs);
    },
    async loading() {   // js/loader.js: the big scripts come with the page that needs them
      const p = await open(1280); await go(p, '');
      const ran = f => p.evaluate(f => document.querySelectorAll('script[src*="' + f + '"]:not([type])').length, f);
      T('Home runs neither the planner nor the trainers', await ran('js/builder.js') === 0 && await ran('js/qte.js') === 0);
      T('and does not ask for the trainers or the ban list', !p.asked.some(u => /js\/qte(-rules)?\.js|banned_usernames/.test(u)), p.asked.filter(u => /qte|banned/.test(u)));
      const q = await open(1280); q.block = /js\/builder\.js/; await go(q, '');
      await q.evaluate(() => switchPage('builder'));
      T('a page whose scripts fail says so', await soon(q, () => /didn.t load/.test(document.getElementById('page-status').textContent)));
      T('and cannot be used half-loaded', await q.evaluate(() => document.getElementById('page-builder').inert));
      q.block = null; await q.click('#page-status button'); T('Try again brings it up', await usable(q) && await q.evaluate(() => document.querySelectorAll('#race-picker option').length > 10));
      T('with every script run once', await q.evaluate(() => { const a = [...document.querySelectorAll('script[src]:not([type])')].map(e => e.src); return new Set(a).size === a.length; }));
      T('no errors', !p.errs.length && !q.errs.length, [p.errs, q.errs]);
    },
    async sharing() {
      const p = await open(1280); await go(p, '#builder');
      await set(p, '#Lvl', '50'); await set(p, '#race-picker', RACE); await set(p, '.stat-row[data-stat="arc"] .stat-val', '41');
      const [packed, plain] = await p.evaluate(() => { const st = getBuildState(); return [_packState(st), btoa(JSON.stringify(st))]; });
      for (const hash of ['#My%20build/' + packed, '#' + plain]) {   // the two old kinds of link
        const q = await open(1280); await go(q, hash);
        T('an old ' + hash.slice(0, 9) + '… link still opens its build', await soon(q, race => document.getElementById('race-picker').value === race && document.querySelector('.stat-row[data-stat="arc"] .stat-val').value === '41' && document.getElementById('page-builder').classList.contains('active'), RACE), await active(q));
      }
    },
    async account() {   // the form's own login has to tell the rest of the site
      const p = await open(1280); await go(p, '#banks'); await login(p);
      T('logging in draws the profile button', await soon(p, () => !!document.querySelector('#auth-bar .sb-avatar')));
      await wait(2500); T('and syncs banks and saved builds without a refresh', ['player_vaults_full', 'player_builds', 'notifications'].every(t => p.asked.some(u => u.includes('/rest/v1/' + t))), p.asked.filter(u => /rest/.test(u)));
      await p.click('#auth-bar .sb-avatar'); T('the profile menu opens', await soon(p, () => !!document.getElementById('sb-profile-menu')));
      await p.evaluate(() => window._sbSignOut ? window._sbSignOut() : [...document.querySelectorAll('#sb-profile-menu button, #sb-profile-menu [onclick]')].find(b => /log ?out|sign ?out/i.test(b.textContent)).click());
      T('logging out brings Login back', await soon(p, () => /Login/.test(document.getElementById('auth-bar').textContent)));
      T('no errors', !p.errs.length, p.errs);
    },
    async links() {   // addresses that carry something for a script that comes later
      const s = SESSION(), p = await open(1280);
      await go(p, '#access_token=' + s.access_token + '&expires_at=' + (Math.floor(Date.now() / 1000) + 3600) + '&expires_in=3600&refresh_token=r&token_type=bearer&type=signup');
      T('a confirmation link from an email signs you in', await soon(p, () => !!document.querySelector('#auth-bar .sb-avatar')));
      T('and leaves no token in the address', await soon(p, () => !/access_token/.test(location.href)), p.url());
      const asked = () => p.asked.filter(u => /banned_usernames/.test(u)).length; let was = -1;
      for (let i = 0; i < 15 && (was !== asked() || !was); i++) { was = asked(); await wait(700); }   // the first check is several requests: let them all go out
      for (let i = 0; i < 3; i++) { await p.evaluate(() => { for (const v of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); } }); await wait(400); }
      T('coming back to the tab does not ask about bans again', asked() === was && !p.asked.some(u => /banned_usernames\?select=username%2Cuser_id$/.test(u)), [was, asked()]);
      const q = await open(1280); q.block = /js\/builder\.js/; await go(q, '#Old%20build/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
      T('an old share link whose scripts fail opens the Builder and says so', await active(q) === 'builder' && await q.evaluate(() => /didn.t load/.test(document.getElementById('page-status').textContent)));
      const r = await open(1280); r.block = /js\/builder\.js/; await go(r, '#leaderboards');
      await r.evaluate(() => window._run('_bankOpen')); await soon(r, () => !!document.querySelector('#page-status button')); r.block = null;
      await r.click('#page-status button'); T('trying again clears the notice', await soon(r, () => !!window._bankOpen && document.getElementById('page-status').hidden));
      T('no errors', !p.errs.length && !q.errs.length && !r.errs.length, [p.errs, q.errs, r.errs]);
    },
    async consent() {
      const p = await open(1280, 'empty', { consent: false }); await go(p, '');
      T('a first visit is asked about privacy', await soon(p, () => !!document.getElementById('chat-consent-modal')));
      await p.click('#chat-consent-modal .auth-btn-reject'); await p.reload(); await wait(1500);
      T('a Decline is remembered, and is not consent', await p.evaluate(() => !document.getElementById('chat-consent-modal') && !localStorage.getItem('alb_consent_version')));
      await p.click('.home-legal-links button'); await p.click('#chat-consent-modal .auth-btn:not(.auth-btn-reject)');
      T('Privacy choices can accept later', await p.evaluate(() => !!localStorage.getItem('alb_consent_version')));
      await p.click('.home-legal-links button'); await p.click('#chat-consent-modal .auth-btn-reject');
      T('and take it back', await soon(p, () => !localStorage.getItem('alb_consent_version')));
      T('no errors', !p.errs.length, p.errs);
    },
    async howto() {
      const p = await open(375); await go(p, '#qte'); await soon(p, () => typeof window._onFistQteShow === 'function');
      const mute = await p.evaluate(() => [...document.querySelectorAll('#qte-tabbar .tab')].map(b => b.dataset.qte).filter(id => { switchQteTab(id); return document.getElementById('qte-page-how').textContent.length < 20; }));
      T('every trainer says what to do before Start', !mute.length, mute);
      const o = await open(1280); await go(o, '#qte'); await o.evaluate(() => { window.__pip = 0; Object.defineProperty(window, 'documentPictureInPicture', { configurable: true, value: { requestWindow: () => { window.__pip++; return Promise.reject(new Error('test')); } } }); document.activeElement.blur(); });
      await o.keyboard.press('Tab'); T('Tab moves the focus for someone who never used the overlay', await o.evaluate(() => window.__pip === 0 && document.activeElement !== document.body));
      await o.evaluate(() => { localStorage.setItem('al_overlay', '{"overlay":{"keybind":"o"}}'); document.activeElement.blur(); }); await o.keyboard.press('o');
      T('the overlay key works on a page that has not loaded it', await soon(o, () => window.__pip === 1));
      T('no errors', !p.errs.length && !o.errs.filter(e => !/overlay/i.test(e)).length, [p.errs, o.errs]);
    },
    async hostile() {   // names, builds, banks and notifications come from other players
      const p = await open(1280, 'hostile'); await go(p, ''); await login(p);
      const drawn = () => soon(p, () => document.querySelector('.site-page.active').innerText.includes('<img src=x')), seen = {};
      for (const name of PAGES) { await p.evaluate(n => switchPage(n), name); await usable(p); if (/builds|banks/.test(name)) seen[name] = await drawn(); await wait(500); }
      await p.click('#notif-bell-btn'); await wait(300); await p.click('#auth-bar .sb-avatar'); await wait(300);
      for (const name of ['builds', 'banks']) {   // open what the lists offer
        await p.evaluate(n => switchPage(n), name); await wait(300);
        for (const b of (await p.$$('.site-page.active button')).slice(0, 25)) await b.evaluate(e => e.click()).catch(() => {});
        await wait(300);
      }
      T('the rows were drawn, as text', seen.builds && seen.banks, seen); T('and none of them ran or became a tag', await p.evaluate(() => !window.__xss && !document.querySelector('img[src="x"], img[onerror]')));
      T('no errors', !p.errs.length, p.errs);
    },
    async buttons() {   // presses every button in sight on every page, wide and narrow
      for (const w of [1280, 375]) for (const name of PAGES) {
        const p = await open(w); p.on('dialog', d => d.dismiss().catch(() => {})); await go(p, '#' + name);
        const r = await p.evaluate(async name => {
          const nameless = [], root = document.getElementById('page-' + name); let pressed = 0; window.open = () => null;
          for (const b of [...root.querySelectorAll('button, [role=button]')]) {
            if (!b.isConnected || b.disabled || !b.offsetParent) continue;
            if (!(b.innerText.trim() || b.getAttribute('aria-label') || b.title || b.getAttribute('aria-labelledby'))) nameless.push(b.outerHTML.slice(0, 90));
            b.click(); if (++pressed % 25 === 0) await new Promise(r => setTimeout(r));
            if (!root.classList.contains('active')) { switchPage(name); await new Promise(r => setTimeout(r, 30)); }
            if (pressed > 600) break;
          }
          return { pressed, nameless };
        }, name);
        await wait(200);
        T(`${name} at ${w}: ${r.pressed} buttons pressed without an error`, (r.pressed > 0 || name === 'banks') && !p.errs.length, p.errs.slice(0, 4)); if (r.nameless.length) T('every button there has a name', false, r.nameless.slice(0, 4));
        await p.context().close();
      }
    },
    async builder() {
      const p = await open(1280); await go(p, '#builder');
      await set(p, '#Lvl', '50'); await set(p, '#race-picker', RACE); await set(p, '.stat-row[data-stat="str"] .stat-val', '30');
      const read = () => p.evaluate(() => ['#Lvl', '#race-picker', '.stat-row[data-stat="str"] .stat-val', '#points-left'].map(s => { const e = document.querySelector(s); return e.value || e.textContent; }).join());
      const before = await read(); await wait(1300); await p.reload(); await usable(p);
      T('a build survives a refresh', await read() === before && before.startsWith('50,' + RACE), [before, await read()]);
      await set(p, '#Lvl', '-5'); T('a level below 1 is corrected', +(await read()).split(',')[0] >= 1); await set(p, '#Lvl', '9999'); T('a level above 50 is capped', +(await read()).split(',')[0] <= 50);
      for (const t of await p.$$eval('#page-builder .tab[data-tab]', a => a.map(b => b.dataset.tab))) await p.evaluate(t => document.querySelector(`#page-builder .tab[data-tab="${t}"]`).click(), t);
      T('every builder tab opens without an error', !p.errs.length, p.errs);
    },
    async patches() {   // saved builds say what a balance patch changed since
      const p = await open(1280); await go(p, '#builder');
      await p.evaluate(() => { const st = { ...getBuildState(), race: 'Dullahan (1%)', cls: 'Wizard', sup: 'Elementalist (Or)' }, at = d => Date.parse(d); localStorage.setItem('alb:saved-builds', JSON.stringify([{ id: 1, name: 'Old one', ts: at('2026-10-01'), state: st }, { id: 2, name: 'New one', ts: Date.now(), state: st }])); });
      await p.reload(); await usable(p); await p.click('#page-builder .tab[data-tab="saved-builds"]');
      T('an old build lists what changed for it', await soon(p, () => document.querySelectorAll('.saved-build-changes').length === 1));
      await p.click('.saved-build-changes summary'); const text = await p.evaluate(() => document.querySelector('.saved-build-changes').innerText);
      T('its race and class, and only since it was saved', /Ghostflame/.test(text) && /Scaling ARC\/70 → ARC\/60/.test(text) && !/Gale Uplift/.test(text), text);
      T('no errors', !p.errs.length, p.errs);
    },
    async encyclopedia() {
      const p = await open(1280); await go(p, '#encyclopedia');
      await p.locator('#enc-search').pressSequentially('narthana'); await wait(300);
      T('search finds an item', await p.evaluate(() => [...document.querySelectorAll('#page-encyclopedia button')].some(b => b.offsetParent && /narthana/i.test(b.textContent))));
      await p.locator('#enc-search').pressSequentially('zzzz'); await wait(300);
      T('no match says so', await p.evaluate(() => /no (items|results|entries|match)/i.test(document.getElementById('page-encyclopedia').innerText)));
      T('no errors', !p.errs.length, p.errs);
    },
    async offline() {
      await Promise.all(['builds', 'leaderboards', 'banks', 'lore'].map(async name => {
        const p = await open(1280, 'down'); await go(p, '#' + name); let text = '';
        for (let i = 0; i < 40; i++) {   // the client retries for several seconds before it gives up
          text = await p.evaluate(() => document.querySelector('.site-page.active').innerText.replace(/\s+/g, ' '));
          if (/couldn.t|can.t be reached|failed|could not/i.test(text)) break; await wait(500);
        }
        T('with the database down, ' + name + ' says so', /couldn.t|can.t be reached|failed|could not/i.test(text), text.slice(0, 160));
      }));
    },
    async trainers() {
      const p = await open(375); await go(p, '#qte');
      const ids = await p.$$eval('#qte-tabbar .tab', a => a.map(b => b.dataset.qte)); T('all seventeen trainers are there', ids.length === 17, ids.length);
      const wrong = []; for (const id of ids) {
        await p.evaluate(t => document.querySelector(`#qte-tabbar .tab[data-qte="${t}"]`).click(), id);
        const s = await p.evaluate(t => [document.getElementById('qte-page-name').textContent, getComputedStyle(document.getElementById('qte-panel-' + t)).display], id);
        if (!s[0] || s[1] === 'none') wrong.push(id);
      }
      T('each opens and is named', !wrong.length, wrong); T('no errors', !p.errs.length, p.errs);
    },
    async widths() {
      const over = [];
      for (const w of [320, 375, 768, 1024, 1440, 2560]) {
        const p = await open(w); await go(p, '');
        for (const name of PAGES) {
          const n = await p.evaluate(async name => { switchPage(name); const pg = document.querySelector('.site-page.active'); for (let i = 0; i < 100 && pg.inert; i++) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 60)); return Math.max(document.documentElement.scrollWidth - innerWidth, pg.scrollWidth - pg.clientWidth); }, name);
          if (n > 1) over.push(name + ' at ' + w + ': ' + n + 'px');
        }
        await p.context().close();
      }
      T('no page scrolls sideways, 320 to 2560px', !over.length, over);
    },
  };
  // Three at a time: more, and a small computer is too slow for the waits here.
  const queue = Object.entries(flows).filter(([n]) => !ONLY || n === ONLY);
  await Promise.all([1, 2, 3].map(async () => { for (let f; (f = queue.shift());) await f[1]().catch(e => T(f[0] + ' could not finish', false, e.message)); }));
  await browser.close();
  console.log('\n' + ENGINE + ': ' + ok + ' passed, ' + bad + ' failed');
  process.exit(bad ? 1 : 0);
})();
