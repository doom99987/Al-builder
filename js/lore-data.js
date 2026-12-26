/* ═══════════════════════════════════════════════════════════════════════════
   LOST LORE — question data and rules (no DOM; js/lore.js is the page)

   A daily trivia round: seven prompts with many correct answers each, where the
   answers fewer people would think of score more.

   Everything is built from the site's own game data, so a content update adds
   answers by itself. Nothing here is a hand-kept answer list except KNOWN.

   Exposes window.LoreData (module.exports in node, for tools/lore/test.js):
     build(src)              → { prompts, byId, world }
     match(book, prompt, s)  → { status, entry }
     random(book)            → seven prompts for practice (the daily seven are
                               drawn by the server: supabase/lost-lore.sql)
     points(prompt, entry)   → 10..100
     tier(points)            → { id, label, emoji }
     dayNumber(ms), msToNextDay(ms)
   ═══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  const ROUNDS      = 7;
  const MIN_ANSWERS = 6;                          // a prompt with fewer is dropped
  const LAUNCH      = Date.UTC(2026, 11, 23);     // day 1; days turn at 00:00 UTC
  const DAY_MS      = 86400000;

  /* ── text ───────────────────────────────────────────────────────────────── */

  function words(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/['’`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ')
      .trim().replace(/^(the|a|an) (?=\S)/, '').split(' ').filter(Boolean);
  }
  const keyOf = s => words(s).join('');

  // "Rogue (N)" → "Rogue": the bracket is a label, not part of the name.
  const bare = s => String(s).replace(/\s*\([^)]*\)\s*$/, '');

  // Edit distance with swaps counted as one slip; gives up past `max`.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      let low = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (prev2 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        row[j] = v;
        if (v < low) low = v;
      }
      if (low > max) return max + 1;
      prev2 = prev; prev = row;
    }
    return prev[b.length];
  }
  const slack = len => (len < 5 ? 0 : len < 8 ? 1 : len < 13 ? 2 : 3);

  /* ── seeded randomness (a seed always deals the same seven) ───── */

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13;
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /* ── how well known an answer is ────────────────────────────────────────────
     AN ESTIMATE, not player data: nobody's answers are collected. Each entry
     carries a `fame` from its data (a base-class move is better known than a
     covenant passive) plus KNOWN, a short list of what people say first. Only
     the ORDER within a prompt matters - points() ranks the prompt's own pool.
     When real answer counts exist, replace entry.fame with them. */
  const KNOWN = {
    3: ['Thief', 'Warrior', 'Wizard', 'Slime', 'Goblin', 'Fireball', 'Strike', 'Magic Missile', 'Thorian, The Rotten',
        "Yar'Thul, The Blazing Dragon", 'Poison', 'Burn', 'Bleed', 'Stun', 'Small Healing Potion', 'Caldera Town',
        'Assassin', 'Paladin', 'Necromancer', 'Everthistle', 'Slime Chunk', 'Skyward Totem', 'Phoenix Tear',
        'Reality Watch', 'Dullahan', 'Vydeer', 'Midas', 'Reaper', 'Ferrus Sword', 'Blizzard'],
    2: ['Martial Artist', 'Slayer', 'Arkhaia', 'Seraphon', "Metrom's Vessel", 'Rogue', 'Ranger', 'Berserker', 'Saint',
        'Elementalist', 'Monk', 'Hexer', 'Darkwraith', 'Impaler', 'Lancer', 'Brawler', 'Blade Dancer', 'Daminos',
        'Corvolus', 'Drauga', 'Estella', 'Inferion', 'Sheea', 'Lineage Shard', 'Soul Dust', "Metrom's Grasp",
        'Hexed', 'Cursed', 'Weakened', 'Vulnerable', 'Mushroom Cap', 'Hightail', 'Medium Healing Potion', 'Inferno',
        'Blessed', 'Carnage', 'Stab', 'Shadow Form', 'Lightning Crash', 'Blaze', 'Double Slash', 'Bloodlust',
        'Slime King', 'Shadeblade', 'Bard', 'Blacksmith', 'Deeproot Canopy', 'Mount Thul', 'Narthana\'s Sigil',
        'Shifting Hourglass', 'Pocket Sand', 'Dark Slash', 'Lights Out', 'Zombie Mushroom', 'Sand Golem'],
    1: ['Marauder', 'Sentry', 'Handaconda', 'Boreas', 'Stultus', 'Nisse', 'Vastayan', 'Veneri', 'Ophimar', 'Alchemist',
        'Miner', 'Beastmaster', "Heaven's Authority", 'Stellian Core', 'Chaos Orb', 'Hiemal', 'Lifesong', 'Spectral',
        'Raise Dead', 'Holy Crash', 'Poison Fan', 'Stealth Strike', 'Simple Domain', 'Triple Stab', 'Serpent Strike',
        'Barrage', 'Party Table', 'Blazing Barrage', 'Ice Shards', 'Self Cure', 'Simple Curse', 'Cursed Corpse',
        'Desert Bandit', 'Magma Golem', 'Sand Core', 'Invisibility Potion', 'Memory Fragment', 'Void Key',
        'Resist', 'Blinded', 'Resplendent Essence', 'Dragontooth Blade', 'Sun Sword', 'Cessgrounds', 'Westwood Heart',
        'Crystal Sphere', "Yar'thul's Wrath", 'Shard of Blight', 'Vow of Ruin', "Narthana's Leaf"],
  };
  const KNOWN_BY_KEY = {};
  Object.keys(KNOWN).forEach(n => KNOWN[n].forEach(name => { KNOWN_BY_KEY[keyOf(name)] = +n; }));

  // Nicknames the rules below cannot work out. Keyed by the entry's name.
  const ALIASES = {
    "Yar'Thul, The Blazing Dragon": ['Yarthul', 'Blazing Dragon'],
    "Metrom's Vessel": ['Metrom', 'Vessel'],
    'Caldera Town': ['Caldera'],
    'Taunted': ['Taunt'], 'Hexed': ['Hex'], 'Cursed': ['Curse'], 'Weakened': ['Weakness', 'Weak'],
    'Burn': ['Burning'], 'Bleed': ['Bleeding'], 'Poison': ['Poisoned'], 'Blinded': ['Blind'], 'Sundered': ['Sunder'],
    'Fractured': ['Fracture'], 'Vulnerable': ['Vulnerability'], 'Stun': ['Stunned'], 'Invisibility': ['Invisible'],
    'Energized': ['Energize'], 'Crippled': ['Cripple'], 'Purified': ['Purify'],
  };

  /* ── entries ────────────────────────────────────────────────────────────── */

  function makeEntry(kind, rawName, fame, extra) {
    const name = bare(rawName);
    const alts = [name].concat(extra || [], ALIASES[name] || []);
    // "Cantia, The Bard" → "Cantia"
    if (name.includes(',')) alts.push(name.split(',')[0]);
    alts.slice().forEach(a => {
      if (/\bcestus\b/i.test(a)) alts.push(a.replace(/cestus/i, 'Gauntlets'));
      if (/\bgauntlets\b/i.test(a)) alts.push(a.replace(/gauntlets/i, 'Cestus'));
    });
    const key = keyOf(name);
    return {
      kind, name, key,
      keys: Array.from(new Set(alts.map(keyOf))).filter(Boolean),
      words: words(name),
      // The jitter only settles ties, and is the same on every visit.
      fame: (fame || 0) + (KNOWN_BY_KEY[key] || 0) + (hash(kind + key) % 1000) / 2500,
    };
  }

  function uniq(list) {
    const seen = new Set();
    return list.filter(e => (seen.has(e.key) ? false : (seen.add(e.key), true)));
  }

  /* ── the question book ──────────────────────────────────────────────────── */

  const STATS = { str: 'Strength', arc: 'Arcane', end: 'Endurance', spd: 'Speed', lck: 'Luck' };
  const EVENT_SERIES = /easter|winter|halloween|candy|ghostgrave/i;

  function build(src) {
    const S = Object.assign({ encItems: [], races: {}, classes: {}, classMoves: {}, raceMoves: {}, scrollMoves: {},
      lostScrollMoves: {}, covenantMoves: {}, artifactMoves: {}, markMoves: {}, gearMoves: {}, gearItems: {},
      gearSeries: {}, gearTraits: {}, mainWeaponSeries: {}, offhandSeries: {}, bossData: {}, bossMoves: {},
      statuses: [] }, src);
    const prompts = [];
    const add = (id, group, text, entries) => {
      const answers = uniq(entries);
      if (answers.length >= MIN_ANSWERS) prompts.push({ id, group, text, answers });
    };

    // Encyclopedia rows of one type.
    const enc = (type, kind, fame) => S.encItems.filter(r => r[1] === type).map(r => makeEntry(kind || type, r[0], fame));

    /* classes and races */
    const baseClasses  = enc('Base Class', 'class', 1);
    const superRows    = S.encItems.filter(r => r[1] === 'Super Class');
    const superClasses = superRows.map(r => makeEntry('class', r[0], 0));
    const path = tag => superRows.filter(r => r[0].includes('(' + tag + ')')).map(r => makeEntry('class', r[0], 0));
    add('super-any', 'classes', 'Name a super class', superClasses);
    add('super-or', 'classes', 'Name an Orderly super class', path('Or'));
    add('super-n', 'classes', 'Name a Neutral super class', path('N'));
    add('super-ch', 'classes', 'Name a Chaotic super class', path('Ch'));
    add('class-any', 'classes', 'Name any class: base, super or sub',
        baseClasses.concat(superClasses, enc('Sub Class', 'class', 0)));

    const raceRows = S.encItems.filter(r => r[1] === 'Race');
    const race = r => makeEntry('race', r[0], 0);
    add('race-any', 'races', 'Name a race', raceRows.map(race));
    add('race-rare', 'races', 'Name a race with a roll chance under 10%', raceRows.filter(r => {
      const m = /\((\d+)%\)/.exec(r[0]);
      return m && +m[1] < 10;
    }).map(race));
    add('race-ob', 'races', "Name a race you obtain in game, rather than roll", raceRows.filter(r => /\(Ob/.test(r[0])).map(race));

    /* moves */
    const moves = [];   // { m, e, from, owner }
    const addMoves = (table, from, fame) => Object.keys(table).forEach(owner => {
      const data = table[owner] || {};
      (data.learns || []).forEach(m => {
        if (!m || !m.name || m.name === 'N/A') return;
        const f = fame(owner) - (m.type === 'Passive' ? 0.5 : 0);
        moves.push({ m, owner, from, e: makeEntry('move', m.name, f) });
      });
      (data.innatePassives || []).forEach(m => {
        if (m && m.name && from === 'race') moves.push({ m: { name: m.name, type: 'Innate' }, owner, from, e: makeEntry('move', m.name, -0.6) });
      });
    });
    const baseNames = Object.keys(S.classes);
    const subNames  = S.encItems.filter(r => r[1] === 'Sub Class').map(r => r[0]);
    addMoves(S.classMoves, 'class', o => (baseNames.includes(o) ? 1.2 : subNames.includes(o) ? -0.2 : 0.4));
    addMoves(S.raceMoves, 'race', () => 0);
    addMoves(S.scrollMoves, 'scroll', () => 0.6);
    addMoves(S.lostScrollMoves, 'scroll', () => 0.4);
    addMoves(S.covenantMoves, 'covenant', () => -0.3);
    addMoves(S.artifactMoves, 'artifact', () => -0.3);
    addMoves(S.markMoves, 'mark', () => -0.4);
    addMoves(S.gearMoves, 'gear', () => -0.4);

    const active  = x => x.m.type === 'Active';
    const pick    = fn => moves.filter(fn).map(x => x.e);
    const ofClass = x => x.from === 'class';
    ['Fire', 'Holy', 'Dark', 'Hex', 'Magic', 'Nature', 'Poison', 'Ice'].forEach(t => {
      add('move-' + t.toLowerCase(), 'moves', 'Name ' + (t === 'Ice' ? 'an ' : 'a ') + t + '-type move players can use',
          pick(x => active(x) && String(x.m.moveType || '').includes(t)));
    });
    add('move-free', 'moves', 'Name a class move that costs 0 or 1 energy', pick(x => ofClass(x) && active(x) && +x.m.cost <= 1));
    add('move-dear', 'moves', 'Name a class move that costs 3 or more energy',
        pick(x => ofClass(x) && active(x) && parseInt(x.m.cost, 10) >= 3));
    add('move-slow', 'moves', 'Name a class move with a cooldown of 7 turns or more',
        pick(x => ofClass(x) && active(x) && +x.m.cooldown >= 7));
    add('move-fast', 'moves', 'Name a class move with a cooldown of 4 turns or less',
        pick(x => ofClass(x) && active(x) && +x.m.cooldown <= 4));
    add('move-passive', 'moves', 'Name a passive a class can learn', pick(x => ofClass(x) && x.m.type === 'Passive'));
    add('move-racial', 'moves', 'Name an active move that comes from a race', pick(x => x.from === 'race' && active(x)));
    add('move-sub', 'moves', 'Name a move or passive from a sub class', pick(x => ofClass(x) && subNames.includes(x.owner)));
    Object.keys(STATS).forEach(k => {
      add('scale-' + k, 'moves', 'Name a class move whose damage scales with ' + STATS[k],
          pick(x => ofClass(x) && active(x) && new RegExp(k, 'i').test(x.m.scaling || '')));
    });
    baseNames.forEach(b => {
      const owners = [b].concat(S.classes[b] || []);
      add('path-' + keyOf(b), 'paths', 'Name a move or passive from ' + b + ' or one of its super classes',
          pick(x => ofClass(x) && owners.includes(x.owner)));
    });

    /* gear */
    const seriesOf = {};
    Object.keys(S.gearSeries).forEach(s => S.gearSeries[s].forEach(g => { seriesOf[g] = s; }));
    const gearSum = g => Object.keys(STATS).reduce((n, k) => n + (S.gearItems[g][k] || 0), 0);
    const gearAll = Object.keys(S.gearItems).map(g => ({
      g, st: S.gearItems[g], series: seriesOf[g] || '',
      e: makeEntry('gear', g, 0.25 * gearSum(g) + (EVENT_SERIES.test(seriesOf[g] || '') ? -0.7 : 0)
                             + (/^boss/i.test(seriesOf[g] || '') ? 0.4 : 0)),
    }));
    const gear = fn => gearAll.filter(fn).map(x => x.e);
    Object.keys(STATS).forEach(k => add('gear-' + k, 'gear', 'Name a gear that gives ' + STATS[k], gear(x => x.st[k] > 0)));
    add('gear-dual', 'gear', 'Name a gear that gives two different stats',
        gear(x => Object.keys(STATS).filter(k => x.st[k] > 0).length >= 2));
    add('gear-big', 'gear', 'Name a gear that gives 4 or more of a single stat', gear(x => Object.keys(STATS).some(k => x.st[k] >= 4)));
    add('gear-small', 'gear', 'Name a gear whose stats add up to 2 or less', gear(x => gearSum(x.g) > 0 && gearSum(x.g) <= 2));
    add('gear-event', 'gear', 'Name a gear from a seasonal event', gear(x => EVENT_SERIES.test(x.series)));
    // The boss series, the Shade gears, and whatever else a boss's loot table
    // names (its spellings drift from the gear list, so they are matched loosely).
    const bossLoot = [];
    Object.keys(S.bossMoves).forEach(b => {
      if (!S.encItems.some(r => r[0] === b && /Boss$/.test(r[1]))) return;
      ((S.bossMoves[b].loot || {}).categories || []).filter(c => /gear/i.test(c.label))
        .forEach(c => (c.items || []).forEach(n => bossLoot.push(keyOf(n))));
    });
    const drops = x => bossLoot.some(k => distance(k, x.e.key, 2) <= Math.min(2, slack(k.length)));
    add('gear-boss', 'gear', 'Name a gear that drops from a boss or mini boss',
        gear(x => /^(boss|shade|judge|phoenix)/i.test(x.series) || drops(x)));
    add('gear-trait', 'gear', 'Name a gear trait',
        Object.keys(S.gearTraits).map(id => makeEntry('trait', S.gearTraits[id].name, 0)));

    /* weapons */
    const weapons = [];
    [S.mainWeaponSeries, S.offhandSeries].forEach(table => Object.keys(table).forEach(series => {
      if (series === 'Bows') return;   // their names are not confirmed, so they are no quiz answers
      Object.keys(table[series]).forEach(name => {
        const type = table[series][name].type;
        // The winter sets are listed whole: the game's notes don't name their weapons.
        if (type === 'Any type') {
          const set = name.replace(/ Weapon$/, '');
          weapons.push({ type, e: makeEntry('weapon', set, 0, [name, name + 's']) });
          return;
        }
        const alts = series === 'Unique' || series === 'Shields' || series === 'Arrows' ? [] : [series + ' ' + type];
        if (series === 'Dragon') alts.push('Dragon Bone ' + type, 'Dragonbone ' + type);
        if (series === 'Blight') alts.push('Blightrock ' + type);
        const fame = series === 'Ferrus' ? 0.8 : /Dragon|Blight|Sun|Primordial/.test(series) ? 0.5
                   : EVENT_SERIES.test(series) ? -0.5 : 0;
        weapons.push({ type, e: makeEntry('weapon', name, fame, alts) });
      });
    }));
    const PLURAL = { Gauntlets: 'a set of gauntlets or cestus', Axe: 'an axe', Staff: 'a staff', Shield: 'a shield', Arrow: 'an arrow' };
    add('weapon-winter', 'weapons', 'Name a weapon set added in the Winter update',
        weapons.filter(w => w.type === 'Any type').map(w => w.e));
    Array.from(new Set(weapons.map(w => w.type))).filter(t => t !== 'Any type').forEach(t => {
      add('weapon-' + t.toLowerCase(), 'weapons', 'Name ' + (PLURAL[t] || 'a ' + t.toLowerCase()),
          weapons.filter(w => w.type === t).map(w => w.e));
    });

    /* enemies */
    const enemies = Object.keys(S.bossData).map(n => {
      const hp = S.bossData[n].hp || 0;
      const rows = S.encItems.filter(r => r[0] === n).map(r => r[1]);
      const boss = rows.includes('Boss') || rows.includes('Mini Boss');
      return { n, hp, boss, res: S.bossData[n].res || {}, e: makeEntry('enemy', n, boss ? 1 : hp <= 40 ? 0.6 : 0) };
    });
    const foe = fn => enemies.filter(fn).map(x => x.e);
    add('boss-any', 'enemies', 'Name a boss or mini boss', foe(x => x.boss));
    add('foe-weak-hp', 'enemies', 'Name an enemy with 50 base HP or less', foe(x => x.hp > 0 && x.hp <= 50));
    add('foe-mid-hp', 'enemies', 'Name a regular enemy with 100 base HP or more', foe(x => !x.boss && x.hp >= 100));
    ['Holy', 'Fire', 'Dark', 'Nature', 'Magic'].forEach(t =>
      add('foe-weak-' + t.toLowerCase(), 'enemies', 'Name an enemy that takes extra ' + t + ' damage', foe(x => x.res[t] > 1)));
    ['Physical', 'Dark', 'Hex', 'Poison', 'Fire', 'Magic'].forEach(t =>
      add('foe-res-' + t.toLowerCase(), 'enemies', 'Name an enemy that resists ' + t + ' damage', foe(x => x.res[t] < 1)));

    /* boss moves */
    const bossMoves = [];
    Object.keys(S.bossMoves).forEach(b => {
      const list = (S.bossMoves[b].learns || []).filter(m => m && m.name).map(m => makeEntry('bossmove', m.name, 0));
      bossMoves.push(...list);
      const row = enemies.find(x => x.n === b);
      // The Shades fight with class moves: a fair fight, an unfair question.
      if (row && row.boss && !/^Shade of /.test(b)) add('bossmove-' + keyOf(b), 'enemies', 'Name a move used by ' + b.split(',')[0], list);
    });

    /* everything else, straight from the encyclopedia */
    const encGroups = {
      Ingredient:       ['ingredient', 'items', 'Name an ingredient'],
      Potion:           ['potion', 'items', 'Name a potion or elixir'],
      Scroll:           ['scroll', 'items', 'Name a scroll (not a Lost Scroll)'],
      'Lost Scroll':    ['lost-scroll', 'items', 'Name a Lost Scroll'],
      Enchant:          ['enchant', 'items', 'Name an enchant'],
      Artifact:         ['artifact', 'items', 'Name an artifact'],
      'Lesser Artifact':['lesser', 'items', 'Name a lesser artifact'],
      'Weapon Shard':   ['shard', 'items', 'Name a weapon shard'],
      Armour:           ['armour', 'items', 'Name a set of armour'],
      Trainer:          ['trainer', 'world', 'Name a class trainer'],
      Locations:        ['location', 'world', 'Name a location'],
      Trial:            ['trial', 'world', 'Name a trial'],
      'Significant NPC':['npc', 'world', 'Name a god, or another major NPC'],
    };
    const others = [];
    Object.keys(encGroups).forEach(type => {
      const [id, group, text] = encGroups[type];
      const list = enc(type, id);
      others.push(...list);
      add(id, group, text, list);
    });
    const statuses = S.statuses.map(n => makeEntry('status', n, 0));
    add('status', 'world', 'Name a status effect', statuses);

    // Every name the game knows, so a real answer to the wrong question can be
    // told apart from a name nobody has heard of.
    const world = [].concat(baseClasses, superClasses, enc('Sub Class', 'class'), raceRows.map(race),
      moves.map(x => x.e), gearAll.map(x => x.e), weapons.map(w => w.e), enemies.map(x => x.e), bossMoves, others, statuses,
      enc('Ore', 'item'), enc('Misc', 'item'), enc('Mark', 'item'), enc('Covenant', 'item'), enc('Quest', 'item'));
    const worldByKey = {};
    world.forEach(e => e.keys.forEach(k => { if (!worldByKey[k]) worldByKey[k] = e; }));

    const byId = {};
    prompts.forEach(p => {
      // Most famous first; a rank is what points() scores.
      p.answers.sort((a, b) => b.fame - a.fame);
      p.rank = {};
      p.answers.forEach((e, i) => { p.rank[e.key] = i; });
      byId[p.id] = p;
    });
    return { prompts, byId, world, worldByKey };
  }

  /* ── judging a guess ────────────────────────────────────────────────────────
     status: 'ok'        entry is the answer it was read as
             'vague'     could be more than one answer
             'elsewhere' a real name, but not an answer to this prompt
             'unknown'   nothing by that name
             'empty'                                                          */
  function match(book, prompt, guess) {
    const gw = words(guess), g = gw.join('');
    if (g.length < 2) return { status: 'empty' };

    const exact = prompt.answers.find(e => e.keys.includes(g));
    if (exact) return { status: 'ok', entry: exact };

    // Part of a name, in whole words: "primordial" for a sword. It has to be
    // close to half the name, or "dark" would answer every Dark move.
    const part = g.length >= 4 ? prompt.answers.filter(e =>
      gw.every(w => e.words.includes(w)) && g.length / e.key.length >= 0.45) : [];
    if (part.length === 1) return { status: 'ok', entry: part[0] };

    const real = book.worldByKey[g];
    if (real) return { status: 'elsewhere', entry: real };
    if (part.length > 1) return { status: 'vague' };

    // A misspelling: the nearest name wins, wherever it lives.
    const nearest = list => {
      let best = 99, hits = [];
      list.forEach(e => {
        let d = 99;
        e.keys.forEach(k => { d = Math.min(d, distance(g, k, slack(Math.min(g.length, k.length)))
                                          <= slack(Math.min(g.length, k.length)) ? distance(g, k, 3) : 99); });
        if (d < best) { best = d; hits = [e]; }
        else if (d === best && d < 99 && !hits.some(h => h.key === e.key)) hits.push(e);
      });
      return { best, hits };
    };
    const here = nearest(prompt.answers), all = nearest(book.world);
    if (here.best < 99 && here.best <= all.best) {
      return here.hits.length === 1 ? { status: 'ok', entry: here.hits[0] } : { status: 'vague' };
    }
    if (all.best < 99) return { status: 'elsewhere', entry: all.hits[0] };
    return { status: 'unknown' };
  }

  /* ── scoring ────────────────────────────────────────────────────────────── */

  // 10 for the best-known answer in the pool, 100 for the least known, evenly
  // between: every prompt offers the full range whatever its size.
  function points(prompt, entry) {
    const r = prompt.rank[entry.key];
    if (r == null) return 0;
    return 10 + Math.round(90 * r / (prompt.answers.length - 1));
  }

  const TIERS = [
    { id: 'lost',     min: 90, label: 'Lost lore', emoji: '🟪' },
    { id: 'arcane',   min: 65, label: 'Arcane',    emoji: '🟦' },
    { id: 'uncommon', min: 35, label: 'Uncommon',  emoji: '🟩' },
    { id: 'common',   min: 1,  label: 'Common',    emoji: '🟨' },
    { id: 'miss',     min: 0,  label: 'No answer', emoji: '⬛' },
  ];
  const tier = p => TIERS.find(t => p >= t.min);

  /* ── picking the seven ──────────────────────────────────────────────────── */

  const dayNumber   = ms => Math.floor((ms - LAUNCH) / DAY_MS) + 1;
  const msToNextDay = ms => DAY_MS - ((ms - LAUNCH) % DAY_MS + DAY_MS) % DAY_MS;

  // The whole book is dealt out in hands, like cards: dealing group by group
  // spreads each hand's seven across the groups.
  function deal(book, n) {
    const days  = Math.floor(book.prompts.length / ROUNDS);
    const i     = n - 1;
    const cycle = Math.floor(i / days), slot = ((i % days) + days) % days;
    const rand  = rng(hash('lost-lore-' + cycle));
    const deck  = shuffle(book.prompts, rand).slice(0, days * ROUNDS);
    const order = shuffle(Array.from(new Set(deck.map(p => p.group))).sort(), rand);
    deck.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
    const mine = deck.filter((_, k) => k % days === slot);
    return shuffle(mine, rng(hash('lost-lore-day-' + n)));
  }
  function random(book) {
    const n = 1 + Math.floor(Math.random() * 1e6);
    return deal(book, n);
  }

  const api = { ROUNDS, build, match, points, tier, TIERS, random, dayNumber, msToNextDay };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LoreData = api;
})(typeof window !== 'undefined' ? window : globalThis);
