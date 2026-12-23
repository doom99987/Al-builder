#!/usr/bin/env node
/* Works out what a balance patch changed, from this repo's own history: the game
   data before the commit that applied it against the data in it. Writes the patch
   into patches.json (kept, not worked out at build time: history can be rewritten),
   which feeds the "Balance history" guide and the note on saved builds.
     node tools/site/patch-diff.js <patch date> <the commit that applied it>
     node tools/site/build-pages.js
   Only for commits that apply a patch. A commit that corrects the site would show
   up here as a change to the game. Read the result: the owner's data also grows
   when somebody learns a number the game never printed. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { extract } = require('../ai/extract-data.js'), { strength } = require('./tables.js');
const FILE = path.join(__dirname, 'patches.json'), ROOT = path.resolve(__dirname, '..', '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 27 }).toString().replace(/\r\n/g, '\n');

// table -> the kind of thing its keys are (saved builds are matched on it)
const MOVES = { 'js/data-class-moves.js': { classMoves: 'class' }, 'js/data-race-moves.js': { raceMoves: 'race' }, 'js/builder.js': { markMoves: 'mark', scrollMoves: 'scroll', covenantMoves: 'covenant', artifactMoves: 'artifact' } };
const ITEMS = { races: 'race', gearItems: 'gear', artifactItems: 'artifact', enchantItems: 'enchant', gearPctBonuses: 'gear' };
const STAT = { str: 'STR', arc: 'ARC', end: 'END', spd: 'SPD', lck: 'LCK', 'crit-dmg': 'Crit damage' };

// Reworded by us in the same commit; the game did not change them.
const OURS = new Set(['2026-09-16 Vulcanised Vigor', '2026-09-16 Frail Body']);

// The class whose players use a mastery tree kept under its base class's name.
const TREE = { Warrior: 'Paladin (Or)' };
// "min(X,25)*1.6" is how the data writes "1.6 times the blocked hit, up to 40".
const plain = v => { const m = /^min\(X,(\d+)\)\*([\d.]+)$/.exec(v); return m ? 'up to ' + m[1] * m[2] : v; };
// Weapon and gear passives are built by helper functions, so that stretch of the file is run.
function built(src) {
  const from = src.indexOf('function mkPassive'), end = src.indexOf('\n};', src.indexOf('const gearMoves'));
  if (from < 0 || end < 0) throw new Error('js/builder.js: mkPassive ... gearMoves not found');
  return require('vm').runInNewContext(src.slice(from, end + 3) + '\n;({ weaponMoves, gearMoves })');
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sentences = s => String(s || '').split(/(?<=[.!?)])\s+(?=[A-Z0-9("•])|\n+/).map(x => x.trim()).filter(Boolean);
// The sentences of one text the other does not have.
const only = (a, b) => { const have = new Set(sentences(b)); return sentences(a).filter(x => !have.has(x)).join(' '); };

function changes(x, y) {
  const out = [], put = (f, a, b) => { a = plain(a); b = plain(b); if (!same(a, b)) out.push(b == null ? [f, a, null] : [f, a == null ? null : a, b]); };
  for (const [k, label] of [['damage', 'Damage'], ['scaling', 'Scaling'], ['cost', 'Energy'], ['cooldown', 'Cooldown']]) put(label, x[k], y[k]);
  const e = o => o.energyScaling || {}; put('Damage per extra energy', e(x).perEnergy && e(x).perEnergy + '%', e(y).perEnergy ? e(y).perEnergy + '%' : e(y).baseAdd && '+' + e(y).baseAdd + ' base');
  const h = o => o.healingPctHpByStars && Object.values(o.healingPctHpByStars).join(' / ') + '%'; put('Heal by stars', h(x), h(y));
  const t = o => o.effect || o.description || '', was = only(t(x), t(y)), now = only(t(y), t(x));
  // A proc coefficient on its own is a number somebody learned, not a change.
  if (was || (now && !/^Proc coefficient [\d.]+\.$/.test(now))) out.push(['Effect', was || null, now || null]);
  return out;
}
// How much more or less the move hits for, measured as the class guide does. Not
// where one figure would mislead: energy bonuses that changed too.
function gain(x, y) {
  if (!same(x.energyScaling, y.energyScaling)) return null;
  const a = strength(x), b = strength(y);
  return a && b && a.dmg !== b.dmg ? Math.round((b.dmg / a.dmg - 1) * 1000) / 10 : null;
}
const byName = l => new Map((l || []).map(m => [m.name, m]));

function diff(date, commit) {
  const src = {}, at = (c, f) => src[c + f] || (src[c + f] = git('show', c + ':' + f));
  const both = (f, name) => [commit + '^', commit].map(c => extract(at(c, f), name, 'literal') || {});
  const out = [], add = (kind, of, name, c, g) => { if (!c.length || OURS.has(date + ' ' + name)) return;
    const had = out.find(x => x.of === of && x.name === name);   // a gear's text and its stats are one item
    if (had) had.c.push(...c); else out.push({ kind, of, name, c, ...(g ? { gain: g } : {}) }); };
  for (const [f, tables] of Object.entries(MOVES)) for (const [table, kind] of Object.entries(tables)) {
    const [a, b] = both(f, table);
    for (const of of Object.keys(b)) {
      if (!a[of]) { add(kind, of, of, [['New', null, kind === 'race' ? 'A new race.' : 'New in this patch.']]); continue; }
      for (const part of ['innatePassives', 'learns']) {
        const x = byName(a[of][part]), y = byName(b[of][part]);
        for (const n of new Set([...x.keys(), ...y.keys()])) {
          if (!x.has(n)) { const m = y.get(n); add(kind, of, n, [['New', null, m.effect || m.description || 'Added']]); }
          else if (!y.has(n)) add(kind, of, n, [['Removed', n, null]]);
          else add(kind, of, n, changes(x.get(n), y.get(n)), gain(x.get(n), y.get(n)));
        }
      }
    }
  }
  const [ga, gb] = [commit + '^', commit].map(c => built(at(c, 'js/builder.js')));
  for (const [table, kind] of [['gearMoves', 'gear'], ['weaponMoves', 'weapon']]) for (const of of Object.keys(gb[table])) {
    const x = byName((ga[table][of] || {}).learns), y = byName((gb[table][of] || {}).learns);
    for (const [n, m] of y) if (x.has(n)) add(kind, of, n, changes(x.get(n), m));
  }
  for (const [table, kind] of Object.entries(ITEMS)) {
    const [a, b] = both('js/builder.js', table);
    for (const n of Object.keys(b)) {
      if (!a[n] && table === 'gearPctBonuses') a[n] = {};
      if (!a[n] || same(a[n], b[n])) continue;
      const c = [];
      for (const k of new Set([...Object.keys(a[n]), ...Object.keys(b[n])])) if (STAT[k] && !same(a[n][k], b[n][k])) c.push([STAT[k], ...[a, b].map(o => (k === 'crit-dmg' ? Math.round((o[n][k] || 0) * 100) + '%' : o[n][k] || 0))]);
      add(kind, n, n, c.concat(changes(a[n], b[n])));
    }
  }
  const [a, b] = both('js/builder.js', 'masteryClassData');
  for (const of of Object.keys(b)) {
    if (!a[of]) continue;
    const names = o => Object.values(o.branches).join(', '), set = o => Object.values(o.branches).sort();
    if (!same(set(a[of]), set(b[of]))) add('class', TREE[of] || of, 'Mastery tree', [['Branches', names(a[of]), names(b[of])]]);
    for (const [id, n] of Object.entries(b[of].nodes || {})) { const o = a[of].nodes[id]; if (o) add('class', TREE[of] || of, n.name || id, changes({ effect: o.desc }, { effect: n.desc })); }
  }
  return out;
}

const [date, commit] = process.argv.slice(2);
if (!/^\d{4}-\d\d-\d\d$/.test(date || '') || !commit) { console.error('usage: node tools/site/patch-diff.js <YYYY-MM-DD> <commit>'); process.exit(1); }
const patches = (fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : []).filter(p => p.date !== date);
// `at`: when the site took the new numbers, which is what a saved build's own time is compared with.
patches.push({ date, at: +git('show', '-s', '--format=%ct', commit) * 1000, changes: diff(date, commit) });
patches.sort((p, q) => q.date.localeCompare(p.date));
fs.writeFileSync(FILE, '[\n' + patches.map(p => '{"date":' + JSON.stringify(p.date) + ',"at":' + p.at + ',"changes":[\n' + p.changes.map(c => JSON.stringify(c)).join(',\n') + '\n]}').join(',\n') + '\n]\n');
console.log(date + ': ' + patches.find(p => p.date === date).changes.length + ' things changed');
