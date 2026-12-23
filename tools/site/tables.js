/* The numbers and tables in the guide pages, worked out from the site's own data
   (js/builder.js, js/data-*.js, js/encyclopedia.js, js/qte-rules.js), so a page
   can never disagree with the builder. tools/site/pages/*.html hold the writing
   and name these with {{name}}. */
'use strict';
const path = require('path');
const { ROOT, src, literal } = require('../lore/load.js');
const read = f => require('fs').readFileSync(path.join(ROOT, f), 'utf8');
const Q = require(path.join(ROOT, 'js', 'qte-rules.js'));
const T = Q.trainers;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v, d = 0) => { const s = Number(v).toFixed(d); const t = d ? s.replace(/\.?0+$/, '') : s; const [a, b] = t.split('.'); return a.replace(/\B(?=(\d{3})+$)/g, ',') + (b ? '.' + b : ''); };
const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen'];
const word = v => words[v] || String(v);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

/* head: [label, type?] - type 'n' marks a number column. cells: strings, or { t: html, v: sort value } */
function table(caption, head, rows, cls = '') {
  // 'stack' tables lose their heading row on a phone, so each cell carries its own label.
  const stack = /\bstack\b/.test(cls);
  const cell = (c, i) => {
    const o = c && typeof c === 'object' ? c : { t: c };
    const attr = (stack && i && i < head.length - 1 ? ' data-l="' + esc(head[i][0]) + '"' : '') + (o.v != null ? ' data-v="' + esc(o.v) + '"' : '') + (o.c || head[i][1] ? ' class="' + [head[i][1] ? 'num' : '', o.c || ''].filter(Boolean).join(' ') + '"' : '');
    return i ? '<td' + attr + '>' + o.t + '</td>' : '<th scope="row"' + attr + '>' + o.t + '</th>';
  };
  return '<div class="table-wrap" tabindex="0" role="region" aria-label="' + esc(caption) + '">\n<table' + (cls ? ' class="' + cls + '"' : '') + '>\n<caption>' + esc(caption) + '</caption>\n<thead><tr>'
    + head.map(h => '<th scope="col"' + (h[1] ? ' class="num"' : '') + '>' + esc(h[0]) + '</th>').join('') + '</tr></thead>\n<tbody>\n'
    + rows.map(r => '<tr>' + r.map(cell).join('') + '</tr>').join('\n') + '\n</tbody>\n</table>\n</div>';
}

// ── the maths, as js/builder.js does it (tools/ai/test.js compares them) ──────
const drTaken = dr => dr >= 0 ? 100 / (100 + dr) : 2 - 100 / (100 - dr);
const expectedCrit = (mult, cc) => cc <= 100 ? 1 + (cc / 100) * (mult - 1) : mult + (Math.floor(cc / 100) - 1) + (cc % 100) / 100;

// ── bosses ───────────────────────────────────────────────────────────────────
const TYPES = ['Physical', 'Magic', 'Fire', 'Ice', 'Nature', 'Poison', 'Holy', 'Dark', 'Hex'];
const BOSS_SET = literal('js/builder.js', 'BOSS_DATA');
const isBoss = k => /Boss/.test((src.encItems.find(e => e[0] === k) || [])[1] || '');
const bosses = Object.keys(BOSS_SET).filter(isBoss), others = Object.keys(BOSS_SET).filter(k => !isBoss(k) && k !== 'Thief');
const res = k => BOSS_SET[k].res || {};
const short = k => k.replace(/, The .*/, '');
const ends = (k, want) => { const e = Object.entries(res(k)); if (!e.length) return null; const v = (want === 'hi' ? Math.max : Math.min)(...e.map(x => x[1])); return (want === 'hi' ? v <= 1 : v >= 1) ? null : { v, types: e.filter(x => x[1] === v).map(x => x[0]) }; };
const mul = v => '×' + n(v, 2);
const say = e => e ? list(e.types) + ' ' + mul(e.v) : 'none on record';
const cellRes = (k, t) => { const v = res(k)[t] == null ? 1 : res(k)[t]; return { t: v === 1 ? '1' : n(v, 2), v, c: v > 1 ? 'weak' : v < 1 ? 'resist' : '' }; };
const defend = c => /Unblockable \/ Undodgeable/.test(c) ? 'Neither' : /Unblockable \/ Dodgeable/.test(c) ? 'Dodge only' : /Blockable \/ Undodgeable/.test(c) ? 'Block only' : /Blockable \/ Dodgeable/.test(c) ? 'Block or dodge'
  : /Blockable/.test(c) ? 'Block' : /Dodgeable/.test(c) ? 'Dodge' : /Undodgeable/.test(c) ? 'Not dodge' : '–';

function bossTable() {
  return table('Bosses and mini bosses: health, weakness and resistance',
    [['Boss'], ['HP', 'n'], ['Corrupted HP', 'n'], ['Takes most from'], ['Takes least from'], ['HP it feels like with the best type', 'n']],
    bosses.map(k => { const b = BOSS_SET[k], hi = ends(k, 'hi'), c = (b.hpVariants || {}).Corrupted;
      return ['<a href="#' + slug(short(k)) + '">' + esc(short(k)) + '</a>', { t: n(b.hp), v: b.hp }, c ? { t: n(c), v: c } : { t: '–', v: 0 }, say(hi), say(ends(k, 'lo')), { t: n(b.hp / (hi ? hi.v : 1)), v: Math.round(b.hp / (hi ? hi.v : 1)) }]; }), 'sortable');
}
const matrix = (cap, ks, link) => table(cap, [['Enemy'], ['HP', 'n'], ...TYPES.map(t => [t, 'n'])], ks.map(k => [link ? '<a href="#' + slug(short(k)) + '">' + esc(short(k)) + '</a>' : esc(k), { t: n(BOSS_SET[k].hp), v: BOSS_SET[k].hp }, ...TYPES.map(t => cellRes(k, t))]), 'sortable matrix');
const count = (t, hi, ks) => ks.filter(k => { const v = res(k)[t] == null ? 1 : res(k)[t]; return hi ? v > 1 : v < 1; });

// One hand-written note per boss lives in pages/bosses.html as {{boss:Name|note}}.
// Some of Metrom's attacks can't be avoided any more once phase 2 starts; the rule is in their text.
const phase2 = l => defend(l.category || '') !== 'Neither' && /Phase 2: [^\n]*unblockable\/undodgeable/i.test(l.effect || '');
const unknown = l => defend(l.category || '') === '–' && /\bHit\b|Multihit/.test(l.category || '');
function bossSection(k, note) {
  const b = BOSS_SET[k], m = src.bossMoves[k], hi = ends(k, 'hi'), lo = ends(k, 'lo');
  if (!m) throw new Error('no moves for ' + k);
  const attacks = m.learns.filter(l => defend(l.category || '') !== '–'), stuck = attacks.filter(l => defend(l.category) === 'Neither'), later = attacks.filter(phase2).length, blank = m.learns.filter(unknown).length;
  const facts = [n(b.hp) + ' HP' + (b.hpVariants && b.hpVariants.Corrupted ? ' (' + n(b.hpVariants.Corrupted) + ' Corrupted)' : ''),
    hi ? 'weak to ' + say(hi) : 'no weakness on record', lo ? 'resists ' + say(lo) : 'no resistance on record',
    ...['Double Turn', 'Double Energy'].filter(p => m.passives.some(x => x.name === p)).map(p => p === 'Double Turn' ? 'takes two turns in a row' : 'gains 2 energy a turn'),
    stuck.length ? word(stuck.length) + (later ? ' of ' + word(attacks.length) + ' attacks can be neither blocked nor dodged, ' + word(stuck.length + later) + ' in phase two'
      : blank ? (stuck.length === 1 ? ' attack' : ' attacks') + ' can be neither blocked nor dodged' : ' of ' + word(attacks.length) + ' attacks can be neither blocked nor dodged') : attacks.length === 1 ? 'its one attack can be blocked or dodged' : 'every attack can be blocked or dodged in some way', ...(blank ? ['no rule known for ' + word(blank) + (blank === 1 ? ' other' : ' others')] : [])];
  return '<section class="boss" id="' + slug(short(k)) + '">\n<h3>' + esc(k) + '</h3>\n<p class="facts">' + facts.join(' · ') + '</p>\n<p>' + note.trim() + '</p>\n'
    + table(short(k) + ': attacks and abilities', [['Move'], ['Your defence'], ['Type'], ['Energy', 'n'], ['Cooldown', 'n']],
      m.learns.map(l => [esc(l.name), unknown(l) ? 'Unknown' : defend(l.category || '') + (phase2(l) ? ', neither in phase 2' : ''), esc(l.moveType || '–'), l.cost == null ? '?' : esc(l.cost), l.cooldown == null ? '?' : esc(l.cooldown)])) + '\n</section>';
}

// ── classes ──────────────────────────────────────────────────────────────────
function parseDamage(m) {
  let d = m.damage, x;
  if (d == null) return null;
  d = String(d).replace(/\s+/g, '');
  if (/^\d+(\.\d+)?$/.test(d)) return { base: +d, hits: 1 };
  if ((x = /^(\d+(?:\.\d+)?)x(\d+)$/.exec(d))) return { base: x[1] * x[2], hits: +x[2] };
  if ((x = /^(\d+(?:\.\d+)?)\+(\d+(?:\.\d+)?)$/.exec(d))) return { base: +x[1] + +x[2], hits: 2 };
  return null;
}
const REF = 100;
// Moves whose hits differ say so in their text: Crucible ("Hit 1: 10.5 base | STR/65 ...
// Hits 2–3: 3.6 base | STR/90") and Burst Combo ("The 1st hit has STR/50 scaling; the 3 following ...").
function unlikeHits(m) {
  const e = String(m.effect || ''), each = parseDamage(m);
  const lines = [...e.matchAll(/Hits? (\d)(?:[–-](\d))?: ([\d.]+) base \| (STR|ARC|END|SPD|LCK)\/(\d+)/g)];
  if (lines.length > 1) return lines.map(x => ({ hits: x[2] ? x[2] - x[1] + 1 : 1, base: +x[3], stat: x[4], div: +x[5] }));
  const two = /1st hit has (STR|ARC|END|SPD|LCK)\/(\d+) scaling; the (\d+) following hits have (STR|ARC|END|SPD|LCK)\/(\d+)/.exec(e);
  if (two && each.hits === 1 + +two[3]) { const base = each.base / each.hits; return [{ hits: 1, base, stat: two[1], div: +two[2] }, { hits: +two[3], base, stat: two[4], div: +two[5] }]; }
  return null;
}
// A move at REF in its best stat and nothing else, or null when either half is unknown.
function strength(m) {
  const p = parseDamage(m), sc = [...String(m.scaling || '').matchAll(/(STR|ARC|END|SPD|LCK)\/(\d+)/g)].map(x => [x[1], +x[2]]);
  if (!p || !sc.length) return null;
  const parts = unlikeHits(m);
  if (parts) {
    const add = parts.reduce((s, h) => s + h.hits * h.base / h.div, 0);
    return { how: parts.map(h => h.stat + '/' + h.div).join(', then '), dmg: parts.reduce((s, h) => s + h.hits * h.base, 0) + REF * add, ten: 10 * add };
  }
  const rate = {}; for (const [st, d] of sc) rate[st] = (rate[st] || 0) + 1 / d;
  const best = Math.max(...Object.values(rate));
  return { how: sc.map(s => s.join('/')).join(' +&nbsp;'), dmg: p.base * (1 + REF * best), ten: p.base * 10 * best };
}
function attacks() {
  const out = [];
  for (const [cls, d] of Object.entries(src.classMoves)) for (const m of d.learns || []) {
    const st = strength(m);
    if (!st) continue;
    const { how, dmg, ten } = st, x = /X/.test(String(m.cost)), cost = parseFloat(m.cost) || 0;
    out.push({ cls, name: m.name, summon: /skeleton|darkbeast/i.test(m.slot || ''), type: m.moveType, cost, x, cd: m.cooldown, how, dmg, per: cost ? dmg / cost : null, ten });
  }
  return out;
}
const ATT = attacks();
const clean = c => c.replace(/ \((Or|N|Ch)\)$/, '');
function classTable() {
  return table('Every class attack with known base damage and scaling, at ' + REF + ' in its best stat', [['Move'], ['Class'], ['Type'], ['Scaling'], ['Energy', 'n'], ['Cooldown', 'n'], ['Damage', 'n'], ['Per energy', 'n'], ['+10 stat adds', 'n']],
    ATT.filter(a => !a.summon).sort((a, b) => b.dmg - a.dmg).map(a => [esc(a.name), esc(clean(a.cls)), esc(a.type), a.how, { t: a.cost + (a.x ? '+' : ''), v: a.cost }, { t: a.cd == null ? '–' : a.cd, v: a.cd || 0 },
      { t: n(a.dmg, 1), v: a.dmg.toFixed(2) }, a.per ? { t: n(a.per, 1), v: a.per.toFixed(2) } : { t: 'free', v: 999 }, { t: n(a.ten, 1), v: a.ten.toFixed(2) }]), 'sortable');
}
function classPaths() {
  return table('Base classes and the super classes they lead to', [['Base class'], ['Orderly'], ['Neutral'], ['Chaotic']], Object.entries(src.classes).map(([b, s]) => {
    const f = k => { const c = s.find(x => x.endsWith('(' + k + ')')); return c ? esc(clean(c)) : '–'; };
    return [esc(b), f('Or'), f('N'), f('Ch')];
  }));
}

// ── races ────────────────────────────────────────────────────────────────────
const RACE = Object.entries(src.races).map(([k, s]) => { const m = /^(.*) \((.*)\)$/.exec(k); return { name: m[1], odds: m[2] === 'Ob' ? 'Obtained' : m[2], s, total: s.str + s.arc + s.end + s.spd + s.lck }; });
function raceTable(notes) {
  for (const r of RACE) if (!notes[r.name]) throw new Error('pages/races.html has no note for ' + r.name);
  return table('Every race: base stats, total and main passives', [['Race'], ['Roll', 'n'], ['STR', 'n'], ['ARC', 'n'], ['END', 'n'], ['SPD', 'n'], ['LCK', 'n'], ['Total', 'n'], ['Main passives']],
    RACE.slice().sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)).map(r => [esc(r.name), { t: r.odds, v: parseFloat(r.odds) || 0 }, r.s.str, r.s.arc, r.s.end, r.s.spd, r.s.lck, r.total, notes[r.name]]), 'sortable long stack');
}

// ── gear ─────────────────────────────────────────────────────────────────────
const SHAPES = literal('js/builder.js', 'GEAR_TIER_SHAPES'), TRAITS = Object.values(src.gearTraits), UNIQUE = literal('js/builder.js', 'UNIQUE_TIER_MAX');
const kind = a => a.length === 1 ? 'Mono' : a.length === 2 ? 'Duo' : 'Quad';
function shapeTable() {
  return table('Stat values a gear, artifact or tiered weapon can roll', [['Tier'], ['Mono (one stat)'], ['Duo (two stats)'], ['Quad (four stats)'], ['Most points in total', 'n']],
    SHAPES.map((s, i) => { const f = k => { const x = s.find(a => a.length && kind(a) === k); return x ? x.map(v => '+' + v).join(' / ') : '–'; }; const best = Math.max(0, ...s.map(a => a.reduce((p, q) => p + q, 0)));
      return ['T' + i, f('Mono'), f('Duo'), f('Quad'), best]; }));
}
const num = k => { const m = new RegExp('^const ' + k + '\\s*=\\s*([\\d.]+);', 'm').exec(read('js/builder.js')); if (!m) throw new Error('no ' + k + ' in js/builder.js'); return +m[1]; };
const FULL_COPIES = num('TRAIT_FULL_COPIES'), EXTRA_SHARE = num('TRAIT_EXTRA_COPY_SHARE'), ON_GEAR = 4 * num('TRAIT_SLOTS_UNLOCKED'), ON_ALL = ON_GEAR + 2;
// What k copies of a trait add up to, before its cap.
const copies = (t, k) => t.t2 * (Math.min(k, FULL_COPIES) + EXTRA_SHARE * Math.max(0, k - FULL_COPIES));
function traitTable() {
  return table('All ' + TRAITS.length + ' gear traits, and how many copies reach the cap', [['Trait'], ['Family'], ['T1', 'n'], ['T2', 'n'], ['Cap', 'n'], ['T2 copies to cap', 'n'], ['Most from a full set', 'n'], ['Artifact?'], ['Effect']],
    TRAITS.map(t => { const u = t.unit === '%' ? '%' : '', max = t.noStack ? 1 : t.gearOnly ? ON_GEAR : ON_ALL, full = Math.min(t.cap || Infinity, copies(t, max));
      let need = 1; while (need <= max && copies(t, need) < t.cap) need++;
      return [esc(t.name), t.family, { t: t.t1 + u, v: t.t1 }, { t: t.t2 + u, v: t.t2 }, { t: t.noStack ? 'one copy' : t.cap ? t.cap + u : 'none', v: t.cap || 0 },
        t.cap ? { t: need > max ? 'out of reach' : need, v: need } : { t: '–', v: 0 }, { t: n(full, 2) + u, v: full }, t.gearOnly ? 'No' : 'Yes', esc(t.desc)]; }), 'sortable long stack');
}
const uniqueList = max => list(Object.keys(UNIQUE).filter(k => UNIQUE[k] === max).map(esc));

// ── stats ────────────────────────────────────────────────────────────────────
const MILE = literal('js/builder.js', 'statMilestones'), STAT = { str: 'Strength', arc: 'Arcane', end: 'Endurance', spd: 'Speed', lck: 'Luck' };
const milestoneTable = () => table('What each stat unlocks at 25, 60 and 110', [['Stat'], ['25'], ['60'], ['110']], Object.keys(STAT).map(k => [STAT[k], ...MILE[k].map(esc)]));
const levelTable = () => table('Stat points by level', [['Level', 'n'], ['Points to spend', 'n'], ['Free bonus to every stat', 'n'], ['Dullahan’s extra points', 'n']], [10, 20, 30, 40, 50].map(l => [l, l * 3, '+' + l / 10, '+' + l / 10 * 4]));
const critTable = () => table('Average damage multiplier from critical hits', [['Crit chance'], ['Luck needed for it alone', 'n'], ['Lowest hit', 'n'], ['Highest hit', 'n'], ['Average, ×2 crit damage', 'n'], ['Average, ×2.5 crit damage', 'n']],
  [0, 25, 50, 75, 100, 125, 150, 200, 250].map(c => { const lo = c < 100 ? 1 : 2 + Math.floor(c / 100) - 1, hi = c === 0 ? 1 : 2 + Math.ceil(c / 100) - 1; return [{ t: c + '%', v: c }, c * 2, '×' + lo, '×' + hi, mul(expectedCrit(2, c)), mul(expectedCrit(2.5, c))]; }));
const drTable = () => table('What damage reduction points do', [['DR points'], ['Damage you take', 'n'], ['100 HP lasts like', 'n'], ['Gain from 25 more points', 'n']],
  [-100, -50, -25, 0, 25, 50, 75, 100, 150, 200, 300].map(d => [{ t: d < 0 ? '−' + -d : d, v: d }, { t: n(drTaken(d) * 100, 1) + '%', v: drTaken(d) }, { t: n(100 / drTaken(d)) + ' HP', v: 100 / drTaken(d) }, { t: n((1 - drTaken(d + 25) / drTaken(d)) * 100, 1) + '% less', v: 1 - drTaken(d + 25) / drTaken(d) }]));

// ── trainers ─────────────────────────────────────────────────────────────────
const ms = v => n(v) + ' ms', s1 = v => n(v, 2) + ' s', TAU = Math.PI * 2, TRACK = 800;   // px, the widest track (js/qte.js caps the canvas at 900)
const W = {   // the time an input counts for, in ms, by rounds cleared
  'sword-new': (s, c) => { const t = T['sword-new']; return (t.zoneW(s, c) + t.MARKER_W + 2 * t.GRACE) / t.speed(s, c) * 1000; },
  sword: (s, c) => (T.sword.zoneFrac(s, c, false) * TRACK + T.sword.BAR_W + 4) / T.sword.speed(s, c, false) * 1000,
  dodge: (s, c) => (T.dodge.width(s, TRACK, c) + T.dodge.BAR_W + 2 * T.dodge.TOL) / T.dodge.speed(s, c) * 1000,
  dagger: (s, c) => { const t = T.dagger, k = t.ringCount(s, c); return (t.gapSize(s, c) + 2 * t.hitExtra()) / t.ringSpeed(s, k - 1, k, c) * 1000; },
  'dagger-new': (s, c) => 2 * T['dagger-new'].zoneHalf(s + 1) / T['dagger-new'].speed(s + 1, c) * 1000,
  hammer: (s, c) => T.hammer.size(s, c) / T.hammer.speed(s, c) * 1000,
};
const NAME = { 'sword-new': 'Sword (new)', sword: 'Sword (old)', dodge: 'Dodge', dagger: 'Dagger (old)', 'dagger-new': 'Dagger (new)', hammer: 'Hammer (old)' };
const at = [0, 5, 10, 20];
const windowTable = () => table('Timing trainers: how long the correct moment lasts', [['Trainer'], ['Mode'], ...at.map(s => [s ? 'After ' + s + ' cleared' : 'First round', 'n'])],
  Object.keys(W).flatMap(k => [false, true].map(c => [NAME[k], c ? 'Competitive' : 'Casual', ...at.map(s => { if (k === 'dagger-new' && s > 11) return { t: '–', v: 0 }; const v = W[k](s, c); return { t: ms(v), v: v.toFixed(1) }; })])));
function paceTable() {
  const row = (name, f) => [false, true].map(c => [name, c ? 'Competitive' : 'Casual', ...at.map(s => f(s, c))]);
  const len = (s) => Math.min(T.fist.LEN_START + s, T.fist.LEN_MAX), fmax = T.fist.LEN_MAX;
  return table('The other trainers: how the workload grows', [['Trainer'], ['Mode'], ...at.map(s => [s ? 'After ' + s + ' cleared' : 'First round'])], [
    ...row('Fist', (s, c) => len(s) + ' arrows in ' + s1(T.fist.timeLimit(c, len(s)))),
    ...row('Staff', (s, c) => T.staff.patternLen(s, c) + ' runes in ' + s1(T.staff.timerDur(s, c))),
    ...row('Axe (old)', (s, c) => 'zone ' + n(T.axe.size(s, c) * 100, 1) + '% of the bar, ' + s1(T.axe.timer(s, c))),
    ...row('Axe (new)', (s, c) => 'zone ' + n(T['axe-new'].size(s, c) * 100, 1) + '% of the bar, ' + s1(T['axe-new'].timer(s, c))),
    ...row('Hammer (new)', (s, c) => 'zone ' + n(T['hammer-new'].width(s, c) * 100, 1) + '% of the bar, ' + s1(T['hammer-new'].timer(s, c))),
    ...row('Spear (old)', (s, c) => 'circle closes in ' + s1(T.spear.approach(s, c) / 1000) + ', a new one every ' + s1(T.spear.interval(s, c) / 1000)),
    ...row('Spear (new)', (s, c) => T['spear-new'].targets(s, c) + ' targets in ' + s1(T['spear-new'].timerMs(s, c) / 1000)),
    ...row('Thorian (old)', (s, c) => T.thorian.stripLen(s, c) + ' hearts a strip, ' + s1(T.thorian.interval(s, c) / 1000) + ' apart'),
    ...row('Thorian (new)', (s, c) => 'orbs rise ' + n(T['thorian-new'].orbSpeed(s + 1, c)) + ' px a second'),
    ...row('Yar’Thul', (s, c) => s1(T['yarthul-new'].stageDuration(s + 1)) + ' stage, a meteor every ' + ms(T['yarthul-new'].spawnIntervalMs(s + 1, c))),
    ...row('Duraelis', (s, c) => T.duraelis.souls(s, c) + (T.duraelis.souls(s, c) === 1 ? ' soul, ' : ' souls, ') + s1(T.duraelis.timerMs(s, c) / 1000)),
  ]);
}

// ── balance patches (tools/site/patch-diff.js wrote the file) ───────────────
const PATCHES = require('fs').existsSync(__dirname + '/patches.json') ? JSON.parse(require('fs').readFileSync(__dirname + '/patches.json', 'utf8')) : [];
const signed = g => (g > 0 ? '+' : '−') + n(Math.abs(g), 1) + '%';
const bare = s => s.replace(/ \([^)]*\)$/, '');
function patchTable(date) {
  const p = PATCHES.find(x => x.date === date), first = { class: 0, race: 1 };
  const rows = [...p.changes].sort((a, b) => (first[a.kind] ?? 2) - (first[b.kind] ?? 2) || a.of.localeCompare(b.of) || a.name.localeCompare(b.name));
  const what = c => c.c.map(([f, a, b]) => f === 'Effect' ? (a ? '<span class="was">Was: ' + esc(a) + '</span>' : '') + '<span>' + (b ? (a ? 'Now: ' : 'Added: ') + esc(b) : 'Removed.') + '</span>'
    : f === 'New' ? '<span>New: ' + esc(b) + '</span>' : '<span><b>' + esc(f) + '</b> ' + esc(a) + ' → ' + esc(b) + '</span>').join('');
  const whose = { class: '', race: 'Race: ', enchant: 'Enchant', mark: 'Mark: ', weapon: 'Weapon', scroll: 'Scroll', covenant: 'Covenant: ', gear: 'Gear', artifact: 'Artifact' };
  return table('Balance patch of ' + date + ': what changed', [['Move or item'], ['Belongs to'], ['Hit size', 'n'], ['What changed']], rows.map(c => [esc(bare(c.name)), whose[c.kind] + (/: $|^$/.test(whose[c.kind]) ? esc(bare(c.of)) : ''),
    c.gain ? { t: signed(c.gain), v: c.gain, c: c.gain > 0 ? 'up' : 'down' } : { t: '–', v: 0 }, what(c)]), 'sortable long stack patch');
}
const patchCount = date => PATCHES.find(x => x.date === date).changes.length;
// The moves a patch raised (or cut) most.
const patchTop = (date, up, k) => list(PATCHES.find(x => x.date === date).changes.filter(c => (up ? c.gain > 0 : c.gain < 0)).sort((a, b) => (up ? b.gain - a.gain : a.gain - b.gain)).slice(0, k).map(c => esc(c.name) + ' (' + esc(bare(c.of)) + ', ' + signed(c.gain) + ')'));

module.exports = { src, strength, PATCHES, patchTable, patchCount, patchTop, esc, n, word, list, mul, table, drTaken, expectedCrit, TYPES, bosses, others, res, ends, short, slug, count, BOSS_SET, bossTable, matrix, bossSection, ATT, classTable, classPaths, clean, REF,
  RACE, raceTable, shapeTable, traitTable, TRAITS, uniqueList, milestoneTable, levelTable, critTable, drTable, windowTable, paceTable, W, T, SHAPES };
