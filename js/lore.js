/* ═══════════════════════════════════════════════════════════════════════════
   LOST LORE — the page (#page-lore). Questions and rules: js/lore-data.js.

   Seven prompts, 30 seconds each. The first correct answer is kept, and pays
   more the less known it is.

   The daily game runs on the server (supabase/lost-lore.sql), which draws the
   day's seven at random, hands them out one at a time, keeps the clock and
   prices the answers. This page never knows a question before it is asked, so
   there is nothing here to read ahead. It needs a login; one game a day.
     lore_today   the game number, how today stands for me, my record
     lore_next    opens the next question, or returns to the open one
     lore_answer  settles it, and says what it paid
     lore_board   the rankings
   This file only turns what was typed into an answer's name (LoreData.match).

   Practice is a random seven dealt and priced in the browser, for anyone, and
   is never saved or sent. It is all there is while the server can't be reached.

   Exposes: _loreShow (called by switchPage).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const L        = window.LoreData;
  const ROUND_MS = 30000;
  const LINK     = 'https://arcanelineagebuilder.com/#lore';

  let book  = null;   // the question book, built on first visit
  let game  = null;   // { daily, n, prompts, picks: [{ name, pts, rare }], deadline, result }
  let view  = 'home'; // home | round | reveal | end
  let timer = null;
  let live  = null;   // lore_today()'s answer, or null while there is none
  let liveAt = 0, liveFor = '', asking = false;
  let busy  = false;  // a question or an answer is on its way to the server
  let unsent = null;  // { entry } - an answer the server has not confirmed
  let trouble = '';   // why the last attempt at the daily game stopped (home view)
  let range = 'today', whole = false;
  const SHORT = 10;   // rows before 'Show more'
  const boards = {};  // range -> { at, uid, data | failed }

  const el  = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const total     = picks => picks.reduce((n, p) => n + p.pts, 0);
  const wait      = ms => new Promise(r => setTimeout(r, ms));
  const MAX_SCORE = L.ROUNDS * 100;
  const onPage    = () => !!(el('page-lore') && el('page-lore').classList.contains('active'));

  /* ── data ───────────────────────────────────────────────────────────────── */

  // builder.js and the data files declare these with const at the top level:
  // shared between scripts, but not on window.
  function loadBook() {
    if (book) return book;
    book = L.build({
      encItems: window._ENC_ITEMS || [], bossMoves: window._ENC_BOSS_MOVES || {},
      statuses: (window._ENC_STATUSES || []).map(s => s.name),
      races, classes, classMoves, raceMoves, scrollMoves, lostScrollMoves, covenantMoves, artifactMoves,
      markMoves, gearMoves, gearItems, gearSeries, gearTraits, mainWeaponSeries, offhandSeries, bossData: BOSS_DATA,
    });
    return book;
  }

  /* ── server ─────────────────────────────────────────────────────────────── */

  const uid = () => (window._sbGetUserId ? window._sbGetUserId() : null);

  async function rpc(name, args) {
    const sb = window._sbClient;
    if (!sb) throw new Error('no client');
    const { data, error } = await sb.rpc(name, args);
    if (error) throw error;
    return data;
  }

  async function refresh(force) {
    const me = uid() || '';
    if (!force && live && liveFor === me && live.day === L.dayNumber(Date.now()) && Date.now() - liveAt < 60000) return;
    asking = true;
    let t = null;
    try { t = await rpc('lore_today'); } catch (e) { /* offline, or the SQL has not been run */ }
    if ((uid() || '') !== me) return;          // the account changed while this was on its way
    asking = false;
    live = t && t.status ? t : null; liveAt = Date.now(); liveFor = me;
    if (view === 'home') paint(); else if (view === 'end') paintBoard();
  }

  // The picks as the server lists them, with the prompts they answered. Null if
  // this copy of the site does not know one of them (it is older than the book).
  function adopt(list, open) {
    const ids = list.map(p => p.prompt).concat(open || []);
    const prompts = ids.map(id => book.byId[id]);
    if (prompts.some(p => !p)) return null;
    return { prompts, picks: list.map(p => ({ name: p.name, pts: p.pts, rare: p.rare })) };
  }

  const TROUBLE = {
    login:        'Log in to play the daily game.',
    banned:       'This account can’t play the daily game.',
    closed:       'That game has ended. A new one is up.',
    no_questions: 'There’s no daily game yet. Practice is open.',
    old:          'The questions have been updated. Refresh the page to play.',
    failed:       'Couldn’t reach the server. Check your connection and try again.',
  };
  function stop(why) {
    stopTimer();
    game = null; unsent = null; view = 'home';
    trouble = TROUBLE[why] || TROUBLE.failed;
    render();
    refresh(true);
  }

  function showResult(r) {
    const a = adopt(r.picks);
    if (!a) return stop('old');
    game = Object.assign({ daily: true, n: r.day, deadline: null, result: r }, a);
    finish();
  }

  // Open the next question of the daily game, or come back to the open one.
  async function openRound(n) {
    if (busy) return;
    busy = true; lock(true);
    const me = uid();
    let r = null;
    for (let i = 0; i < 3 && !r; i++) {
      if (i) await wait(800);
      try { r = await rpc('lore_next', { p_day: n }); } catch (e) { console.warn('[lore] next', e); }
    }
    busy = false;
    if (uid() !== me) return;
    trouble = '';
    if (r && r.status === 'done') return showResult(r);
    if (!r || r.status !== 'playing') return stop(r ? r.status : 'failed');
    const a = adopt(r.picks, r.prompt);
    if (!a) return stop('old');
    game = Object.assign({ daily: true, n, deadline: Date.now() + r.left, result: null }, a);
    ask();
  }

  // Send an answer (null = none). The server keeps the first it gets for a
  // round, so sending again after a lost connection is safe.
  async function send(entry) {
    if (busy) return;
    busy = true; lock(true);
    stopTimer();
    const g = game, i = g.picks.length;
    let r = null;
    for (let k = 0; k < 3 && !r; k++) {
      if (k) await wait(600);
      try { r = await rpc('lore_answer', { p_day: g.n, p_round: i + 1, p_answer: entry ? entry.name : null }); }
      catch (e) { console.warn('[lore] answer', e); }
    }
    busy = false;
    if (game !== g) return;
    if (!r) {
      unsent = { entry };
      el('lore-note').innerHTML = 'Your answer couldn’t be sent. <button class="lore-link" type="button" data-lore="resend">Send again</button>';
      return;
    }
    unsent = null;
    if (r.status === 'used') { lock(false); resume(); el('lore-note').textContent = 'You already used ' + entry.name + ' this game.'; return; }
    if (r.status !== 'ok') return stop(r.status === 'changed' ? 'old' : r.status);
    reveal({ name: r.name, pts: r.pts, rare: r.rare, late: r.late });
    if (r.result) {
      game.result = r.result;
      for (const k in boards) delete boards[k];
      refresh(true);
    }
  }

  async function loadBoard() {
    const key = range, me = uid(), b = boards[key];
    if (b && b.uid === me && (b.loading || Date.now() - b.at < 60000)) return;
    const mine = boards[key] = { uid: me, at: Date.now(), loading: true, data: b && b.uid === me ? b.data : null };
    try { mine.data = await rpc('lore_board', { p_range: key }); mine.failed = false; }
    catch (e) { mine.failed = true; mine.at = 0; }
    mine.loading = false;
    if (boards[key] === mine) paintBoard();
  }

  /* ── flow ───────────────────────────────────────────────────────────────── */

  function startDaily() {
    if (!live || live.status !== 'ok') return;
    if (live.mine && live.mine.status === 'done') return showResult(live.mine);
    openRound(live.day);
  }

  function startPractice() {
    stopTimer();
    trouble = '';
    game = { daily: false, prompts: L.random(book), picks: [], deadline: Date.now() + ROUND_MS };
    ask();
  }

  function ask() {
    view = 'round';
    render();
    resume();
  }

  function resume() { stopTimer(); timer = setInterval(tick, 100); tick(); }
  function stopTimer() { clearInterval(timer); timer = null; }

  function lock(on) {
    document.querySelectorAll('#lore-root .lore-form input, #lore-root .lore-form button, #lore-root [data-lore="skip"], #lore-next, #lore-root [data-lore="daily"]')
      .forEach(b => { b.disabled = on; });
  }

  function tick() {
    const left = Math.max(0, game.deadline - Date.now());
    if (!left) { settle(null); return; }
    const bar = el('lore-bar'), num = el('lore-secs');
    if (!bar) return;
    const secs = Math.ceil(left / 1000);
    bar.style.transform = 'scaleX(' + (left / ROUND_MS) + ')';
    num.textContent = secs;
    el('lore-clock').classList.toggle('lore-low', secs <= 10);
    if (secs === 10 && !game.warned) { game.warned = true; el('lore-live').textContent = '10 seconds left'; }
  }

  function guess(text) {
    if (view !== 'round' || busy || unsent) return;
    const prompt = game.prompts[game.picks.length];
    const r = L.match(book, prompt, text);
    const note = (msg, keep) => {
      const box = el('lore-note'), input = el('lore-input');
      box.textContent = msg;
      box.classList.remove('lore-shake'); void box.offsetWidth; box.classList.add('lore-shake');
      if (!keep) input.select();
      input.focus();
    };
    if (r.status === 'empty')     return note('Type an answer first.');
    if (r.status === 'vague')     return note('More than one answer fits that. Be more specific.', true);
    if (r.status === 'unknown')   return note('No record of “' + text.trim().slice(0, 40) + '”. Check the spelling or try another.');
    if (r.status === 'elsewhere') return note(r.entry.name + ' is real, but it doesn’t answer this one.');
    if (game.picks.some(p => p.name === r.entry.name)) return note('You already used ' + r.entry.name + ' this game.');
    settle(r.entry);
  }

  function settle(entry) {
    stopTimer();
    if (game.daily) { send(entry); return; }
    const prompt = game.prompts[game.picks.length];
    const rare = prompt.answers.slice().sort((a, b) => L.points(prompt, b) - L.points(prompt, a)).slice(0, 4).map(e => e.name);
    reveal(entry ? { name: entry.name, pts: L.points(prompt, entry), rare } : { name: null, pts: 0, rare });
  }

  function reveal(pick) {
    game.picks.push(pick);
    game.warned = false;
    view = 'reveal';
    render();
  }

  function next() {
    if (busy) return;
    if (game.picks.length >= L.ROUNDS) return finish();
    if (game.daily) return openRound(game.n);
    game.deadline = Date.now() + ROUND_MS;
    ask();
  }

  function finish() { view = 'end'; render(); }

  /* ── share ──────────────────────────────────────────────────────────────── */

  function shareText() {
    return 'Lost Lore #' + game.n + ' · ' + total(game.picks) + '/' + MAX_SCORE + '\n' +
           game.picks.map(p => L.tier(p.pts).emoji).join('') + '\n' + LINK;
  }
  async function share(btn) {
    const text = shareText();
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      const t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { ok = document.execCommand('copy'); } catch (e2) { /* reported below */ }
      t.remove();
    }
    btn.textContent = ok ? 'Copied' : 'Copy failed';
    setTimeout(() => { btn.textContent = 'Copy result'; }, 1800);
  }

  /* ── views ──────────────────────────────────────────────────────────────── */

  function seals(picks, current) {
    let html = '';
    for (let i = 0; i < L.ROUNDS; i++) {
      const p = picks[i];
      const t = p ? L.tier(p.pts) : null;
      html += '<li class="lore-seal' + (t ? ' lore-t-' + t.id : '') + (i === current ? ' lore-now' : '') + '"' +
              ' aria-label="Question ' + (i + 1) + ': ' + (p ? p.pts + ' points' : i === current ? 'now' : 'to come') + '"><i></i></li>';
    }
    return '<ol class="lore-seals">' + html + '</ol>';
  }

  function countdown() {
    const m = Math.ceil(L.msToNextDay(Date.now()) / 60000);
    return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60) + 'm' : m + 'm';
  }

  function homeView() {
    const ok   = live && live.status === 'ok';
    const me   = uid();
    const mine = ok && me ? live.mine : null;
    const done = !!mine && mine.status === 'done';
    const mid  = !!mine && mine.status === 'playing';
    const s    = (ok && live.stats) || { played: 0, streak: 0, best: 0, last: 0 };
    const streak = ok && s.last >= live.day - 1 ? s.streak : 0;
    const soon = live && live.status === 'no_questions';
    const main = !live ? (asking ? '<button class="lore-btn lore-btn-main" disabled>Loading today’s game</button>'
                                 : '<button class="lore-btn lore-btn-main" data-lore="retry">Try again</button>')
      : soon ? ''
      : !me  ? '<button class="lore-btn lore-btn-main" data-lore="login">Log in to play game #' + live.day + '</button>'
      : '<button class="lore-btn lore-btn-main" data-lore="daily">' +
          (done ? 'See today’s result' : (mid ? 'Continue game #' : 'Play game #') + live.day) + '</button>';
    const sub = trouble ? esc(trouble)
      : !live ? (asking ? '' : 'Today’s game can’t be reached right now. Practice still works.')
      : soon  ? TROUBLE.no_questions
      : done  ? 'You scored ' + mine.score + '. Next game in ' + countdown() + '.'
      : mid   ? 'You’ve answered ' + mine.answered + ' of ' + L.ROUNDS + '. If you left during a question, its clock kept running.'
      : !me   ? 'The daily game needs an account, so everyone gets one try. Practice doesn’t.' : '';
    return '<div class="lore-card lore-home">' +
      '<h1 class="lore-title">Lost Lore</h1>' +
      '<p class="lore-lead">Seven questions about Arcane Lineage. Every right answer scores, but the ones other players forget score the most.</p>' +
      seals(done ? mine.picks : [], -1) +
      '<div class="lore-actions">' + main + '<button class="lore-btn" data-lore="practice">Practice</button></div>' +
      '<p class="lore-sub" id="lore-sub" role="status">' + sub + '</p>' +
      (ok && me ? '<dl class="lore-stats">' +
        '<div><dt>Day streak</dt><dd>' + streak + '</dd></div>' +
        '<div><dt>Best score</dt><dd>' + (s.best || 0) + '</dd></div>' +
        '<div><dt>Games played</dt><dd>' + s.played + '</dd></div>' +
      '</dl>' : '') +
      '<ul class="lore-rules">' +
        '<li>You get 30 seconds a question. Wrong guesses cost nothing but time.</li>' +
        '<li>Your first right answer counts, for 10 to 100 points.</li>' +
        '<li>You can’t use the same answer twice in a game. Small typos are fine.</li>' +
        '<li>Everyone gets the same seven, drawn at random each day. Finish all seven to get on the leaderboard.</li>' +
        '<li>Rarity starts as our estimate and moves towards what players really answer.</li>' +
      '</ul>' +
    '</div>' + boardView();
  }

  /* The parts that wait for the server fill their own boxes, so an answer
     arriving late never redraws a question someone is typing into. */

  function standing() {
    const r = game.result;
    if (!r) return '';
    return r.players > 1 ? 'You’re #' + r.rank + ' of ' + r.players + ' today.' : 'You’re the first on today’s leaderboard.';
  }

  // "3 of 41 other players said this", once somebody else has played.
  function shared(i) {
    const r = game.result;
    if (!r || !r.others || !r.picks[i].name) return '';
    const n = r.picks[i].same;
    return '<div class="lore-log-r lore-same">' + (n ? n + ' of ' + r.others + ' other player' + (r.others === 1 ? '' : 's') + ' said this' : 'Nobody else said this today') + '</div>';
  }

  const RANGES = [['today', 'Today'], ['yesterday', 'Yesterday'], ['month', 'This month']];
  function boardView() {
    return '<section class="lore-card lore-board" id="lore-board" aria-label="Leaderboard" hidden></section>';
  }
  function paintBoard() {
    const box = el('lore-board');
    if (!box) return;
    box.hidden = !live || live.status !== 'ok';
    if (box.hidden) return;
    const b = boards[range], d = b && b.data;
    const empty = { today: 'Nobody has finished today’s game yet.', yesterday: 'Nobody played yesterday.', month: 'Nobody has played this month yet.' }[range];
    let body;
    if (d && d.rows.length) {
      const rows = d.rows.filter((r, i) => whole || i < SHORT || r.me);
      body = '<ol class="lore-rows">' + rows.map((r, i) =>
        (r.me && d.rows.indexOf(r) >= (whole ? 50 : SHORT) ? '<li class="lore-gap" aria-hidden="true">···</li>' : '') +
        '<li class="lore-row' + (r.me ? ' lore-me' : '') + '"><span class="lore-rank">' + r.rank + '</span>' +
          (window._sbAvatar ? window._sbAvatar(r.name || '?', r.avatar, 26) : '') +
          '<span class="lore-name">' + esc(r.name || 'Unknown') + (r.me ? ' <em>you</em>' : '') + '</span>' +
          (range === 'month' ? '<span class="lore-games">' + r.games + (r.games === 1 ? ' game' : ' games') + '</span>' : '') +
          '<span class="lore-row-pts">' + r.score + '</span></li>').join('') + '</ol>' +
        '<p class="lore-sub">' + (rows.length < d.rows.length ? '<button class="lore-link" data-lore="more">Show the top ' + Math.min(50, d.rows.length) + '</button>' : d.players + (d.players === 1 ? ' player' : ' players')) + '</p>';
    } else {
      body = '<p class="lore-sub">' + (d ? empty : b && b.failed ? 'The leaderboard couldn’t load. <button class="lore-link" data-lore="board">Try again</button>' : 'Loading…') + '</p>';
    }
    const focused = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.range;
    box.innerHTML = '<div class="lore-board-head"><h2>Leaderboard</h2><div class="lore-tabs">' + RANGES.map(([id, label]) =>
      '<button class="lore-tab" data-lore="range" data-range="' + id + '" aria-pressed="' + (id === range) + '">' + label + '</button>').join('') + '</div></div>' + body;
    if (focused) box.querySelector('[data-range="' + focused + '"]').focus();
    if (!(b && b.failed)) loadBoard();
  }

  function paint() {
    if (view === 'home') {
      const act = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.lore : '';
      render();
      const b = act && act !== 'range' && document.querySelector('#lore-root [data-lore="' + act + '"]');
      if (b) b.focus({ preventScroll: true });
      return;
    }
    if (view === 'end') paintBoard();
  }

  function roundHead(i) {
    return '<div class="lore-head"><span>' + (game.daily ? 'Game #' + game.n : 'Practice') + ' · Question ' + (i + 1) + ' of ' + L.ROUNDS + '</span>' +
           '<span class="lore-score">' + total(game.picks) + ' points</span></div>';
  }

  function roundView() {
    const i = game.picks.length;
    return '<div class="lore-card">' + roundHead(i) + seals(game.picks, i) +
      '<h2 class="lore-prompt" id="lore-prompt">' + esc(game.prompts[i].text) + '</h2>' +
      '<div class="lore-clock" id="lore-clock"><div class="lore-track"><div class="lore-bar" id="lore-bar"></div></div>' +
        '<span class="lore-secs" id="lore-secs" aria-hidden="true"></span></div>' +
      '<form class="lore-form" id="lore-form">' +
        '<input class="lore-input" id="lore-input" type="text" maxlength="60" aria-labelledby="lore-prompt" placeholder="Your answer"' +
          ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send">' +
        '<button class="lore-btn lore-btn-main" type="submit">Answer</button>' +
      '</form>' +
      '<div class="lore-foot"><p class="lore-note" id="lore-note" role="status"></p>' +
        '<button class="lore-link" type="button" data-lore="skip">Skip question</button></div>' +
      '<div class="lore-live" id="lore-live" role="status"></div>' +
    '</div>';
  }

  // The rarest answers the player did not give.
  function rarest(pick, n) {
    return (pick.rare || []).filter(name => name !== pick.name).slice(0, n).map(esc).join(', ');
  }

  function revealView() {
    const i = game.picks.length - 1, pick = game.picks[i], prompt = game.prompts[i], t = L.tier(pick.pts);
    return '<div class="lore-card lore-reveal lore-t-' + t.id + '">' + roundHead(i) + seals(game.picks, i) +
      '<p class="lore-asked">' + esc(prompt.text) + '</p>' +
      '<div class="lore-result" role="status">' +
        '<div class="lore-pts" id="lore-pts">' + pick.pts + '</div>' +
        '<div class="lore-tier">' + t.label + '</div>' +
        (pick.name ? '<div class="lore-answer">' + esc(pick.name) + '</div>' : pick.late ? '<p class="lore-sub">Your answer arrived after the time ran out.</p>' : '') +
      '</div>' +
      '<p class="lore-rarest"><span>' + (pick.pts === 100 ? 'It doesn’t get rarer than that. Also rare: ' : 'Rarest answers: ') + '</span>' + rarest(pick, 3) + '</p>' +
      '<div class="lore-actions"><button class="lore-btn lore-btn-main" id="lore-next" data-lore="next">' +
        (i + 1 >= L.ROUNDS ? 'See your score' : 'Next question') + '</button></div>' +
    '</div>';
  }

  function endView() {
    const sum = total(game.picks);
    return '<div class="lore-card">' +
      '<div class="lore-head"><span>' + (game.daily ? 'Game #' + game.n : 'Practice') + '</span>' +
        (game.daily ? '<span>Next game in ' + countdown() + '</span>' : '') + '</div>' +
      '<div class="lore-final"><span class="lore-final-num">' + sum + '</span><span class="lore-final-max">out of ' + MAX_SCORE + '</span></div>' +
      seals(game.picks, -1) +
      (game.daily ? '<p class="lore-standing" id="lore-standing" role="status">' + standing() + '</p>' : '') +
      '<div class="lore-actions">' +
        (game.daily ? '<button class="lore-btn lore-btn-main" data-lore="share">Copy result</button><button class="lore-btn" data-lore="practice">Practice</button>'
                    : '<button class="lore-btn lore-btn-main" data-lore="practice">Practice again</button><button class="lore-btn" data-lore="home">Back</button>') +
      '</div>' +
      '<ol class="lore-log">' + game.picks.map((p, i) => {
        const t = L.tier(p.pts);
        return '<li class="lore-t-' + t.id + '"><span class="lore-log-pts">' + p.pts + '</span><div>' +
          '<div class="lore-log-q">' + esc(game.prompts[i].text) + '</div>' +
          '<div class="lore-log-a">' + (p.name ? esc(p.name) : 'No answer') + '</div>' + (game.daily ? shared(i) : '') +
          '<div class="lore-log-r">Other rare answers: ' + rarest(p, 2) + '</div></div></li>';
      }).join('') + '</ol>' +
    '</div>' + (game.daily ? boardView() : '');
  }

  function render() {
    const root = el('lore-root');
    if (!root) return;
    root.innerHTML = (view === 'home' ? '' : '<h1 class="sr-only">Lost Lore</h1>') +
      { home: homeView, round: roundView, reveal: revealView, end: endView }[view]();
    if (view === 'home') paintBoard();
    if (view === 'end')  paintBoard();
    if (view === 'round') {
      el('lore-form').addEventListener('submit', e => { e.preventDefault(); guess(el('lore-input').value); });
      if (onPage()) el('lore-input').focus({ preventScroll: true });
    }
    if (view === 'reveal') {
      // A second Enter right after the answer must not skip the result.
      const b = el('lore-next');
      b.disabled = true;
      setTimeout(() => { if (busy) return; b.disabled = false; if (onPage() && b.isConnected) b.focus({ preventScroll: true }); }, 450);
      countUp(el('lore-pts'), game.picks[game.picks.length - 1].pts);
    }
  }

  function countUp(node, to) {
    if (!to || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now(), ms = 420;
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && node.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { node.textContent = to; }, ms + 100);   // frames can stop in a hidden tab
  }

  /* ── page hook ──────────────────────────────────────────────────────────── */

  let wired = false;
  window._loreShow = function () {
    const root = el('lore-root');
    if (!root) return;
    try { loadBook(); }
    catch (e) {
      console.error('[lore]', e);
      root.innerHTML = '<div class="lore-card"><p class="lore-lead">Lost Lore couldn’t load its questions. Refresh the page to try again.</p></div>';
      return;
    }
    if (!wired) {
      wired = true;
      root.addEventListener('click', e => {
        const b = e.target.closest('[data-lore]');
        if (!b) return;
        const act = b.dataset.lore;
        if (act === 'daily')    startDaily();
        if (act === 'practice' && !busy) startPractice();
        if (act === 'next')     next();
        if (act === 'skip' && view === 'round' && !busy && !unsent) settle(null);
        if (act === 'resend' && unsent) { const u = unsent; unsent = null; el('lore-note').textContent = 'Sending…'; send(u.entry); }
        if (act === 'retry')    { refresh(true); paint(); }
        if (act === 'share')    share(b);
        if (act === 'login' && window._openAuthModal) window._openAuthModal('login');
        if (act === 'board')    { delete boards[range]; paintBoard(); }
        if (act === 'more')     { whole = true; paintBoard(); }
        if (act === 'range')    { range = b.dataset.range; whole = false; paintBoard(); }
        if (act === 'home')     { game = null; view = 'home'; render(); }
      });
      // A daily game belongs to the account that is playing it.
      window.addEventListener('alb-auth-changed', () => {
        if ((uid() || '') === liveFor) return;
        trouble = '';
        if (game && game.daily) { stopTimer(); game = null; unsent = null; view = 'home'; }
        live = null;
        refresh(true);
        if (view === 'home') render();
      });
    }
    // A game under way stays as it is; anything finished goes back to the start.
    if (view === 'end' || view === 'home') { game = null; view = 'home'; asking = !live; render(); }
    else if (view === 'round') el('lore-input').focus({ preventScroll: true });
    refresh();
  };
})();
