/* Builds the Lost Lore question book from the real site files, in node. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const L = require(path.join(ROOT, 'js', 'lore-data.js'));

// The site files touch the DOM at load, so each literal is cut out and
// evaluated alone (as tools/check-data.js does).
function literal(file, name) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const m = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=\\s*([\\[{])').exec(src);
  if (!m) throw new Error(file + ' has no ' + name);
  const start = m.index + m[0].length - 1;
  let depth = 0, q = null, i = start;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i) + 1; continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if ('[{('.includes(c)) depth++;
    else if (']})'.includes(c) && --depth === 0) break;
  }
  const mk = (n, e) => ({ type: 'Passive', name: n, effect: e });
  // Shared passives named by constant (easterGearsPassive...) read as null here.
  const scope = new Proxy({ mkPassive: mk }, { has: (t, k) => k !== 'undefined', get: (t, k) => (k === Symbol.unscopables ? undefined : t[k] || null) });
  return new Function('scope', 'with (scope) { return (' + src.slice(start, i + 1) + '); }')(scope);
}
const B = 'js/builder.js', E = 'js/encyclopedia.js';
const src = {
  encItems: literal(E, 'ENC_ITEMS'), bossMoves: literal(E, 'BOSS_MOVE_DATA'),
  statuses: literal(E, 'MECHANIC_DATA')['Status Effects'].statuses.map(s => s.name),
  races: literal(B, 'races'), classes: literal(B, 'classes'), bossData: literal(B, 'BOSS_DATA'),
  classMoves: literal('js/data-class-moves.js', 'classMoves'), raceMoves: literal('js/data-race-moves.js', 'raceMoves'),
  scrollMoves: literal(B, 'scrollMoves'), lostScrollMoves: literal(B, 'lostScrollMoves'),
  covenantMoves: literal(B, 'covenantMoves'), artifactMoves: literal(B, 'artifactMoves'), markMoves: literal(B, 'markMoves'),
  gearMoves: literal(B, 'gearMoves'), gearItems: literal(B, 'gearItems'), gearSeries: literal(B, 'gearSeries'),
  gearTraits: literal(B, 'gearTraits'), mainWeaponSeries: literal(B, 'mainWeaponSeries'), offhandSeries: literal(B, 'offhandSeries'),
};
module.exports = { ROOT, L, src, literal, book: L.build(src) };
