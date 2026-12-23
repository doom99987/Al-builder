#!/usr/bin/env node
/* Writes the site's plain pages (guides, about, contact, help, changelog) and
   sitemap.xml. The writing is in tools/site/pages/, the numbers come from the
   site's own data through tables.js, and the output is committed as it is served.
     node tools/site/build-pages.js           write them
     node tools/site/build-pages.js --check   fail if any is out of date
   A page's "date" is set by hand, when what it says really changes. */
'use strict';
const fs = require('fs'), path = require('path');
const t = require('./tables.js');
const ROOT = path.resolve(__dirname, '..', '..'), SRC = path.join(__dirname, 'pages'), SITE = 'https://arcanelineagebuilder.com/';
const PUB = 'ca-pub-9640905025021267';
const V = { css: 4, js: 1 };                       // bump with css/pages.css and js/pages.js
const LEGAL = ['html/privacy.html', 'html/terms.html'];

const pages = fs.readdirSync(SRC).filter(f => f.endsWith('.html')).sort().map(f => {
  const raw = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\r\n/g, '\n'), m = /^<!--(\{.*?\})-->\n/.exec(raw);
  return { file: f, ...JSON.parse(m[1]), body: raw.slice(m[0].length) };
});

// ── what {{names}} stand for ─────────────────────────────────────────────────
const own = t.ATT.filter(a => !a.summon), pet = (name) => t.n(t.ATT.find(a => a.summon && a.name === name).dmg, 1);
const top = (key, k) => t.list(own.filter(a => a[key] != null).sort((a, b) => b[key] - a[key]).slice(0, k).map(a => t.esc(a.name) + ' (' + t.esc(t.clean(a.cls)) + ')'));
const race = name => t.RACE.find(r => r.name === name), rolled = t.RACE.filter(r => r.odds !== 'Obtained');
const cap = s => s[0].toUpperCase() + s.slice(1), r2 = v => t.n(v, 2);
const ex = (() => { const scaled = 14 * (1 + 110 / 80), multi = scaled * 1.35, boss = multi * t.res('Thorian, The Rotten').Physical, vuln = boss * 1.2; return { scaled, multi, boss, vuln, crit: vuln * 2 }; })();
const RACE_NOTES = JSON.parse(fs.readFileSync(path.join(SRC, 'race-notes.json'), 'utf8'));
const low = Math.min(...rolled.map(r => r.total)), high = Math.max(...rolled.map(r => r.total));
const values = {
  karma: () => { const m = t.src.classMoves['Arbiter (N)'].learns.find(x => x.name === 'Pronouncement'); return t.n(25 * (1 + 100 / +/ARC\/(\d+)/.exec(m.scaling)[1]), 1); },
  bossCount: () => t.word(t.bosses.length), bossTable: t.bossTable, bossMatrix: () => t.matrix('Damage each boss takes, by type', t.bosses, true),
  otherMatrix: () => t.matrix('Damage other enemies take, by type', t.others, false), otherCount: () => t.others.length,
  holyWeak: () => t.word(t.count('Holy', true, t.bosses).length), holyWeakCap: () => cap(t.word(t.count('Holy', true, t.bosses).length)), physResistCap: () => cap(t.word(t.count('Physical', false, t.bosses).length)),
  attackCount: () => own.length, attackClasses: () => new Set(own.map(a => a.cls)).size, classTable: t.classTable, classPaths: t.classPaths,
  topRaw: () => top('dmg', 3), topPer: () => top('per', 3), topTen: () => top('ten', 3),
  carnage6: () => t.n(20 * (1.25 + 0.2 * 3) * 2, 1), crash6: () => t.n(20 * (1 + 100 / 45) * (1 + 0.1625 * 3), 1),
  smack: () => pet('Smack'), spray: () => pet('Bone Spray'), pounce: () => pet('Pounce'), voidbite: () => pet('Void Bite'),
  raceCount: () => t.RACE.length, raceTable: () => t.raceTable(RACE_NOTES), lowTotal: () => low, highTotal: () => high, gapLevels: () => t.word(Math.round((high - low) / 3)),
  amorus: () => race('Amorus').total, gynx: () => race('Gynx').total, dullahan: () => race('Dullahan').total, dullahanLead: () => race('Dullahan').total - race('Estella').total + 20,
  shapeTable: t.shapeTable, traitTable: t.traitTable, unique3: () => t.uniqueList(3), unique2: () => t.uniqueList(2),
  levelTable: t.levelTable, milestoneTable: t.milestoneTable, critTable: t.critTable, drTable: t.drTable, invest110: () => 110 - 5 - 9 - 2,
  windowTable: t.windowTable, paceTable: t.paceTable, swordNew0: () => t.n(t.W['sword-new'](0, false)) + ' ms', sword20: () => t.n(t.W.sword(20, false)) + ' ms',
  axeOld: () => t.n(t.T.axe.PRESS * 100, 1), axeNew: () => t.n(t.T['axe-new'].PRESS * 100, 1),
  typeOptions: () => t.TYPES.map(x => '<option>' + x + '</option>').join(''),
  bossOptions: () => t.bosses.concat(t.others).map(k => '<option value="' + t.esc(JSON.stringify(t.res(k))) + '">' + t.esc(t.short(k)) + '</option>').join(''),
  typeSwap: () => { const r = t.res('Thorian, The Rotten'); return t.n((r.Holy / r.Physical - 1) * 100); },
  diminish: () => t.table('What another +20% is really worth', [['Bonuses you already have'], ['Total with +20% more', 'n'], ['Real gain', 'n']], [0, 25, 50, 100, 150, 200].map(b => ['+' + b + '%', '+' + (b + 20) + '%', t.n(20 / (100 + b) * 100, 1) + '%'])),
};
for (const k of Object.keys(ex)) values['ex.' + k] = () => r2(ex[k]);
const fill = (body, file) => body.replace(/\{\{patch:([\d-]+)\|(table|count|up|down)\}\}/g, (_, d, k) => (k === 'table' ? t.patchTable(d) : k === 'count' ? t.patchCount(d) : t.patchTop(d, k === 'up', 3)))
  .replace(/\{\{boss:([^|]+)\|([\s\S]*?)\}\}/g, (_, k, note) => t.bossSection(k, note))
  .replace(/\{\{([\w.]+)\}\}/g, (_, k) => { if (!values[k]) throw new Error(file + ' asks for ' + k); return String(values[k]()); });

// ── the page around the writing ──────────────────────────────────────────────
const NAV = [['/', 'Home'], ['/guides/', 'Guides'], ['/#builder', 'Builder'], ['/#builds', 'Builds'], ['/#qte', 'QTE Trainer'], ['/#leaderboards', 'Leaderboards'], ['/#encyclopedia', 'Encyclopedia'], ['/#lore', 'Lost Lore'], ['/#banks', 'Banks']];
const FOOT = [['/guides/', 'Guides'], ['/about/', 'About'], ['/contact/', 'Contact'], ['/help/', 'Help'], ['/changelog/', 'Changelog'], ['/html/privacy.html', 'Privacy Policy'], ['/html/terms.html', 'Terms and Conditions']];
const guides = pages.filter(p => p.path.startsWith('guides/') && p.path !== 'guides/');
const day = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const ADS = `  <!-- Ads: only on pages made to be read, never on the tools, sign-in, errors or menus.
       Personalised only for visitors who accepted the privacy prompt (js/trades.js). -->
  <script>
    (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = (function () {
      try { return localStorage.getItem('alb_consent_version') ? 0 : 1; } catch (e) { return 1; }
    })();
  </script>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${PUB}" crossorigin="anonymous"></script>
`;
const FONTS = 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&amp;family=Inter:wght@400;500;600&amp;family=Cinzel:wght@600;700&amp;display=swap';
function render(p) {
  const isGuide = guides.includes(p), url = SITE + p.path, body = fill(p.body, p.file).trim();
  const ld = isGuide ? [{ '@type': 'Article', headline: p.h1, description: p.desc, url, datePublished: p.published || p.date, dateModified: p.date, inLanguage: 'en', author: { '@type': 'Organization', name: 'AL Builder', url: SITE + 'about/' } },
    { '@type': 'BreadcrumbList', itemListElement: [['Home', SITE], ['Guides', SITE + 'guides/'], [p.h1, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }] : null;
  const e = t.esc;
  return `<!DOCTYPE html>
<!-- Written by tools/site/build-pages.js from tools/site/pages/${p.file}. Edit that, not this. -->
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${e(p.title)}${/AL Builder/.test(p.title) ? '' : ' | AL Builder'}</title>
  <meta name="description" content="${e(p.desc)}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="canonical" href="${url}">
  <meta name="google-adsense-account" content="${PUB}">
${p.ads ? ADS : ''}  <meta property="og:site_name" content="AL Builder">
  <meta property="og:title" content="${e(p.h1)}">
  <meta property="og:description" content="${e(p.desc)}">
  <meta property="og:type" content="${isGuide ? 'article' : 'website'}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}images/og.jpg">
  <meta name="twitter:card" content="summary_large_image">
${ld ? '  <script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }) + '</script>\n' : ''}  <meta name="theme-color" content="#0a0a0a">
  <link rel="icon" href="/images/favicon.ico?v=2" sizes="any">
  <link rel="icon" type="image/png" sizes="96x96" href="/images/favicon-96.png?v=2">
  <link rel="apple-touch-icon" href="/images/apple-touch-icon.png?v=2">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="${FONTS}" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="${FONTS}"></noscript>
  <link rel="stylesheet" href="/css/pages.css?v=${V.css}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="/" aria-label="AL Builder home"><img src="/images/logo-144.webp" alt="" width="36" height="36"></a>
  <nav aria-label="Main">${NAV.map(([h, l]) => `<a href="${h}"${h === '/guides/' && p.path.startsWith('guides/') ? (p.path === 'guides/' ? ' aria-current="page"' : ' aria-current="true"') : ''}>${l}</a>`).join('')}</nav>
</header>
<main id="main" tabindex="-1">
${isGuide ? '<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/guides/">Guides</a></nav>\n' : ''}<h1>${e(p.h1)}</h1>
${isGuide || p.path === 'changelog/' ? `<p class="byline">${isGuide ? 'By <a href="/about/">AL Builder</a> · ' : ''}Updated <time datetime="${p.date}">${day(p.date)}</time></p>\n` : ''}${body}
${isGuide ? '<nav class="more" aria-label="More guides"><h2>More guides</h2><ul>' + guides.filter(g => g !== p).map(g => `<li><a href="/${g.path}">${e(g.h1)}</a></li>`).join('') + '</ul></nav>\n' : ''}</main>
<footer>
  <nav aria-label="Site">${FOOT.map(([h, l]) => `<a href="${h}"${h === '/' + p.path ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <p>Unofficial fan site. Not affiliated with or endorsed by the creators of Arcane Lineage.</p>
</footer>
${/<table class="sortable|id="dmg-calc"/.test(body) ? `<script src="/js/pages.js?v=${V.js}" defer></script>\n` : ''}</body>
</html>
`;
}
const order = ['guides/', ...guides.map(g => g.path), 'about/', 'contact/', 'help/', 'changelog/'];
const sitemap = () => '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Written by tools/site/build-pages.js -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' + SITE + '</loc></url>\n'
  + order.map(p => '  <url><loc>' + SITE + p + '</loc><lastmod>' + pages.find(x => x.path === p).date + '</lastmod></url>\n').join('')
  + LEGAL.map(p => '  <url><loc>' + SITE + p + '</loc></url>\n').join('') + '</urlset>\n';

const output = () => { if (order.length !== pages.length) throw new Error('a page is missing from the sitemap order'); return new Map([...pages.map(p => [p.path + 'index.html', render(p)]), ['sitemap.xml', sitemap()],
  // What the saved builds list compares with (js/saved-builds.js).
  ['guides/balance-history/changes.json', JSON.stringify(t.PATCHES) + '\n']]); };
const stale = () => [...output()].filter(([f, s]) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n') !== s; } catch (e) { return true; } }).map(([f]) => f);
module.exports = { pages, output, stale, FOOT };

if (require.main === module) {
  const old = stale();
  if (process.argv.includes('--check')) { if (old.length) { console.error('Out of date, run node tools/site/build-pages.js:\n  ' + old.join('\n  ')); process.exit(1); } console.log('Pages are up to date.'); }
  else { const out = output(); for (const f of old) { fs.mkdirSync(path.join(ROOT, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), out.get(f)); } console.log(old.length ? 'Wrote ' + old.join(', ') : 'Nothing to do.'); }
}
