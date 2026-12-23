#!/usr/bin/env node
/* Runs supabase/lost-lore.sql and lost-lore-book.sql in a throwaway Postgres
   (PGlite) and plays games against them as signed-in and signed-out visitors.
     npm install @electric-sql/pglite      (anywhere outside this repo)
     node tools/lore/sql-test.js <that folder>/node_modules/@electric-sql/pglite  */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, L, book } = require('./load.js');
const { PGlite } = require(path.resolve(process.argv[2] || '@electric-sql/pglite'));
const file = f => fs.readFileSync(path.join(ROOT, 'supabase', f), 'utf8');
const U = n => '00000000-0000-0000-0000-' + String(n).padStart(12, '0');

// The database clock is a table here, so a round can be answered 29 or 40 seconds later.
let pass = 0, fail = 0;
const eq = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((what || '') + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); };
const ok = (v, what) => { if (!v) throw new Error(what); };

(async () => {
  const db = new PGlite();
  // What Supabase provides: roles, auth.uid(), default grants, and the site's tables.
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    create table profiles (id uuid primary key references auth.users(id) on delete cascade, username text, avatar_url text);
    create table banned_usernames (username text primary key, user_id uuid);
    create table perma_banned_usernames (username text primary key, user_id uuid);
    insert into auth.users select ('00000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from generate_series(1, 80) i;
    insert into profiles select id, 'player' || right(id::text, 2)::int from auth.users;`);
  await db.exec(file('lost-lore.sql')); await db.exec(file('lost-lore-book.sql'));
  await db.exec(file('lost-lore.sql')); await db.exec(file('lost-lore-book.sql'));   // idempotent

  await db.exec("create table test_clock (t timestamp); insert into test_clock values ('2026-12-23 12:00')");
  await db.exec("create or replace function public.lore_now() returns timestamp language sql stable security definer as $$ select t from test_clock $$; revoke all on table test_clock from public, anon, authenticated");
  const clock = t => db.query('update test_clock set t = $1::timestamp', [t]);
  const tick  = secs => db.query("update test_clock set t = t + make_interval(secs => $1)", [secs]);
  const dayAt = (n, h) => { const d = new Date(Date.UTC(2026, 11, 22 + n)); return d.toISOString().slice(0, 10) + ' ' + (h || '12:00'); };
  async function as(uid, sql, args) {
    return db.transaction(async tx => {
      await tx.query("select set_config('test.uid', $1, true)", [uid || '']);
      await tx.exec('set local role ' + (uid ? 'authenticated' : 'anon'));
      const r = await tx.query(sql, args); return r.rows[0] && Object.values(r.rows[0])[0];
    });
  }
  const next   = (uid, n) => as(uid, 'select lore_next($1)', [n]);
  const answer = (uid, n, round, a) => as(uid, 'select lore_answer($1, $2, $3)', [n, round, a]);
  const today  = uid => as(uid, 'select lore_today()');
  const board  = (uid, r) => as(uid, 'select lore_board($1)', [r]);
  const deal   = async n => { const r = (await db.query('select prompts from lore_deals where day = $1', [n])).rows[0]; return r && r.prompts; };
  const byPts  = id => { const p = book.byId[id]; return p.answers.slice().sort((a, b) => L.points(p, a) - L.points(p, b)).map(e => e.name); };
  const est    = (id, name) => name ? L.points(book.byId[id], book.byId[id].answers.find(e => e.name === name)) : 0;
  // Plays day n; at = 0 (best known) .. 1 (rarest), or a function (prompt, round) -> name | null
  async function play(uid, n, at) {
    const used = new Set(); let r = null;
    for (let i = 1; i <= 7; i++) {
      const q = await next(uid, n); if (q.status !== 'playing') return q;
      let name;
      if (typeof at === 'function') name = at(q.prompt, i);
      else { const list = byPts(q.prompt); let k = Math.round(at * (list.length - 1)); while (used.has(list[k])) k = k ? k - 1 : list.length - 1; name = list[k]; }
      used.add(name); r = await answer(uid, n, i, name); eq(r.status, 'ok', 'round ' + i);
    }
    return r.result;
  }
  const refused = async (what, p) => { let e = null; try { await p; } catch (x) { e = x; } ok(e && /permission denied/.test(e.message), what + ' was not refused: ' + (e && e.message)); };
  async function it(name, fn) { try { await fn(); pass++; console.log('  ok   ' + name); } catch (e) { fail++; console.log('  FAIL ' + name + '\n         ' + e.message); } }

  const count = async t => (await db.query('select count(*)::int n from ' + t)).rows[0].n;
  await clock(dayAt(1));
  await it("points equal the site's estimate, for every answer", async () => {
    const rows = (await db.query('select prompt_id, answer, pts from lore_book')).rows;
    eq(rows.length, book.prompts.reduce((n, p) => n + p.answers.length, 0));
    rows.forEach(r => eq(r.pts, est(r.prompt_id, r.answer), r.prompt_id + ' ' + r.answer));
    eq(await count('lore_prompts'), book.prompts.length);
  });
  await it('no table or helper is reachable through the API', async () => {
    for (const who of [null, U(1)]) {
      for (const t of ['lore_prompts', 'lore_book', 'lore_deals', 'lore_games', 'lore_rounds']) {
        await refused('select ' + t, as(who, 'select * from ' + t)); await refused('delete ' + t, as(who, 'delete from ' + t)); await refused('update ' + t, as(who, 'update ' + t + ' set ' + (t === 'lore_games' ? 'score = 700' : 'prompt' + (t === 'lore_deals' ? 's = null' : "_id = 'x'")))); }
      await refused('insert', as(who, 'insert into lore_games (user_id, day, score, done_at) values ($1, 1, 700, now())', [U(1)]));
      await refused('lore_deal', as(who, 'select lore_deal(1)')); await refused('lore_result', as(who, 'select lore_result($1, 1)', [U(2)]));
      await refused('lore_points', as(who, "select lore_points('race-any', 1)")); await refused('lore_rarest', as(who, "select lore_rarest('race-any', 1)"));
      await refused('lore_close', as(who, 'select lore_close($1, 1, 1, null, 100)', [U(1)])); await refused('lore_is_banned', as(who, 'select lore_is_banned($1)', [U(2)]));
      await refused('lore_now', as(who, 'select lore_now()'));
    }
    await refused('anon next', next(null, 1)); await refused('anon answer', answer(null, 1, 1, null));
  });
  await it("nothing says what today's questions are before a player opens them", async () => {
    eq(await today(null), { day: 1, mine: null, stats: null, status: 'ok' }); eq(await deal(1), undefined, 'dealt before anyone played');
    const q = await next(U(1), 1); const d = await deal(1);
    eq([q.status, q.round, q.prompt, q.left, q.picks], ['playing', 1, d[0], 30000, []]);
    for (const r of [q, await today(U(1)), await today(U(2)), await today(null), await board(null, 'today')])
      d.slice(1).forEach(id => ok(!JSON.stringify(r).includes('"' + id + '"'), 'a later question leaked: ' + id));
    eq((await today(U(1))).mine, { status: 'playing', answered: 0 });
    const file = fs.readFileSync(path.join(ROOT, 'supabase', 'lost-lore-book.sql'), 'utf8'); ok(!/lore_deals|lore_days/.test(file), 'the public book file deals days');
  });
  await it('tomorrow cannot be opened, nor a day never started', async () => {
    eq((await next(U(1), 2)).status, 'closed'); eq((await next(U(1), 0)).status, 'closed'); eq((await next(U(1), null)).status, 'closed'); eq((await next(U(1), 99)).status, 'closed');
    eq((await answer(U(9), 1, 1, null)).status, 'invalid'); eq((await answer(U(1), 1, 2, null)).status, 'invalid'); eq((await answer(U(1), 1, null, null)).status, 'invalid'); eq((await answer(U(1), null, 1, null)).status, 'invalid');
  });
  await it('the clock is the server\'s: reloading does not refill it, and a late answer is none', async () => {
    const id = (await deal(1))[0], top = byPts(id).pop();
    await tick(12); const again = await next(U(1), 1); eq([again.round, again.left], [1, 18000]);
    await tick(20); let r = await answer(U(1), 1, 1, top); eq([r.name, r.pts, r.late], [top, 100, false], 'inside the 3 seconds for the connection');
    const q = await next(U(1), 1); eq(q.round, 2); await tick(40);
    r = await answer(U(1), 1, 2, byPts(q.prompt)[0]); eq([r.name, r.pts, r.late], [null, 0, true]);
    await next(U(1), 1); await tick(31); const left = await next(U(1), 1);
    eq([left.round, left.left, left.picks.map(p => p.name)], [4, 30000, [top, null, null]], 'a round left open closes itself');
  });
  await it('the first answer to a round stands, and made-up ones are refused', async () => {
    const q = await next(U(1), 1), list = byPts(q.prompt), first = await answer(U(1), 1, 4, list[2]);
    eq(await answer(U(1), 1, 4, list[list.length - 1]), first, 'a second answer changed the round');
    const q5 = await next(U(1), 1); eq((await answer(U(1), 1, 5, 'Not A Thing')).status, 'changed'); eq((await next(U(1), 1)).round, 5, 'a refused answer used the round up');
    eq((await answer(U(1), 1, 5, "'; drop table lore_book; --")).status, 'changed');
    await db.exec(`insert into lore_book values ('${q5.prompt}', $t$${list[2]}$t$, 50) on conflict do nothing`);
    eq((await answer(U(1), 1, 5, list[2])).status, 'used');
    await db.exec(file('lost-lore-book.sql')); eq(await deal(1), await deal(1));
    await answer(U(1), 1, 5, null); await next(U(1), 1); await answer(U(1), 1, 6, null); eq((await board(null, 'today')).players, 0, 'an unfinished game is on the board');
    await next(U(1), 1); const last = await answer(U(1), 1, 7, null);
    eq([last.result.status, last.result.score, last.result.rank, last.result.players], ['done', 100 + first.pts, 1, 1]);
    eq((await next(U(1), 1)).score, 100 + first.pts, 'a finished game can be reopened'); eq((await today(U(1))).mine.status, 'done');
  });
  await it('ranks, ties and shared answers', async () => {
    const a = await play(U(2), 1, 1); await play(U(3), 1, 1); eq(a.score, (await deal(1)).reduce((s, id, i) => s + est(id, a.picks[i].name), 0));
    const r = await play(U(4), 1, () => null); eq([r.score, r.rank, r.players], [0, 4, 4]);
    const again = await next(U(2), 1); eq([again.rank, again.others], [1, 3]); ok(again.picks.slice(1).every(p => p.same === 1), 'shared answers');
    const b = await board(U(4), 'today'); eq(b.rows.map(x => [x.name, x.rank, x.me]), [['player2', 1, false], ['player3', 1, false], ['player1', 3, false], ['player4', 4, true]]);
  });
  await it('banned players vanish and cannot play, by account or by name', async () => {
    await db.exec(`insert into banned_usernames values ('x', '${U(2)}'); insert into perma_banned_usernames values ('player3', null)`);
    eq((await board(null, 'today')).rows.map(x => [x.name, x.rank]), [['player1', 1], ['player4', 2]]);
    eq((await next(U(2), 1)).status, 'banned'); eq((await answer(U(3), 1, 1, null)).status, 'banned');
    await db.exec('delete from banned_usernames; delete from perma_banned_usernames');
  });
  await it('an hour past midnight to finish a game already begun, never to start one', async () => {
    await clock(dayAt(1, '23:59')); await next(U(5), 1); await next(U(6), 1);
    await clock(dayAt(2, '00:10')); eq((await next(U(7), 1)).status, 'closed'); eq((await play(U(5), 1, 0.5)).status, 'done');
    await clock(dayAt(2, '01:01')); eq((await next(U(6), 1)).status, 'closed');
    eq((await board(null, 'yesterday')).players, 5); eq((await board(null, 'today')).players, 0);
  });
  await it('streak, best and played', async () => {
    await clock(dayAt(2)); const best = (await play(U(1), 2, 1)).score; await clock(dayAt(3)); await play(U(1), 3, 0);
    let t = await today(U(1)); eq([t.stats.played, t.stats.streak, t.stats.last, t.stats.best], [3, 3, 3, best]);
    await clock(dayAt(5)); await play(U(1), 5, 0); t = await today(U(1)); eq([t.stats.played, t.stats.streak, t.mine.day], [4, 1, 5]);
    t = await today(U(77)); eq([t.stats.played, t.stats.streak, t.mine], [0, 0, null]);
  });
  await it('the month adds up, and starts over on the 1st', async () => {
    const me = (await board(U(1), 'month')).rows.find(r => r.me); eq([me.games, me.rank], [4, 1]);
    eq(me.score, (await db.query(`select sum(score)::int n from lore_games where user_id = '${U(1)}'`)).rows[0].n);
    await clock('2027-01-01 12:00'); eq((await board(null, 'month')).players, 0);
  });
  await it('days: seven different questions, spread out, none back within eight days, no pattern', async () => {
    const seen = [];
    for (let d = 100; d < 300; d++) {
      const p = (await db.query('select lore_deal($1) d', [d])).rows[0].d; eq(new Set(p).size, 7);
      ok(new Set(p.map(id => book.byId[id].group)).size >= 5, 'day ' + d + ' has too few groups'); seen.slice(-8).forEach(o => p.forEach(id => ok(!o.includes(id), id + ' came back too soon'))); seen.push(p);
    }
    ok(new Set(seen.flat()).size === book.prompts.length, 'some questions never come up');
    ok(new Set(seen.map(p => p.join())).size === 200, 'a day repeats');
  });
  await it("an update that drops one of today's questions puts another in its place", async () => {
    const before = await deal(150); await db.query('delete from lore_prompts where prompt_id = $1', [before[3]]);
    const now = (await db.query('select lore_deal(150) d')).rows[0].d; ok(now[3] !== before[3] && new Set(now).size === 7); eq(now.filter((x, i) => i !== 3), before.filter((x, i) => i !== 3));
    await db.exec(file('lost-lore-book.sql'));
  });
  await it('rarity learns from real answers, is frozen for the day, and stays 10-100', async () => {
    const id = (await deal(1))[0], top = byPts(id).pop();
    await clock(dayAt(1)); for (let i = 10; i < 60; i++) { await next(U(i), 1); await answer(U(i), 1, 1, top); }
    const at = async (d, n) => (await db.query('select * from lore_points($1, $2)', [id, d])).rows.find(r => r.answer === (n || top)).pts;
    eq([await at(1), await at(2)], [100, 100], 'moved before two days had passed'); ok(await at(3) < 50, 'the crowd favourite still pays ' + await at(3));
    const all = (await db.query('select min(pts)::int a, max(pts)::int b from lore_points($1, 20)', [id])).rows[0]; ok(all.a >= 10 && all.b <= 100, JSON.stringify(all));
  });
  await it('50 rows, plus your own below them', async () => {
    for (let i = 10; i < 70; i++) await play2(i); const b = await board(U(4), 'today'); eq([b.rows.length, b.rows[50].me], [51, true]);
    async function play2(i) { let q; while ((q = await next(U(i), 1)).status === 'playing') await answer(U(i), 1, q.round, byPts(q.prompt)[1 + (q.round + i) % 4]); }
  });
  await it('deleting an account takes its games along', async () => {
    await db.exec(`delete from auth.users where id = '${U(1)}'`);
    eq((await db.query(`select (select count(*) from lore_games where user_id = '${U(1)}')::int + (select count(*) from lore_rounds where user_id = '${U(1)}')::int n`)).rows[0].n, 0);
  });
  await it('the first version\'s tables go when empty and stay when not', async () => {
    const old = 'create table lore_scores (user_id uuid, day int); create table lore_answers (day int); create table lore_days (day int);';
    const put = file('lost-lore.sql').replace(/create or replace function public\.lore_now[\s\S]*?\$\$;/, '');
    await db.exec(old); await db.exec(put); eq((await db.query("select to_regclass('lore_scores') a, to_regclass('lore_days') b")).rows[0], { a: null, b: null });
    await db.exec(old + 'insert into lore_scores values (null, 1);'); await db.exec(put); eq(await count('lore_scores'), 1); eq((await db.query("select to_regclass('lore_days') b")).rows[0].b, null);
  });
  await it('an unknown board is an error', async () => { let m = ''; try { await board(null, 'x'); } catch (e) { m = e.message; } ok(/unknown range/.test(m), m); });

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
