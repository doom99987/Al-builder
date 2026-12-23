-- Lost Lore: the daily game, its leaderboard, and rarity that learns from real answers
-- ============================================================================
-- Run this whole file in the Supabase SQL editor, THEN supabase/lost-lore-book.sql
-- (the questions and answers). Both are safe to run again. Until both have run,
-- the page offers practice only.
--
-- After a content update only lost-lore-book.sql needs running again:
--   node tools/lore/book-sql.js      (node tools/lore/test.js fails while it is stale)
--
-- NOBODY SEES A QUESTION EARLY. The day's seven are drawn at random here, by the
-- first player to start that day, so no file and no earlier answer gives them
-- away. The browser is told one question at a time, when the player opens it,
-- and what the answers pay only once theirs is in.
--
-- HOW A SCORE COUNTS. The browser sends an answer, never points. The clock is
-- this server's: a round opens when lore_next hands it out, and an answer later
-- than 30 seconds (plus 3 for the connection) counts as none. Reloading or
-- switching device returns to the same round with the same clock. No table here
-- can be read or written through the API, only through the four functions granted
-- at the end.
--
-- WHAT IT CANNOT STOP. The answers are the site's own public data, so a quick
-- player can look one up inside the 30 seconds, and somebody who has played can
-- tell a friend (or a second account) what the questions were.
--
-- POINTS. Each answer starts at the estimate from js/lore-data.js. As a question
-- comes round again the points move towards what players really answered: half
-- and half once it has 30 right answers. A day's points only count answers up to
-- two days earlier, so they never change while that day is being played.
--
-- TO REMOVE A SCORE (SQL editor only):
--   delete from public.lore_games where user_id = '<uuid>' and day = <game number>;
-- ============================================================================

begin;

-- ── 0. the first version of this file ───────────────────────────────────────
-- It kept a list of every future day's questions and took whole games at once.
-- It never went live. lore_scores and lore_answers are dropped only while empty.
drop function if exists public.lore_submit(int, text[], text[]);
drop function if exists public.lore_points(int);
drop table if exists public.lore_days;
do $$
begin
  if to_regclass('public.lore_scores') is not null then
    if exists (select 1 from public.lore_scores) then
      raise notice 'lore_scores holds games from the first version: kept, but no longer used';
    else
      drop table if exists public.lore_answers;
      drop table public.lore_scores;
    end if;
  end if;
end $$;

-- ── 1. tables ───────────────────────────────────────────────────────────────
create table if not exists public.lore_prompts (
  prompt_id text primary key,
  grp       text not null
);
create table if not exists public.lore_book (
  prompt_id text not null,
  answer    text not null,
  pts       int  not null check (pts between 10 and 100),
  primary key (prompt_id, answer)
);
create table if not exists public.lore_deals (
  day     int primary key,
  prompts text[] not null check (cardinality(prompts) = 7)
);
create table if not exists public.lore_games (
  user_id uuid not null references auth.users(id) on delete cascade,
  day     int  not null,
  score   int  not null default 0 check (score between 0 and 700),
  done_at timestamp,           -- null: not finished, so not on any board
  primary key (user_id, day)
);
create index if not exists lore_games_day_idx on public.lore_games (day, score desc) where done_at is not null;
create table if not exists public.lore_rounds (
  user_id   uuid not null,
  day       int  not null,
  round     int  not null check (round between 1 and 7),
  prompt_id text not null,
  opened_at timestamp not null,
  closed_at timestamp,
  answer    text,              -- null: skipped or out of time
  pts       int  not null default 0,
  primary key (user_id, day, round),
  foreign key (user_id, day) references public.lore_games (user_id, day) on delete cascade
);
create index if not exists lore_rounds_prompt_idx on public.lore_rounds (prompt_id, day);
create index if not exists lore_rounds_day_idx    on public.lore_rounds (day, round);

alter table public.lore_prompts enable row level security;
alter table public.lore_book    enable row level security;
alter table public.lore_deals   enable row level security;
alter table public.lore_games   enable row level security;
alter table public.lore_rounds  enable row level security;
revoke all on table public.lore_prompts, public.lore_book, public.lore_deals, public.lore_games, public.lore_rounds
  from public, anon, authenticated;

-- ── 2. helpers (not callable through the API) ───────────────────────────────
create or replace function public.lore_now() returns timestamp
language sql stable set search_path = public
as $$ select clock_timestamp() at time zone 'utc' $$;

-- Game 1 is 23 December 2026, UTC: LAUNCH in js/lore-data.js.
create or replace function public.lore_day_of(p_date date) returns int
language sql immutable set search_path = public
as $$ select (p_date - date '2026-12-23') + 1 $$;

-- What each answer to a question pays on a given day.
create or replace function public.lore_points(p_prompt text, p_day int)
returns table (answer text, base int, pts int)
language sql stable security definer set search_path = public
as $$
  with c as (
    select a.answer, count(*)::numeric as n
      from lore_rounds a
     where a.prompt_id = p_prompt and a.day <= p_day - 2 and a.answer is not null
     group by 1
  ), t as (
    select sum(c.n) as total, max(c.n) as top from c
  )
  select b.answer, b.pts,
         case when t.total is null then b.pts
              else round((b.pts * 30 + (100 - 90 * coalesce(c.n, 0) / t.top) * t.total) / (30 + t.total))::int end
    from lore_book b cross join t
    left join c on c.answer = b.answer
   where b.prompt_id = p_prompt
$$;

create or replace function public.lore_rarest(p_prompt text, p_day int) returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(q.answer order by q.pts desc, q.answer), '[]'::jsonb)
    from (select p.answer, p.pts from lore_points(p_prompt, p_day) p order by p.pts desc, p.answer limit 4) q
$$;

-- Banned by account, or by name for a ban that never recorded an account.
create or replace function public.lore_is_banned(p_user uuid) returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from banned_usernames b where b.user_id = p_user)
      or exists (select 1 from perma_banned_usernames b where b.user_id = p_user)
      or exists (select 1 from profiles p join banned_usernames b on b.username = p.username where p.id = p_user)
      or exists (select 1 from profiles p join perma_banned_usernames b on b.username = p.username where p.id = p_user)
$$;

-- The day's seven. Drawn the first time somebody starts that day: one question
-- from as many different groups as possible, none from the last eight days.
-- gen_random_uuid() is the database's cryptographic randomness, so earlier days
-- say nothing about later ones. Null while the book is empty.
create or replace function public.lore_deal(p_day int) returns text[]
language plpgsql security definer set search_path = public
as $$
declare
  v_deal text[];
  v_gone int;
begin
  select d.prompts into v_deal from lore_deals d where d.day = p_day;
  if v_deal is not null
     and not exists (select 1 from unnest(v_deal) x where not exists (select 1 from lore_prompts q where q.prompt_id = x)) then
    return v_deal;
  end if;

  perform pg_advisory_xact_lock(hashtext('lore_deal'));
  select d.prompts into v_deal from lore_deals d where d.day = p_day;   -- somebody else may have just dealt it

  if v_deal is null then
    with pool as (
      select q.prompt_id, row_number() over (partition by q.grp order by gen_random_uuid()) as k
        from lore_prompts q
       where not exists (select 1 from lore_deals o where o.day between p_day - 8 and p_day - 1 and q.prompt_id = any (o.prompts))
    ), pick as (
      select prompt_id from pool order by k, gen_random_uuid() limit 7
    )
    select array_agg(prompt_id order by gen_random_uuid()) into v_deal from pick;
    if coalesce(cardinality(v_deal), 0) <> 7 then return null; end if;
    insert into lore_deals (day, prompts) values (p_day, v_deal);
    return v_deal;
  end if;

  -- An update dropped one of today's questions: put another in its place.
  for v_gone in select i from generate_series(1, 7) i
                 where not exists (select 1 from lore_prompts q where q.prompt_id = v_deal[i]) loop
    v_deal[v_gone] := (select q.prompt_id from lore_prompts q where q.prompt_id <> all (v_deal) order by gen_random_uuid() limit 1);
    if v_deal[v_gone] is null then return null; end if;
  end loop;
  update lore_deals set prompts = v_deal where day = p_day;
  return v_deal;
end $$;

-- One finished game, with how many others gave each answer that day.
create or replace function public.lore_result(p_user uuid, p_day int) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'status', 'done', 'day', s.day, 'score', s.score,
    'players', (select count(*) from lore_games o where o.day = s.day and o.done_at is not null and not lore_is_banned(o.user_id)),
    'rank',    (select count(*) + 1 from lore_games o where o.day = s.day and o.done_at is not null and o.score > s.score and not lore_is_banned(o.user_id)),
    'others',  (select count(*) from lore_games o where o.day = s.day and o.done_at is not null and o.user_id <> s.user_id),
    'picks',   (select jsonb_agg(jsonb_build_object('prompt', a.prompt_id, 'name', a.answer, 'pts', a.pts,
                         'rare', lore_rarest(a.prompt_id, a.day), 'same',
                         (select count(*) from lore_rounds o join lore_games g on g.user_id = o.user_id and g.day = o.day
                           where o.day = a.day and o.round = a.round and o.prompt_id = a.prompt_id
                             and o.user_id <> a.user_id and g.done_at is not null and o.answer = a.answer)) order by a.round)
                  from lore_rounds a where a.user_id = s.user_id and a.day = s.day))
    from lore_games s where s.user_id = p_user and s.day = p_day and s.done_at is not null
$$;

-- Closes a round. The seventh finishes the game. The caller holds the game's lock.
create or replace function public.lore_close(p_user uuid, p_day int, p_round int, p_answer text, p_pts int) returns void
language plpgsql security definer set search_path = public
as $$
begin
  update lore_rounds set closed_at = lore_now(), answer = p_answer, pts = p_pts
   where user_id = p_user and day = p_day and round = p_round;
  if p_round = 7 then
    update lore_games set done_at = lore_now(),
           score = (select sum(r.pts) from lore_rounds r where r.user_id = p_user and r.day = p_day)
     where user_id = p_user and day = p_day;
  end if;
end $$;

-- ── 3. what the site calls ──────────────────────────────────────────────────
-- The game number, and for a signed-in player how today stands and their record.
-- Never says what today's questions are.
create or replace function public.lore_today() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_day int  := lore_day_of(lore_now()::date);
  v_stats jsonb;
  v_mine  jsonb;
begin
  if v_day < 1 or not exists (select 1 from lore_prompts) then
    return jsonb_build_object('status', 'no_questions', 'day', v_day);
  end if;
  if v_uid is not null then
    -- Days in a row share the same (day - position).
    select jsonb_build_object('played', count(*), 'best', max(g.score), 'last', max(g.day),
             'streak', count(*) filter (where g.run = g.last_run))
      into v_stats
      from (select r.*, first_value(r.run) over (order by r.day desc) as last_run
              from (select day, score, day - row_number() over (order by day) as run
                      from lore_games where user_id = v_uid and done_at is not null) r) g;
    v_mine := lore_result(v_uid, v_day);
    if v_mine is null then
      select jsonb_build_object('status', 'playing', 'answered',
               (select count(*) from lore_rounds r where r.user_id = v_uid and r.day = v_day and r.closed_at is not null))
        into v_mine from lore_games g where g.user_id = v_uid and g.day = v_day;
    end if;
  end if;
  return jsonb_build_object('status', 'ok', 'day', v_day, 'mine', v_mine, 'stats', v_stats);
end $$;

-- Open the next question, or return to the one that is open. Statuses:
--   playing       a question: { round, prompt, left (ms), picks (so far) }
--   done          the game is over: the result, as in lore_result
--   login, banned
--   closed        that day is over (an hour's grace to finish a game already begun)
--   no_questions  lost-lore-book.sql has not been run
create or replace function public.lore_next(p_day int) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_now  timestamp := lore_now();
  v_day  int := lore_day_of(v_now::date);
  v_deal text[];
  v_done timestamp;
  v_open lore_rounds;
  v_round int;
begin
  if v_uid is null then return jsonb_build_object('status', 'login'); end if;
  if lore_is_banned(v_uid) then return jsonb_build_object('status', 'banned'); end if;
  if v_day < 1 or p_day is null or not (p_day = v_day or (p_day = v_day - 1 and v_now::time < time '01:00'
       and exists (select 1 from lore_games g where g.user_id = v_uid and g.day = p_day))) then
    return coalesce(lore_result(v_uid, p_day), jsonb_build_object('status', 'closed'));
  end if;
  v_deal := lore_deal(p_day);
  if v_deal is null then return jsonb_build_object('status', 'no_questions'); end if;

  -- The game's row is the lock: two tabs asking at once take turns.
  insert into lore_games (user_id, day) values (v_uid, p_day) on conflict do nothing;
  select g.done_at into v_done from lore_games g where g.user_id = v_uid and g.day = p_day for update;
  if v_done is not null then return lore_result(v_uid, p_day); end if;

  v_now := lore_now();   -- the lock may have been a wait
  select * into v_open from lore_rounds r where r.user_id = v_uid and r.day = p_day and r.closed_at is null;
  if v_open.round is not null and v_now > v_open.opened_at + interval '30 seconds' then
    perform lore_close(v_uid, p_day, v_open.round, null, 0);   -- left, and its clock ran out
    if v_open.round = 7 then return lore_result(v_uid, p_day); end if;
    v_open := null;
  end if;
  if v_open.round is null then
    select coalesce(max(r.round), 0) + 1 into v_round from lore_rounds r where r.user_id = v_uid and r.day = p_day;
    insert into lore_rounds (user_id, day, round, prompt_id, opened_at)
      values (v_uid, p_day, v_round, v_deal[v_round], v_now) returning * into v_open;
  end if;

  return jsonb_build_object('status', 'playing', 'day', p_day, 'round', v_open.round, 'prompt', v_open.prompt_id,
    'left', greatest(0, 30000 - round(extract(epoch from v_now - v_open.opened_at) * 1000))::int,
    'picks', (select coalesce(jsonb_agg(jsonb_build_object('prompt', r.prompt_id, 'name', r.answer, 'pts', r.pts,
                       'rare', lore_rarest(r.prompt_id, r.day)) order by r.round), '[]'::jsonb)
                from lore_rounds r where r.user_id = v_uid and r.day = p_day and r.closed_at is not null));
end $$;

-- Answer the open question (null = skip, or out of time). Sending the same
-- round twice is safe: the first answer stands and is returned again. Statuses:
--   ok        { round, name, pts, late, rare, result (after the seventh) }
--   login, banned
--   used      already given this game      (the round stays open)
--   changed   not an answer this database knows for that question: it and the
--             site differ, run lost-lore-book.sql          (the round stays open)
--   invalid   no such round
create or replace function public.lore_answer(p_day int, p_round int, p_answer text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_r   lore_rounds;
  v_pts int;
  v_ans text := p_answer;
  v_late boolean := false;
begin
  if v_uid is null then return jsonb_build_object('status', 'login'); end if;
  if lore_is_banned(v_uid) then return jsonb_build_object('status', 'banned'); end if;
  perform 1 from lore_games g where g.user_id = v_uid and g.day = p_day for update;
  select * into v_r from lore_rounds r where r.user_id = v_uid and r.day = p_day and r.round = p_round;
  if v_r.round is null then return jsonb_build_object('status', 'invalid'); end if;

  if v_r.closed_at is null then
    v_late := lore_now() > v_r.opened_at + interval '33 seconds';
    if v_late then v_ans := null; end if;
    if v_ans is not null then
      select p.pts into v_pts from lore_points(v_r.prompt_id, p_day) p where p.answer = v_ans;
      if v_pts is null then return jsonb_build_object('status', 'changed'); end if;
      if exists (select 1 from lore_rounds r where r.user_id = v_uid and r.day = p_day and r.answer = v_ans) then
        return jsonb_build_object('status', 'used');
      end if;
    end if;
    perform lore_close(v_uid, p_day, p_round, v_ans, coalesce(v_pts, 0));
    v_r.answer := v_ans; v_r.pts := coalesce(v_pts, 0);
  end if;

  return jsonb_build_object('status', 'ok', 'round', p_round, 'name', v_r.answer, 'pts', v_r.pts,
    'late', v_late and p_answer is not null, 'rare', lore_rarest(v_r.prompt_id, p_day),
    'result', case when p_round = 7 then lore_result(v_uid, p_day) end);
end $$;

-- The top 50 for 'today', 'yesterday' or 'month' (points added up over the
-- calendar month, UTC), and the caller's own row wherever it is.
create or replace function public.lore_board(p_range text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_date date := lore_now()::date;
  v_to   int  := lore_day_of(v_date);
  v_from int;
  v_out  jsonb;
begin
  if p_range = 'today' then v_from := v_to;
  elsif p_range = 'yesterday' then v_to := v_to - 1; v_from := v_to;
  elsif p_range = 'month' then v_from := lore_day_of(date_trunc('month', v_date)::date);
  else raise exception 'unknown range';
  end if;

  with sums as (
    select s.user_id, sum(s.score)::int as score, count(*)::int as games, max(s.done_at) as at
      from lore_games s where s.day between v_from and v_to and s.done_at is not null group by 1
  ), ranked as (
    select s.*, p.username, p.avatar_url,
           rank() over (order by s.score desc) as rank,
           row_number() over (order by s.score desc, s.at) as pos
      from sums s join profiles p on p.id = s.user_id
     where not lore_is_banned(s.user_id)
  )
  select jsonb_build_object('status', 'ok', 'range', p_range, 'players', (select count(*) from ranked),
    'rows', coalesce(jsonb_agg(jsonb_build_object('rank', r.rank, 'name', r.username, 'avatar', r.avatar_url,
                       'score', r.score, 'games', r.games, 'me', coalesce(r.user_id = v_uid, false)) order by r.pos), '[]'::jsonb))
    into v_out
    from ranked r where r.pos <= 50 or r.user_id = v_uid;
  return v_out;
end $$;

-- ── 4. who may call what ────────────────────────────────────────────────────
revoke all on function public.lore_now()                                from public, anon, authenticated;
revoke all on function public.lore_day_of(date)                         from public, anon, authenticated;
revoke all on function public.lore_points(text, int)                    from public, anon, authenticated;
revoke all on function public.lore_rarest(text, int)                    from public, anon, authenticated;
revoke all on function public.lore_is_banned(uuid)                      from public, anon, authenticated;
revoke all on function public.lore_deal(int)                            from public, anon, authenticated;
revoke all on function public.lore_result(uuid, int)                    from public, anon, authenticated;
revoke all on function public.lore_close(uuid, int, int, text, int)     from public, anon, authenticated;
revoke all on function public.lore_today()                              from public, anon, authenticated;
revoke all on function public.lore_board(text)                          from public, anon, authenticated;
revoke all on function public.lore_next(int)                            from public, anon, authenticated;
revoke all on function public.lore_answer(int, int, text)               from public, anon, authenticated;
grant execute on function public.lore_today()                to anon, authenticated;
grant execute on function public.lore_board(text)            to anon, authenticated;
grant execute on function public.lore_next(int)              to authenticated;
grant execute on function public.lore_answer(int, int, text) to authenticated;

commit;

-- PostgREST picks new functions up on its own; this makes it immediate.
notify pgrst, 'reload schema';
