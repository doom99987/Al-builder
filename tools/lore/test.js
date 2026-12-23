#!/usr/bin/env node
/* Lost Lore: builds the question book from the real site files and checks the
   rules in js/lore-data.js.   node tools/lore/test.js [--dump]               */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, L, src, book } = require('./load.js');

if (process.argv.includes('--dump')) {
  book.prompts.forEach(p => console.log('\n[' + p.id + '] ' + p.text + '  (' + p.answers.length + ')\n   ' +
    p.answers.map(e => e.name + ' ' + L.points(p, e)).join(', ')));
  process.exit(0);
}

let pass = 0, fail = 0;
function it(name, fn) {
  try { fn(); pass++; console.log('  ok   ' + name); }
  catch (e) { fail++; console.log('  FAIL ' + name + '\n         ' + e.message); }
}
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((what || '') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); };
const ok = (v, what) => { if (!v) throw new Error(what); };
const say = (id, guess) => { ok(book.byId[id], 'no prompt ' + id); const r = L.match(book, book.byId[id], guess); return r.status + (r.entry ? ':' + r.entry.name : ''); };

console.log(book.prompts.length + ' prompts');

it('there are enough prompts, each with a fair pool', () => {
  ok(book.prompts.length >= 60, 'only ' + book.prompts.length);
  eq(new Set(book.prompts.map(p => p.id)).size, book.prompts.length, 'duplicate ids');
  book.prompts.forEach(p => ok(p.answers.length >= 6, p.id + ' has ' + p.answers.length));
});
it('every answer is accepted as typed, for its own prompt', () => {
  book.prompts.forEach(p => p.answers.forEach(e => {
    const r = L.match(book, p, e.name);
    ok(r.status === 'ok' && r.entry.key === e.key, p.id + ': "' + e.name + '" read as ' + JSON.stringify([r.status, r.entry && r.entry.name]));
  }));
});
it('every answer survives lower case and no punctuation', () => {
  book.prompts.forEach(p => p.answers.forEach(e => {
    const r = L.match(book, p, e.name.toLowerCase().replace(/[^a-z0-9 ]/g, ''));
    ok(r.status === 'ok' && r.entry.key === e.key, p.id + ': ' + e.name);
  }));
});
it('one swapped pair of letters never lands on a different answer', () => {
  book.prompts.forEach(p => p.answers.forEach(e => {
    if (e.key.length < 8) return;
    const n = e.name, i = 3, t = n.slice(0, i) + n[i + 1] + n[i] + n.slice(i + 2);
    const r = L.match(book, p, t);
    ok(r.status !== 'ok' || r.entry.key === e.key, p.id + ': "' + t + '" read as ' + (r.entry && r.entry.name));
  }));
});
it('nicknames, half names and typos', () => {
  eq(say('boss-any', 'yarthul'), "ok:Yar'Thul, The Blazing Dragon");
  eq(say('boss-any', 'thorian'), 'ok:Thorian, The Rotten');
  eq(say('boss-any', 'seraphom'), 'ok:Seraphon');
  eq(say('super-any', 'necromanser'), 'ok:Necromancer');
  eq(say('weapon-sword', 'primordial'), 'ok:Primordial Sword');
  eq(say('weapon-sword', 'dragon bone sword'), 'ok:Dragontooth Blade');
  eq(say('weapon-gauntlets', 'sandstone cestus'), 'ok:Sandstone Gauntlets');
  eq(say('trainer', 'cantia'), 'ok:Cantia, The Bard');
});
it('a real name in the wrong place is told apart from nonsense', () => {
  eq(say('move-holy', 'fireball'), 'elsewhere:Fireball');
  eq(say('super-any', 'warrior'), 'elsewhere:Warrior');
  eq(say('move-holy', 'asdfghjkl'), 'unknown');
  eq(say('move-holy', '  !! '), 'empty');
});
it('one loose word is not enough', () => {
  ok(!/^ok/.test(say('move-dark', 'dark')), 'move-dark');
  ok(!/^ok/.test(say('move-holy', 'holy')), 'move-holy');
  ok(!/^ok/.test(say('gear-arc', 'the')), 'gear-arc');
});
it('points run from 10 to 100 in every prompt, and never rise with fame', () => {
  book.prompts.forEach(p => {
    const pts = p.answers.map(e => L.points(p, e));
    eq([pts[0], pts[pts.length - 1]], [10, 100], p.id);
    pts.forEach((v, i) => ok(!i || v >= pts[i - 1], p.id + ' is not in order'));
    pts.forEach(v => ok(L.tier(v).id !== 'miss', 'a scoring answer has the miss tier'));
  });
  eq(L.tier(0).id, 'miss');
});
it('practice deals seven different prompts from a mix of groups', () => {
  for (let n = 0; n < 400; n++) {
    const ps = L.random(book);
    eq([ps.length, new Set(ps.map(p => p.id)).size], [7, 7]);
    ok(new Set(ps.map(p => p.group)).size >= 4, 'a hand has ' + new Set(ps.map(p => p.group)).size + ' groups');
  }
});
it('nothing the site serves can work out a day\'s questions', () => {
  eq(Object.keys(L).filter(k => /daily|deal/i.test(k)), [], 'lore-data.js exports a dealer');
  const page = fs.readFileSync(path.join(ROOT, 'js', 'lore.js'), 'utf8'), sql = fs.readFileSync(path.join(ROOT, 'supabase', 'lost-lore.sql'), 'utf8');
  ok(!/L\.daily|L\.deal/.test(page), 'lore.js deals the daily game itself');
  ok(/order by k, gen_random_uuid\(\) limit 7/.test(sql) && !/\brandom\(\)/.test(sql.replace(/--[^\n]*/g, '')), 'the deal is not cryptographically random');
  ok(!/lore_days|lore_deals/.test(fs.readFileSync(path.join(ROOT, 'supabase', 'lost-lore-book.sql'), 'utf8')), 'the public book SQL holds a schedule');
});
it('days turn at midnight UTC', () => {
  eq(L.dayNumber(Date.UTC(2026, 11, 23)), 1); eq(L.dayNumber(Date.UTC(2026, 11, 23, 23, 59, 59)), 1);
  eq(L.dayNumber(Date.UTC(2026, 11, 24)), 2);
  eq(L.msToNextDay(Date.UTC(2026, 11, 23, 23)), 3600000);
});

it('supabase/lost-lore-book.sql matches the book (else: node tools/lore/book-sql.js, then run it in Supabase)', () => {
  const f = path.join(ROOT, 'supabase', 'lost-lore-book.sql');
  ok(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') === require('./book-sql.js').sql(), 'stale');
});
it('the leaderboard SQL counts days from the same launch date', () => {
  const m = /p_date - date '(\d{4})-(\d\d)-(\d\d)'\) \+ 1/.exec(fs.readFileSync(path.join(ROOT, 'supabase', 'lost-lore.sql'), 'utf8'));
  eq(L.dayNumber(Date.UTC(+m[1], m[2] - 1, +m[3])), 1);
});
it('no two answers of a prompt share a name', () => {
  book.prompts.forEach(p => eq(new Set(p.answers.map(e => e.name)).size, p.answers.length, p.id));
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
