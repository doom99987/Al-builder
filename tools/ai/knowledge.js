/*
  The knowledge layer — everything the data files do not say.

  gearItems knows that Crystalized Star grants stats. It does not know that its
  stacks only matter if you can survive long enough to build them, that duplicate
  shards are worth nothing in this builder, or that a Vastic proc rolls off your
  highest stat and the SPD outcome is bugged. That is what lives here.

  THIS IS THE FILE TO EDIT.

  Everything here is a declarative table. Adding knowledge should never require
  touching model.js, optimize.js or engine.js:

    VOCAB       a word players use  ->  a concept the engine understands
    ARCHETYPES  a concept          ->  what to optimise and how
    QUIRKS      an item            ->  a hook into the maths
    CORRUPTION  a build shape      ->  which form suits it
    TRAPS       a mistake          ->  a warning attached to the answer

  Unknown items still work without an entry here: the engine scores their base
  stat block. Knowledge makes it smarter, it is never required to make it run.
*/
'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ALB_Knowledge = factory();
}(typeof self !== 'undefined' ? self : this, function () {

  // ── VOCAB ─────────────────────────────────────────────────────────────────
  // Loose words -> concepts. Order does not matter; longest match wins. Add
  // freely, including slang and misspellings — this is the whole reason a
  // request like "gimme smth tanky" resolves to anything at all.
  const VOCAB = {
    goal: {
      damage:  ['dmg', 'damage', 'dps', 'hurt', 'nuke', 'kill', 'offensive', 'attack', 'strong',
                'hard hitting', 'hardhitting', 'hard', 'hit', 'hits', 'hitting'],
      burst:   ['burst', 'one shot', 'oneshot', 'onetap', 'one tap', 'big hit', 'bighit', 'nuke', 'max hit', 'biggest hit'],
      crit:    ['crit', 'critical', 'crits', 'critting', 'overcrit', 'red crit', 'orange crit', 'purple crit'],
      tank:    ['tank', 'tanky', 'tanking', 'bulky', 'survive', 'survival', 'survivability', 'defensive',
                'defence', 'defense', 'hp', 'health', 'block', 'sturdy', 'unkillable', 'wall', 'juggernaut'],
      heal:    ['heal', 'healer', 'healing', 'support', 'sustain', 'restore', 'medic'],
      summon:  ['summon', 'summons', 'summoner', 'summoning', 'minion', 'minions', 'pet', 'pets',
                'skeleton', 'skeletons', 'undead', 'army', 'necro', 'raise dead'],
      status:  ['bleed', 'burn', 'poison', 'dot', 'status', 'ailment', 'debuff', 'stack', 'stacks'],
      speed:   ['speed', 'fast', 'initiative', 'first', 'quick', 'agile'],
      party:   ['party', 'team', 'group', 'raid', 'coop', 'co-op', 'ally', 'allies'],
      balanced:['balanced', 'allround', 'all round', 'all-round', 'general', 'generalist', 'versatile', 'good', 'best', 'meta', 'strong'],
    },
    // "Just give me something." Handled separately from goals: it does not say
    // what to optimise, it says the engine gets to choose.
    random: {
      random: ['random', 'surprise me', 'surprise', 'anything', 'whatever', 'idk',
               'i dont know', 'you pick', 'you choose', 'dealers choice', 'yolo',
               'something cool', 'something fun', 'something weird', 'roll the dice',
               'fun build', 'meme', 'meme build', 'troll build'],
    },
    // Weapon words. A weapon implies a class shortlist, which is how a request
    // naming only a weapon still lands on a sensible class.
    // Keys MUST be the weapon `type` values that actually appear in the game
    // data — Gauntlets, not Fist. A key that matches no real type silently
    // filters the weapon list to nothing and falls back to "any weapon".
    weapon: {
      Sword: ['sword', 'blade', 'broadsword', 'sabre', 'saber'],
      Dagger: ['dagger', 'daggers', 'knife', 'knives'],
      Spear: ['spear', 'lance', 'glaive', 'polearm', 'pike'],
      Staff: ['staff', 'stave', 'staves', 'wand', 'prayerstaff'],
      Gauntlets: ['gauntlet', 'gauntlets', 'fist', 'fists', 'cestus', 'claws', 'unarmed', 'punch'],
      Axe: ['axe', 'axes'],
      Hammer: ['hammer', 'mace', 'tenderizer'],
      Greatsword: ['greatsword', 'claymore', 'zweihander'],
    },
    stat: {
      str: ['str', 'strength', 'physical'], arc: ['arc', 'arcane', 'magic', 'magical', 'int', 'intelligence'],
      end: ['end', 'endurance', 'vitality', 'vit', 'con'], spd: ['spd', 'speed', 'agility', 'agi', 'dex'],
      lck: ['lck', 'luck', 'lucky'],
    },
    modifier: {
      full:   ['full', 'pure', 'all in', 'allin', 'max', 'maxed', 'only'],
      minmax: ['minmax', 'min max', 'min-max', 'minmaxed', 'min maxed', 'min-maxed', 'maxed',
               'optimal', 'optimised', 'optimized', 'best', 'strongest', 'perfect', 'sweaty', 'tryhard'],
      pvp:    ['pvp', 'player vs player', 'duel', 'arena'],
      pve:    ['pve', 'boss', 'bosses', 'raid', 'grinding', 'farm', 'farming'],
      budget: ['cheap', 'budget', 'early', 'starter', 'low level', 'lowlevel', 'f2p', 'new'],
    },
  };

  // ── ALIASES ───────────────────────────────────────────────────────────────
  // Community shorthand. Fuzzy matching handles misspellings ("berzerker",
  // "necromancr", "rouge"); it cannot handle nicknames, because "pally" is not a
  // near-miss for "Paladin (Or)" by any edit distance — it is a different word.
  //
  // Add a line whenever someone types something the engine shrugs at. Keys are
  // matched as whole words after normalisation.
  const ALIASES = {
    // classes
    'necro': 'Necromancer (Ch)', 'zerk': 'Berserker (Ch)', 'berserk': 'Berserker (Ch)',
    // Alias lookup is an EXACT token match, so 'zerk' does not cover 'zerker',
    // and 'zerker' is too far from 'berserker' for the fuzzy path to reach it.
    // The misspellings are here because people type them, not to be charitable.
    'zerker': 'Berserker (Ch)', 'berzerker': 'Berserker (Ch)',
    'bezerker': 'Berserker (Ch)', 'bezerk': 'Berserker (Ch)',
    'pally': 'Paladin (Or)', 'pal': 'Paladin (Or)',
    'sin': 'Assassin (Ch)', 'assa': 'Assassin (Ch)',
    'bd': 'Blade Dancer (N)', 'dancer': 'Blade Dancer (N)',
    'ele': 'Elementalist (Or)', 'elem': 'Elementalist (Or)',
    'ma': 'Martial Artist', 'wraith': 'Darkwraith (Ch)', 'dw': 'Darkwraith (Ch)',
    'lion': 'Lionheart (N)', 'cit': 'Citadel (Or)',
    'mage': 'Wizard', 'wiz': 'Wizard',
    'sader': 'Paladin (Or)',
    // races
    'vast': 'Vastayan (9%)', 'dulla': 'Dullahan (1%)', 'dull': 'Dullahan (1%)',
    'stult': 'Stultus (20%)', 'estel': 'Estella (24%)',
  };

  // ── ARCHETYPES ────────────────────────────────────────────────────────────
  // A concept -> what "good" means. `score` receives the model's derived stats
  // and the build's best offensive move, and returns a single number to maximise.
  //
  // statWeights seeds the stat-allocation search. It is a starting direction,
  // not the answer — the optimiser hill-climbs from there and will happily
  // disagree if the maths says otherwise.
  //
  // kitWords breaks ties between CLASSES. The maths only sees a class through
  // its moves, so for a goal like "tank" — where class barely moves the number —
  // every class scores nearly the same and the winner is arbitrary. These words
  // are matched against the class's kit text to prefer one that actually plays
  // the requested way. Add words freely; they only ever break ties.
  const ARCHETYPES = {
    damage: {
      role: 'DPS',
      label: 'Maximum damage',
      statWeights: { str: 3, arc: 3, lck: 2, spd: 1, end: 0 },
      kitWords: ['damage','deal','strike','attack','pierce','slash','power'],
      // Sustained: a buff on a 9 turn cooldown lasting 3 turns is not a
      // permanent buff, so this is uptime-weighted rather than the opener.
      score: c => c.sustainedHit || c.bestHit,
      blurb: 'Every point that does not raise damage is a wasted point.',
    },
    burst: {
      role: 'DPS',
      label: 'Biggest single hit',
      statWeights: { str: 3, arc: 3, lck: 4, spd: 1, end: 0 },
      kitWords: ['damage','execute','massive','heavy','charge','empowered'],
      // Burst is the opener: spend the setup turns, then hit. That is exactly
      // what a burst build is for, so it is scored on the buffed number.
      score: c => c.bestBurst || c.bestHit,
      blurb: 'Optimised for the largest single number, not sustained output.',
    },
    crit: {
      role: 'DPS',
      label: 'Crit / overcrit',
      statWeights: { lck: 5, str: 2, arc: 2, spd: 1, end: 0 },
      kitWords: ['crit','critical','precise','lethal','assassinate'],
      // Crit tiers are steps, so reward landing ON a threshold rather than near it.
      score: c => (c.sustainedHit || c.bestHit) * (1 + 0.05 * c.critTier),
      blurb: 'Luck feeds Crit Chance 1:1, and each 100% crosses into a higher crit tier.',
    },
    tank: {
      role: 'Tank',
      label: 'Survivability',
      statWeights: { end: 5, str: 2, arc: 0, spd: 1, lck: 0 },
      kitWords: ['block','guard','shield','defen','armou','taunt','protect','fortif','resist','damage reduction'],
      // Effective HP: raw HP scaled by damage reduction (the armour formula,
      // drSurvivalMult) and incoming heals.
      // effectiveHpSustain is that plus what lifesteal returns over a stretch
      // of the fight (SUSTAIN) — the figure All For One and Siphoning move.
      score: c => (c.effectiveHpSustain ?? c.effectiveHp ?? c.hp) * drSurvivalMult(c.blockDr) *
                  (1 + ((c.effectiveIncHeal ?? c.incHeal) - 100) / 400),
      blurb: 'Endurance drives HP, and Strength converts to block damage reduction.',
    },
    heal: {
      role: 'Healer',
      label: 'Healing / support',
      statWeights: { end: 4, arc: 3, str: 1, spd: 2, lck: 0 },
      kitWords: ['heal','restore','mend','cleanse','revive','bless','pray','sanct'],
      // What you actually heal per turn, not just the percentage you heal FOR.
      //
      // This used to be the multiplier alone, which is why a Saint and a Paladin
      // scored alike: the model could see that both had a big outgoing-healing
      // figure and could not see that only one of them owns Holy Grace. Heal
      // rate folds in the move, its stat scaling and its cooldown - so casting
      // it more often is worth something, which is what cooldown reduction is
      // for, and it is also the proc rate on Narthana's Sigil.
      //
      // The health divisor is 250 rather than the 400 the old multiplier-only
      // score used, and it is not a compromise: at 400 the search pushed Luck
      // to 83, overshooting the 60 milestone and wasting 23 points. At 250 the
      // healer keeps 241 HP AND heals more per turn than it did at 178.
      //
      // Falls back to the old multiplier when a build has no healing move at
      // all, so a healer-by-gear still scores above nothing.
      // Total healing over a fight = how much you heal a turn x how many turns
      // you are alive to do it. That is the whole formula, and it is why a
      // healer wants damage reduction: nothing in the game boosts healing much
      // beyond Narthana's Leaf and the Luck milestone, so once those are in,
      // the next best thing for your healing output is not dying.
      //
      // healPerTurn ALREADY has the outgoing multiplier folded in (optimize.js
      // applies it per move), so it must not be applied again here - doing that
      // squared it and bought Arcane at the expense of everything else.
      score: c => {
        const surv = (c.effectiveHpSustain ?? c.effectiveHp ?? c.hp) * drSurvivalMult(c.blockDr);
        // No healing move means no healing. The multiplier multiplies nothing -
        // which is the whole lesson of the Paladin, and of the Necromancer that
        // won this role on a survivability score while healing zero per turn.
        // The tiny term keeps builds that all heal nothing in a sane order and
        // is far too small to outscore anything that actually heals.
        if (!c.healPerTurn) return surv / 1000;
        return c.healPerTurn * surv / 10;
      },
      blurb: 'Endurance grants END/4 to both heal stats, so bulk and healing scale together.',
    },
    summon: {
      role: 'DPS',
      label: 'Summons',
      statWeights: { arc: 5, end: 2, lck: 1, spd: 1, str: 0 },
      kitWords: ['summon','skeleton','minion','spirit','raise','conjure','pet'],
      // Summon HP and summon damage both scale off Arcane, so Arcane is the whole
      // build. Blend in the owner's own hit so it is not defenceless, and let
      // summon-specific passives (Vastayan's Spirit Caller) count for something —
      // otherwise the engine has no reason to prefer the race that doubles your
      // skeletons' health.
      score: c => {
        const p = c.passives || {};
        const summonMult = (1 + (p.summonHpPct || 0) / 100) * (1 + (p.summonDmgPct || 0) / 100);
        return c.stats.arc * 10 * summonMult + c.bestHit * 0.3;
      },
      blurb: 'Summon health and summon damage both scale off Arcane.',
    },
    status: {
      role: 'Support',
      label: 'Status / damage over time',
      statWeights: { arc: 3, str: 2, spd: 2, lck: 2, end: 1 },
      kitWords: ['bleed','burn','poison','hex','curse','wound','infect','plague','stack'],
      // The health term is deliberately gentler than the healer's (hp/800, not
      // hp/400). Without ANY health term this archetype collapsed to pure damage
      // the moment it was blended with anything - a Support build came out on
      // 76 HP, which applies no debuffs to anybody because it is dead. Stacking
      // a status takes TURNS, and turns are something you have to live through.
      score: c => (c.bestHit * 0.7 + c.stats.spd * 2) * (1 + c.hp / 800),
      blurb: 'Status application cares about acting often, and about living long enough to stack it.',
    },
    speed: {
      role: 'Support',
      label: 'Speed / initiative',
      statWeights: { spd: 5, str: 2, arc: 2, lck: 1, end: 1 },
      kitWords: ['speed','swift','haste','dash','initiative','agil','quick','evade'],
      score: c => c.stats.spd * 6 + c.bestHit * 0.4,
      blurb: 'Speed grants initiative at SPD/10 and decides who moves first.',
    },
    party: {
      role: 'Support',
      label: 'Party support',
      statWeights: { end: 4, arc: 2, spd: 2, str: 1, lck: 1 },
      kitWords: ['ally','allies','party','team','rally','aura','shared','support'],
      // Survival is read like the tank's and healer's: effective health through
      // the damage reduction formula. It used to be half of raw HP, which let a
      // Saint on the Support role dump Endurance to 19 and Speed to 154 and build
      // on 96 HP once the 2026-09 patch repriced the Berserker it had been losing
      // to. A support that dies first keeps nobody alive.
      score: c => (c.effectiveHpSustain ?? c.effectiveHp ?? c.hp) * drSurvivalMult(c.blockDr) +
                  (c.effectiveHeal ?? c.outHeal) * 2 + c.stats.spd,
      blurb: 'Built to keep a group alive rather than to top the damage chart.',
    },
    balanced: {
      role: 'Flex',
      label: 'Balanced',
      statWeights: { str: 2, arc: 2, end: 2, spd: 2, lck: 2 },
      kitWords: [],
      // Block damage reduction belongs here. Scoring only damage and HP made the
      // optimiser dump Strength, which quietly cost a player 53 points of block
      // DR and still called the result an upgrade.
      // Half weight: half of what the DR adds to effective health.
      score: c => (c.bestHit * 0.6 + (c.effectiveHpSustain ?? c.effectiveHp ?? c.hp) * 0.8) * (1 + (drSurvivalMult(c.blockDr) - 1) / 2),
      blurb: 'A build that does not fall apart when the fight goes badly.',
    },
  };

  // ── ROLES ─────────────────────────────────────────────────────────────────
  // The four jobs in a party, plus the one that is not a job. A role is a
  // property of the GOAL, not of the class - a Saint told to maximise damage is
  // playing DPS badly, and the build should say so rather than pretend.
  //
  // This exists because the goals are too fine-grained to be useful as a label.
  // Nobody asks for a "status / damage over time" build; they ask who debuffs.
  const ROLES = {
    Tank: {
      label: 'Tank',
      blurb: 'Takes the hits the rest of the party cannot. Scored on effective HP, ' +
             'block damage reduction and incoming healing.',
    },
    Healer: {
      label: 'Healer',
      blurb: 'Keeps everyone standing. Scored on outgoing healing and enough health to ' +
             'keep casting it. Damage is not part of the job.',
    },
    Support: {
      label: 'Support / Debuff',
      blurb: 'Changes the shape of the fight - debuffs, party buffs, acting first. Its ' +
             'contribution is mostly on other people\'s stat sheets.',
    },
    DPS: {
      label: 'DPS',
      blurb: 'Kills things. Every point that does not raise damage is a wasted point, ' +
             'which is why these builds have almost no health.',
    },
    Flex: {
      label: 'Flex',
      blurb: 'Not one of the four. A build that does not fall apart when the fight goes ' +
             'badly, at the cost of being the best at nothing.',
    },
  };

  // Which goals a role is made of. Choosing a role is the normal way in - the
  // ten goals are too fine-grained to put in front of somebody ("status /
  // damage over time" is not how anyone describes a build), and four roles are.
  //
  // Support is the one that needs two: the debuff half and the team half are
  // scored by different archetypes and the job is both.
  // An entry is a goal name, or [goal, weight]. Weight only matters where a
  // role is made of more than one.
  const ROLE_GOALS = {
    Tank:    ['tank'],
    Healer:  ['heal'],
    // Buffing the team and debuffing the enemy are both this job. `party` takes
    // the larger share because `status` is a damage archetype underneath, and an
    // even blend produced a 76 HP "support" that supports nobody because it is
    // dead. Measured across weightings: 1:1 and 2:1 both stayed glass, 3:1 is
    // where it turns into a real support - fast enough to act first, healing,
    // and bulky enough to be there on turn three.
    Support: [['party', 3], ['status', 1]],
    DPS:     ['damage'],
    Flex:    ['balanced'],
  };

  // [goal, weight] pairs for a set of roles, merged so a goal named by two
  // roles counts once at the larger weight.
  function goalWeights(roles) {
    const out = [];
    for (const r of (roles || [])) {
      for (const item of (ROLE_GOALS[r] || [])) {
        const g = Array.isArray(item) ? item[0] : item;
        const wt = Array.isArray(item) ? item[1] : 1;
        if (!ARCHETYPES[g]) continue;
        const found = out.find(x => x[0] === g);
        if (found) found[1] = Math.max(found[1], wt);
        else out.push([g, wt]);
      }
    }
    return out;
  }

  // Roles in the order they should be offered and shown.
  const ROLE_ORDER = ['Tank', 'Healer', 'Support', 'DPS'];

  function goalsForRoles(roles) {
    return goalWeights(roles).map(x => x[0]);
  }

  function roleOf(goal) {
    const a = ARCHETYPES[goal];
    return (a && ROLES[a.role]) ? Object.assign({ key: a.role }, ROLES[a.role]) : null;
  }

  // Items that are unmistakably built for one role but whose value the model
  // CANNOT price, so they can never win on score - only break a tie.
  //
  // Narthana's Sigil is the case that made this necessary. Its damage is written
  // as "X (scales on level)" and never stated, so it measures exactly equal to
  // Stellian Core on a healer - and list order handed the healer the artifact
  // built for people at full HP instead of the one that fires off their healing.
  const ROLE_ITEMS = {
    Healer: {
      "Narthana's Sigil":
        'the healer artifact: every 270 HP you heal, it deals damage and heals the party ' +
        'for the same amount. Outgoing healing IS the proc rate, so the build that heals ' +
        'hardest also fires it most often',
      'Breath of Fungyir':
        'it FULLY heals your entire team. No number, so no score - but nothing else in the ' +
        'lost scroll list is close for somebody whose job is keeping people alive',
      'Bard':
        'Curar Forte heals everyone around you for 7%, and Latir Minor hands out a damage and ' +
        'regen buff. It is the only subclass that does the healer\'s job',
      'Self Cure':
        'strips every status off you for 5% of your max HP. A healer who is silenced or stunned is ' +
        'healing nobody and a cursed one heals at half, and this is the only self-cleanse in the scroll list',
      'Wind Reflect':
        'a shield on yourself or an ally that stops physical attacks outright for 3 turns. It ' +
        'does not fully work on bosses, which is the honest caveat',
    },
    Tank: {
      'Heavenly Prayer':
        '15% damage reduction, 3 Resist, 10% lifesteal and two turns of Death Defy. Only the ' +
        'DR has a number, and the Death Defy is probably worth more than it',
      'Blacksmith':
        'Jury Rigging is a 10 HP shield scaling on END/150 - the only subclass move that ' +
        'protects anybody',
      'Lesser Absorb':
        'pulls 5% of an ally\'s incoming damage onto you. That is a cost on any other build and ' +
        'the entire job on this one',
    },
    Support: {
      "Metrom's Grasp":
        'drops enemy defence by 40% for five turns. Nothing here models enemy defence, so it ' +
        'scores nothing and is still the strongest thing a debuff build can bring',
      'Alchemist':
        'Dangerous Mixture applies three stacks of three different debuffs at once, ' +
        'unblockable and undodgeable',
      'Lights Out':
        '3 Blinded and 1 Stunned on every enemy at once, on a 5 turn cooldown. It can backfire ' +
        'onto you, which is why it scores nothing',
    },
    DPS: {
      'Miner':
        'The Right Angle is 12 base scaling on STR/70 + END/140 and hits everything - the ' +
        'biggest subclass attack in the game',
    },
  };

  // How far a role item is allowed to lose by and still be taken.
  //
  // A tiebreak was not enough. Once the healing archetype started scoring damage
  // reduction, Stellian Core beat Narthana's Sigil by 4.4% on DR alone - a real
  // measured gain - and the healer stopped carrying the artifact that fires off
  // its own healing. The Sigil's damage is written "X (scales on level)" and can
  // never be measured, so it can never win a contest decided purely on numbers.
  //
  // 10% is a deliberate, bounded allowance, the same shape as
  // COVENANT_FIT_WEIGHT: enough to carry an item whose whole value is invisible
  // to the model, far too small to justify a genuinely bad pick. Anything that
  // beats a role item by more than this takes the slot, and the write-up always
  // says which happened.
  const ROLE_ITEM_MARGIN = 0.10;

  function roleItemNote(goal, name) {
    const r = roleOf(goal);
    return (r && (ROLE_ITEMS[r.key] || {})[name]) || null;
  }

  // The fallback when a request says nothing usable. Never leave this empty —
  // it is what makes "make me a build" return something instead of an error.
  const DEFAULT_GOAL = 'balanced';

  // When a request matches several goals, the most SPECIFIC wins. "max damage
  // crit lancer" hits both `damage` and `crit`, and `crit` is the more precise
  // instruction — it says how to get the damage, not just that damage is wanted.
  // `balanced` sits last because words like "best" and "strong" match it and it
  // should never outrank a real request.
  const GOAL_PRIORITY = ['summon', 'crit', 'burst', 'status', 'heal', 'tank',
                         'party', 'speed', 'damage', 'balanced'];

  // ── CLASS ROLE ────────────────────────────────────────────────────────────
  // What a class is FOR. Naming a class names a role: "saint build" is a request
  // for a healer, not for a compromise that happens to be wearing Saint's kit.
  //
  // Consulted ONLY when a request names a class and states no goal. Any goal
  // word wins outright - "dmg saint" is a damage build, and nothing here
  // overrules it. A stat focus does not: "full arcane saint" is still a healer,
  // and the arcane still lands, because a stat focus also weights the allocation
  // directly (optimize.js) and Saint's heals scale on STR/100 + ARC/100 anyway.
  //
  // DECLARED, not read out of the move text, because reading the text gets it
  // wrong. Counting kit words puts Citadel on `damage` - its own moves say "75%
  // of their damage is redirected to you", the single most defensive sentence in
  // the game, and the word that gets counted is "damage". Every entry names the
  // moves it rests on, so the claim is checkable against the game data.
  //
  // THE BAR FOR AN ENTRY: the archetype it points at must still score staying
  // alive. `heal` multiplies by (1 + hp/400) and `tank` is built on effective HP,
  // so committing a Saint or a Citadel to its role costs it nothing it wanted.
  // `damage`, `burst`, `crit`, `speed`, `summon` and `status` have NO health term
  // in their score at all, and it is not theoretical - routing "necromancer
  // build" to `summon` produced a 66 HP Necromancer, and "hexer build" an 82 HP
  // Hexer. Someone who asks for a summoner by name can have that; someone who
  // typed a class name and nothing else should not be handed it silently.
  //
  // So this table is short on purpose. `balanced` is a poor default for a class
  // built to heal or to hold a line - it put a Citadel on 98 HP - and a perfectly
  // reasonable one for a class built to attack.
  const CLASS_ROLE = {
    'Saint (Or)': { goal: 'heal', why:
      'it is the only class in the game whose moves carry a healing number - Cleansing Prayer ' +
      'and Holy Grace - Holy Emissary raises all your healing by 35%, and Graceful Returns pays ' +
      'you a defence and regen buff for healing an ally' },

    'Citadel (Or)': { goal: 'tank', why:
      'all three of its moves are defensive: Crucible opens with a vitality-scaled damage ' +
      'reduction buff, Blinding Vow hands an ally 10% DR, and Sanctified Protection redirects ' +
      '75% of the whole party\'s damage onto you' },

    'Lionheart (N)': { goal: 'tank', why:
      'Torrefy absorbs damage aimed at your allies while you guard, Vulcanised Vigor converts ' +
      'damage you have taken into stacking DR and attack power, and Benumb stops HP loss ' +
      'outright for two turns' },

    'Paladin (Or)': { goal: 'tank', why:
      'Enduring Fighter is a permanent 15% damage resistance, Shield Training and Protector let ' +
      'you take hits meant for your team, and Holy Crash pulls the room onto you' },

    // Base class. Only reachable below level 15, since classesForLevel drops the
    // bases above that - but "level 10 sentry build" is a real request.
    'Sentry': { goal: 'tank', why:
      'Hunker Down pays you 15% defence for guarding, and Lookout exists to put you in front of ' +
      'a target of your choice' },
  };

  // Deliberately NOT here, and why, so nobody adds them by pattern-matching:
  //
  //   Necromancer (Ch) unmistakably a summoner - Call Skeleton, Raise Dead,
  //   Hexer (N)        Darklight Drain - and Hexer has exactly one attack in its
  //                    whole kit. Both fail the survivability bar above and
  //                    nothing else. If `summon` and `status` ever score health,
  //                    these two are the first entries to add.
  //   Darkwraith (Ch)  a summoner whose Darkcores come from CRITS. The summon
  //                    archetype weights Arcane at 5 and Luck at 1, so committing
  //                    it would have the build dump the exact stat that feeds
  //                    its summons.
  //   Lancer (N)       Rooted Fighter blocks, Poised Slayer heals and stacks
  //                    damage off dodges, Rallying Shout buffs the team, and
  //                    Empowered Pierce and Discharge pay off on crits (bonus
  //                    damage, a stun). Genuinely a bruiser; no single
  //                    archetype is more right than `balanced`.
  //   Impaler (Ch)     bleeds constantly, but Bloody Berserker is a straight
  //                    +1% damage per 1% HP missing. It is a damage class that
  //                    happens to bleed, and `damage` zeroes Endurance on a class
  //                    whose own moves cost it HP.
  function classRole(klass) {
    return (klass && CLASS_ROLE[klass]) || null;
  }

  // ── STAT MILESTONES ───────────────────────────────────────────────────────
  // Every stat crosses three thresholds - 25 / 60 / 110 - and each one grants a
  // real effect. The SITE applies only a few (Luck 25, STR / ARC 110). Neither did
  // this engine, and the consequences were not small:
  //
  //   LCK 60 is +35% OUTGOING HEALING, and the healing archetype weighted Luck
  //   at zero. Every healer the AI has ever produced walked past a third of its
  //   own healing because base stats were the only thing being counted.
  //
  //   STR 110 is +20% damage on Physical moves and ARC 110 +20% on magic moves
  //   (they were cooldown cuts until the patch rework).
  //
  // `text` is the site's wording and is asserted against `statMilestones` in
  // the tests - if a game update rewords one of these, that fails loudly rather
  // than the engine quietly pricing something that no longer exists.
  //
  // ── Physical or magic ─────────────────────────────────────────────────────
  // STR 110 gives PHYSICAL moves +20% damage and ARC 110 gives MAGIC moves -
  // every other type - +20% (owner, 2026-09-17; before the 2026-09-16 patch
  // they cut cooldowns, split the same way). The patch notes said "melee" and
  // "ranged"; the owner's reading from play is by type. The type is the
  // EFFECTIVE one (optimize.js typeOf), so a move Wicked Crown makes Dark or
  // Boreas makes Ice takes the ARC perk. Same rule as builder.js
  // getMilestoneDmgStat.
  function milestoneDmgStat(moveType) {
    return /^physical$/i.test(String(moveType || '').trim()) ? 'str' : 'arc';
  }
  // A summon's attack is not yours: every summon slot ('Skeleton', 'Darkbeast',
  // Heaven's Authority's 'Sheea (...)' rows). The same rule as builder.js
  // isSummonAttack - move-renderer.js isSummonMove, minus Arbiter's 'Base Move'
  // slot, whose Strike and Daze are the player's own. The STR / ARC 110 perk
  // and optimize.js typeOf's element conversions both ask this one helper.
  // Summon attacks get neither.
  function isSummonSlot(mv) {
    const s = String((mv && mv.slot) || '');
    if (!s) return false;
    if (/^(active|passive)$/i.test(s) || /^\d+$/.test(s)) return false;
    if (/^base move$/i.test(s.trim())) return false;
    return !/^\d+(st|nd|rd|th)\s+learn$/i.test(s) && !/^class\s+active$/i.test(s)
        && !/^tier\s+\d+$/i.test(s) && !/^level\s+\d+$/i.test(s);
  }
  const MILESTONE_DMG_TYPE = {
    str: { label: 'Physical moves' },
    arc: { label: 'magic (non-Physical) moves' },
  };

  // Index is the TIER: 0 -> 25 points, 1 -> 60, 2 -> 110.
  const MILESTONES = {
    lck: [
      { kind: 'note',       text: 'Crit Damage increased by 10%.',
        note: 'counted in critDmg itself: +0.1 on the multiplier at 25 Luck, applied by the site\'s own formula and mirrored in model.js' },
      { kind: 'outHealPct', value: 35, text: 'Gain 35% Outgoing healing.' },
      { kind: 'note',       text: 'Gain gold after battles end.',
        note: 'gold, which no build score can see' },
    ],
    end: [
      { kind: 'note',       text: 'Take 20% less damage from status effects.',
        note: 'not counted: nothing here models incoming status damage' },
      { kind: 'incHealPct', value: 35, text: 'Gain 35% Incoming healing.' },
      { kind: 'note',       text: 'Passive regen increased by 2.',
        note: 'not counted: regen is per-turn healing and this model has no turn loop for it' },
    ],
    str: [
      { kind: 'note', text: 'Strike\'s base damage becomes 6.5.',
        note: 'not counted: Strike is the unarmed basic, and no optimised build uses it' },
      { kind: 'note', text: 'Take 10% less damage when blocking.',
        note: 'not counted separately - block damage reduction already comes from Strength' },
      { kind: 'typeDmgPct', value: 20, source: 'owner', text: 'Physical damage increased by 20%.' },
    ],
    arc: [
      { kind: 'note', text: 'Use one extra potion.', note: 'potions are not modelled' },
      { kind: 'note', text: '15% chance to gain an extra energy at the start of your turn.',
        note: 'not counted: a chance at energy, and energy is a cap here rather than a flow' },
      { kind: 'typeDmgPct', value: 20, source: 'owner', text: 'Magic damage (every non-Physical type) increased by 20%.' },
    ],
    spd: [
      { kind: 'note', text: 'Enemies are less likely to dodge your attacks.', note: 'no number given' },
      { kind: 'note', text: 'The dodge bar gets bigger.', note: 'no number given' },
      { kind: 'dodgePct', value: 15, text: '15% chance to auto-dodge attacks.' },
    ],
  };

  // Which milestones a set of finished stats has actually reached.
  function milestonesFor(stats, tiers) {
    const steps = tiers || [25, 60, 110];
    const out = { outHealPct: 0, incHealPct: 0, dodgePct: 0, cdCut: [], typeDmg: [], reached: [], missed: [] };
    for (const [stat, list] of Object.entries(MILESTONES)) {
      const have = Math.max(0, (stats || {})[stat] || 0);
      list.forEach((def, i) => {
        const need = steps[i];
        if (need === undefined || !def) return;
        const row = { stat, need, tier: i + 1, text: def.text, kind: def.kind, note: def.note };
        if (have < need) { out.missed.push(row); return; }
        out.reached.push(row);
        if (def.kind === 'outHealPct') out.outHealPct += def.value;
        else if (def.kind === 'incHealPct') out.incHealPct += def.value;
        else if (def.kind === 'dodgePct') out.dodgePct += def.value;
        else if (def.kind === 'cdCut') {
          // No milestone cuts a cooldown since the STR / ARC 110 rework; the
          // branch stays for the shape (optimize.js cdFor reads cdCut).
          out.cdCut.push({ elements: def.elements || null, label: null, source: null,
                           value: def.value, stat, text: def.text });
        }
        else if (def.kind === 'typeDmgPct') {
          out.typeDmg.push({
            stat, value: def.value, text: def.text, source: def.source,
            label: (MILESTONE_DMG_TYPE[stat] || {}).label || stat,
            // test(move, type): does this perk pay on that move. Pass the
            // move's effective type (optimize.js typeOf); the written one is
            // the fallback.
            test: (mv, type) => !!mv && !isSummonSlot(mv) &&
                                milestoneDmgStat(type != null ? type : mv.moveType) === stat,
          });
        }
      });
    }
    return out;
  }

  // ── STAT DECAY ────────────────────────────────────────────────────────────
  // Not in the site's maths, which is linear all the way up. From the owner:
  // a stat falls off past about 100 - go to 110 for the milestone perk when
  // the build actually uses it, otherwise stop at or under the knee and "go
  // perfect" on the breakpoints (25 / 60 / 110). So 101-109 is the dead zone:
  // past the fall-off and short of the perk. The scorer docks a build a little
  // for every stat sitting there (optimize.js evaluate), and the allocator
  // snaps totals out of it (snapToBreakpoints). The penalty is the owner's
  // rule expressed as a number, not a measurement of the fall-off itself.
  //
  // `pastRate` is how much a point PAST 110 is worth against a point under the
  // knee, when the finished line is being settled (optimize.js goPerfect). The
  // owner does not know the real fall-off; half is the assumption that made
  // "60 End, 110 Arc, rest Str" beat "110 Arc, 142 End" for a Saint, the
  // community's line from before the STR / ARC 110 rework. ARC 110 no longer
  // cuts a cooldown (it is +20% magic damage now, and the owner says a Saint
  // does not need it); the rate stays until a post-patch Saint line says
  // otherwise. It is used only there - the search
  // itself stays on the site's linear maths.
  const STAT_DECAY = { knee: 100, next: 110, deadZonePenalty: 0.04, pastRate: 0.5, assumed: true,
    note: 'stats fall off past ~100 - sit on a breakpoint (25 / 60 / 110) or stay at or under it' };

  // ── STAT LINE RULES ───────────────────────────────────────────────────────
  // Per-class ceilings the community plays by and the score cannot see. From
  // the owner (2026-09-11): a Saint only needs the 60 Endurance milestone -
  // past it the points do more as Strength, since the heals scale on both -
  // unless it runs Astra, where Utor's heal needs about 102 total Endurance to
  // pop Narthana's Sigil (he quotes 102 invested on Daminos). A capped stat
  // sits exactly on its ceiling, or on a breakpoint below it, and is never the
  // rest stat; where the freed points go is still the scorer's call.
  const STAT_LINE_RULES = [
    { klass: 'Saint (Or)', stat: 'end', cap: 60, source: 'owner',
      why: 'a Saint only needs the 60 Endurance milestone - past it the points do more as Strength',
      unless: [{ cap: 102, source: 'owner',
                 when: b => b.mark === 'Astra' && !!b.artifact && b.artifact.name === "Narthana's Sigil",
                 why: "with Astra, Utor's heal needs about 102 total Endurance to pop Narthana's Sigil" }] },
  ];
  // The ceilings that apply to THIS build: { stat: { cap, why, source } }.
  function statCeilings(build) {
    const out = {};
    for (const r of STAT_LINE_RULES) {
      if (r.klass && r.klass !== build.klass) continue;
      let cap = r.cap, why = r.why, source = r.source;
      for (const u of (r.unless || [])) {
        let live = false;
        try { live = !!u.when(build); } catch (e) { live = false; }
        if (live) { cap = u.cap; why = u.why; source = u.source || source; break; }
      }
      out[r.stat] = { cap, why, source };
    }
    return out;
  }

  // ── PERMUTH ───────────────────────────────────────────────────────────────
  // Venia's Permuth (builder.js markMoves): 5% of your HP for a random 40%
  // stat buff, 3 turns, 10-turn cooldown, 2 energy, weighted so it lands on
  // your highest invested stat about half the time. The site's stat row shows
  // it as a permanent x1.4; the search scores it as nothing (optimize.js
  // evaluate) and the write-up prices it from these numbers.
  const PERMUTH = { duration: 3, cd: 10, cost: 2, chance: 0.5, mult: 1.4 };

  // ── ENERGY ────────────────────────────────────────────────────────────────
  // The base energy cap is NOT recorded anywhere in the site's data, so it is an
  // assumption. If it is wrong, correct it here — it is the single number every
  // energy calculation hangs off.
  //
  // It matters because several kits scale directly with how much energy you can
  // hold. Berserker's Carnage consumes your whole pool for +20% damage per
  // energy past the first, so a bigger cap is a straight damage increase; the
  // Overflow trait raising the cap by 1-2 is worth far more to that build than
  // its "+1 max energy" wording suggests.
  const ENERGY = {
    // Was 5, on the note below that it was a guess. It is 6, and the site's own
    // data proves it: Energy Manipulator reads "+3.75% dmg per energy you
    // currently have (up to 22.5% at 6 energy)", and 22.5 / 3.75 = 6. The
    // damage calculator independently pins its stepper to the same number.
    base: 6,
    // Owner-stated: 1 energy a turn, flat, before anything else. The energy GAIN
    // stat (the site's nrgChance - Arcane's identity plus Conduit) is a PERCENT
    // CHANCE of another one, and is counted as its average: a 40% chance is 0.4
    // energy a turn over a fight. That average is the only shape a chance can
    // take inside a turn count, and it is what lets a rotation be costed at all.
    regenPerTurn: 1,
    // Assumed: you walk into the fight with a full pool.
    startAtCap: true,
    // Moves whose damage scales with energy spent. `perEnergy` is the fraction
    // gained per energy consumed past `freeEnergy`.
    scalingMoves: {
      'Carnage': { perEnergy: 0.20, freeEnergy: 1,
                   note: 'consumes the whole pool for +20% per energy past the first' },
    },
  };

  // A move's energy scaling, read from the move's OWN data first. The site
  // prices every move that carries `energyScaling: { perEnergy, past }` (a
  // percent per energy past `past`; builder.js getEnergyBonusPct), and
  // Lightning Crash carries it as well as Carnage - a hand-kept list alone left
  // its +12.5% an energy past the third out of the engine's sum. Returned in the
  // table's shape (a fraction per energy past `freeEnergy`); the table's note is
  // kept where its numbers agree with the data, and a move the data does not
  // mark falls back to the table.
  function energyScalingOf(mv) {
    if (!mv) return null;
    const t = (ENERGY.scalingMoves || {})[mv.name] || null;
    const es = mv.energyScaling;
    if (!(es && +es.perEnergy > 0)) return t;
    const perEnergy = +es.perEnergy / 100, freeEnergy = Math.max(0, +es.past || 0);
    const agrees = t && Math.abs(t.perEnergy - perEnergy) < 1e-9 && t.freeEnergy === freeEnergy;
    return { perEnergy, freeEnergy,
             note: agrees && t.note ? t.note
                 : 'consumes the whole pool for +' + (+es.perEnergy) + '% per energy past ' + freeEnergy };
  }

  // ── SELF-STUN ─────────────────────────────────────────────────────────────
  // Some moves buy their damage with your own turns. Boreas's Inner Frost reads
  // "Heavy stun yourself for one turn. At the end, deal AoE dmg" (two turns
  // before the 2026-09 patch) - you lose the turn AND take hits through it, and
  // nothing in the move data marks that as a cost. At two turns, a 21-base race
  // move on a 12 turn cooldown outscored every real nuke in the game the moment
  // race actives entered the scored kit.
  //
  // Priced as damage per turn occupied: a hit that costs N turns is divided by
  // (1 + N), so a two-turn self-stun is worth a third of the same hit landed now.
  // The turns are the honest part; whether being stunned also gets you killed is
  // not modelled and makes the real cost worse, never better.
  const SELF_STUN = { 'Inner Frost': 1 };
  const SELF_STUN_TEXT = /stun yourself|heavy stun yourself|receive \d+ stacks? of heavy stun/i;
  const SELF_STUN_ASSUMED = 2;
  function selfStunTurns(mv) {
    if (!mv) return 0;
    const named = SELF_STUN[mv.name];
    if (named != null) return named;
    // An unlisted move whose own text says it stuns you is caught here rather
    // than scored as free. The turn count is assumed, and the entry above is
    // where a real one belongs.
    return SELF_STUN_TEXT.test(String(mv.quote || '') + ' ' + String(mv.effect || ''))
      ? SELF_STUN_ASSUMED : 0;
  }

  // ── PLAY NOTES ────────────────────────────────────────────────────────────
  // One line of play advice per move, shown only when the build has the move.
  // Things no table states: how a move is used, not what it does.
  const PLAY_NOTES = {
    'Bone Throw': 'use it while Handaconda is in counter mode (it turns white)',
  };

  // ── SUSTAIN ───────────────────────────────────────────────────────────────
  // Lifesteal is health back per attack, not a heal: the game text for
  // Parasitic Leech draws exactly that line ("a proper heal, not lifesteal").
  // So it cannot go through the outgoing-healing figure, and it is not HP. It
  // is scored as the health it returns over a stretch of the fight, on the
  // survival figure the tank and healer archetypes read (optimize.js
  // effectiveHpSustain). Both numbers are ASSUMPTIONS and the write-up says so:
  // how many turns the stretch is, and what share of your turns are attacks
  // rather than heals, guards or setups.
  const SUSTAIN = { horizon: 6, attackShare: 0.5, assumed: true };

  // Damage reduction sources add up here - block DR, gear, a capstone, a race
  // passive, a setup - as points, and the game turns the total into damage
  // taken with an armour formula (owner, 2026-09-17):
  //   DR >= 0: damage x 100 / (100 + DR)       (never reaches zero)
  //   DR <  0: damage x (2 - 100 / (100 - DR))  (between 1x and 2x)
  // Same function as js/builder.js drDamageTakenMult. Read as survival, a
  // positive total is worth exactly (100 + DR) / 100 more effective health, so
  // no cap is needed any more: under the old linear reading a Citadel in Aspect
  // of Maladaptation read 106% and was capped at 80; under this formula 106 DR
  // simply takes 49% of every hit.
  function drDamageTakenMult(dr) {
    const v = +dr || 0;
    return v >= 0 ? 100 / (100 + v) : 2 - 100 / (100 - v);
  }
  // How much longer a DR total keeps you alive: effective HP / HP.
  function drSurvivalMult(dr) { return 1 / drDamageTakenMult(dr); }

  // ── TRAITS ────────────────────────────────────────────────────────────────
  // The site applies FOUR of these itself (builder.js TRAIT_APPLIES_TO):
  // Conduit to NRG chance, Fortunate to crit chance, Preemptive to Initiative
  // and Vital to max HP. Those are computed inside model.js derived() and the
  // page agrees with them.
  //
  // Everything else here is still an OVERLAY the engine computes on top of the
  // site's maths, because the site has no readout for it - Riposte needs a
  // block, Cleave needs a wounded target, Overflow raises a max energy the page
  // does not track. Numbers derived from those will not match what
  // arcanelineagebuilder.com shows, and the explanation says so.
  //
  // Devastating is deliberately split: the SITE does not apply it (it was
  // reported doing nothing in game, so it is not wired to the crit-damage
  // readout), and the ENGINE still scores it - added to the crit multiplier
  // (§12), never multiplying it - because that report was never confirmed.
  // So the engine's crit damage reads higher than the site's with it worn
  // (explain.js says so). See its entry below.
  //
  //   kind        what it feeds
  //   ---------------------------------------------------------------
  //   critChance  flat crit chance
  //   critDmgPct  percentage added to the crit multiplier
  //   hpPct       percentage max health
  //   energyCap   flat maximum energy
  //   initiative  flat initiative
  //   dmgPct      percentage damage, `when` says under what condition
  //   dr          flat damage reduction
  //
  // `modelled: false` means the effect is real but not scoreable here — it is
  // still listed so the build can mention it rather than pretend it is nothing.
  const TRAITS = {
    // Applied by the site itself, so these are in derived() and NOT added again
    // as an overlay. Kept here so the write-up can still name them.
    fortunate:   { kind: 'critChance', modelled: true, onSite: true },
    vital:       { kind: 'hpPct',      modelled: true, onSite: true },
    preemptive:  { kind: 'initiative', modelled: true, onSite: true },
    conduit:     { kind: 'nrgChance',  modelled: true, onSite: true,
                   note: 'shown on the page as NRG chance; no archetype scores energy chance yet' },

    // LEFT AS IT WAS, deliberately. It was reported as doing nothing in game,
    // and the site does not wire it to the crit-damage readout for that reason
    // - but the report was withdrawn before it was confirmed, so the engine
    // keeps scoring it rather than silently devaluing every crit build on an
    // unresolved question. Settle the in-game behaviour before changing this.
    devastating: { kind: 'critDmgPct', modelled: true },
    overflow:    { kind: 'energyCap',  modelled: true },
    heavyHand:   { kind: 'dmgPct',     modelled: true,  when: 'cost>=2',
                   note: 'only on skills costing 2 or more energy' },
    stalwart:    { kind: 'dr',         modelled: true,  when: 'above half health' },
    sunder:      { kind: 'dr',         modelled: true,  when: 'applies to the target' },

    // Real, but conditional on combat state the engine cannot know. Counted at a
    // discount so they are preferred over nothing, never over a flat bonus.
    cleave:      { kind: 'dmgPct', modelled: 'conditional', uptime: 0.4, when: 'target below half health' },
    opportunist: { kind: 'dmgPct', modelled: 'conditional', uptime: 0.5, when: 'target acts after you' },
    momentum:    { kind: 'dmgPct', modelled: 'conditional', uptime: 0.6, when: 'consecutive attacking turns, caps at three' },
    fleet:       { kind: 'dmgPct', modelled: 'conditional', uptime: 0.2, when: 'opening turn only' },
    fleeting:    { kind: 'dmgPct', modelled: 'conditional', uptime: 0.3, when: 'after a successful dodge' },
    unyielding:  { kind: 'dr',     modelled: 'conditional', uptime: 0.2, when: 'first hit of the fight only' },

    // Not scoreable: they depend on blocking, dodging, kills or loot.
    riposte:      { modelled: false, note: 'requires a successful block' },
    convalescent: { modelled: false, note: 'requires taking no damage that turn' },
    lifebound:    { modelled: false, note: 'recovers a share of damage taken' },
    channeling:   { modelled: false, note: 'requires a successful block' },
    attuned:      { modelled: false, note: 'chance-based energy refund' },
    resonant:     { modelled: false, note: 'first skill each fight costs one less' },
    windfall:     { modelled: false, note: 'requires a kill' },
    evasive:      { modelled: false, note: 'widens the dodge window' },
    uncanny:      { modelled: false, note: 'chance to ignore a hit, once per fight' },
    scavenger:    { modelled: false, note: 'gold and drop rate, not combat' },
  };

  // ── PASSIVES ──────────────────────────────────────────────────────────────
  // Race and class passives are written as prose in the game data, so they
  // cannot be parsed into numbers reliably. They are transcribed here by hand.
  //
  // This table is INCOMPLETE BY DESIGN and always will be. What matters is that
  // the engine knows which passives exist (it reads the names straight from the
  // data) and reports the ones it cannot score, so every build says what was
  // left out. That list is the to-do list for this table.
  //
  //   kind         effect
  //   ------------------------------------------------------
  //   dmgPct       percentage damage, `when` narrows it by move type
  //   statPct      percentage to one stat, `stat` says which
  //   critChance   flat crit chance
  //   summonHpPct  summon max health
  //   summonDmgPct summon damage
  //   points       extra stat points
  //
  // `uptime` discounts anything conditional, exactly as TRAITS does.
  const PASSIVES = {
    // Monk: 20% more damage against a Burning enemy. Stated nowhere in the game
    // data (owner, 2026-09-13, from play), so there is no passive to match by
    // name - `innate` lists it on the class directly. Priced only when the kit
    // or gear puts Burn on the enemy, at an assumed half uptime.
    'Monk (Or)': [
      { name: 'Burning Target', innate: true, source: 'owner', kind: 'dmgPct', value: 20, uptime: 0.5,
        needsStatus: /burn/i,
        note: '+20% damage against a Burning enemy - stated nowhere in game, confirmed from play ' +
              '[uptime assumed 0.5]' },
    ],
    'Nisse (20%)': [
      { name: 'Magically Charged', kind: 'dmgPct', value: 15, when: /magic|fire/i,
        note: 'Fire and Magic damage only' },
    ],
    'Vastayan (9%)': [
      { name: 'Spirit Caller', kind: 'summonHpPct', value: 20, skeleton: 50,
        note: 'summons +20% HP, Skeletons +50%' },
      // Demoted from a priced +10%. Affinity Boost has NO text in the game data
      // at all - only the name - so that 10% was priced from nothing, which is
      // the one thing this file is not allowed to do. Restore it the moment
      // somebody can point at a number.
      { name: 'Affinity Boost', kind: 'note',
        note: 'boosts damage of some affinity - the game data gives the name and nothing else, ' +
              'no elements and no figure, so it is NOT counted. It was previously priced at +10% ' +
              'to Magic, Hex and Dark on no stated authority.' },
    ],
    'Drauga (6%)': [
      // Owner (2026-09-14): +15% damage and +15% Speed per kill for the rest of the
      // fight, stacking with each kill. A boss fight has no kills to stack, so it
      // is counted as one kill for half the fight; the Speed is not priced.
      { name: 'Enhanced Bloodlust', kind: 'dmgPct', value: 15, uptime: 0.5, source: 'owner',
        note: '+15% damage and Speed per kill for the rest of the fight, stacking - counted as one kill ' +
              'for half the fight [assumed]; the Speed is not priced' },
      { name: 'Vampiric Crits', kind: 'note', note: 'heals 15% of crit damage' },
    ],
    'Estella (24%)': [
      // Lifted to the stance uptime only when the CLASS is also built to fight
      // hurt. On anything else it stays at the cautious 0.35.
      { name: 'Hyper Rage', kind: 'dmgPct', value: 25, uptime: 0.35, hpGate: 'low',
        note: 'below 50% health only' },
    ],
    'Dullahan (1%)': [
      { name: 'Bonus Stat Points', kind: 'points', value: 4,
        note: '+4 stat points every 10 levels, 20 at max level (owner, 2026-10-06) - ' +
              'already in the point budget.' },
    ],

    // Sheea's innate passive has NO effect text in the game data - only the
    // name - so the engine could see "Reduced Cooldowns" and knew nothing about
    // it. Its number is REPORTED BY THE SITE OWNER, not read out of the data,
    // and it is marked as such wherever it shows up. Daminos used to be the
    // same case; its passive text now states the figure.
    'Sheea (Ob)': [
      { name: 'Reduced Cooldowns', kind: 'cdCut', value: 1, source: 'owner',
        note: 'every cooldown is 1 turn shorter - the only cooldown cut left now that the STR and ' +
              'ARC 110 milestones are damage buffs. On anything whose job is repeating a move - a healer above all - ' +
              'that is worth more than a stat block.' },
    ],
    'Daminos (3%)': [
      { name: 'Outgoing Healing', kind: 'outHealPct', value: 15, uptime: 1,
        note: '+15% outgoing healing, stated in the passive text (data-race-moves.js). It was a ' +
              'note with no figure until the data caught up. Restructure (5 + 5% max HP regen for ' +
              '3 turns) and Mulligan Realm (~21% outgoing healing to the whole party, plus a ' +
              'chance to survive a fatal blow) are real and still uncounted.' },
    ],

    // The bone race. Everything here is from the passive text; the uptimes and
    // Frail Body's DR figure are assumptions and say so.
    'Calvariae (3%)': [
      { name: 'Broken Bones', kind: 'selfHealFlat', value: 4, uptime: 0.6, assumed: true,
        note: '4 HP on your next turn for every hit of 5%+ max HP, up to 3 a turn - priced at ONE ' +
              'such hit a turn, scaled by incoming healing, counted on 60% of turns. Three a turn ' +
              'is a rare fight, and pricing it that way put this race ahead of Sheea on a healer' },
      { name: 'Frail Body', kind: 'dr', value: 10, uptime: 1, assumed: true,
        note: 'any hit of 15%+ max HP is halved and the other half lands next turn as true damage. No ' +
              'net reduction over two turns; priced as 10% DR for the turn it buys you to heal - an ' +
              'assumption, not a measurement' },
      { name: 'Frugality', kind: 'incHealPct', value: 20, uptime: 0.6,
        note: '+20% incoming healing until the end of your next turn whenever Broken Bones fires' },
    ],
    // The tree race. Vine Guard is the whole race: attack every turn and keep it.
    'Arborivia (3%)': [
      { name: 'Vine Guard', kind: 'dr', value: 12.5, uptime: 0.6,
        note: '2.5% DR and 0.75 flat regen per landed attack, stacking to 5 - 12.5% DR at full ' +
              'stacks, kept up by attacking every turn; the regen is not modelled' },
      // Casting at max HP: +10 crit, +10% DR and +20 SPD until your next turn.
      // The crit is the priced half; the DR and the Speed are not. `fullHp` means
      // it is up on an opening turn by definition, so the burst number counts all
      // of it while the sustained figure keeps the uptime.
      { name: 'Overgrowth', kind: 'critChance', value: 10, uptime: 0.4, fullHp: true,
        note: '+10% crit chance and DR and +20 Speed until your next turn when you cast at full HP' },
    ],

    // The low-HP classes. Every one of these was in the "not counted" list until
    // now, which meant the engine could see that Stellian Core wanted high HP
    // and had no idea anything wanted the opposite. `hpGate: 'low'` marks a
    // passive that only pays while the build is fighting hurt.
    //
    // Impaler's and Brawler's numbers below are the ones the game text states,
    // read at the 50% HP the stance assumes. None of them is a guess about the
    // mechanic; the guess is that the build actually gets to 50% and stays there.
    'Berserker (Ch)': [
      // Reworked 2026-09-16 (patch): no longer HP-gated. A status from attacking or
      // being attacked, +5% per stack, lost every turn unless you are in Rage, where
      // each stack is +10%. Counted as a build that fights in Rage on 5 stacks
      // [assumed]; Rage's extra aggro and lower Defense are not priced.
      { name: 'Bloodlust', kind: 'dmgPct', value: 50, uptime: 0.5, source: 'patch',
        note: '+5% damage per Bloodlust stack, +10% per stack in Rage (Rage Empower). Stacks come from ' +
              'attacking or being attacked and are lost every turn outside Rage. Counted as 5 stacks in ' +
              'Rage [assumed], at half, because it RAMPS - you have none of it on turn one. ' +
              'Its heal below half health, the turn spent casting Rage Empower, and the extra aggro and ' +
              'lower Defense of Rage are NOT counted.' },
    ],
    'Impaler (Ch)': [
      { name: 'Bloody Berserker', kind: 'dmgPct', value: 50, uptime: 1, hpGate: 'low',
        note: '+1% damage per 1% of HP missing. At the 50% HP this stance assumes that is ' +
              'exactly +50%, which is arithmetic rather than an estimate. At 25% HP it is +75%.' },
      { name: 'Deranged Fighter', kind: 'note',
        note: '+1% incoming healing per unique status effect on you. Not counted: it depends ' +
              'entirely on what the enemy is doing to you.' },
    ],
    'Brawler (N)': [
      { name: 'Bruiser', kind: 'dr', value: 10, uptime: 1, hpGate: 'low',
        note: '10% damage reduction under 50% max HP. The +30% Speed it also grants is NOT ' +
              'counted - it is a percentage of Speed, and nothing here converts that to a score.' },
    ],
    'Darkwraith (Ch)': [
      { name: 'Spirit Wraith', kind: 'note',
        note: 'Under 50% HP your summons gain 6% lifesteal, paid to YOU rather than to them. ' +
              'Not counted: it is sustain rather than damage, and it depends on how much your ' +
              'summons are actually landing.' },
    ],

    // Priced, but NOT into the reported figure. Holy Emissary is a flat +35% to
    // outgoing and incoming healing; `outHeal` is a number the SITE shows and
    // the site does not apply class passives to it, so raising it here would
    // print a figure arcanelineagebuilder.com disagrees with.
    //
    // So it feeds a separate `effectiveHeal` that the healing archetypes score
    // on - exactly how `effectiveHp` already works for dodge. It was originally
    // left unpriced on the grounds that a flat multiplier cannot change a
    // decision. That was wrong: it cannot reorder one class's gear, but it
    // absolutely reorders CLASSES, and without it a Paladin stacking Endurance
    // measured as a better healer than a Saint.
    'Saint (Or)': [
      { name: 'Holy Emissary', kind: 'outHealPct', value: 35,
        note: '+35% outgoing AND incoming healing. Counted in the healing SCORE but deliberately ' +
              'not added to the Heal out figure below, because that figure is the site\'s and ' +
              'the site does not apply class passives to it. Multiply it by 1.35 for the real ' +
              'total in game.' },
    ],

    // Weapon-training passives. `whenWeapon` pays only while the matching weapon
    // type is equipped, which is also a reason to keep a class on its own weapon.
    'Slayer': [
      { name: 'Spear Training', kind: 'dmgPct', value: 10, whenWeapon: 'Spear',
        note: '+10% with spear weapons' },
      { name: 'Swift Fighter', kind: 'note', note: '20% Speed for 2 turns after a dodge, stacking with further dodges up to a 30% cap' },
    ],
    // Lancer rework (patch): Poised Slayer's dodge buff is now damage, +10% a
    // dodge, stacking to +50%. It needs dodges first, so it gets the same caution
    // as Enhanced Bloodlust: one stack for half the fight.
    'Lancer (N)': [
      { name: 'Poised Slayer', kind: 'dmgPct', value: 10, uptime: 0.5, source: 'patch',
        note: '+10% damage per successful dodge, stacking to +50%, plus a 1.5-7% heal per dodge (more at low ' +
              'Speed) - counted as one stack for half the fight [assumed]; the heal is not priced' },
    ],
    // Ranger rework (patch): Verdant Archer is +15% damage per crit or dodge,
    // stacking to +150%, and +10% outgoing healing in place of its old +10 Speed.
    'Ranger (Or)': [
      { name: 'Verdant Archer', kind: 'dmgPct', value: 15, uptime: 0.6, source: 'patch',
        note: '+15% damage for 2 turns on every crit or dodge, stacking to +150% - counted as one stack at ' +
              '60% uptime [assumed]; Nature\'s Wrath doubles it. The +10% outgoing healing is not priced' },
    ],
    'Warrior': [
      { name: 'Sword Training', kind: 'dmgPct', value: 10, whenWeapon: 'Sword',
        note: '+10% with sword weapons' },
    ],
    'Martial Artist': [
      { name: 'Fighting Prowess', kind: 'dmgPct', value: 15, whenWeapon: 'Gauntlets',
        note: '+15% with Cestus weapons' },
    ],
    'Wizard': [
      { name: 'Scholar Training', kind: 'dmgPct', value: 5, whenWeapon: 'Staff',
        note: '+5% with Staves' },
    ],
    'Sentry': [
      { name: 'Hunker Down', kind: 'note', note: '15% defence for 3 turns after guarding' },
    ],
  };

  // ── GEAR SYNERGY ──────────────────────────────────────────────────────────
  // What an item's passive NEEDS before it does anything.
  //
  // The optimiser scores an item by its stat block plus whatever GEAR_PASSIVES
  // can price. That is how a Saint ended up in Madseer's Codex, Imbuement
  // Reliquary and Impure Crown: all three are Arcane 4-5, Arcane feeds Holy
  // Grace, and all three passives are dead on a healer -
  //
  //   Madseer's Codex     statuses on Magic/Fire/Ice/Hex attacks. Saint is Holy.
  //                       It also makes your QTEs HARDER, so it is a downside.
  //   Imbuement Reliquary "summons gain your enchant". Saint has no summons.
  //   Impure Crown        extra Poison stacks. Saint applies no Poison.
  //
  // Nothing was wrong with the arithmetic. The engine simply had no way to know
  // a passive could not fire. Each entry names the condition and it is checked
  // against what the build's own kit actually does, so this cannot go stale in
  // the way a hand-maintained "bad for healers" list would.
  //
  //   element   the passive only fires on attacks of these types
  //   summons   the build must actually summon something
  //   poison    the build must apply Poison itself
  //   blocking  pays only when you block, so it wants a build that guards
  //   healedBy  being healed by an ally makes it worse
  //
  // `caution: true` marks the second kind of entry. Not everything here is a
  // DEAD passive: Yar'thul's Wrath in a party still fires, it just loses a
  // stack every time somebody heals you, and Ptera's Heart poisons the enemy
  // whether or not you have a Poison build - it also poisons YOU. Those are
  // warnings to print, not reasons to refuse the item, and lumping them in with
  // "this cannot fire at all" flagged 36 perfectly good damage builds as broken.
  const GEAR_NEEDS = {
    "Madseer's Codex":     { element: /magic|fire|ice|hex/i,
                             why: 'its statuses only fire on Magic, Fire, Ice and Hex attacks, and it ' +
                                  'makes your QTEs harder in exchange - on a kit with none of those ' +
                                  'elements it is a pure downside worn for the stat block' },
    'Imbuement Reliquary': { summons: true,
                             why: 'it gives your SUMMONS the full effects of your enchant, and this ' +
                                  'build has no summons' },
    'Impure Crown':        { poison: true,
                             why: 'it adds a stack every time you apply Poison, and this build applies ' +
                                  'no Poison' },
    "Ptera's Heart":       { poison: true, caution: true,
                             why: 'it poisons every enemy AND you, every turn. Without a Poison build ' +
                                  'to feed, the half that lands on you is the half you get' },
    // `status` is the general form of `poison`: the kit (or another item) has
    // to put that status on the enemy before this passive can fire.
    'Tear Blood Crystal':  { status: /bleed/i,
                             why: 'its crit and defence buff only fires when you apply Bleed, and this ' +
                                  'build applies none' },
    'Spore Root':          { blocking: true, caution: true,
                             why: 'it only does anything when you BLOCK a melee attack' },
    'Desert Escutcheon':   { blocking: true, caution: true,
                             why: 'its charges only build when you successfully block' },
    "Yar'thul's Wrath":    { healedBy: true, caution: true,
                             why: 'you LOSE an Overheat stack every time an ally heals you, so it ' +
                                  'actively fights a party that has a healer in it' },
  };

  function gearNeedNote(name) {
    return (GEAR_NEEDS[name] || {}).why || null;
  }

  function gearNeedIsCaution(name) {
    return !!(GEAR_NEEDS[name] || {}).caution;
  }

  // ── SHARDS ────────────────────────────────────────────────────────────────
  // Shards DO carry numbers in the game data (rVal / pVal) keyed by bonusType,
  // so unlike enchants they can be scored properly. Radiant (R) is always the
  // better roll where both exist.
  //
  // `uptime` discounts the conditional ones the same way TRAITS does — Executing
  // only pays below 25% enemy health, so counting it in full would have it
  // outbid a bonus that applies on every hit.
  const SHARDS = {
    'passive-dmg':          { kind: 'dmgPct', uptime: 1.0,  note: 'always active' },
    'conditional-hp-above': { kind: 'dmgPct', uptime: 0.45, note: 'target above 80% health' },
    'conditional-hp-below': { kind: 'dmgPct', uptime: 0.2,  note: 'target below 25% health' },
    'per-debuff-target':    { kind: 'dmgPct', uptime: 1.0,  stacks: 3,
                              note: 'per debuff on the target, assumed 3' },
    'per-debuff-self':      { kind: 'dmgPct', uptime: 1.0,  stacks: 1,
                              note: 'per debuff on you, assumed 1' },
    'lifesteal':            { kind: 'lifesteal', uptime: 1.0, note: 'healing, not damage' },
    'energy-chance':        { kind: 'note', note: 'chance-based energy, no value in the data' },
  };
  const SHARD_SLOTS = 7;

  // ── ENCHANTS ──────────────────────────────────────────────────────────────
  // Enchant effects are prose with no numeric fields, so most are not scoreable.
  // Transcribe the ones whose text states a plain damage figure; everything else
  // is reported as "not counted" rather than silently treated as zero, which is
  // what made the optimiser pick no enchant at all.
  const ENCHANTS = {
    // `incHealPct` rides along on a healing enchant: Lifesong buffs both.
    'Lifesong': { kind: 'outHealPct', value: 20, incHealPct: 20, uptime: 0.5,
                  note: '+20% incoming AND outgoing healing for 3 turns when it procs on a hit or a heal; ' +
                        'the chance is unstated, so it is counted as up half the time' },
    'Reaper':   { kind: 'note',
                  note: 'regen - per-turn healing this model has no turn loop for, so it is not priced' },
    'Inferno': { kind: 'dmgPct', value: 20, uptime: 0.6,
                 note: '+20% while Burn is applied (25% chance per attack to apply it)' },
    'Cursed':  { kind: 'dmgPct', value: 30, uptime: 0.5,
                 note: '+30% vs Cursed enemies, +20% vs Sundered; does not stack' },
  };

  // ── FLAVOUR ───────────────────────────────────────────────────────────────
  // A name and a line for the finished build, chosen from what it actually
  // turned out to be. Checked in order, first match wins, so put the loud ones
  // first.
  //
  // These read the COMPUTED build, never the request, so the name can never
  // contradict the thing it is naming — a build called "Glass Cannon" really
  // does have no health. Add freely; it is the cheapest personality in the
  // codebase and it costs nothing if no entry matches.
  const FLAVOUR = [
    { when: c => c.critTier >= 3,
      name: 'Purple Streak',
      line: 'Past 300% crit chance. Every hit is a guaranteed red crit and a good few come up purple. There is no defence here whatsoever, and that is the point.' },

    { when: c => c.critTier >= 2 && c.hp < 120,
      name: 'Glass Cannon',
      line: 'Guaranteed orange crits on a body made of tissue paper. Win on turn one or explain yourself to the respawn screen.' },

    { when: c => c.goal === 'summon',
      name: 'Middle Management',
      line: 'You personally hit like a wet towel. Your four skeletons do not, and that is what delegation is for.' },

    { when: c => c.goal === 'heal',
      name: 'Group Project Carry',
      line: 'Everyone else gets the kills. You decide who keeps living. Quietly the most powerful person in the fight.' },

    { when: c => c.goal === 'speed',
      name: 'Already Gone',
      line: 'Acts first, acts often, and is somewhere else by the time anything swings back.' },

    { when: c => c.hp >= 500 && c.bestHit < 60,
      name: 'The Immovable Object',
      line: 'Does almost no damage. Also does not die. Bring a book — and a friend who can actually hurt things.' },

    { when: c => c.hp >= 450,
      name: 'Absolute Unit',
      line: 'Built like a wall and roughly as easy to move. Not fast, not subtle, still standing.' },

    { when: c => c.energyCap >= 7 && c.bestMove && /carnage/i.test(c.bestMove.name),
      name: 'One Big Swing',
      line: 'Bank every scrap of energy, then spend the lot in a single swing. Nothing subtle, enormously satisfying.' },

    { when: c => c.bestHit >= 600,
      name: 'Overkill',
      line: 'This does considerably more damage than anything in the game has health. Enjoy the numbers.' },

    { when: c => c.goal === 'status',
      name: 'Death by Paperwork',
      line: 'Nothing dies quickly. Everything dies eventually, of about nine things at once.' },

    { when: c => c.goal === 'tank',
      name: 'The Doorstop',
      line: 'Stands in the way. Keeps standing in the way. Occasionally hits something.' },

    { when: c => c.critChance >= 100,
      name: 'Sharp Practice',
      line: 'Every hit crits. Not flashy about it — just never stops.' },

    // Always matches, so there is always a name.
    { when: () => true,
      name: 'The All-Rounder',
      line: 'Good at most things, embarrassing at none. Deeply unfashionable and quietly effective.' },
  ];

  // ── RACE ROLES ────────────────────────────────────────────────────────────
  // What each race is actually FOR, which the stat blocks do not say and the
  // engine cannot infer — most racial passives are prose.
  //
  // This matters most for random rolls. Nobody min-maxing damage takes Daminos:
  // four lives and outgoing healing are excellent and completely beside the
  // point when the goal is a big number. Rolling it for a DPS build produces a
  // technically-valid build no player would ever build.
  //
  //   dps      raw damage
  //   crit     crit chance or crit damage
  //   magic    arcane / elemental damage
  //   summon   summon-specific
  //   speed    initiative and turn order
  //   status   applying and exploiting statuses
  //   tank     survivability
  //   sustain  healing, lives, regen
  //   support  helps the party more than itself
  //   allround genuinely fine anywhere — usually because it grants raw stats
  //
  const RACE_ROLES = {
    'Stultus (20%)':  { roles: ['crit', 'dps', 'speed'],
                        note: '10 Speed becomes 1 Crit Chance, capped at +100 — the crit race' },
    'Estella (24%)':  { roles: ['dps', 'tank'],
                        note: '+25% damage below half health' },
    'Nisse (20%)':    { roles: ['magic', 'dps'],
                        note: '+15% Fire and Magic damage, best Arcane spread of the common races' },
    'Corvolus (3%)':  { roles: ['magic', 'dps'],
                        note: 'highest base Arcane in the game' },
    'Drauga (6%)':    { roles: ['dps', 'crit'],
                        note: 'damage buff after a kill, and crits heal you' },
    'Vydeer (1%)':    { roles: ['crit', 'dps'],
                        note: 'crit chance builds up over the fight' },
    'Ophimar (6%)':   { roles: ['speed', 'crit', 'status'],
                        note: 'highest base Luck and Speed; cleanses statuses' },
    'Vastayan (9%)':  { roles: ['summon', 'magic'],
                        note: 'summons get +20% HP, Skeletons +50% — the summoner race' },
    'Dullahan (1%)':  { roles: ['allround', 'dps', 'tank'],
                        note: '+4 stat points every 10 levels (20 at max level), which helps any build' },
    'Amorus (Ob)':    { roles: ['allround', 'dps', 'tank'],
                        note: 'the best raw stat block in the game, 4 in everything' },
    'Boreas (1%)':    { roles: ['status', 'tank'],
                        note: 'Cold application, a heavy Endurance block, and Physical/Magic moves turned into Ice for Frost Stacks (up to +50% damage and 20% DR)' },
    'Inferion (Ob)':  { roles: ['tank', 'dps'],
                        note: 'tanky and fire-flavoured, but frail to magic' },
    'Gynx (Ob)':      { roles: ['tank'],
                        note: 'base Endurance of 8 and energy sustain — a pure wall' },
    'Lentum (Ob)':    { roles: ['sustain', 'tank'],
                        note: 'regen and a shield' },
    'Sheea (Ob)':     { roles: ['sustain', 'dps'],
                        note: 'four lives and reduced cooldowns — the cooldowns are a real damage ' +
                              'gain, the lives are not what a DPS build is here for' },
    'Daminos (3%)':   { roles: ['support', 'sustain'],
                        note: 'four lives, outgoing healing and a party horn — a support race, ' +
                              'and not one anyone picks for damage' },
    'Veneri (6%)':    { roles: ['utility'],
                        note: 'gold, enchants and potions — economy rather than combat' },

    // Both shipped as zero stat blocks because the changelog never published
    // them; the owner supplied the real numbers (builder.js `races`).
    'Arborivia (3%)': { roles: ['support', 'crit', 'sustain'],
                        note: 'Vine Guard stacks DR and flat regen on every landed hit, Overgrowth ' +
                              'is +10% crit and DR while at full HP, and Leaf Thrust carries +50 ' +
                              'crit chance - a sustain race with a crit kit' },
    'Calvariae (3%)': { roles: ['tank', 'sustain'],
                        note: 'Broken Bones heals after every heavy hit, Frail Body splits any hit ' +
                              'of 15%+ max HP across two turns, and Brittle Cure buys 25% DR - ' +
                              'the race for fights you win by not dying' },
    // Halloween update (owner, 2026-10-18).
    'Pumpulp (Ob)':   { roles: ['support', 'status', 'dps'],
                        note: 'Flaming Touch burns on hit, Burning Care turns enemy Burning into ' +
                              'outgoing healing and Nature\'s Grace heals the party on Nature moves - ' +
                              'a support-damage hybrid' },
  };

  // ── SETUP MOVES ───────────────────────────────────────────────────────────
  // Buffs you cast BEFORE the hit. The engine used to score a build by its best
  // single move in isolation, which throws away the whole idea of a rotation and
  // badly undervalues any race whose contribution is a buff rather than a stat.
  //
  // Corvolus is the clearest case: Nisse has a permanent +15% to Fire and Magic,
  // Corvolus has a castable +20% to six elements on a 9 turn cooldown, plus the
  // best base Arcane in the game. Judged on passives alone Nisse wins; judged on
  // an actual turn sequence, Corvolus opens harder.
  //
  //   duration / cd  give the uptime, which is what separates an opener from a
  //                  permanent buff for SUSTAINED damage
  //   reliability    for chance-based effects
  //   elements       the buff only applies to matching move types
  //   statBuff       maps onto model.js's existing verified buff flags rather
  //                  than a second implementation
  //
  // All values transcribed from the move text in the game data.
  const SETUP_MOVES = {
    // Calvariae's Brittle Cure: 25% DR for 4 turns on an 8 turn cooldown, for
    // 20% of your CURRENT HP (2 x 10%) as true self-damage - which is the cost
    // the race is built around, and is not charged here.
    'Brittle Cure': {
      owner: 'Calvariae (3%)', cost: 1, cd: 8, duration: 4, reliability: 1,
      kind: 'dr', value: 25,
      note: '+25% DR for 4 turns every 8; costs 20% of your current HP, and taking a hit while it is ' +
            'up gives 1 energy back a turn',
    },
    // A gear ACTIVE. Divine Promise is worn for this move; it targets an ally,
    // so it protects the team rather than your own sheet and is listed rather
    // than added to your damage reduction.
    'Divine Gift': {
      owner: 'Divine Promise', cost: 1, cd: 3, duration: 5, reliability: 1,
      kind: 'partyDr', value: 10, party: true,
      note: 'an ally gets 1 energy and 10% DR for 5 turns, every 3 turns - the whole reason to wear ' +
            'Divine Promise, and worth nothing solo',
    },
    // Elemental Infuser's active. Written as 10% / 20% / 30% over 3 turns, but
    // the game text says the buff is bugged and does not scale: priced at 10%.
    'From Sky to Soul': {
      owner: 'Elemental Infuser', cost: 3, cd: 10, duration: 3, reliability: 1,
      kind: 'dmgPct', value: 10,
      elements: /magic|fire|ice|hex/i,
      note: 'Magic, Fire, Ice and Hex attacks deal +10% for 3 turns - listed as 10% / 20% / 30%, but the ' +
            'game text says it is bugged and does not scale [assumed 10%]. It also puts 3 Vulnerable on ' +
            'you for those turns, which is not priced',
    },
    // The bonus rides on the attack that BREAKS Invisible, so it is one attack
    // per cast rather than three turns of them: duration 1 against a 7 turn
    // cooldown. Its +20% crit chance is paid on the opener only (evaluate's
    // `openerCrit`), the turn the form is cast for.
    'Shadow Form': {
      owner: 'Assassin (Ch)', cost: 1, cd: 7, duration: 1, reliability: 1,
      kind: 'dmgPct', value: 20, critChance: 20,
      note: 'go Invisible, then break it with the nuke: that attack deals +20% damage and gets +20% crit chance. ' +
            'One turn of setup, and the cheapest ' +
            'one an Assassin has',
    },
    'Cast Amplify': {
      owner: 'Corvolus (3%)', cost: 1, cd: 9, duration: 3, reliability: 1,
      kind: 'dmgPct', value: 20,
      elements: /magic|holy|fire|nature|ice|dark/i,
      note: '+20% to magic, holy, fire, nature, ice and dark for 3 turns, and -1 cooldown',
    },
    'Arcane Ritual': {
      owner: 'Corvolus (3%)', cost: 3, cd: 14, duration: 3, reliability: 0.5,
      kind: 'dmgPct', value: 40,
      elements: /magic|holy|fire|nature|ice|dark/i,
      note: 'a chance at ~40% to the same six elements — counted at half, since it is a chance',
    },
    'Spirit Awakening': {
      owner: 'Vastayan (9%)', cost: 4, cd: 18, duration: 4, reliability: 1,
      kind: 'summonDmgPct', value: 50,
      note: '+15% to all stats and +50% summon damage for 4 turns, then 27.5% self-damage (it no longer stuns you)',
    },
    // A COVENANT move rather than a race or class one. setupsFor scans the
    // covenant's learns with the covenant as the owner, so the only new thing
    // here is the owner name.
    'Holy Light': {
      owner: 'Church of Raphion', cost: 2, cd: 5, duration: 4, reliability: 1,
      kind: 'dr', value: 5,
      note: 'a 5% damage-reduction buff, a 0.5% regen for 4 turns and a 20 HP shield scaling on ' +
            'END/100 - counted at duration over cooldown, and NOT charged for the turn it costs',
    },
    // A Ranger's own stance rather than a race move. setupsFor scans class moves
    // with the class as the owner, so this needs no new machinery.
    'Flourish': {
      owner: 'Ranger (Or)', cost: 2, cd: 6, duration: 4, reliability: 1,
      kind: 'statBuff', statBuff: 'flourishSpd',
      note: 'a flat +25 Speed and +25% defence in stance — +48 Speed with Flourish Proficiency',
    },
    'Focus Step': {
      owner: 'Stultus (20%)', cost: 1, cd: 7, duration: 4, reliability: 1,
      kind: 'statBuff', statBuff: 'focusStepSpd',
      note: 'LVL x 2 flat Speed for 4 turns — +100 at level 50, which is enormous on any move that scales with Speed',
    },

    // ── scrolls ────────────────────────────────────────────────────────────
    // Owner is the SCROLL, because every scroll's move shares its name. Only
    // the ones whose game text states a number are here; the rest are reported
    // by SCROLL_NOTES below and priced at nothing, which is the honest answer
    // when the text says "a damage and defense buff" and stops there.
    'Absolute Radiance': {
      owner: 'Absolute Radiance', cost: 4, cd: 18, duration: 5, reliability: 1,
      kind: 'dmgPct', value: 13.5,
      // It RAMPS, so what it is worth depends on which turn the hit lands. The
      // opener reads the tick it has actually reached - cast on turn 1 with the
      // nuke on turn 3 is the second tick, 10%, not the 13.5% average. Sustained
      // still uses the average. This is the difference between a scroll that
      // suits a long fight and one that suits a fast kill.
      ramp: [7.5, 10, 12.5, 15, 22.5],
      note: 'ramps 7.5 / 10 / 12.5 / 15 / 22.5% across its five turns - counted at the ' +
            'AVERAGE of those, 13.5%, rather than the 22.5% headline you only reach on turn five',
    },
    'Lesser Empower': {
      owner: 'Lesser Empower', cost: 2, cd: 6, duration: 2, reliability: 1,
      kind: 'dmgPct', value: 15,
      note: 'a flat +15% for 2 turns on a 6 turn cooldown',
    },
    'Steel Body': {
      owner: 'Steel Body', cost: 2, cd: 8, duration: 1, reliability: 1,
      kind: 'dr', value: 80,
      note: '80% incoming damage reduction, but for ONE turn on an 8 turn cooldown - counted at ' +
            'duration over cooldown, so it prices at a tenth of the headline. It does not work ' +
            'on boss ultimates.',
    },
    'Heavenly Prayer': {
      owner: 'Heavenly Prayer', cost: 5, cd: 22, duration: 3, reliability: 1,
      kind: 'dr', value: 15,
      note: '15% damage reduction for 3 turns. The 10% lifesteal, 3 Resist and the two turns of ' +
            'Death Defy it also grants are NOT counted - none of them has a number this model ' +
            'can use, and Death Defy in particular is worth more than the DR is',
    },
    'Blizzard': {
      owner: 'Blizzard', cost: 2, cd: 15, duration: 4, reliability: 1,
      kind: 'dmgPct', value: 20, elements: /ice/i,
      note: '+20% ICE damage for the team for 4 turns - it pays only on ice moves. The team ' +
            'defence it also gives is not counted',
    },
  };

  // Scrolls whose effect is real and unpriceable. Reported with the build so a
  // slot that measures at zero does not read as an empty slot.
  const SCROLL_NOTES = {
    'Bulk Up': '+20% damage AND -20% of your own defence, stacking multiplicatively (2 stacks = ' +
               '44% more damage taken). NOT priced: the upside has a number and the downside does ' +
               'not fit this model, and pricing only the upside would hand it to every build.',
    'Immolation': '+10% damage for the rest of the fight, and it drains you to 0.1 HP and leaves ' +
                  'you there. NOT priced, for the same reason as Bulk Up.',
    'Metrom\'s Grasp': 'drops the enemy defence 40% and adds 40% to your damage-over-time for 5 ' +
                       'turns. NOT priced: nothing here models enemy defence or DoT output. On a ' +
                       'debuff build it is doing real work these numbers miss.',
    'Breath of Fungyir': 'FULLY heals your entire team, and heavy-stuns the target. NOT priced: ' +
                         'there is no number, and a full team heal is worth more than any figure ' +
                         'on this sheet.',
    'Wild Impulse': 'your next hit becomes a pseudo-AoE for 20% to everything nearby, and applies ' +
                    'Vulnerable and Weakened. NOT priced: this model fights one enemy.',
    'Surprise Package': 'a bomb for 30% of the target max HP - only 5% on a boss. NOT priced: ' +
                        'damage as a fraction of the TARGET\'s health is not something this ' +
                        'model computes.',
    'Torching Soul': 'heals 3% of max HP per Burn and gives an unstated damage and defence buff. ' +
                     'NOT priced: "a buff" is not a number.',
    'Wind Reflect': 'blocks physical attacks outright for 3 turns, and does not fully work on ' +
                    'bosses. NOT priced: no number, and the boss caveat is the case that matters.',
    'Lesser Absorb': 'redirects 5% of an ALLY\'s incoming damage onto you. Party only, and a ' +
                     'cost rather than a gain when you are the one being scored.',
    'Self Cure': 'cleanses every status on you for ~5% of your max HP. NOT priced: worth ' +
                 'everything or nothing depending on what you are fighting.',
    'Lights Out': '3 Blinded and 1 Stunned on everything, with a chance to backfire onto you.',
    'Simple Curse': 'a small Arcane attack that is in the move pool above with the rest of them.',
  };

  // ── RACE TECH ─────────────────────────────────────────────────────────────
  // Exceptions to RACE_ROLES: a race that is off-role for a goal but genuinely
  // good at it because of a specific combo. A tech entry re-admits the race for
  // those goals AND pins the item that makes it work, so the build really is
  // running the combo rather than just wearing the race.
  //
  // The build always states the reasoning — an unusual race with no explanation
  // reads as a bug, and nobody should have to take it on faith.
  //
  // DELIBERATELY SPARSE. Most racial innate passives have NO text in the game
  // data (only the names are there), so there is nothing to reason from for most
  // races. Everything below names both halves of the combo and both halves are
  // in the data. Add more the same way — if you cannot point at the text, do not
  // add the entry.
  const RACE_TECH = [
    {
      race: 'Boreas (1%)',
      goals: ['damage', 'crit', 'burst'],
      enables: 'Frozen Diadem',
      name: 'Permafrost',
      why: 'Boreas applies Cold on its own, and Frozen Diadem pays +5% crit chance ' +
           'against Cold targets plus another 10% for applying it. On most races that ' +
           'gear is conditional and mostly dead; on Boreas the condition is always true, ' +
           'so it behaves like flat crit chance. Frostburned Rune extends the same trick ' +
           'to Fire moves. Its +7.5% against a target with both Cold and Burn then needs ' +
           'only a Burn on top of Boreas\'s Cold (the Rune\'s Ice moves apply one 30% of the time).',
    },
  ];

  // Which race roles suit which goal. A goal missing from here accepts anything.
  const GOAL_RACE_ROLES = {
    damage: ['dps', 'crit', 'magic', 'allround'],
    burst:  ['dps', 'crit', 'magic', 'allround'],
    crit:   ['crit', 'dps', 'speed', 'allround'],
    summon: ['summon', 'magic', 'allround'],
    speed:  ['speed', 'crit', 'dps', 'allround'],
    status: ['status', 'dps', 'magic', 'speed', 'allround'],
    tank:   ['tank', 'sustain', 'allround'],
    heal:   ['support', 'sustain', 'tank', 'allround'],
    party:  ['support', 'sustain', 'tank', 'allround'],
  };

  // ── GEAR PASSIVES ─────────────────────────────────────────────────────────
  // 51 of the 80 gears carry a passive, and they are often the whole reason to
  // wear the thing. Without these the engine ranks gear on its stat block alone
  // and will happily pass over Crystal Sphere's flat +5% crit or Yar'thul's
  // ramping +80% damage because another gear had two more Luck.
  //
  // Same shape as TRAITS: `kind` says what it feeds, `uptime` discounts anything
  // conditional so a "while in the Volcano" bonus cannot outbid a permanent one.
  // Transcribed by hand from the passive text; everything not listed here is
  // reported under "Gear passives NOT counted" rather than silently ignored.
  //
  //   kind             what it feeds
  //   ------------------------------------------------------------------
  //   dmgPct / critChance / dr / hpPct      as before
  //   lifestealPct     health back per attack (optimize.js sustain)
  //   healFromDmgPct   a proper heal to the team, as a share of your damage
  //                    (`party: true` - worth nothing solo)
  //   selfHealFlat     flat HP back a turn, scaled by incoming healing
  //   healPctPerTurn   a share of max HP back a turn
  //   statRamp         +value to every stat per turn, counted at assumedTurns
  //   status           puts statuses on you (`self`) or the enemy (`enemy`);
  //                    no number of its own, it is what the kit's Reversing,
  //                    Shattering, Deranged Fighter and Lasting Life read
  //   multi            several of the above under one name (`effects`)
  //   onSite           already in the site's own maths - listed, added to nothing
  const GEAR_PASSIVES = {
    // Double-counted until now: the +5 lives in gearPctBonuses (builder.js:2219)
    // and model.js folds it into crit chance, so pricing it here as well scored
    // the item at +10. `onSite` lists it and adds nothing - the treatment
    // Narthana's Leaf already had. "Removes crit fatigue" is dead text: Crit
    // Fatigue stopped existing in the Section 9 rework (builder.js:465-467).
    // Patch 2026-09 added +5% crit damage; it sits in gearPctBonuses as
    // crit-dmg 0.05, so it is on-site too.
    'Crystal Sphere':      { kind: 'onSite',
                             note: '+5% crit chance and +5% crit damage (+0.05 on the multiplier), both ' +
                                   'unconditional and both already in the site\'s own crit figures. Its ' +
                                   '"removes crit fatigue" half does nothing: the mechanic no longer exists' },
    "Yar'thul's Wrath":    { kind: 'dmgPct',     value: 80, uptime: 0.5,
                             note: '+8% damage per Overheat stack, caps at 10 — ramps over a fight' },
    'Vainglorious Locket': { kind: 'dmgPct',     value: 10, uptime: 0.5,
                             note: '+10% damage, decaying 5% per turn; also always act first' },
    'Focused Mind':        { kind: 'dmgPct',     value: 20, uptime: 0.3,
                             note: '+20% for a turn after Meditate, but you take 15% more' },
    'Band of Crushing Force': { kind: 'dmgPct',  value: 25, uptime: 0.35,
                             note: '+25% against blocking enemies' },
    'Forest Charm':        { kind: 'dmgPct',     value: 15, uptime: 0.25,
                             note: '+15% in the Forest, +25% to Nature attacks' },
    // "+10 flat Luck every successful crit for 2 effective turns (5 stacks max)."
    // A RAMP, and the distinction matters more here than anywhere: it is worth
    // nothing on a nuke fired on turn 3 behind two buff turns, because no attack
    // of yours has landed yet, and a great deal over a long fight. `rampsFromZero`
    // keeps it out of the opener figure and in the sustained one. 3 stacks is the
    // assumed average over a fight - the cap is 5 and holding it needs a crit
    // every other turn, which this build does manage.
    'Crystalized Star':    { kind: 'statRamp', stat: 'lck', value: 10, capTurns: 5, assumedTurns: 3,
                             rampsFromZero: true,
                             note: '+10 Luck per crit to 5 stacks - counted at 3 stacks (+30 Luck) over a ' +
                                   'fight and at ZERO on an opener, since the nuke lands before you have crit' },
    // "+5 innate crit against Cold targets; applying Cold gives a non-stacking
    // +10 for 2 turns." Both halves need Cold on the target, so on a kit that
    // never applies it this is a 4-Luck stat stick and nothing else.
    'Frozen Diadem':       { kind: 'critChance', value: 10, uptime: 0.5, needsStatus: /cold|freez/i,
                             note: '+5 crit against Cold targets, +10 for 2 turns when you apply Cold - ' +
                                   'counted only on a kit that actually applies Cold' },
    // Element-gated: `elements` means this pays on matching moves only, at full
    // value, instead of being smeared across every move at a guessed uptime.
    'Vulcan Knuckle':      { kind: 'dmgPct',     value: 15, uptime: 1, elements: /fire/i,
                             note: '+15% to Fire moves - all of it, on Fire moves, and nothing on the rest' },
    // The flat +5 crit is unconditional and is priced. The rest is not: "once per
    // turn while in a Corruption Form, spending 50 Corrupt Power raises this" is
    // worth up to +10 more (2 stacks) in Blasphemy or Tyranny, and NOTHING in
    // Heresy, where Corrupt Power is currently bugged - owner, 2026-09-11. The
    // form is chosen after the build is settled, so the engine cannot price a
    // form-dependent bonus without the two passes talking to each other.
    // `onSite`: the flat +5 is in gearPctBonuses (builder.js:2220), which model.js
    // already folds into crit chance. Pricing it here as well counted it twice.
    'Ages Pages':          { kind: 'onSite',
                             note: '+5 crit flat, already in the site\'s own crit figure. In Blasphemy or Tyranny, spending Corrupt Power adds up ' +
                                   'to +10 more (capped at 2 stacks by a bug); in Heresy it adds nothing, ' +
                                   'because Corrupt Power is bugged there. That part is not counted. (The item text reads one spend as +5 -> +35 crit ' +
                                   'for that attack; the 2026-09 patch cut it from +45.)' },
    'Crystalline Spike':   { kind: 'onSite',
                             note: '+1 flat damage on every hit, counted inside move damage exactly as the site adds it. ' +
                                   'The +8 for spending 60 Corrupt Power is priced on the form nuke (Blasphemy, Tyranny; ' +
                                   'not Heresy, where Corrupt Power is bugged)' },
    // True Flat (Withered Grove §12): added to every hit after the damage bonus
    // sum and the crit. `onSite`: evaluate adds it (model.js trueFlatDmg), as
    // builder.js getTrueFlatDmg does, and the kind gives it a seat in the gear
    // shortlist, which prices only stat blocks.
    'Blooming Eye':        { kind: 'onSite',
                             note: '+5 True Flat damage on every hit, added after every buff and the crit, exactly as the ' +
                                   'site adds it. The +35 for spending 100 Corrupt Power is priced on the form nuke ' +
                                   '(Blasphemy, Tyranny; not Heresy, where Corrupt Power is bugged)' },
    'Shard of Blight':     { kind: 'dmgPct',     value: 25, uptime: 1, elements: /dark/i,
                             note: '+25% to Dark attacks, and Wicked Crown turns your Physical moves into ' +
                                   'Dark ones - that is the pairing. The 15% defence is gated on being ' +
                                   'inside Deeproot Canopy and is not counted' },
    'Tear Blood Crystal':  { kind: 'multi', uptime: 0.5,
                             effects: [{ kind: 'critChance', value: 5 }, { kind: 'dr', value: 5 }],
                             note: '+5% crit and +5% defence for 5 turns when you apply Bleed - counted ' +
                                   'only on a kit that bleeds (GEAR_NEEDS)' },
    'Molten Carapace':     { kind: 'dr',         value: 30, uptime: 0.25,
                             note: '+30% defence below 40% HP' },
    'Egg Shelmet':         { kind: 'hpPct',      value: 10, uptime: 1,
                             note: 'start each fight with a shield worth 10% of max HP' },
    // Only the unconditional half. The +45% version costs 50 Corrupt Power, works
    // once per turn and only while in a Corruption Form, so counting it as a
    // permanent bonus would badly overrate the gear.
    'Lucky Horns':         { kind: 'dmgPct',     value: 5,  uptime: 1,
                             note: '+5% damage always; 50 Corrupt Power in a Corruption Form raises ' +
                                   'it to +45% for one attack, once per turn — that half is not counted' },

    'Shadow Gauntlets':    { kind: 'lifestealPct', value: 3, uptime: 1,
                             note: '+3% lifesteal always; 45 Corrupt Power in a Corruption Form raises it ' +
                                   'to 25% for one attack a turn, and that half is not counted' },
    'Parasitic Leech':     { kind: 'healFromDmgPct', value: 2, uptime: 1, party: true,
                             note: 'heals every teammate for 2% of the damage you deal - a proper heal, so ' +
                                   'your outgoing healing scales it; worth nothing solo' },
    'Sanguine Fang':       { kind: 'lifestealPct', value: 2.5, uptime: 1,
                             note: '25% chance on hit to heal 10% of the damage dealt - 2.5% lifesteal on average' },
    "Ptera's Heart":       { kind: 'status', self: ['poison'], enemy: ['poison'], uptime: 1,
                             note: '3 Poison on you and on every enemy at the start of the fight, and 1 more ' +
                                   'each turn. The poison damage itself is not priced; what it FEEDS is - ' +
                                   'Reversing, Deranged Fighter, Lasting Life, Shattering' },
    'Coagulated Finger Nail': { kind: 'statRamp', value: 1.5, capTurns: 10, assumedTurns: 5,
                             note: '+1.5 to every stat at the start of each turn, to 10 turns; counted at 5 ' +
                                   'stacks (+7.5 each). In game the Endurance half gives DR rather than HP - ' +
                                   'here it counts as Endurance, as the site does' },
    'Snorb':               { kind: 'status', enemy: ['cold'], uptime: 0.5,
                             note: 'when you are attacked it puts 2 Cold on every enemy and deals 10% of your ' +
                                   'max HP to all of them, every other turn - the damage is not priced' },
    'Aspect of Maladaptation': { kind: 'dr', value: 25, uptime: 0.5,
                             note: '25% less damage from the element that last hit you and 30% MORE from every ' +
                                   'other - a single-element fight only; counted at half, and it is a downside ' +
                                   'against a mixed kit' },

    // Priced by the site itself: +75% outgoing healing and -25% Endurance sit in
    // gearPctBonuses, so model.js already has it. Listed so nobody looks for it
    // under "not counted".
    "Narthana's Leaf":     { kind: 'onSite',
                             note: 'sacrifice 25% of your max HP for 1.75x outgoing healing - the +75% outgoing ' +
                                   'and -25% Endurance are in the site\'s own stat maths' },

    // Real, but not scoreable as a number here.
    'Wicked Crown':   { kind: 'note', note: 'turns your Physical moves into Dark. That is priced — the scorer reads the converted type, so Dark-gated buffs (Corvolus\'s Cast Amplify) reach them and Physical ones stop. The Poison immunity and -15% incoming DoT are not priced' },
    // Applied in the site's own stat maths since 2026-11-23 (builder.js § GRAIN
    // OF BALANCE, mirrored by model.js grainOfBalance), so it is onSite now.
    'Grain Of Balance': { kind: 'onSite', note: 'takes 25% off your highest stat (rounded down) and shares half of that evenly between the other four stats - in the site\'s own stat maths' },
    'Dust Storm':       { kind: 'note', note: '10% chance to phase through an attack' },
    'Shattered Clock Hand': { kind: 'note', note: '30% chance to cut cooldowns on Strike' },
    // Not priced: needsStatus tests ONE enemy status at a time (optimize.js 731), so
    // "both Cold and Burn" cannot be expressed, and a `status` entry ignores the
    // element gate (the audit rejection in LEARNING.md). Listed with a real note.
    'Frostburned Rune': { kind: 'note', note: 'Fire moves have a 30% chance to apply Cold and Ice moves a 30% chance to apply Burn, and it grants +7.5% damage against a target that has BOTH Cold and Burn. Not priced: the engine cannot gate on two statuses at once' },
  };

  // ── MASTERY ABILITIES ───────────────────────────────────────
  // The six capstones are the expensive half of the mastery tree: 5 points each
  // out of 35, against 1 for a stat node. Until now the engine could only see
  // the stat points, so it was buying a capstone on branch colour and calling it
  // a choice — the ability it was actually paying for was invisible to it.
  //
  // Two layers feed this:
  //
  //   1. extract-data.js runs builder.js's OWN parseDmgBonus over all 108
  //      ability descriptions and stores what it finds (`masteryAbilities`).
  //      That covers 21 of them for free and cannot drift from the site.
  //   2. This table, which overrides or adds. It exists because a parsed number
  //      is only half the answer: "+50% once it charges" and "+15% to all your
  //      elements" both read as a percentage, and only one of them is close to
  //      always on.
  //
  // `uptime` is the whole point. Without it the optimiser buys Cell Charge for
  // its +50% and never notices it has to charge off 10 blocks or 20 dodges
  // first.
  //
  // Anything with no entry and no parsed number is reported under "Mastery
  // abilities NOT counted" rather than silently scored as zero.
  const MASTERY_ABILITY_DEFAULT_UPTIME = 0.5;

  // ── PARTY ─────────────────────────────────────────────────────────────────
  // Nobody plays a Lionheart, a Paladin or a Citadel alone. Their kit is built
  // to be pointed at four other people, and an ability worth 15% to you is worth
  // 15% to five people — the engine was scoring all of it as if you were solo,
  // which is why a defensive capstone kept losing to a stat node.
  //
  // Whether you are in a party is ASKED, never inferred. Guessing it from the
  // goal was wrong in both directions: plenty of people solo a tank to survive
  // content they cannot out-damage, and plenty take a damage build into a
  // five-stack where a party-wide debuff is worth five times what it looks like.
  // It changes which capstones are worth 5 points, so it is not a detail to
  // assume on somebody's behalf.
  //
  // `party` on an ability below says its effect lands on the team rather than on
  // you. Scaled by ALLIES, not by party size: the ability already counts once
  // for you, and this adds the other four — with a discount, because you cannot
  // guard everyone at once and no group stays in range of everything.
  // A superclass needs level 15 (builder.js:146 — the site greys the options out
  // and labels them "Req. Lvl 15"). Above that a base class is not a choice
  // anybody makes: measured at level 50, Warrior scores 552 against Berserker's
  // 2279. Below it, a superclass is not a choice anybody CAN make.
  const SUPERCLASS_MIN_LEVEL = 15;

  const PARTY_SIZE   = 5;
  const PARTY_SPREAD = 0.5;   // how much of the team a team effect actually reaches
  const PLAY_STYLES  = {
    solo: { label: 'Solo',      note: 'nothing you do for other people counts' },
    team: { label: 'Full team', note: 'a party of ' + 5 + ', so party effects are worth several times more' },
  };

  // ── DAMAGE MODELS ─────────────────────────────────────────────────────────
  // Two honest ways to read a damage number, and they build different characters.
  //
  //   average    what the move does per swing over a long fight, crit chance
  //              folded in: base x (1 + p(critMult - 1)). Luck is worth exactly
  //              what it actually returns, and a 25% crit build is priced at 25%.
  //   potential  what it does WHEN the crit lands. Luck stops paying once it can
  //              buy a crit at all, and everything flows to raw damage and crit
  //              DAMAGE instead of crit chance.
  //
  // Neither is wrong. Average is what a long fight gives you; potential is the
  // number you screenshot. They are far apart on a low-crit build, which is
  // exactly why the engine must not pick one for you.
  const DAMAGE_MODELS = {
    average:   { label: 'Average damage',
                 note: 'crit chance folded in — what the move really does per swing over a fight' },
    potential: { label: 'Potential damage',
                 note: 'the number when the crit lands — a ceiling, not an average' },
  };

  // ── BOSSES ────────────────────────────────────────────────────────────────
  // Aiming a build at one fight. The best general build is not the best build
  // for every boss: Seraphon HEALS off the debuffs you put on it, so the status
  // stacking that wins most fights actively extends that one.
  //
  // Two layers, on purpose:
  //
  //   derived   read out of the boss's own passive text in the snapshot, so it
  //             updates when the encyclopedia does. Only patterns the game
  //             states flatly ("Immune to Purified, Weakened, and Blinded")
  //             are read this way - no guessing at prose.
  //   tactics   hand-written, for mechanics no parser can see. Each one names
  //             the move it comes from so it can be checked against the game.
  //
  // WHAT THIS CANNOT DO: time the fight. BOSS_DATA has an HP figure, but the
  // kill-turn estimate is only HP over sustained damage (no regeneration,
  // blocks or heals). What the ranking decides is which of two builds kills
  // faster, which is what the choice is actually for. The write-up says so
  // rather than implying a stopwatch.
  // 'burn' itself was missing: "a 25% chance to apply Burn" (Blazing Barrage)
  // never registered, so a Monk's kit read as applying no Burn and every
  // Burn-gated bonus stayed off. 'burning' and 'inferno' already fold to it.
  // 'cold' had the same gap: "applies 3 Cold" (Ice Shards) and Boreas's Cold
  // Application never registered, so Frozen Diadem and Icerind's Cold-gated
  // bonuses never paid on an Ice kit. 'chilled' and 'frozen' already fold to it.
  const STATUS_WORDS = [
    'purified', 'weakened', 'blinded', 'cursed', 'hexed', 'vulnerable', 'sundered',
    'bleed', 'bleeding', 'burn', 'burning', 'inferno', 'stun', 'stunned', 'poison', 'poisoned',
    'cold', 'frozen', 'chilled', 'shocked', 'heal down', 'defense down', 'silenced', 'rooted',
    'plague', 'hex',
  ];

  // How hard each mechanic is priced. THESE ARE PLACEHOLDERS, not measurements
  // — the game states that Seraphon's heal scales with debuff stacks, never by
  // how much. Kept in one place, and named in the write-up, so correcting them
  // is one edit once somebody times the fight both ways.
  //
  // Deliberately modest. Over-penalising would throw away genuinely good damage
  // builds over a mechanic whose size nobody has measured, and being wrong in
  // that direction is worse than being slightly too generous.
  const BOSS_PENALTIES = {
    perDebuffShare: 0.35,   // multiplied by the share of the kit that applies statuses
    debuffCap:      0.25,   // never worse than this, however debuff-heavy the kit
    oneElement:     0.15,   // a kit that deals a single element into an adapting boss
    immuneShare:    0.60,   // multiplied by the share of the kit leaning on an immune status
    immuneCap:      0.35,   // a kit built entirely around an inert status is not worthless
    noDodge:        0.30,   // at zero Speed, solo, against a boss whose moves you must dodge
    assumed: true,
  };

  // Solo, most boss moves have to be dodged, and dodging takes Speed. Reported
  // from play: around 40 is the point where it stops being a problem.
  //
  // SOLO ONLY. In a full party the incoming moves are spread across five people
  // and nobody needs to dodge nearly as much, so applying this to a team build
  // would tax it for a problem it does not have.
  const BOSS_SOLO_MIN_SPEED = 40;

  const BOSS_TACTICS = {
    'Handaconda': {
      // Its Poison immunity (player knowledge, never in the encyclopedia) was
      // removed by the 2026-09 damage-nerf patch, so there is no immuneStatuses
      // entry any more and a Poison kit is priced at full value here.
      dodgeIrrelevant: true,
      why: 'No longer immune to Poison (2026-09 patch), so a kit that stacks it - an Assassin ' +
           'above all - gets full value here again. Its regeneration is down to 10 HP a turn ' +
           '(was 50), so a slow fight loses far less to it.',
      // How the fight is played, from the community's Impaler farm build. None
      // of this is in any table; it is what a write-up needs and the numbers
      // cannot supply.
      plan: [
        'Not immune to Bleed: a self-bleeding kit keeps its bleed-fed healing (Deranged Fighter, ' +
        'Lasting Life) going every turn while Handaconda bleeds out - about 0.6% of its max HP a turn.',
        'Guard the ultimates. Dodge Hand of Ramizca - it is the one move that can realistically kill ' +
        'you before you regenerate.',
        'Once it is low and carrying Cursed, just guard and let the bleed finish it - Cursed also ' +
        'halves its 10 HP a turn regeneration.',
      ],
      // The form the community runs for this fight, and why. Honoured by
      // pickCorruption as a bounded nudge, never an override.
      preferForm: { form: 'Tyranny', why: 'a farm is about staying alive, not burst - Tyranny\'s stances and shields are the point' },
    },
    "Metrom's Vessel": {
      dodgeIrrelevant: true,
    },
    'Seraphon': {
      punishesDebuffs: true,
      why: 'High Retribution heals Seraphon in proportion to the debuff stacks on it, ' +
           'and its own note says the priority rises the more statuses Seraphon is carrying. ' +
           'Stacking debuffs both heals it and makes it heal more often. Cursed now works on ' +
           'Seraphon (it is no longer immune) and halves healing, so a Cursed Seraphon gets half ' +
           'from each High Retribution - though the Cursed stacks still count toward that heal.',
      alsoWatch: 'It summons a Sheea Saint, Elementalist or Paladin every 9 turns, and two at ' +
                 'a time below 50% HP, so a long fight gets worse rather than better.',
    },
    'Thorian, The Rotten': {
      punishesDebuffs: false,
      punishesOneElement: true,
      why: 'Elemental Adaptation adapts to the LAST damage type used against it, and a second ' +
           'hit of that same element heals Thorian instead of hurting it. A build that only ' +
           'deals one element feeds it; one that can alternate does not.',
      alsoWatch: 'Immune to Plague, Cursed and Hex, and any Hex applied becomes Vulnerable instead.',
    },
  };

  // Pulls what the game states plainly out of a boss's passives. Deliberately
  // narrow: it reads "Immune to A, B and C" and the block/dodge line, and
  // ignores everything else rather than inventing meaning from prose.
  function bossProfile(name, data) {
    const entry = ((data || {}).BOSS_MOVE_DATA || {})[name];
    if (!entry) return null;
    const passives = entry.passives || [];
    const text = passives.map(p => (p.name || '') + ' ' + (p.description || '')).join(' ');
    const statusImmune = [], otherImmune = [];
    const re = /immune to ([^.]+)/gi;
    let m;
    while ((m = re.exec(text)) !== null) {
      for (const raw of m[1].split(/,| and /i)) {
        const w = raw.trim().replace(/^the /i, '').toLowerCase();
        if (!w) continue;
        if (STATUS_WORDS.indexOf(w) !== -1) { statusImmune.push(w); continue; }
        // Anything else the game listed as an immunity. Kept rather than
        // dropped: the first version filtered against STATUS_WORDS alone and
        // silently lost Thorian's Plague and Hex, understating the immunity in
        // a way nothing would ever have surfaced. Multi-word entries with
        // punctuation are items, not statuses ("Metrom's Amulet").
        if (/^[a-z][a-z ]{2,18}$/.test(w)) otherImmune.push(w);
      }
    }
    const tac = BOSS_TACTICS[name] || {};
    // Immunities the game text does not state but a player has. Merged in so
    // everything downstream sees one list rather than having to know which
    // layer a fact came from.
    for (const st of (tac.immuneStatuses || [])) statusImmune.push(String(st).toLowerCase());
    return {
      name,
      statusImmune: [...new Set(statusImmune)],
      fromPlayers:  [...new Set((tac.immuneStatuses || []).map(x => String(x).toLowerCase()))],
      dodgeIrrelevant: !!tac.dodgeIrrelevant,
      otherImmune:  [...new Set(otherImmune)],
      blocks: /can block/i.test(text),
      dodges: /can (block & )?dodge|can dodge/i.test(text),
      punishesDebuffs: !!tac.punishesDebuffs,
      punishesOneElement: !!tac.punishesOneElement,
      why: tac.why || null,
      alsoWatch: tac.alsoWatch || null,
      modelled: !!BOSS_TACTICS[name],
      passives: passives.map(p => p.name).filter(Boolean),
      moves: (entry.learns || []).map(mv => mv.name).filter(Boolean),
    };
  }

  // How much of a build's kit is about applying statuses. Read from the move
  // text, because that is the only place it exists.
  function debuffLoad(moves) {
    let applying = 0;
    const names = [];
    for (const mv of moves || []) {
      const t = String(mv.effect || '') + ' ' + String(mv.quote || '');
      if (/\bapplies\b|\binflicts\b/i.test(t) &&
          STATUS_WORDS.some(w => new RegExp('\\b' + w + '\\b', 'i').test(t))) {
        applying++; names.push(mv.name);
      }
    }
    const total = (moves || []).length || 1;
    return { applying, total, share: applying / total, names };
  }

  // How much of a kit leans on one specific status. Separate from debuffLoad,
  // which counts status application in general: this asks whether the moves are
  // about THAT status, which is what an immunity makes inert.
  function statusLoad(moves, statuses) {
    const want = (statuses || []).map(x => String(x).toLowerCase());
    if (!want.length) return { applying: 0, total: (moves || []).length || 1, share: 0, names: [] };
    let applying = 0;
    const names = [];
    for (const mv of moves || []) {
      const t = (String(mv.effect || '') + ' ' + String(mv.quote || '') + ' ' +
                 String(mv.name || '')).toLowerCase();
      if (want.some(w => new RegExp('\\b' + w + '\\b').test(t))) { applying++; names.push(mv.name); }
    }
    const total = (moves || []).length || 1;
    return { applying, total, share: applying / total, names };
  }

  // ── ARTIFACT ABILITIES ────────────────────────────────────────────────────
  // artifactItems holds stat blocks only, so an artifact was chosen purely on
  // the stats it hands out and what it DOES was invisible. Stellian Core grants
  // +30% damage, +20% DR and +15% crit chance and none of that was counted
  // anywhere.
  //
  // `effects` rather than a single kind, because one artifact commonly grants
  // several different things at once. The single-kind shape the gear passives
  // use still works; this is the multi-effect form alongside it.
  const ARTIFACT_ABILITIES = {
    'Stellian Core': {
      // "Only activates when you are above 95% of your Max HP." You open a fight
      // there and stop being there quickly, so this is worth a fraction of its
      // printed value. The fraction is a JUDGEMENT, not a measurement.
      uptime: 0.35, uptimeAssumed: true,
      effects: [
        { kind: 'dmgPct',     value: 30 },
        { kind: 'dr',         value: 20 },
        { kind: 'critChance', value: 15 },
      ],
      note: '+30% damage, +20% DR and +15% crit chance, but ONLY above 95% max HP. Counted at ' +
            '35% uptime — an assumption, not a measurement: it is at its best on the opening ' +
            'turn and worth nothing once anything has hit you.',
    },
    'Shifting Hourglass': {
      // "Enter Heavy Stun for a turn. If Heavy Stun passes and you haven't lost
      // 20% of your HP, grants a 20% Dmg buff and DR. Capped at 5 uses."
      //
      // The stated numbers are real, but so is the cost: it spends a TURN, and
      // the payout is cancelled if you take a real hit while stunned. The engine
      // does not model a turn as lost damage, so counting this at face value
      // would make it look free. A third is the honest side to err on.
      uptime: 0.33, uptimeAssumed: true,
      effects: [
        { kind: 'dmgPct', value: 20 },
        { kind: 'dr',     value: 20 },
      ],
      note: '+20% damage and +20% DR, but Sands Of Time is an ACTIVE - 1 energy, 15 turn ' +
            'cooldown - and you spend the turn in Heavy Stun to get it, losing the buff ' +
            'entirely if you drop 20% HP while stunned. Capped at 5 uses a fight. Counted at ' +
            '33%: an assumption, and it does NOT charge you for the turn it costs.',
    },
    // Priceable: one stance in three is a flat 15% DR, and the stances rotate at
    // random, so the expectation is a third of it. The other two branches are
    // Resist per debuff taken (situational) and 5 Energy (worth real damage on a
    // pool-spending kit, but only on the turn it lands).
    'Ancient Insignia': {
      uptime: 1 / 3, uptimeAssumed: false,
      effects: [{ kind: 'dr', value: 15 }],
      note: 'Stances rotate at random every 3 turns: Rock is a flat 15% DR, so one turn in ' +
            'three is 5% on average. Paper (1 Resist per debuff taken) and Scissors (5 Energy) ' +
            'are real but not counted. Written in Stone can force a switch on a 12 turn cooldown.',
    },
    // Stated, and dismissed on the first pass because the figure is not a
    // percentage: "damage equal to your current Level x2" is 100 at level 50.
    'Darksigil': {
      kind: 'note',
      note: 'After you apply 6 DIFFERENT statuses, it fires a Dark Orb for Level x2 damage ' +
            '(100 at level 50) and puts 2 Vulnerable and 2 Weakened on everything. Not counted: ' +
            'it is one burst per six statuses, and the engine does not simulate a rotation long ' +
            'enough to say how often that happens. It pairs with a status kit and with Chaos ' +
            'Orb, and it is dead weight on a kit that applies nothing.',
    },
    // The biggest transformation of any artifact, and the first pass read its
    // "10%" and moved on.
    'Paranoxian Crux': {
      kind: 'note',
      note: 'Rewrites your health: max HP is cut by 75% - you keep 25% of your original HP ' +
            'as real health and the other 75% becomes Shield HP. ' +
            'Congeal Flesh restores 15xX% of the shield for X energy. Not counted, because the ' +
            'engine models HP but has no notion of Shield HP at all, and pretending the two are ' +
            'the same would badly misprice every tank build that wears this.',
    },
    'Arkhaia\'s Visage': {
      kind: 'note',
      note: 'Infernal Pledge links an enemy for 3 turns and SHARES the damage you take with it ' +
            '- 1 energy, 8 turn cooldown, so a bit over a third of a fight. Effectively a large ' +
            'defensive cooldown; not counted, because how much it saves depends on what is ' +
            'hitting you and the engine does not model incoming damage.',
    },
    "Heaven's Authority": {
      kind: 'note', party: true,
      note: 'Calling Light (3 energy) summons a Sheea with 50 base HP - Saint, Paladin or ' +
            'Elementalist at random - whose damage and health scale like a Skeleton\'s, and it ' +
            'gains its full Super Class kit if you carry the matching weapon type. Two of them ' +
            'below 20% HP. Not counted: the engine scores your sheet, not an ally\'s.',
    },
    "Metrom's Amulet": {
      kind: 'note',
      note: 'On a kill, the OVERKILL damage becomes an AoE against everything else (20 damage ' +
            'into a 15 HP enemy gives a 5 base AoE). Not counted: it does nothing against a ' +
            'single target, which is what every number here measures, and it cannot damage ' +
            'Seraphon or Arkhaia at all.',
    },
    'Reality Watch': {
      kind: 'note',
      note: 'Chronos saves your HP and energy and rewinds to them 3 turns later, on a 12 turn ' +
            'cooldown. It will not save you if you die inside those 3 turns. Not counted: it is ' +
            'a survivability cooldown with no number attached to price.',
    },
    // Handled as a proc rather than a flat ability - its value depends on how
    // much the KIT applies statuses, which a fixed number cannot express. Listed
    // here too so neither table has a hole in it.
    'Chaos Orb': {
      kind: 'note', seeProcs: true,
      note: '33% chance to apply an extra random status whenever you apply one. Counted under ' +
            'Procs, where it can be scaled by how status-heavy the kit actually is.',
    },
    'Celestial Emblem': {
      kind: 'note', trap: true,
      note: 'This one is a DOWNSIDE. Fighting a Goblin, Night Raider, Sentient Darkness, Star ' +
            'Slime or Arkhaia while wearing it makes that enemy EMPOWERED with extra effects. ' +
            'It does nothing good for your own sheet, and against Arkhaia specifically it makes ' +
            'the fight harder.',
    },
    "Narthana's Sigil": {
      kind: 'note', party: true,
      note: 'When you heal 270 HP it deals damage and heals your allies for the same amount. ' +
            'Not counted: the amount is written as "X (scales on level)" and never stated. On ' +
            'a healer in a party it is doing real work these numbers miss.',
    },
  };

  // ── MARK ABILITIES ────────────────────────────────────────────────────────
  // The mark slot used to be Venia, always, for Permuth's x1.4 - which the
  // search no longer scores as permanent. Astra is the community's healer and
  // tank pick ("optional, but versatility"), and its Utor is a real number:
  // 20-40% of max HP back every 7 turns for 2-4 stars, scaled by BOTH healing
  // stats. Priced as a share of max HP a turn on the sustain figure.
  const MARK_ABILITIES = {
    'Astra': {
      effects: [{ kind: 'healPctPerTurn', value: 33 / 7 }],
      note: 'Utor restores 20-40% of max HP every 7 turns (2-4 stars), scaled by incoming and ' +
            'outgoing healing - counted as the middle roll; Edo is a random team buff, not counted',
    },
    'Venia': {
      effects: [],
      note: 'Permuth: 5% of your HP for a random 40% stat buff, 3 turns every 10 - not in the search ' +
            'totals (see K.PERMUTH); the constellation is a crit-and-status engine with no number to price',
    },
  };

  // ── HP STANCE ─────────────────────────────────────────────────────────────
  // Where a build wants to sit on its own health bar, and which items care.
  //
  // Four classes have passives that pay you for being HURT, and one artifact
  // pays you only for being untouched. Pricing both at a fixed uptime is wrong
  // in both directions at once: Stellian Core's "above 95% of your Max HP" is
  // worth almost nothing to a Berserker, whose Bloodlust heals only below 50%
  // and whose Rage lowers its Defense, and Molten Carapace's "below 40% HP" is
  // worth far more to that same build than to anything else. The engine used
  // to hand Stellian Core to a Berserker on all 36 rolls.
  //
  // Only a CLASS sets the stance. A race can want the same thing - Estella's
  // Hyper Rage is "below 50% health only" - but a race is an incentive and a
  // class is a commitment, and inferring a whole play pattern from a race would
  // be reading far more into it than it says.
  const HP_STANCE = {
    'Berserker (Ch)': { side: 'low', passive: 'Bloodlust',
      why: 'heals you only while you are below half health, and the Rage that keeps its stacks ' +
           'raises your aggro and lowers your Defense, so the build spends the fight hurt' },
    'Impaler (Ch)': { side: 'low', passive: 'Bloody Berserker',
      why: '1% damage for every 1% of HP missing, up to 100% at 1 HP' },
    'Brawler (N)': { side: 'low', passive: 'Bruiser',
      why: '10% DR and 30% Speed while under 50% max HP, lost the moment you heal above it' },
    'Darkwraith (Ch)': { side: 'low', passive: 'Spirit Wraith',
      why: 'summons gain 6% lifesteal that is paid to you, and only while you are under 50% HP' },
  };

  // Items whose passive is gated on an HP threshold, and which side of it.
  const HP_GATED = {
    'Stellian Core':   { needs: 'high', threshold: 95, text: 'only above 95% of max HP' },
    'Molten Carapace': { needs: 'low',  threshold: 40, text: 'only below 40% HP' },
  };

  // Both figures are assumptions, and are labelled as such wherever they are
  // used. `agree` is not 1: even a build committed to fighting hurt spends the
  // first turns at full health. `conflict` is not 0: you do start the fight
  // topped up, and one opening turn is worth something.
  const HP_GATE_UPTIME = { agree: 0.8, conflict: 0.05 };

  // What a build's stance is, and why. `committed` is the thing that matters:
  // it is true only when the CLASS is built to fight hurt.
  function hpStance(klass, race) {
    const cls = HP_STANCE[klass];
    const sources = [];
    if (cls) sources.push({ owner: klass, passive: cls.passive, why: cls.why });
    // Recorded either way, so the write-up can say "and your race wants this too".
    if (race === 'Estella (24%)') {
      sources.push({ owner: race, passive: 'Hyper Rage', why: '25% damage below 50% health' });
    }
    // `raceSide`: a race never COMMITS a build to fighting hurt, but it can make
    // the opposite side contradictory (see hpGateFor).
    return { side: cls ? cls.side : null, committed: !!cls, sources,
             raceSide: race === 'Estella (24%)' ? 'low' : null };
  }

  // The uptime an HP-gated passive really gets on THIS build, and a sentence
  // saying why it is not the number written in the table.
  function hpGateFor(name, stance, declared) {
    const gate = HP_GATED[name];
    if (!gate || !stance) return null;
    if (!stance.committed) {
      // Reported from play: the AI picked Estella for Hyper Rage ("below 50%
      // health only") and, on the same build, Stellian Core ("only above 95%").
      // A race does not commit a build to fighting hurt, so its own passive is
      // left where it is - but an item that needs the OPPOSITE side is advice
      // arguing with itself, and is counted at the conflict uptime.
      if (!stance.raceSide || gate.needs === stance.raceSide) return null;
      const src = stance.sources.find(s => s.passive === 'Hyper Rage') || stance.sources[stance.sources.length - 1];
      return {
        uptime: HP_GATE_UPTIME.conflict, agrees: false, declared,
        why: name + ' is gated ' + gate.text + ', the opposite of what ' + src.owner + ' is picked for (' +
             src.passive + ': ' + src.why + '). Counted at ' + Math.round(HP_GATE_UPTIME.conflict * 100) +
             '% uptime: you are there for the opening turn and then leaving.',
      };
    }
    const agrees = gate.needs === stance.side;
    const uptime = agrees ? HP_GATE_UPTIME.agree : HP_GATE_UPTIME.conflict;
    const who = stance.sources[0];
    return {
      uptime, agrees, declared,
      why: agrees
        ? name + ' is gated ' + gate.text + ', and ' + who.owner + ' is built to fight there (' +
          who.passive + ': ' + who.why + '). Counted at ' + Math.round(uptime * 100) +
          '% uptime instead of the ' + Math.round((declared ?? 1) * 100) + '% a neutral build gets.'
        : name + ' is gated ' + gate.text + ', which is the opposite of what ' + who.owner +
          ' wants (' + who.passive + ': ' + who.why + '). Counted at ' + Math.round(uptime * 100) +
          '% uptime instead of ' + Math.round((declared ?? 1) * 100) + '%: you are there for the ' +
          'opening turn and then actively leaving.',
    };
  }

  // ── WHY THIS RACE, FOR THIS BUILD ─────────────────────────────────────────
  // A race's general blurb is true and often irrelevant. Reported from play:
  // "Corvolus - highest base Arcane in the game" was printed on a Strength
  // Carnage build that gets nothing from Arcane. So the reason is read off what
  // the race actually does for THIS build: its priced passives that are live
  // here, its setup moves that pay in the opener, and a base stat of +3 or more
  // on a stat the build uses (the best move's scaling, or anything invested).
  // Null when none apply; the caller then says so instead of borrowing a reason.
  function raceReasonFor(build, ctx, data) {
    const race = build && build.race;
    if (!race || !ctx) return null;
    const parts = [];
    const move = ctx.burstMove || ctx.bestMove || null;
    const moveType = move ? String(move.moveType || '') + ' ' + String(move.element || '') : '';
    for (const p of ((ctx.passiveList || {}).known || [])) {
      if (p.owner !== race || p.kind === 'note' || p.kind === 'bugged' || p.whenWeapon) continue;
      if (p.when && move && !p.when.test(moveType)) continue;
      parts.push(p.name + (p.note ? ' (' + p.note + ')' : ''));
    }
    for (const rt of (ctx.rotation || [])) {
      const su = (ctx.setups || []).find(s => s.move === rt.move);
      if (!su || su.owner !== race) continue;
      const pays = rt.gain > 0 && (!rt.elements || rt.elements.test(moveType));
      if (pays || su.kind === 'dr' || su.kind === 'partyDr') parts.push(rt.move + ' in the opener');
    }
    const block = ((data && data.races) || {})[race] || {};
    const scaling = String((move && move.scaling) || '').toUpperCase();
    const LABEL = { str: 'STR', arc: 'ARC', end: 'END', lck: 'LCK', spd: 'SPD' };
    const used = Object.keys(LABEL).filter(k => (block[k] || 0) >= 3 &&
      (scaling.indexOf(LABEL[k]) !== -1 || ((build.invested || {})[k] | 0) > 0));
    if (used.length) parts.push('base ' + used.map(k => LABEL[k] + ' +' + block[k]).join(', ') + ' on a stat this build uses');
    return parts.length ? parts.join('; ') : null;
  }

  // ── COVENANTS ─────────────────────────────────────────────────────────────
  // Four covenants, unlocked at level 10 and ranked 1-20. `covenantItems` is
  // four EMPTY objects, so a covenant hands out no stats whatsoever: the only
  // thing that moves the site's own numbers is covenantBonuses, which has a
  // single entry in it. Everything else a covenant gives is an ABILITY - a
  // passive or a move - which is exactly why the slot was left blank on every
  // build the engine has ever produced. Nothing it could measure ever changed.
  //
  // `fit` mirrors CORRUPTION's shape: context in, a score and a reason out. It
  // is only ever a TIE-BREAK (see pickCovenant), so it cannot overturn a real
  // measured gap - Way of Life's outgoing healing still wins on a healer
  // whatever the prose here says.
  const COVENANT_MIN_LEVEL = 10;
  // The engine builds the finished article everywhere else - max gear tier, max
  // weapon tier - so it assumes max covenant rank and states the assumption.
  // Rank matters more here than tier does anywhere: rank 20 is the whole reason
  // to commit to one covenant rather than dabble in it, and every build is
  // written for somebody who has got there.
  const COVENANT_ASSUMED_RANK = 20;
  // Two bosses you cannot HOST without the matching rank 20 blessing. Joining
  // somebody else's fight is still possible, so this is a strong steer with a
  // stated reason rather than a hard rule.
  const COVENANT_BOSS_HOST = {
    'Seraphon': 'Church of Raphion',
    'Arkhaia':  'Cult of Thanasius',
  };

  const COVENANTS = {
    'Cult of Thanasius': {
      blurb: 'The damage covenant: a real attack, an execute, and energy off kills.',
      fit: (c, spec) => {
        const bits = [];
        let score = 40;
        if ((spec && spec.boss) === 'Arkhaia') {
          bits.push('rank 20 is what lets you teleport to and HOST Arkhaia at all - without it ' +
                    'you are waiting on somebody else to open the fight');
          score += 60;
        }
        if (/damage|burst|crit|status/.test(c.goal || '')) {
          score += 25;
          bits.push('Death Curtain is a 6x2 Dark attack scaling on STR/75 AND ARC/75, which is a ' +
                    'real move in a damage rotation rather than a footnote');
        } else {
          bits.push('Death Curtain is measured above alongside the rest of your kit');
        }
        const st = c.stats || {};
        if (st.str && st.arc && Math.min(st.str, st.arc) >= 0.4 * Math.max(st.str, st.arc)) {
          score += 10;
          bits.push('it scales on both Strength and Arcane, and this build carries both');
        }
        bits.push('Soul Absorb outright executes anything under 5% max HP (2.5% on a boss) from ' +
                  'rank 1, and Internal Corruption refunds 2 energy per kill from rank 5');
        return { score, why: bits.join('; ') + '.' };
      },
      unpriced: [
        ['Internal Corruption (r5)',
         '+2 energy every time you kill something, +1 when a summon gets the kill. Not counted: ' +
         'nothing here models a fight running long enough to bank kills.'],
        ['Dark Inversion (r15)',
         'Dark and Hex attacks deal 10% less to you, and any hit over 20% of your max HP gives 1 ' +
         'energy. Not counted: the DR figure above is block damage reduction, which is not ' +
         'element-gated, and folding an element-specific number into it would overstate it ' +
         'against everything that is not Dark or Hex.'],
        ['Arkhaia (r20)',
         'Grants the ability to teleport to and host Arkhaia. Not a number, but it decides ' +
         'whether you can start the fight at all.'],
      ],
    },
    'Church of Raphion': {
      blurb: 'The support covenant: cleanse, a damage-reduction buff and a shield.',
      fit: (c, spec) => {
        const bits = [];
        let score = 30;
        if ((spec && spec.boss) === 'Seraphon') {
          bits.push('rank 20 is what lets you teleport to and HOST Seraphon at all - without it ' +
                    'you are waiting on somebody else to open the fight');
          score += 60;
        }
        if (/tank|heal|party/.test(c.goal || '')) {
          score += 30;
          bits.push('Holy Light is a 5% DR buff, a 4 turn regen and a 20 HP shield scaling on ' +
                    'END/100 - which is what this build is already trying to do');
        }
        if ((spec && spec.play) === 'team') {
          score += 15;
          bits.push('Bless cleanses a teammate and heals them 2% per debuff removed, and ' +
                    'Spreading Grace hands an ally +1 energy off your meditation');
        } else {
          bits.push('most of what it gives points at other people, which is worth much less alone');
        }
        return { score, why: bits.join('; ') + '.' };
      },
      unpriced: [
        ['Supporting Light (r5)',
         'Buffing a target recovers some of your HP and grants damage reduction for 2 turns. ' +
         'Not counted: neither amount is ever stated.'],
        ['Spreading Grace (r15)',
         'Meditating gives one ally +1 energy, and being hit mid-meditation bursts healing across ' +
         'the team. Not counted: the heal has no number and the energy goes to somebody else.'],
        ['Seraphon (r20)',
         'Grants the ability to teleport to and host Seraphon. Not a number, but it decides ' +
         'whether you can start the fight at all.'],
      ],
    },
    'Way of Life': {
      blurb: 'The healer covenant, and the only one whose bonus the site itself counts.',
      fit: c => {
        const bits = ['Lifebound is a flat +15% outgoing healing from rank 5, and it is the ONE ' +
                      'covenant bonus the site scores itself - the healing number above already ' +
                      'includes it'];
        let score = 25;
        if (/heal|party|tank/.test(c.goal || '')) {
          score += 45;
          bits.push('Lesser Heal scales on outgoing healing, so the two compound');
        } else {
          bits.push('outgoing healing does nothing for what this build is being scored on');
        }
        return { score, why: bits.join('; ') + '.' };
      },
      unpriced: [
        ['Graced One (r15)',
         'Lesser Heal heals for more. Not counted: how much more is never stated.'],
        ['Blessing of Life (r20)',
         'Doubles ALL passive regen in a fight, plus 1% every 3s out of combat. Not counted: ' +
         'passive regen is not modelled here at all.'],
        ['Gatherer (r1)',
         'A chance at double ingredients when collecting. Nothing to do with a fight.'],
      ],
    },
    'Blades of the World': {
      blurb: 'The gold covenant. One attack, one death save, and the rest is economy.',
      fit: c => {
        const bits = ['Gilded Strike is a 12 base Holy attack on STR/75, counted above with the ' +
                      'rest of your kit - its GOLD effect does nothing on a boss, but the damage ' +
                      'still lands'];
        let score = 20;
        if (/tank/.test(c.goal || '')) {
          score += 15;
          bits.push('Blessing of Survival at rank 20 is a Mulligan: reaching 0 HP leaves you ' +
                    'alive on 0.1 HP for one more turn, which is worth the grind on a build ' +
                    'whose job is not dying');
        } else {
          bits.push('Blessing of Survival at rank 20 is a Mulligan - one extra turn at 0.1 HP');
        }
        bits.push('everything else is gold, merchant prices and questboard access, which no build ' +
                  'score can see');
        return { score, why: bits.join('; ') + '.' };
      },
      unpriced: [
        ['Blessing of Survival (r20)',
         'Reaching 0 HP leaves you alive at 0.1 HP for one more turn. Not counted: it is worth a ' +
         'great deal on a solo boss attempt and nothing at all on a fight you were never going to ' +
         'lose, and this engine cannot tell those two apart.'],
        ['Avarice (r15)',
         '+30% gold and roughly 30% off the mysterious merchant. Real money, no combat effect.'],
        ['Mercenary (r1)',
         '+50% from guild requests and triple potion rewards. Economy, not combat.'],
      ],
    },
  };

  // ── PROCS ─────────────────────────────────────────────────────────────────
  // Thirteen items state a percentage chance to do something. None of them were
  // counted anywhere, and a chance with a stated number is exactly the kind of
  // thing an engine should be turning into an expected value.
  //
  // The split that matters is whether the game states what HAPPENS on the proc,
  // not just how often. Dust Devil's Eye is the clearest case: "5% chance to
  // proc, hits the target 3 additional times - the extra 3 hits have their own
  // base damage and scaling." The rate is stated and the payload is not, so its
  // expected damage cannot be computed without inventing the missing half. It is
  // reported instead, with that reason attached.
  //
  //   chance    stated probability, 0-1
  //   per       what the chance is rolled against ('hit', 'turn', 'status')
  //   kind      what it grants, when that is priceable, else 'note'
  //   why       for an unpriced proc, what is missing - never left as a shrug
  //   trap      the proc is a NET NEGATIVE and the item is a mistake to wear
  const PROCS = {
    'Chaos Orb': {
      chance: 0.33, per: 'status', kind: 'extraStatus',
      note: 'When you apply a status, 33% chance to apply another random one. Worth more the ' +
            'more statuses your kit applies, and worth nothing on a kit that applies none.',
    },
    "Dust Devil's Eye": {
      chance: 0.05, per: 'hit', kind: 'note',
      why: 'the three extra hits are stated to have "their own base damage and scaling", and ' +
           'the game never says what those are - so the rate is known and the payload is not',
      note: '5% on hit for 3 additional hits. Likely a real damage gain; it cannot be sized here.',
    },
    'Everbeating Drums': {
      chance: 0.20, per: 'hit', kind: 'note',
      why: 'it deals "a portion" of the damage to all enemies and the portion is never stated',
      note: '20% per attack to splash. Nothing for a single target either way.',
    },
    'Vastic Glaive': {
      chance: 0.125, per: 'hit', kind: 'note',
      why: 'the proc picks an effect from your HIGHEST stat, and three of the five branches ' +
           '(bomb damage, the heal, the bugged SPD buff) carry no number',
      note: '12.5% on hit, 16.6% as a Vastayan. On a Luck build the branch is +80% crit chance ' +
            'for one attack, which is the only branch with a figure attached.',
    },
    'Eroded Blade': {
      chance: 0.10, per: 'hit', kind: 'note',
      why: 'energy is only worth damage on moves that spend the whole pool, and how often this ' +
           'lands on one of those depends on a rotation the engine does not simulate',
      note: '10% on hit to steal 1 NRG, at most twice a turn.',
    },
    "Rabbit's Foot": {
      chance: 0.33, per: 'turn', kind: 'note', trap: true,
      why: 'two of its three rolls hurt you',
      note: 'Every turn: 33% for a 5% Luck and Speed boost, 33% for 2 Cursed ON YOURSELF, and ' +
            '33% for 1 Cursed and 1 Hex on yourself. Two rolls in three are a downside, so the ' +
            '+5 Luck and +5 Speed on the sheet is not what you are actually buying.',
    },
    'Spore Root':           { chance: 0.30, per: 'hit', kind: 'note',
      note: '30% to apply 2 Weakened when blocking a melee attack, on top of 2 Poison.' },
    'Sanguine Fang':        { chance: 0.25, per: 'hit', kind: 'note',
      note: '25% on hit to heal 10% of the damage dealt.' },
    'Shattered Clock Hand': { chance: 0.30, per: 'hit', kind: 'note',
      note: '30% on Strike to reduce all your cooldowns.' },
    'Dust Storm':           { chance: 0.10, per: 'hit', kind: 'note',
      note: '10% to phase through an attack entirely.' },
  };

  // Expected extra statuses per turn from a proc like Chaos Orb. The chance is
  // rolled per status applied, so a kit that applies none gets nothing - which
  // is the whole point of measuring it against the kit rather than flat.
  function procStatusGain(gearNames, load) {
    const out = { extraPerTurn: 0, from: [] };
    for (const name of gearNames || []) {
      const p = PROCS[name];
      if (!p || p.kind !== 'extraStatus') continue;
      const gain = (load && load.applying ? 1 : 0) * p.chance;
      if (!gain) continue;
      out.extraPerTurn += gain;
      out.from.push({ name, chance: p.chance, note: p.note });
    }
    return out;
  }

  // `kind: 'bugged'` is a THIRD state, and it exists because the other two both
  // gave the wrong answer.
  //
  //   priced     the engine has a number and can weigh it
  //   note       the engine has no number, so it is reported and never scored -
  //              but it is still assumed to be worth SOMETHING, and the capstone
  //              picker deliberately prefers an unpriced real ability over stat
  //              nodes the build has already been measured not to want
  //   bugged     it does not work in game. Worth nothing, and specifically must
  //              not be picked up by that "unpriced beats stats" fallback, which
  //              is exactly how a Saint was spending 5 of its 35 mastery points
  //              on Piercing Grace.
  // Does this rule give the engine a number? A plain rule needs a value; a
  // `multi` one (Overload, One For All) needs a value on at least one effect.
  // optimize.js's passed-over reasons, explain.js's "N of M priced" count and
  // the tests all ask this one question.
  function masteryRulePriced(rule) {
    if (!rule || rule.kind === 'note') return false;
    if (rule.value != null) return true;
    return rule.kind === 'multi' && (rule.effects || []).some(ef => ef && ef.value != null);
  }

  // How much of a long fight an Assassin spends attacking out of Invisible:
  // "not invisible half the time" (owner, 2026-09-11). Shared by everything
  // gated on that one state - Shadow Master's +30 and Stealth Strike's +100
  // (MOVE_CONDITIONAL_DMG) - so the two can never disagree about it. The
  // opener is always the invisible hit, so both are counted in full there.
  const INVISIBLE_UPTIME = 0.5;

  const MASTERY_ABILITIES = {
    // ── does not work in game ────────────────────────────────────────────────
    'Piercing Grace':       { kind: 'bugged',
                              note: 'the game says Cursed would only negate 75% of your healing ' +
                                    'instead of 100% - written before Cursed was reworked to halve ' +
                                    'healing. Reported by the site owner as BUGGED and ' +
                                    'non-functional, so it is worth nothing and the 5 points it ' +
                                    'costs go elsewhere. Remove this entry if it is ever fixed.' },

    // ── close to unconditional ───────────────────────────────────────────────
    'Element Mastery':      { kind: 'dmgPct', value: 15, uptime: 0.95,
                              note: '+15% to magic, fire, nature, holy, dark and ice — a caster\'s whole kit' },
    'Cursed Fists':         { kind: 'dmgPct', value: 10, uptime: 1,
                              note: '+10% to all Darkwraith and Darkbeast skills, and +20% crit chance on strikes' },
    // Owner (2026-09-11): assume the Shadow Form setup happens when nuking, so
    // all 30% is up on the opener. The 0.5 uptime still governs the sustained
    // figure, where you are not invisible half the time.
    // Since Withered Grove §12 the 30 is ADDED to Shadow Form's own +20 in the
    // opener's one damage-bonus sum (+50, not x1.20 x 1.30): the setup buffs
    // and `openerDmgPct` are terms of that sum (optimize.js evaluate), exactly
    // as the site's MASTERY_ADDS_TO_BASE merges the two rows.
    'Shadow Master':        { kind: 'dmgPct', value: 30, uptime: INVISIBLE_UPTIME, openerFull: true,
                              note: '+30% while invisible — all of it on a nuke fired out of Shadow ' +
                                    'Form, half a rotation over a long fight' },
    'Oppression':           { kind: 'dmgPct', value: 25, uptime: 0.6,
                              note: '+5% per unique status on the target, capped at 5 — needs them applied first' },
    'Energy Manipulator':   { kind: 'dmgPct', value: 22.5, uptime: 0.6,
                              note: '+3.75% per energy held, +22.5% at 6 — and it reads CURRENT energy, so ' +
                                    'spending on the hit lowers it' },
    'Unending Flow':        { kind: 'dmgPct', value: 50, uptime: 0.45,
                              note: '+5% per consecutive attacking turn to +50%, and a turn without damage resets it' },
    'Blood Mastery':        { kind: 'dmgPct', value: 25, uptime: 0,
                              note: 'currently does nothing — the passive it modifies was reverted' },

    // ── conditional on a status you have to apply ────────────────────────────
    // `move`: the ability is that one move's upgrade, so its percentage is a
    // term of THAT move's sum only (optimize.js evaluate, ma.moveDmg) - never
    // of every move's, which is how Blaze Proficiency once lifted Lightning
    // Crash. builder.js prices Blaze and Blazing Barrage Proficiency the same
    // way (getMoveInnateTerms). `uptime` is then only the condition's share
    // (a burning target, a poisoned one), never "how often the move is used".
    'Vital Strike':         { kind: 'dmgPct', value: 20, uptime: 0.6,
                              note: '+20% against bleeding targets — reliable once your kit applies Bleed' },
    'Poison Fan Proficiency':      { kind: 'dmgPct', value: 10, uptime: 0.6, move: 'Poison Fan',
                              note: '+10% on Poison Fan against poisoned targets' },
    'Crushing Strike Proficiency': { kind: 'dmgPct', value: 20, uptime: 0.55, move: 'Crushing Strike',
                              note: '+20% on Crushing Strike against vulnerable or weakened targets' },
    'Lightning Crash Proficiency': { kind: 'dmgPct', value: 20, uptime: 0.5, move: 'Lightning Crash',
                              note: '+20% on Lightning Crash against burning targets' },
    'Blaze Proficiency':    { kind: 'dmgPct', value: 30, uptime: 0.8, move: 'Blaze',
                              note: 'Blaze only: 15% always, doubled to 30% against a burning target — and it guarantees the Burn itself' },
    'Carnage Proficiency':  { kind: 'dmgPct', value: 20, uptime: 0.5, move: 'Carnage',
                              note: '+20% on Carnage against weakened, which the move itself applies, plus 15% while below 40% HP' },
    'Head Splitter Proficiency': { kind: 'dmgPct', value: 30, uptime: 0.35, move: 'Head Splitter',
                              note: '+30% on Head Splitter to low-health targets, and the move becomes full AoE' },
    'Intense Rage':         { kind: 'dmgPct', value: 60, uptime: 0.3,
                              note: '+60% below 30% HP, up from 40% — a real buff you have to nearly die for' },
    'Grand Guard':          { kind: 'dmgPct', value: 10, uptime: 0.7,
                              note: '+10% while at 40% DR or more, which a Citadel usually is' },
    'Cell Charge':          { kind: 'dmgPct', value: 50, uptime: 0.3,
                              note: '+50%, but it charges off 10 blocks or 20 dodges' },
    'Runic Shield':         { kind: 'dmgPct', value: 10, uptime: 0.4,
                              note: '+10% per block, Holy moves only, one turn each' },
    'Blood Eruption Proficiency': { kind: 'dmgPct', value: 20, uptime: 0.6,
                              note: '+20% for 3 turns after the move, and better scaling on it' },

    // ── single-move upgrades: real, but only on that one move ────────────────
    // value 0: the node itself adds nothing on top of the rewrite, so it is
    // priced (a Paladin measures the rewrite through the move) rather than an
    // unknown the capstone fallback would buy blind for a base Warrior.
    'Holy Crash Proficiency':   { kind: 'onSite', value: 0,
                              note: 'Holy Crash goes from 18 to 20 base, about +11% on that move alone, plus guaranteed Taunt on every target hit. A Paladin gets it as a move rewrite (MOVE_OVERRIDES), measured through the move; a base Warrior has no Holy Crash, so for it the node is worth nothing' },
    // Unconditional on their move, so always on there (`move` - see above).
    'Light Burst Proficiency':  { kind: 'dmgPct', value: 30, uptime: 1, move: 'Light Burst',
                              note: '+30%, on Light Burst alone' },
    'Bloody Burst Proficiency': { kind: 'dmgPct', value: 50, uptime: 1, move: 'Bloody Burst',
                              note: '+50% shard damage and a third shard, on Bloody Burst alone' },
    'Flame Drop Proficiency':   { kind: 'dmgPct', value: 25, uptime: 1, move: 'Flame Drop',
                              note: '+25% on Flame Drop, and up to another 40% off absorbed burn stacks (4% each, 10 max, not counted)' },
    // Against a burning target only - the same condition, and uptime, as
    // Lightning Crash Proficiency's.
    'Blazing Barrage Proficiency': { kind: 'dmgPct', value: 20, uptime: 0.5, move: 'Blazing Barrage',
                              note: '+20% and 2 blinded against a burning target, on Blazing Barrage alone' },
    'Call Skeleton Proficiency':   { kind: 'dmgPct', value: 30, uptime: 0.4,
                              note: 'free to cast, and your NEXT skeleton gets +30% damage and +50% HP' },
    "Nature's Wrath":       { kind: 'dmgPct', value: 15, uptime: 0.6,
                              note: 'doubles Verdant Archer\'s damage buff from 15% to 30% a stack (still capped at 150%) - ' +
                                    'the extra 15% of the one stack Verdant Archer is counted at [assumed]' },
    'Rending Barrage Proficiency': { kind: 'dmgPct', value: 25, uptime: 0.5,
                              note: '+2.5% per combined Bleed stack, +25% at 10' },
    'Crucible Proficiency': { kind: 'dmgPct', value: 20, uptime: 0.6,
                              note: 'converts your combined defence buffs into a damage buff for 2 turns' },
    // "Increased strike damage from 20% to 40%": the greatsword's own +20% on
    // Strike (a weapon line, not counted) raised by 20 - on Strike only. A
    // Berserker is greatsword-only, so the gate is always met.
    'The Big Sword':        { kind: 'dmgPct', value: 20, uptime: 1, move: 'Strike',
                              note: 'Strike damage from +20% to +40% (greatsword only; a Berserker always has one) - ' +
                                    'the extra 20% on Strike alone, plus 7.5% lifesteal on strikes that is always on' },
    'Berserkin Time':       { kind: 'dmgPct', value: 15, uptime: 0.5,
                              note: '+15% per Bloodlust stack instead of 10%, and 5% DR per stack up to 80%' },

    // ── a percentage of your stats ───────────────────────────────────────────
    // Reworked (Lancer patch): no longer +100% against stunned enemies. `statPct`
    // multiplies the in-fight stat total, so the Luck half reaches crit chance.
    'Overload':             { kind: 'multi', uptime: 0.8,
                              effects: [{ kind: 'statPct', stat: 'str', value: 10 },
                                        { kind: 'statPct', stat: 'lck', value: 10 }],
                              note: '+10% Strength and +10% Luck for 3 turns whenever you use a move costing 2+ energy - ' +
                                    'Empowered Pierce, Discharge, Triple Stab and Rallying Shout all qualify, so it is up ' +
                                    'most of a fight [uptime assumed 0.8]' },

    // ── crit ─────────────────────────────────────────────────────────────────
    'Dark Smite Proficiency': { kind: 'critChance', value: 50, uptime: 0.3,
                              note: '+50% crit chance on Dark Smite, on top of its base 25%' },
    'Overcore':             { kind: 'note',
                              note: 'at 6 Darkcores your crits are upgraded a whole tier, which since the ' +
                                    'Withered Grove rework is +1 to the crit multiplier. Not modelled here' },

    // ── defensive and utility: real, but not a bigger hit ────────────────────
    'Holy Shield':          { kind: 'dr', value: 15, uptime: 0.4, party: true,
                              note: '+15% true damage resistance while guarding an ally — the whole ' +
                                    'point of it is that somebody else is being protected' },
    'Strategist':           { kind: 'dr', value: 25, uptime: 0.5,
                              note: '+5% DR per negative status on you, which stacks' },
    'High Endurance':       { kind: 'dr', value: 30, uptime: 0.3,
                              note: '+30% DR below 30% HP, and it bypasses DR ignorance' },
    'Prideful Heart':       { kind: 'dr', value: 20, uptime: 0.5, party: true,
                              note: 'Torrefy lets you take another 20% of an ally\'s damage for them — ' +
                                    'worth nothing solo and a great deal in a party' },
    // ── healing and sustain ──────────────────────────────────────────────────
    // `multi` is one capstone doing several things, each priced on its own kind.
    // `onSite` marks the half model.js already applies (All For One's incoming
    // healing is hard-coded in the site's pipeline): listed, never added twice.
    'One For All':          { kind: 'multi', uptime: 1,
                              effects: [{ kind: 'outHealPct', value: 50 }, { kind: 'dmgPct', value: -30 }],
                              note: '+50% outgoing healing on every heal, multiplicative, for -30% damage — ' +
                                    'the healer\'s capstone, and a straight loss on a build that does not heal' },
    'All For One':          { kind: 'multi', uptime: 1,
                              effects: [{ kind: 'lifestealPct', value: 20 },
                                        { kind: 'incHealPct', value: 40, onSite: true }],
                              note: '20% lifesteal on attacks and +40% incoming healing; the doubled regen ' +
                                    'is not modelled' },
    'Cleansing Prayer Proficiency': { kind: 'dr', value: 5, uptime: 0.4,
                              note: '1 Resist and a 5% DR buff for 2 turns on every cast' },
    'Holy Grace Proficiency': { kind: 'note',
                              note: '+25% regen for 3 turns — regen is per-turn healing this model has no turn loop for' },
    'Lasting Life':         { kind: 'incHealPct', value: 7.5, uptime: 0.8,
                              note: 'Deranged Fighter goes from 1% to 2.5% incoming healing per unique status on ' +
                                    'you — +7.5% at the five a self-poisoning, self-bleeding Impaler carries' },
    'Siphoning':            { kind: 'lifestealPct', value: 5, uptime: 0.8,
                              note: '5% lifesteal against bleeding targets, and an Impaler bleeds everything it touches' },
    'Lightspeed':           { kind: 'statFromStat', stat: 'spd', from: 'arc', value: 10, uptime: 0.6,
                              note: 'reworked: every Verdant Archer proc (a crit or a dodge) also grants Speed equal to ' +
                                    '10% of your Arcane for 3 turns - Speed that Stinger, Flourish and Perennial Canopy ' +
                                    'scale on at SPD/80. The old stacking autododge is gone. Counted at 60% uptime, the ' +
                                    'same as Verdant Archer [assumed]' },
    'Flourish Proficiency': { kind: 'statFlat', stat: 'spd', value: 23, uptime: 0.65,
                              note: 'Flourish gives a flat 48 Speed instead of 25 — the extra 23 is what ' +
                                    'this mastery is worth, and only while you are in the stance' },
    "Enrichment Proficiency": { kind: 'note', party: true,
                              note: 'the heal also scales on Speed and adds 15% of the target\'s max HP ' +
                                    'per turn — a party heal, worth nothing to your own sheet' },
    'Deep Focus':           { kind: 'note',
                              note: '+25% enchant proc chance — worth real damage on a proc enchant, ' +
                                    'but only as much as that enchant is worth' },
  };

  // ── MOVE OVERRIDES ──────────────────────────────────────────
  // A handful of moves do not use the damage and scaling printed on them. Some
  // masteries REPLACE both outright, and builder.js hard-codes the replacements
  // (toggleDmgDetail in builder.js). No multiplier can express that, so these rewrite the
  // move before it is scaled.
  //
  // Everything here was found by verify.js comparing move damage against the
  // live page — which is the whole reason that check now exists.
  //
  //   when(build)  -> is this override live for this build
  //   base/scaling -> what the move actually is when it is
  const MOVE_OVERRIDES = {
    // Blade Dancer rm1: Parry Master. 8 / STR-40 becomes 12 / STR-32.
    'Parry Counter': [{
      when: b => b.klass === 'Blade Dancer (N)' && (b.masteryNodes || []).includes('rm1'),
      base: 12, scaling: 'STR/32',
      note: 'Parry Master rewrites this move: 12 base and STR/32, not 8 and STR/40',
    }],
    // Stealth Strike is NOT here any more (2026-09-21). It used to be rewritten
    // to base 20 ("+100% if invisible" read as a doubled base). Under the
    // Withered Grove §12 formula that +100% is a term of the move's damage
    // bonus sum like any other buff - see MOVE_CONDITIONAL_DMG.
    // Blade Dancer rm2: Flowing Dance Proficiency raises the Speed half only (owner, 2026-09-27).
    'Flowing Dance': [{
      when: b => b.klass === 'Blade Dancer (N)' && (b.masteryNodes || []).includes('rm2'),
      scaling: 'STR/75 + SPD/50',
      note: 'Flowing Dance Proficiency raises its Speed scaling to SPD/50; STR/75 stays',
    }],
    // Arbiter's Mantle: the class rewrites two of its own moves, mastery or not.
    'Strike': [{
      when: b => b.klass === 'Arbiter (N)',
      base: 10, scaling: 'ARC/150',
      note: "Arbiter's Strike is 10 base scaling on Arcane, not the shared 5 on Strength",
    }],
    'Lookout': [{
      when: b => b.klass === 'Arbiter (N)',
      scaling: 'STR/75 + ARC/50',
      note: 'Arbiter adds ARC/50 on top of the printed scaling',
    }],
    // Crucible is three hits with two different shapes: hit 1 at 9 / STR-65, then
    // two more at 3.6 / STR-90 each, and hits 2-3 always land on the Vulnerable
    // hit 1 applies, which is worth a flat 1.20 (builder.js:4530-4540).
    // 2 x 3.6 x 1.20 = 8.64, expressed as one second part on its own scaling.
    // `hits` is how many hits the second part stands for: the site adds True
    // Flat (Blooming Eye) to each of the three (model.js trueFlatHits).
    'Crucible': [{
      when: () => true,
      base: 9, scaling: 'STR/65',
      second: { base: 8.64, scaling: 'STR/90', hits: 2 },
      note: 'three hits: 9 on STR/65, then two of 3.6 on STR/90, both hitting the ' +
            'Vulnerable that hit 1 applies for a flat 1.20',
    }],
    // Stinger is two attacks in one and its damage string, "5 + 10", parses as
    // nothing at all — so the move was being dropped from the search entirely.
    // Modelled as the two parts summed at their own scalings.
    // `partTypes`: the type each part DEALS - a Physical stab, Poison arrows.
    // Each part takes the damage-bonus sum of its own type (STR 110 on the
    // stab, ARC 110 on the arrows, the element-gated buffs and the boss's
    // resistance likewise), as builder.js's getDmgMulti per part does
    // (optimize.js evaluate, movePartTypes). Without it the whole move took
    // the Poison sum, and ARC 110 reached the stab.
    'Stinger': [{
      when: () => true,
      base: 5, scaling: 'ARC/75',
      second: { base: 10, scaling: 'ARC/70 + SPD/80', hits: 1 },
      partTypes: ['Physical', 'Poison'],
      note: 'two-part attack: a 5-base stab on ARC/75, then 10-base arrows on ARC/70 + SPD/80',
    }],
    // Lancer cm2, Discharge Proficiency: "Fires 4 smaller lightning
    // projectiles that can hit the same target. First hit at full damage,
    // second at 38%, subsequent hits at 1/3 damage." Four hits of
    // (Base + Flat) at those `ratios` - x2.05 in all - exactly as builder.js's
    // DMG calc prices it, True Flat on each of the four (model.js
    // trueFlatHits). verify.js reads the site's "4 hits — ... = N" total.
    'Discharge': [{
      when: b => b.klass === 'Lancer (N)' && (b.masteryNodes || []).includes('cm2'),
      ratios: [1, 0.38, 1 / 3, 1 / 3],
      note: 'Discharge Proficiency fires four projectiles: the first at full damage, the second at 38% and the last two at a third',
    }],
    // Paladin has no tree of its own and uses the Warrior tree, whose lm2 is
    // Holy Crash Proficiency. Patch: base damage becomes 20 (18 without it).
    // The site gates on the active tree's lm2 name, and a base Warrior reads the
    // same tree, so both classes are listed (verify.js caught the difference).
    'Holy Crash': [{
      when: b => (b.klass === 'Paladin (Or)' || b.klass === 'Warrior') && (b.masteryNodes || []).includes('lm2'),
      base: 20,
      note: 'Holy Crash Proficiency raises Holy Crash to 20 base (18 without it)',
    }],
  };

  // The written type of each part of a two-part attack whose parts deal
  // different types, or null. Read off the first live MOVE_OVERRIDES rule, as
  // the moveShape QUIRK below picks it.
  function movePartTypes(build, mv) {
    const rules = MOVE_OVERRIDES[mv && mv.name];
    if (!rules) return null;
    for (const rule of rules) {
      let live = false;
      try { live = !!rule.when(build); } catch (e) { live = false; }
      if (live) return rule.partTypes || null;
    }
    return null;
  }

  // ── MOVE-GATED CONDITIONAL DAMAGE ───────────────────────────
  // A move's OWN "+X% damage when ..." that the build meets through a setup in
  // its own kit. Under the Withered Grove §12 formula it is one more term of
  // that move's damage-bonus sum (optimize.js evaluate's P) - never a rewritten
  // base and never a factor of its own - weighted like every other conditional
  // term: `uptime` of it on the plain and sustained figures, and, with
  // `openerFull`, all of it on the opener the setup is cast for.
  //
  //   setup     the SETUP_MOVES entry that meets the condition; without it in
  //             the build's kit the term is worth nothing
  //   minLevel  the level that setup is learned at (the move itself may come
  //             later, but never earlier)
  //
  // builder.js prices the same term through its "Stealth Strike from Invisible"
  // switch (getDmgMulti): +100 on that one move, added to the sum.
  const MOVE_CONDITIONAL_DMG = {
    // Owner (2026-09-11): an Assassin fires this out of Shadow Form. "Increases
    // damage dealt by 100% if invisible while attacking" is an ordinary damage
    // increase, so +100 in the sum (2026-09-21; it used to double the base).
    'Stealth Strike': {
      value: 100, setup: 'Shadow Form', minLevel: 17, uptime: INVISIBLE_UPTIME, openerFull: true,
      note: 'fired out of Invisible (Shadow Form), its own "+100% if invisible" is +100% in its damage ' +
            'bonus sum, added beside Shadow Form\'s +20% (and Shadow Master\'s +30%) - not a doubled base. ' +
            'All of it on the opener, half over a long fight',
    },
  };
  // Is `rule` live for this build, given the setups its kit can cast?
  function moveConditionalLive(rule, build, setups) {
    if (!rule) return false;
    if (rule.minLevel && build && build.level != null && build.level < rule.minLevel) return false;
    return !rule.setup || (setups || []).some(su => su && su.move === rule.setup);
  }

  // ── WEAPON PASSIVES ─────────────────────────────────────────
  // Every weapon carries its series' passive, and none of them were counted.
  //
  // The effect: five of the thirteen series roll tier points and are otherwise
  // identical to the model, so the choice between them came down to whichever
  // one bestOfSlot happened to see first. Dragon won 81% of builds. Primordial's
  // flat +20% — the biggest unconditional damage bonus on any weapon in the game
  // — was invisible, and so was Blacksteel's +10% and Darkblood's +10%.
  //
  // Keyed by SERIES, because that is how the passives are written in the game
  // data: `itemPassives['Primordial']`, not `itemPassives['Primordial Spear']`.
  // Same shape as GEAR_PASSIVES otherwise.
  const WEAPON_PASSIVES = {
    'Primordial': { kind: 'dmgPct', value: 20, uptime: 1,
                    note: '+20% damage, unconditional — the largest flat weapon bonus in the game' },
    'Blacksteel': { kind: 'dmgPct', value: 10, uptime: 1,
                    note: '+10% damage, unconditional' },
    'Darkblood':  { kind: 'dmgPct', value: 10, uptime: 1,
                    note: '+10% damage, unconditional, and it reflects statuses back at the attacker' },
    'Blight':     { kind: 'dmgPct', value: 20, uptime: 0.55,
                    note: '+20% against Weakened or Vulnerable, and it applies Cursed while they are' },
    'Icerind':    { kind: 'dmgPct', value: 20, uptime: 0.45,
                    note: '+20% against Cold, which it can apply itself' },
    'Dragon':     { kind: 'dmgPct', value: 15, uptime: 0.45,
                    note: '+15% against Burning' },
    'Corealloy':  { kind: 'dmgPct', value: 15, uptime: 0.5,
                    note: '+5% damage per Energy, read AFTER the move spends it — so a big ' +
                          'dump move gets almost none of it' },
    'Jade':       { kind: 'note',
                    note: '+30% incoming and outgoing healing — excellent on a healer, nothing on a hit' },
    'Sandstone':  { kind: 'status', enemy: ['sundered'], uptime: 0.2,
                    note: '20% chance per attack to apply 2 Sundered - no damage of its own, it feeds ' +
                          'Cursed, Blight and Shattering' },
    'Sun':        { kind: 'note',
                    note: 'defence procs on hit, and the enemy Defense Down half is bugged' },
    'Ferrus':     { kind: 'note', note: 'no passive at all' },
  };

  // ── CLASS WEAPONS ─────────────────────────────────────────────────────────
  // No table in the game data says which class uses which weapon, so the engine
  // infers it from the class's passives ("Scholar Training … Staves"). That
  // works for classes whose kit names a weapon and fails silently for those
  // whose kit does not — an Assassin was being handed a sword.
  //
  // Entries here OVERRIDE the inference. Add a line whenever you see a class
  // given the wrong weapon; it is the cheapest correction in the whole engine.
  const CLASS_WEAPONS = {
    // Greatsword ONLY. The inference read its kit text - "The Big Sword",
    // "Sword Training" - as the `Sword` type and handed every Berserker build a
    // Primordial Sword, which the class cannot equip. "Greatsword" does not
    // match sword, so nothing was going to fix this except saying it.
    // Warrior and Blade Dancer are left to inference: nobody has told me what
    // they can hold, and guessing is how this went wrong in the first place.
    'Berserker (Ch)': ['Greatsword'],
    'Thief': ['Dagger'], 'Rogue (N)': ['Dagger'], 'Assassin (Ch)': ['Dagger'],
    'Ranger (Or)': ['Dagger'],
    'Martial Artist': ['Gauntlets'], 'Monk (Or)': ['Gauntlets'],
    'Brawler (N)': ['Gauntlets'], 'Darkwraith (Ch)': ['Gauntlets'],
    'Slayer': ['Spear'], 'Lancer (N)': ['Spear'], 'Impaler (Ch)': ['Spear'],
    'Wizard': ['Staff'], 'Elementalist (Or)': ['Staff'], 'Hexer (N)': ['Staff'],
    'Necromancer (Ch)': ['Staff'],
  };

  // ── UNAVAILABLE ───────────────────────────────────────────────────────────
  // Items the data tables carry that a player cannot actually use right now.
  // The builder keeps them on purpose — it doubles as a reference, and old
  // builds that were saved with them still have to load — but a build the
  // engine RECOMMENDS has to be one somebody can actually go and play.
  //
  // Excluded from every search, from the Advanced-options dropdowns, and named
  // in the answer if a request asks for one directly, so the exclusion is never
  // silent. To bring an item back when the game does, delete its line; nothing
  // else needs touching.
  //
  // test.js checks every name here still resolves against the game data, so a
  // typo fails loudly rather than quietly excluding nothing.
  const UNAVAILABLE = {
    // A whole main-weapon series, matched on `weapons[name].series`. Cheaper
    // and more durable than listing six names each, and it picks up any weapon
    // added to the series later.
    weaponSeries: {
      'Ivory':   'an Easter 2026 event weapon, and the event has ended',
      'Icerind': 'not usable in the current version of the game',
    },
    // Whole GEAR series, matched against `gearSeries[series]`, which is a list
    // of names rather than a field on each item - so this resolves differently
    // from weaponSeries above and needs its own key.
    gearSeries: {
      'Easter Gears':          'Easter event gear, and the event has ended',
      'Winter Solstice Gears': 'Winter Solstice event gear, and the event has ended',
    },
    // Individual gear / armour / artifact / enchant / offhand names.
    items: {
      // The offhand from the same dead event. Listed by name rather than by
      // series because `weaponSeries` matches main weapons only, and the
      // Icerind Shield is deliberately NOT assumed to share its weapons' fate.
      'Ivory Shield':    'an Easter 2026 event offhand, and the event has ended',
      'Dread Fang':      'not in the game yet',
      'Empty Blade':     'not in the game yet',
      'Faded Heirloom':  'not in the game yet',
      'Ring of Heroism': 'not in the game yet',
    },
  };

  // Things that DO exist and work, and that the builder is told not to
  // recommend anyway. Kept apart from UNAVAILABLE on purpose: that table means
  // "the game will not let you", and saying that about an item somebody can
  // equip right now would be a lie in the write-up.
  //
  // It is merged into the same lookup, so an entry here removes the item from
  // every search — gear, armour, artifact, weapon, enchant alike.
  const AVOID = {
    'Shadowy Crook':
      'excluded at the site owner\'s request. It was being handed to 22 of 180 optimised ' +
      'builds on its stat block alone, so this is not a no-op — no reason has been recorded ' +
      'here yet, and one belongs in this entry.',
  };

  // ── QUIRKS ────────────────────────────────────────────────────────────────
  // Item behaviour the data tables do not encode. Each entry registers itself
  // into the model's hooks. `when` decides whether it is live for a build.
  //
  // To add one: give it a name, say which hook it belongs to, and write the
  // maths. Nothing else in the engine needs to know it exists.
  const QUIRKS = [
    {
      name: 'Class and mastery move rewrites',
      hook: 'moveShape',
      note: 'Some masteries replace a move base damage and scaling outright rather than ' +
            'multiplying the result, so this runs before the scaling maths. Registered as a QUIRK ' +
            'rather than wired up in engine.js because QUIRKS are what every consumer of the model ' +
            'already walks — including verify.js, which is the one harness that has to see it.',
      apply: (build, shape) => {
        const rules = MOVE_OVERRIDES[shape && shape.move && shape.move.name];
        if (!rules) return null;
        for (const rule of rules) {
          let live = false;
          try { live = !!rule.when(build); } catch (e) { live = false; }
          if (!live) continue;
          const out = {};
          if (rule.base    !== undefined) out.base    = rule.base;
          if (rule.hits    !== undefined) out.hits    = rule.hits;
          if (rule.scaling !== undefined) out.scaling = rule.scaling;
          if (rule.ratios) out.ratios = rule.ratios;
          out._second = rule.second || null;
          // Why the move changed, in words. Without this the write-up can say
          // the numbers moved but not what moved them.
          out.note = rule.note || null;
          return out;
        }
        return null;
      },
    },
    {
      name: 'Stultus innate',
      hook: 'critChance',
      note: 'Stultus converts Speed to Crit Chance at 10 SPD = 1, capped at +100. ' +
            'The site does NOT floor this (builder.js:982), so 205 Speed is +20.5 crit, ' +
            'not +20 — flooring it here disagreed with the page on every Stultus build.',
      apply: (build, val, ctx) =>
        build.race === 'Stultus (20%)' ? val + Math.min(100, ctx.stats.spd / 10) : val,
    },
    {
      name: 'Vastic Glaive proc',
      hook: 'critChance',
      note: 'Vastic Glaive procs off your HIGHEST stat. The Luck outcome grants +80% crit ' +
            'on the next attack; the Speed outcome is bugged and does nothing. Keep Luck ' +
            'above Speed so the roll you actually get is the useful one.',
      apply: (build, val, ctx) => {
        if (!build.weapon || build.weapon.name !== 'Vastic Glaive') return val;
        if (!(build.buffs || {}).vasticProc) return val;
        const s = ctx.stats;
        const highest = Object.keys(s).reduce((a, b) => s[a] >= s[b] ? a : b);
        return highest === 'lck' ? val + 80 : val;
      },
    },
    {
      name: 'Ivory weapons',
      hook: 'critChance',
      note: 'Ivory weapons grant a flat +15% crit chance.',
      apply: (build, val) => val,   // already carried by weaponBonuses; listed for the reader
    },
    {
      name: 'Frozen Diadem',
      hook: 'critChance',
      note: '+5% crit while Cold, +10% while Iced — conditional, so only counted when ' +
            'the request implies the condition holds.',
      apply: (build, val) => {
        if (!(build.gear || []).some(g => g.name === 'Frozen Diadem')) return val;
        const b = build.buffs || {};
        return val + (b.diademIce ? 10 : b.diademCold ? 5 : 0);
      },
    },
    {
      name: 'Coagulated Finger Nail',
      hook: 'stat',
      note: 'Stacks 1.5 per stack onto every stat total once active.',
      apply: (build, val, ctx) => {
        if (!(build.gear || []).some(g => g.name === 'Coagulated Finger Nail')) return val;
        const st = (build.buffs || {}).coagStacks || 0;
        return val + st * 1.5;
      },
    },
  ];

  // ── CORRUPTION ────────────────────────────────────────────────────────────
  // Three forms. The choice follows from build SHAPE, and the shapes are
  // genuinely distinct, so this is decidable rather than a coin flip.
  //
  //   Tyranny    stances, shields, Condemned, party damage reduction
  //   Heresy     Force from crits, status application, Conversions
  //   Blasphemy  Notch — cheap moves bank it, a 3+ energy move spends it
  //
  // Each `fit` returns a score plus the reason it scored that way. Highest wins;
  // ties fall through in listed order.
  const CORRUPTION = [
    {
      form: 'Blasphemy',
      fit: c => {
        // Notch pays out when you have something expensive to dump it into.
        // Costs may be strings like "3+X" — parseInt, never `|0`, which reads
        // the game's biggest energy dumps as costing nothing.
        const cost = m => { const n = parseInt(String(m.cost), 10); return isNaN(n) ? 0 : n; };
        const big = c.moves.filter(m => cost(m) >= 3).length;
        const cheap = c.moves.filter(m => cost(m) <= 2).length;
        if (!big) return { score: 10, why: 'No 3+ energy move to spend a full Notch stack on.' };
        return {
          score: 60 + big * 12 + Math.min(cheap, 4) * 4,
          why: 'You have ' + big + ' move' + (big > 1 ? 's' : '') + ' costing 3+ energy. Cheap moves bank ' +
               'Notch and the expensive one consumes the whole stack for up to +30% damage plus a shield — ' +
               'which is exactly how this build already wants to play.',
        };
      },
    },
    {
      form: 'Heresy',
      fit: c => {
        const critty  = c.critChance >= 100;
        const statusy = c.moves.some(m => /bleed|burn|poison|ghostflame/i.test(m.effect || ''));
        let score = 25, bits = [];
        if (critty)  { score += 45; bits.push('crits grant Force once per turn, scaling with crit tier, and you are at ' + Math.round(c.critChance) + '% crit'); }
        if (statusy) { score += 30; bits.push('your moves apply statuses, which Dark Wing copies onto you for White Wing to detonate as Conversions'); }
        if (!bits.length) bits.push('neither high crit nor status application, so the Force economy stays starved');
        return { score, why: bits.join('; ') + '.' };
      },
    },
    {
      form: 'Tyranny',
      fit: c => {
        const tanky = c.goal === 'tank' || c.goal === 'party' || c.goal === 'heal';
        return {
          score: tanky ? 75 : 20,
          why: tanky
            ? 'Regent stance grants party damage reduction and redirects damage onto you, and Condemned makes ' +
              'your Subject take more damage from everyone — a defensive kit that scales with the team, not with your own damage.'
            : 'Its payoff is shields, party damage reduction and Condemned, which a pure damage build cannot cash in.',
        };
      },
    },
  ];

  // ── CORRUPTION DAMAGE ───────────────────────────────────────
  // Naming a form is only half an answer. The question people actually have is
  // "how much bigger does my hit get", so every form is also worked out as a
  // NUMBER and all three are shown side by side — pick the one you like, then go
  // and check it in game.
  //
  // Everything here comes from the mechanics text in the game data
  // (`corruptionForms`), quoted in the entry that uses it, so each number can be
  // traced back rather than taken on trust. Where the game states no number,
  // none is invented: it goes in `unknown` and stays out of the maths.
  //
  // Each entry returns:
  //   burst      multiplier on one prepared hit, best case
  //   sustained  multiplier on damage per turn averaged over a long fight
  //   ifCrit     conditional upside that depends on crossing a crit tier, or null
  //   lines      how the numbers were reached, shown with the build
  //   unknown    damage the form does that is deliberately NOT counted
  //   assumed    numbers the game does not state, listed so they can be tested
  //   steps      the extra turns getting into and using the form costs, which is
  //              what makes the in-form rotation a different rotation and not
  //              just the same one with a bigger number on the end. A step may
  //              carry `turns` when it spans several, and `isFinisher` when the
  //              step IS the payoff move rather than setup for it
  //
  // IMPORTANT: none of this feeds the optimiser's score. The build is chosen
  // first and the form afterwards, so an assumed number can never quietly
  // change which gear you were told to wear.

  // The numbers the game does not state. One place, so a single edit fixes
  // every line that uses one once somebody measures it in game.
  const CORRUPTION_ASSUMED = {
    // Condemned: "making the target take more damage from everyone". The game
    // never says how much. 10% is a placeholder, NOT a measurement.
    condemnedPct: 10,
  };

  // How long it actually takes to bank 100 Corrupt Energy and enter a form.
  // Reported from play, not from anything the game states — the game gives the
  // cost, never the rate.
  //
  // This is the single most important number about corruption and it was
  // missing: every in-form figure below is a state you reach around turn seven,
  // not an opener. A fight that ends sooner is a fight where the form never
  // happened at all, and the out-of-form rotation is the only one that ran.
  const CORRUPTION_ENTRY_TURNS = 7;

  // ── GEAR THAT ONLY PAYS INSIDE A FORM ─────────────────────────────────────
  // The build is settled before a form is chosen, so a bonus that needs both -
  // the item worn AND a particular form - had nowhere to live and was worth
  // nothing to either decision. This is that place.
  const FORM_GEAR = {
    'Ages Pages': {
      crit: 5, stacks: 2,
      forms: { Blasphemy: true, Tyranny: true, Heresy: false },
      why: 'spending Corrupt Power raises its crit once a turn, capped at 2 stacks by a bug. In ' +
           'Heresy, Corrupt Power is itself bugged, so it never fires there (owner, 2026-09-11)',
    },
    // Flat damage, not crit: +1 on every hit normally, +8 on the attack that
    // spends 60 Corrupt Power (once a turn, in a form; owner 2026-10-16, was
    // +5 / +40). Must equal builder.js CRYSTALLINE_SPIKE_FLAT / _SPEND_FLAT (a
    // test holds them together). Priced on the form nuke
    // as the ratio (per hit + 8) / (per hit + 1), since flat damage rides every
    // multiplier the hit has. Heresy is excluded for the same reason as Ages
    // Pages: Corrupt Power is bugged there.
    'Crystalline Spike': {
      flat: 8, base: 1,
      forms: { Blasphemy: true, Tyranny: true, Heresy: false },
      why: 'spending 60 Corrupt Power raises its flat damage from +1 to +8 per hit on that attack, ' +
           'once a turn. In Heresy, Corrupt Power is bugged, so it never fires there',
    },
    // TRUE Flat, the Spike's twin (Withered Grove §12): +5 on every hit
    // normally (model.js trueFlatDmg), +35 on the attack that spends 100
    // Corrupt Power (once a turn, in a form). True Flat is added after the
    // damage bonus sum and the crit, so the spend adds exactly 30 per hit to the
    // nuke - priced as (nuke + 30 x hits) / nuke. Not Heresy: Corrupt Power is
    // bugged there.
    'Blooming Eye': {
      trueFlat: 35, base: 5,
      forms: { Blasphemy: true, Tyranny: true, Heresy: false },
      why: 'spending 100 Corrupt Power raises its True Flat damage from +5 to +35 per hit on that attack, ' +
           'once a turn - added after every buff and the crit. In Heresy, Corrupt Power is bugged, so it never fires there',
    },
  };
  // What this form unlocks from the gear already on the build, and what that
  // crit is worth to this build's damage.
  // `perHit` is the per-hit damage of the move the form actually nukes with
  // (Blasphemy spends its Notch on the 3+ energy dump, not the best hit);
  // it defaults to the burst move's. `nuke` says which that is ('dump' or the
  // burst), so the True Flat inside the nuke's figure (evaluate's
  // burstTerms / dumpTerms) is left out of what a flat bonus scales, and a
  // True Flat spend knows the nuke's hits. `critMult` is up every turn in the
  // form; `flatMult` is one attack's worth and must only touch the nuke.
  //
  // True Flat is added after the sum, the statuses and the crit (§1), so no
  // factor here ever multiplies it: `critMult` (the form crit's ratio) and
  // `flatMain` (the Spike's) are ratios on the nuke's figure WITHOUT its True
  // Flat, and `trueFlatAdd` (the Eye's spend) is added after both.
  // `flatMult` and `mult` are what those come to on the whole out-of-form nuke,
  // for the write-up; corruptionDamage composes the parts, never the products.
  function formGearCrit(c, form, M, perHit, nuke) {
    let crit = 0, flatMain = 1, trueFlatAdd = 0;
    const critLines = [], flatLines = [];
    const terms = nuke === 'dump' ? c.dumpTerms : c.burstTerms;
    const total = nuke === 'dump' ? c.bestDump : c.bestBurst;
    // The True Flat inside the nuke's figure, and a ratio on the rest of it
    // (plus a True Flat added after) as a multiplier on the whole figure.
    const tf = terms && total > 0 ? Math.min(total, terms.trueFlat || 0) : 0;
    const onNuke = (main, add) => total > 0 ? ((total - tf) * main + tf + add) / total : main;
    for (const name of Object.keys(FORM_GEAR)) {
      const rule = FORM_GEAR[name];
      if (!(c.worn || []).includes(name)) continue;
      if (!rule.forms[form]) continue;
      if (rule.trueFlat) {
        // Needs the nuke's figure and its hit count.
        if (!terms || !(terms.tfHits > 0) || !(total > 0)) continue;
        const add = (rule.trueFlat - rule.base) * terms.tfHits / (terms.stunDiv || 1);
        trueFlatAdd += add;
        const m = onNuke(1, add);
        flatLines.push('**' + name + '** is worth **+' + Math.round((m - 1) * 1000) / 10 +
                       '%** on the form nuke: ' + rule.why + '.');
        continue;
      }
      if (rule.flat) {
        // Needs the nuke's per-hit damage; a two-part attack has none to add to.
        const per = perHit !== undefined ? perHit : c.burstPerHit;
        if (!(per > 0)) continue;
        // Flat rides the sum and the crit, True Flat does not: scale the rest.
        const r = (per + rule.flat) / (per + rule.base);
        flatMain *= r;
        const m = onNuke(r, 0);
        flatLines.push('**' + name + '** is worth **+' + Math.round((m - 1) * 1000) / 10 +
                       '%** on the form nuke: ' + rule.why + '.');
        continue;
      }
      crit += rule.crit * rule.stacks;
      critLines.push('**' + name + '** is worth **+' + (rule.crit * rule.stacks) +
                     ' crit** in this form: ' + rule.why + '.');
    }
    let critMult = 1;
    if (crit && M) {
      const before = M.expectedMultiplier(c.critChance || 0, c.critDmg || 2);
      const after  = M.expectedMultiplier((c.critChance || 0) + crit, c.critDmg || 2);
      critMult = before > 0 ? after / before : 1;
    } else {
      crit = 0; critLines.length = 0;
    }
    // Exactly 1 when no flat gear fired: (total - tf) + tf need not round back
    // to total, and a hair over 1 reads as "the worn gear pays" downstream.
    const flatMult = flatMain === 1 && !trueFlatAdd ? 1 : onNuke(flatMain, trueFlatAdd);
    if (!crit && flatMult === 1) return { crit: 0, mult: 1, critMult: 1, flatMult: 1, flatMain: 1, trueFlatAdd: 0, lines: [] };
    const mult = total > 0 ? ((total - tf) * critMult * flatMain + tf + trueFlatAdd) / total : critMult * flatMult;
    return { crit, mult, critMult, flatMult, flatMain, trueFlatAdd, lines: critLines.concat(flatLines) };
  }

  // The True Flat inside the figure a form's multiplier is taken on - the
  // burst, or the plain hit when there is none (corruptionDamage's `base`) -
  // and `fig` scaled by `mult` everywhere but its True Flat `tf`. A form's
  // status (Condemned) or crit (Heresy's Light Force) multiplies the hit's
  // main figure only; True Flat is added after both (§1).
  function formBaseTrueFlat(c) {
    if (c.bestBurst) return Math.min(c.bestBurst, (c.burstTerms && c.burstTerms.trueFlat) || 0);
    return Math.min(c.bestHit || 0, c.hitTrueFlat || 0);
  }
  function scaleButTrueFlat(fig, tf, mult) {
    const t = Math.max(0, Math.min(fig, tf || 0));
    return (fig - t) * mult + t;
  }

  // Blasphemy's Notch at a full stack: "10% at 1 Notch, scaling to 30% at your
  // cap" (builder.js notchDmgPct).
  const NOTCH_FULL_PCT = 30;
  // The dump (the best 3+ energy move) with `add` more in its damage-bonus sum
  // (§12). evaluate records what the dump's figure was made of in
  // `c.dumpTerms`: its sum `pct`, and the True Flat inside it, which is added
  // after the sum and gains nothing. The crit share is left at the out-of-form
  // sum, so a crit-only term (Empowered Pierce) is very slightly understated
  // in form. An older ctx with no terms falls back to x(1 + add/100).
  function notchedDump(c, add) {
    const t = c.dumpTerms;
    if (!t) return c.bestDump * (1 + add / 100);
    const tf = t.trueFlat || 0;
    const now = Math.max(0, 1 + t.pct / 100);
    const ratio = now > 0 ? Math.max(0, 1 + (t.pct + add) / 100) / now : 1;
    return (c.bestDump - tf) * ratio + tf;
  }

  const CORRUPTION_DAMAGE = {
    Blasphemy: (c) => {
      // "Any move costing 0-2 NRG generates 1 Notch up to your cap. Any move
      // costing 3+ NRG consumes the entire stack instead." So the Notch cap is
      // the energy cap — which is exactly why Overflow is worth more here than
      // "+1 max energy" sounds.
      const cap = Math.max(1, c.energyCap || 5);
      const cost = m => { const n = parseInt(String(m.cost), 10); return isNaN(n) ? 0 : n; };
      const dumps = (c.moves || []).filter(m => cost(m) >= 3);
      if (!dumps.length) {
        return {
          burst: 1, sustained: 1, ifCrit: null,
          lines: ['No move in this kit costs 3+ energy, so there is nothing to spend a Notch stack on. ' +
                  'The form still banks Notch and still pays the holding Recoil for it.'],
          unknown: [], assumed: [],
          steps: [{ move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
                    note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                          CORRUPTION_ENTRY_TURNS + ' turns.' }],
        };
      }
      // "10% at 1 Notch, scaling to 30% at your cap." The bonus lands on the move
      // that SPENDS the stack, so it is worth what the best 3+ energy move is
      // worth - NOT what the build's best hit is worth. A kit whose nuke costs 2
      // (an Assassin's Poison Fan) gets nothing from this form no matter how hard
      // that nuke hits: 0-2 energy moves bank Notch, they never spend it.
      // Owner-stated, 2026-09-11.
      const base = c.bestBurst || c.bestHit || 0;
      const dumpName = (c.dumpMove && c.dumpMove.name) || dumps[0].name;
      // Withered Grove §12: the Notch's +30% is one more term of the dump's
      // damage-bonus sum, not x1.30 on the finished hit - with +100% of other
      // buffs already in the sum it is worth x1.15, not x1.30 (builder.js puts
      // the same +30 in getActiveDmgTerms). `bestDump` missing means an older
      // ctx: fall back to the flat +30% rather than silently reporting the form
      // as worthless.
      const inForm = c.bestDump != null ? notchedDump(c, NOTCH_FULL_PCT) : null;
      const burst = (inForm != null && base) ? Math.max(1, inForm / base) : 1 + NOTCH_FULL_PCT / 100;
      if (burst <= 1) {
        return {
          burst: 1, sustained: 1, ifCrit: null,
          lines: [
            'Notch is spent by a move costing **3+ energy**. This build\'s best hit is **' +
              ((c.burstMove && c.burstMove.name) || (c.bestMove && c.bestMove.name) || 'its nuke') +
              '**, which costs 0-2 - it banks Notch and never gets the bonus.',
            'Dumping the stack into **' + dumpName + '** instead lands ' + Math.round(inForm) +
              ' against ' + Math.round(base) + ' for the move you would rather use, so the +30% has ' +
              'nothing worth landing on here. Pick another form.',
          ],
          unknown: ['The Shield (5-25% of the hit) and the 1 NRG refunded per Notch, neither of which ' +
                    'changes the damage answer above.'],
          assumed: [],
          steps: [{ move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
                    note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                          CORRUPTION_ENTRY_TURNS + ' turns.' }],
        };
      }
      // A full stack takes `cap` cheap turns to bank and one turn to spend, so
      // over a long fight the bonus lands on one turn in cap+1.
      const sustained = 1 + (burst - 1) / (cap + 1);
      return {
        burst, sustained, ifCrit: null,
        nuke: 'dump',   // the in-form hit is the 3+ energy dump, not the best hit
        lines: [
          'Notch caps at your energy cap, which this build has at **' + cap + '**.',
          'Only a move costing **3+ energy** spends the stack for **+30% damage**, and here that is **' +
            dumpName + '**. Moves costing 0-2 bank Notch and never get the bonus, however hard they hit.',
          'The +30% is added into that hit\'s damage bonus sum with every other buff (Withered Grove), ' +
            'so it is worth less the more is already in the sum - not a flat x1.30 on the hit.',
          'Against what this build would otherwise open with, that is **+' +
            (100 * (burst - 1)).toFixed(1) + '%** on the turn it lands.',
          'Banking a full stack takes ' + cap + ' cheap turns, so over a long fight that is ' +
            '**+' + (100 * (sustained - 1)).toFixed(1) + '%** damage per turn, not +30%.',
        ],
        steps: [
          { move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
            note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                  CORRUPTION_ENTRY_TURNS + ' turns.' },
          { move: 'Bank Notch', turns: cap,
            note: 'Moves costing 0-2 energy, one Notch each, up to your cap of ' + cap +
                  '. This is the cost of the +30%, and it is why the sustained figure is so much smaller.' },
          { move: dumpName, isFinisher: true,
            note: 'Costs 3+ energy, so it consumes the whole stack: +30% damage, a shield worth 25% of ' +
                  'the hit, and 1 NRG back per Notch.' },
        ],
        unknown: [
          'The Shield (5-25% of the hit) and the lifesteal from spending Notch on a utility move.',
          'The 1 NRG refunded per Notch. It lands right after the dump, so on a build whose ' +
            'damage scales with energy held it is worth real damage the turn after.',
          'The Recoil cost of holding a stack, which ramps up to +50% over 3 turns.',
        ],
        assumed: [],
      };
    },

    Heresy: (c, M) => {
      // "As a bonus action, spend 25/50/75/100% of your Light Force for Crit
      // Rate 1:1 on your next attack." Force per hit is "a flat amount" — the
      // game never says how much — so the crit gain cannot be numbered. What CAN
      // be numbered is what that crit would be worth if it covers the gap to the
      // next tier, which is the whole reason the form interests a crit build.
      const cc = c.critChance || 0;
      const need = Math.ceil((Math.floor(cc / 100) + 1) * 100 - cc);
      const before = M.expectedMultiplier(cc, c.critDmg);
      const after = M.expectedMultiplier(cc + need, c.critDmg);
      // The crit multiplies the hit's main figure only: its True Flat (Blooming
      // Eye) is added after the crit and does not grow (§1).
      const hitTf = Math.min(c.bestHit || 0, c.hitTrueFlat || 0);
      const critHit = scaleButTrueFlat(c.bestHit || 0, hitTf, after / (before || 1));
      const critHitMult = c.bestHit > 0 ? critHit / c.bestHit : after / (before || 1);
      const statusy = (c.moves || []).some(m => /bleed|burn|poison|ghostflame/i.test(m.effect || ''));
      const lines = [
        'Light Force converts to Crit Rate **1:1** on your next attack. The game does not state how ' +
          'much Force a hit grants, so no crit is added to the numbers above.',
        'This build sits at **' + cc.toFixed(1) + '%** crit. **' + need + '** more crosses the next tier, ' +
          'which would take a hit from **' + Math.round(c.bestHit) + '** to **' +
          Math.round(critHit) + '** (×' + critHitMult.toFixed(2) + ')' +
          (hitTf > 0 ? ' - its ' + Math.round(hitTf) + ' True Flat does not crit, so it does not grow' : '') + '.',
      ];
      if (statusy) {
        lines.push('Your kit applies statuses, so Dark Wing copies them onto you and White Wing can spend ' +
                   'them: a Burning Conversion detonates every stack and then applies Shadowflamed for ' +
                   '**+30%** to Burning and Ghostflamed on that target for 3 turns.');
      }
      return {
        burst: 1, sustained: 1,
        ifCrit: { need, mult: critHitMult, hit: critHit },
        lines,
        steps: [
          { move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
            note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                  CORRUPTION_ENTRY_TURNS + ' turns. You start in Dark Wing.' },
          // Owner (2026-09-11): you enter in Dark Wing and Force goes to the wing
          // you are standing in, so reaching Light Force costs a whole turn of
          // Meditate first. It is not a footnote - it is a turn, and the rotation
          // has to show it.
          { move: 'Meditate to swap wings', turns: 1,
            note: 'you enter the form in Dark Wing and Force builds in the wing you are in, so ' +
                  'swapping to White Wing costs a full turn of Meditate before any Light Force exists' },
          { move: 'Build Light Force',
            note: 'Force goes to whichever stance you are in, and it is White Wing that builds Light. ' +
                  'A flat amount per hit plus a bonus on a crit, once per turn, scaling with crit tier — ' +
                  'none of those amounts are stated, so how many turns this takes is unknown.' },
          { move: 'Dark Wing — spend Light Force', turns: 0,
            note: 'Spend up to all of your Light Force for Crit Rate 1:1 on your next attack, ' +
                  'expiring after 3 turns. It costs no turn, which is what makes it worth doing.' },
        ],
        unknown: [
          'Conversion damage. Burning detonates for 0.5% + 0.2% of the enemy\'s max HP per stack and ' +
            'Ghostflamed for a flat 3.5%, all of which is a share of THEIR health bar and not comparable ' +
            'to the flat numbers above.',
          'Force generation itself — a flat amount per hit plus a crit bonus once per turn, neither stated.',
        ],
        assumed: [],
      };
    },

    Tyranny: (c) => {
      // "A move costing 2+ NRG spends 1 Mandate to apply or refresh Condemned,
      // making the target take more damage from everyone, not just you."
      // How much more is not stated anywhere in the data.
      const pct = CORRUPTION_ASSUMED.condemnedPct;
      const cost = m => { const n = parseInt(String(m.cost), 10); return isNaN(n) ? 0 : n; };
      const appliers = (c.moves || []).filter(m => cost(m) >= 2).length;
      const mult = appliers ? 1 + pct / 100 : 1;
      // Condemned is a status on the target: it multiplies each figure's main
      // part, never the True Flat added after it (§1).
      const base = c.bestBurst || c.bestHit || 0;
      const burst = base > 0 ? scaleButTrueFlat(base, formBaseTrueFlat(c), mult) / base : mult;
      const sustained = c.sustainedHit > 0 ? scaleButTrueFlat(c.sustainedHit, c.sustTrueFlat, mult) / c.sustainedHit : mult;
      return {
        burst, sustained, ifCrit: null,
        lines: appliers
          ? ['Condemned is applied by any move costing 2+ energy, and this kit has **' + appliers + '** of them.',
             'It makes the target take more damage from **everyone**, so in a party it is worth several ' +
               'times what it shows here — these numbers only count your own hits.']
          : ['No move in this kit costs 2+ energy, so there is nothing to apply Condemned with.'],
        steps: appliers ? [
          { move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
            note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                  CORRUPTION_ENTRY_TURNS + ' turns. You start in Tyrant.' },
          { move: 'Strike / Magic Missile', note: 'Marks the target as your Subject. Only one at a time.' },
          { move: 'Trade damage', note: 'Mandate builds on your Subject as you trade with it. The first 2 ' +
                                        'stacks are guaranteed; past that it is a roll that improves with Corrupt Power.' },
          { move: 'Meditate', note: 'Swaps your stance and harvests all Mandate on your Subject into your own ' +
                                    'pool — the only pool your abilities spend from.' },
          { move: 'Any 2+ energy move', note: 'Spends 1 Mandate to apply or refresh Condemned on the target.' },
        ] : [
          { move: 'Soul Ignition', turns: CORRUPTION_ENTRY_TURNS,
            note: 'Bank 100 Corrupt Energy, then spend it to enter the form. About ' +
                  CORRUPTION_ENTRY_TURNS + ' turns.' },
        ],
        unknown: [
          'The Shield from harvesting Mandate, the party Damage Reduction pool, and the damage Regent ' +
            'redirects onto you — all defensive, none of it a bigger hit.',
        ],
        assumed: appliers
          ? ['Condemned is counted as **+' + pct + '%**. The game never states the real figure; this is a ' +
             'placeholder to make the form comparable, not a measurement. Test it and correct ' +
             '`CORRUPTION_ASSUMED.condemnedPct` in knowledge.js.']
          : [],
      };
    },
  };

  // ── TRAPS ─────────────────────────────────────────────────────────────────
  // Known mistakes. Attached to an answer as warnings when they apply, so the
  // build explains not just what to take but what NOT to.
  const TRAPS = [
    {
      // Asking for a superclass below level 15 is honoured — you may well be
      // planning ahead — but it is not a build you can equip today, and saying
      // nothing would let somebody spend an evening building it first.
      name: 'Class not unlocked yet',
      when: (b, M) => {
        const tree = (M.data.classes || {});
        const isSuper = Object.values(tree).flat().includes(b.klass);
        return isSuper && (b.level || 0) < 15;
      },
      warn: 'This class needs level 15 and the build is set below that. Everything here is still ' +
            'correct for the level you gave, but you cannot take the class itself until 15.',
    },
    {
      name: 'Stacked shards',
      when: b => {
        const copies = {};
        for (const s of (b.shards || [])) {
          const f = String(s).replace(/ \([RP]\)$/, '');
          copies[f] = (copies[f] || 0) + 1;
        }
        return Object.values(copies).some(n => n > 2);
      },
      warn: 'Three or more copies of one shard family. The first two count in full and every ' +
            'copy after that at 25% - the site\'s own rule, and this build was scored by it - so ' +
            'the third copy is worth a quarter of what its text says.',
    },
    {
      name: 'Untiered weapon',
      when: (b, M) => !!b.weapon && !!(b.weapon.alloc && Object.keys(b.weapon.alloc).length)
                      && !M.data.TIERED_WEAPON_SERIES.some(s => (M.data.weapons[b.weapon.name] || {}).series === s),
      warn: 'This weapon is not from a tiered series, so it rolls no tier stat points at all.',
    },
    {
      name: 'Crit chance below a tier',
      when: (b, M, c) => c && c.critChance > 85 && c.critChance < 100,
      warn: 'Crit chance is close to 100% but under it. Crossing 100 guarantees every hit crits AND ' +
            'raises the crit multiplier a whole tier — the last few points are worth far more than they look.',
    },
  ];



  // ── MAX TIER PER ITEM (owner, 2026-09-13) BEGIN ─────────────────────────────────
  // The highest tier each item can actually reach in game. The site lets any
  // gear be set to T6 and any tiered weapon to T4, and the search used those
  // global caps for everything - so Crystal Sphere (max T3: 4 points) was
  // priced at T6 (9 points) and every low-tier item was handed stat points it
  // can never carry. Owner-stated; "T3-T5" is recorded as its top, 5.
  //
  // Not in the site data at all, so not listed: Soul and Heart, The Hand of Thuriaz, Dragonflame Shield, Darkblight Sword, Darkblight Centus, Darkblight Spear, Overgrowth Axe, Curseblood Knife, Icerind Shield, Ivory Shield, Sandstone Shield, Broadsword, Maul of Brotherhood, Targe, Slimy Buckler, Ferrus Towershield.
  // Weapon tiers only matter for the tiered series (D.TIERED_WEAPON_SERIES);
  // Primordial reaches T5 in game but the site stops weapons at T4.
  const MAX_TIER = {
    'Arkhaia\'s Visage': 6, 'Chaos Orb': 6, 'Metrom\'s Amulet': 6, 'Paranoxian Crux': 6,
    'Stellian Core': 6,
    'Ancient Insignia': 5, 'Celestial Emblem': 5, 'Coagulated Finger Nail': 5,
    'Darkblood Hexer': 5, 'Darksigil': 5, 'Dread Fang': 5, 'Heaven\'s Authority': 5,
    'Imbuement Reliquary': 5, 'Madseer\'s Codex': 5, 'Narthana\'s Sigil': 5, 'Primordial Axe': 5,
    'Primordial Dagger': 5, 'Primordial Gauntlets': 5, 'Primordial Greatsword': 5,
    'Primordial Hammer': 5, 'Primordial Spear': 5, 'Primordial Staff': 5, 'Primordial Sword': 5,
    'Reality Watch': 5, 'Shifting Hourglass': 5, 'Vainglorious Locket': 5,
    'Ages Pages': 4, 'Blazing Perforator': 4, 'Blightrock Dagger': 4, 'Blightrock Gauntlets': 4,
    'Blightrock Spear': 4, 'Blightrock Sword': 4, 'Blightwood Staff': 4, 'Blooming Eye': 4,
    'Crystalized Star': 4, 'Crystalline Spike': 4, 'Darkblood Cestus': 4, 'Darkblood Dagger': 4,
    'Darkblood Spear': 4, 'Darkblood Staff': 4, 'Darkblood Sword': 4, 'DeathBeak Dagger': 4,
    'Dragon Memoir': 4, 'Dragonbone Gauntlets': 4, 'Dragonbone Hammer': 4, 'Dragonbone Spear': 4,
    'Dragonpyre Axe': 4, 'Dragontooth Blade': 4, 'Dragontooth Dagger': 4, 'Dragontooth Staff': 4,
    'Empty Blade': 4, 'Everbeating Drums': 4, 'Frostburned Rune': 4, 'Frozen Diadem': 4,
    'Imbued Chains': 4, 'Impure Crown': 4, 'Infected Skin': 4, 'Lucky Horns': 4,
    'Narthana\'s Leaf': 4, 'Ptera\'s Heart': 4, 'Shadow Gauntlets': 4, 'Shard of Blight': 4,
    'The Last Straw': 4, 'Vow of Ruin': 4, 'Yar\'thul\'s Wrath': 4,
    '7 Leafed Everthistle': 3, 'Aspect of Maladaptation': 3, 'Band of Crushing Force': 3,
    'Blacksteel Axe': 3, 'Blacksteel Claws': 3, 'Blacksteel Knife': 3, 'Blacksteel Sabre': 3,
    'Blacksteel Spear': 3, 'Blacksteel Staff': 3, 'Blazing Brand': 3, 'Corealloy Manablade': 3,
    'Corealloy Manaclaws': 3, 'Corealloy Manadagger': 3, 'Crystal Sphere': 3, 'Cursed Brand': 3,
    'Delicate Purse': 3, 'Desert Escutcheon': 3, 'Divine Promise': 3, 'Dust Devil\'s Eye': 3,
    'Dust Storm': 3, 'Egg Shelmet': 3, 'Elemental Infuser': 3, 'Elementary Resonance': 3,
    'Eroded Blade': 3, 'Expedite Anklet': 3, 'Focused Mind': 3, 'Forest Charm': 3,
    'Gilded Pouch': 3, 'Grain Of Balance': 3, 'Icerind Cestus': 3, 'Icerind Greatsword': 3,
    'Icerind Sai': 3, 'Icerind Spear': 3, 'Icerind Staff': 3, 'Icerind Sword': 3,
    'Imperial Headband': 3, 'Ivory Axe': 3, 'Ivory Dagger': 3, 'Ivory Greatsword': 3,
    'Ivory Hammer': 3, 'Ivory Spear': 3, 'Ivory Sword': 3, 'Lethal Blackjack': 3, 'Magma Charm': 3,
    'Molten Carapace': 3, 'Open Hand': 3, 'Parasitic Leech': 3, 'Pathfinder Mark': 3,
    'Phantom Ooze': 3, 'Ramizcan Idol': 3, 'Ring of Heroism': 3, 'Sanguine Fang': 3,
    'Shattered Clock Hand': 3, 'Spiked Steel Ball': 3, 'Spore Root': 3, 'Star-Seeing Hammer': 3,
    'Stone Brand': 3, 'Sun Dagger': 3, 'Sun Greatsword': 3, 'Sun Spear': 3, 'Sun Staff': 3,
    'Sun Sword': 3, 'Tainted Quiver': 3, 'Tear Blood Crystal': 3, 'Traveler\'s Lamp': 3,
    'Vulcan Knuckle': 3, 'Wicked Crown': 3,
    'Frosty Topper': 2, 'Gelat Band': 2, 'Golem Rune Core': 2, 'Jade Broadsword': 2,
    'Jade Prayerstaff': 2, 'Rabbit Pelt': 2, 'Rabbit\'s Foot': 2, 'Sandstone Axe': 2,
    'Sandstone Dagger': 2, 'Sandstone Gauntlets': 2, 'Sandstone Hammer': 2, 'Sandstone Spear': 2,
    'Sandstone Staff': 2, 'Snorb': 2, 'The Smallest Boulder': 2, 'Vastic Glaive': 2,
    'Arbusta Tear': 1, 'Chocolate Egg': 1, 'Faded Heirloom': 1, 'Ferrus Axe': 1,
    'Ferrus Cestus': 1, 'Ferrus Dagger': 1, 'Ferrus Spear': 1, 'Ferrus Tenderizer': 1,
    'Gleaming Carrot': 1, 'Greatsword': 1, 'Old Staff': 1, 'Party Egg': 1, 'The Biggest Pebble': 1,
  };
  function maxTierFor(name, globalCap) {
    const t = MAX_TIER[name];
    return t == null ? globalCap : Math.min(t, globalCap);
  }
  // ── MAX TIER PER ITEM END ───────────────────────────────────────────────

  // ── AUDIT 2026-09-13 BEGIN ──────────────────────────────────────────────
  // Entries from the price-everything audit: every race, gear, artifact,
  // armour, enchant, weapon series, mark, covenant and capstone read against
  // its game text, then checked by rule (tools/ai/LEARNING.md). Applied as
  // overrides so the hand-written entries above stay readable; a key here
  // wins. Delete this block to revert the whole audit.
  Object.assign(ARTIFACT_ABILITIES, {
    'Reality Watch': { uptime: 0, effects: [{ kind: 'note' }], note: 'Chronos (0 energy, 12 turn cooldown) saves your HP and energy and rewinds both to those values 3 turns later - so cast it at full HP and a full pool, dump everything for 3 turns, and get the pool and the health back; it will not revive you inside the window, and it rewinds heals and energy you gained too. Not counted: the heal is whatever you lost, which needs incoming damage the engine does not model, and the energy refund needs a sustained energy ledger it does not have.' },
  });
  Object.assign(ENCHANTS, {
    'Inferno': { kind: 'dmgPct', value: 20, uptime: 0.58, needsStatus: /burn|inferno/i, note: '25% chance per attack (even on a dodge) to apply 3 Burning, and +20% damage while the enemy is Burning, including the hit that applies it. Up the whole time on a kit that already burns; otherwise about 58% of a fight and 25% on the opening hit.' },
    'Midas': { kind: 'dmgPct', value: 15, uptime: 0.166, note: '16.6% chance per attack for +15% damage, which averages to about +2.5%. Each proc also gives +5% Luck for 2 turns, stacking to +20%; at that proc rate it averages about a third of a stack (about +1.7% Luck, under 2 crit chance even at 200 Luck), and enchants have no stat kind, so it is not scored. The drop-rate and gold halves are farming utility and are not scored.' },
    'Reaper': { kind: 'note', note: 'When it procs: up to +25% damage, scaled by the enemy\'s current HP, and a heal for 10% of damage dealt. The proc chance is not given. The regen is 1% max HP per missing life (bonus lives from Daminos, Sheea and Dullahan count), which is zero at full lives. None of it can be priced without those numbers.' },
    'Spectral': { kind: 'note', note: 'Each attack has a chance to ignore all enemy defence. The chance is not given, and this model does not track enemy defence, so it is reported, not scored.' },
    'Frosted': { kind: 'status', self: [], enemy: ['cold'], uptime: 0.5, note: 'Attacks have a chance, stated only as \'~16?%, needs testing\', to put 2 Cold on the enemy. That Cold is what satisfies Cold-gated passives. A crit on a Cold enemy also sets off a 10-base AoE that scales with damage buffs, once per attack before a cooldown; that part is not priced because no flat proc-damage kind exists.' },
    'Storm (mod)': { kind: 'note', note: 'Each attack can either stun or deal +50% damage, never both, but both chances are \'?%\'. Not counted until someone measures the proc rates.' },
    'Frost Burn (mod)': { kind: 'note', note: 'The site text is word-for-word Storm (mod): a \'?%\' stun or a \'?%\' +50% damage, never both. Both chances are unstated and the duplicate text is probably a transcription error, so it is not counted.' },
  });
  Object.assign(GEAR_PASSIVES, {
    'Lethal Blackjack': { kind: 'note', note: 'D20 spends your turn on a roll where 9 faces in 20 cost you HP, energy or put Vulnerable/Hexed/Cursed on yourself and only 10 in 20 help; averaged over the table it is about +1% damage and about -6% of max HP per roll at full health, so it is a trap on any build that is not already at 10% HP. It cannot be entered as a setup move, because setups are not charged for the turn.' },
    'Egg Shelmet': { kind: 'multi', effects: [{ kind: 'hpPct', value: 10 }, { kind: 'dr', value: 8 /* 10 @0.8 folded */ }], uptime: 1, note: 'Start every fight with a shield worth 10% of max HP, and once it breaks you keep a permanent 10% DR; the shield is counted at full, the DR at 0.8 because it is not up until the first hit or two land. The current entry prices the shield and drops the DR half entirely.' },
    'Chocolate Egg': { kind: 'note', party: true, note: 'Easter Snack heals one ally 7.5 HP and gives them 1% of their max HP regen for 2 turns, once per fight, for your whole turn; roughly 10-13 HP total, scaled by your outgoing healing, which is not worth a turn on any build. It is a LCK 1 stat stick.' },
    'Party Egg': { kind: 'note', note: 'Egg Throw is a 2-energy, 6-cooldown Physical hit of 5 + SPD/80 that puts 2 random statuses (ghostflame among them) on the target and gives you +7.5% Speed for 3 turns; the pool is unstated and 7.5% of a stat is not a flat number, so neither half can be scored. It costs a turn that a 5-damage attack does not repay.' },
    'Gleaming Carrot': { kind: 'note', note: 'Carrot Munch costs a turn and 2 energy, once per fight, for +1% crit per turn over 6 turns - zero on the opener, +6 at the peak, about +3.5 on average - which no attack turn is worth giving up for. The engine has no crit ramp kind and should not price it as a setup because setups are not charged for the turn.' },
    'Elementary Resonance': { kind: 'dmgPct', value: 10, uptime: 0.11, note: 'The gear changes colour every turn and an attack of the matching element does +10% plus a per-element rider, so on a kit that attacks with one element it is a 1-in-9 shot each turn - about +1.1% damage on average, with the riders (Dark 25% lifesteal, Ice 3 Cold, Physical 2 Weakened + 2 Vulnerable, Arcane +1 energy, Nature 10% heal) landing at the same rate and not priced.' },
    '7 Leafed Everthistle': { kind: 'note', note: 'x1.85 drop rate and gold at the end of the fight. A farming item - it does nothing inside a fight, so it is worn as a 3-Luck stat stick and scored as one.' },
    'The Biggest Pebble': { kind: 'note', note: 'Pebble: 0 energy, 4-turn cooldown, +300% chance to escape the fight. A flee button - it spends a turn and contributes nothing to any combat goal. The slot is a 1-Speed stat stick.' },
    'Spore Root': { kind: 'status', self: [], enemy: ['poison', 'weakened'], uptime: 0.5, note: 'When you block a melee attack: 2 Poison on the attacker, and a 30% chance of 2 Weakened. The poison damage itself is not priced; what it FEEDS is - the enemy Poison and Weakened it puts up are what Impure Crown, Oppression and the status-reading enchants see. Only ever fires on a build that blocks, so it stays gated to tank goals.' },
    'Forest Charm': { kind: 'dmgPct', value: 25, uptime: 1, elements: /nature/i, note: '+25% to Nature attacks, everywhere - all of it on Nature moves and nothing on the rest. The +15% \'while in the forest\' half is zone-gated and is not counted: the engine has no idea where you are fighting.' },
    'Gilded Pouch': { kind: 'note', note: 'No passive text exists for this item - it is a plain 3 Luck stat stick and the stat block is already scored. The name suggests a gold effect; that is unstated and would be out of combat anyway, so nothing is priced.' },
    'Band of Crushing Force': { kind: 'multi', effects: [{ kind: 'dmgPct', value: 25 }, { kind: 'dmgPct', value: 10 }], uptime: 0.35, note: '+25% against a blocking enemy, and +10% until the end of your next turn once an enemy blocks a hit of yours - both fire on the same event, so they share one assumed block rate. The 15% desert damage reduction printed in game does not work.' },
    'Grain Of Balance': { kind: 'note', note: 'Takes 25% off your highest stat (rounded down) and shares half of the points lost evenly between the other four (owner, 2026-11-23). The shift itself is in the stat maths (model.js grainOfBalance, as the site does), so a build wearing it is scored on its real totals. It takes from the stat a focused build is built on, so it only suits an all-round spread.' },
    'Madseer\'s Codex': { kind: 'note', elements: /magic|fire|ice|hex/i, party: true, note: 'On Magic, Fire, Ice and Hex attacks: an unstated chance to apply one random status from Poisoned, Cursed, Blinded, Crippled, Weakened, Vulnerable. Not priced: the chance is never given. It also makes your QTEs HARDER, which is a cost - more failed blocks and dodges.' },
    'Imbued Chains': { kind: 'bugged', uptime: 0, note: 'Currently bugged - the passive does nothing in game. Worn only for its Speed 4.' },
    'Delicate Purse': { kind: 'note', note: 'A random amount of gold at the end of an encounter, reduced by damage taken during it. Economy, not combat - never scored. Worn for the Luck 3.' },
    'Cursed Brand': { kind: 'summonDmgPct', value: 5, uptime: 0, note: 'Active, 2 energy, 5 turn cooldown: spend 10% of your summon\'s HP to consume the target\'s statuses (not Heavy Stun) for +5% summon damage per status consumed. Duration unstated, so it cannot be scored; it costs the summon health, costs you the turn, and strips the DoTs and debuffs your own kit put on the target.' },
    'Phantom Ooze': { kind: 'note', note: 'Gear ACTIVE Gluttony (0 energy, 14 cooldown) eats up to 10 negative stacks on you and applies 1 Cursemaw per stack; Cursemaw is -5% DR per stack while it lasts. Not counted: the text does not say whether Cursemaw lands on you (a cost) or the enemy (a shred), and the cleanse has no number.' },
    'Imperial Headband': { kind: 'note', note: 'Gear ACTIVE Self Destruct (2 energy, no cooldown): once your summons are under 90% HP, detonate them for AoE damage equal to twice their total HP, with an unstated chance of 2 Stun and 2 Weakened. Not counted: the engine has no summon HP to double, and it costs the summons.' },
    'Vulcan Knuckle': { kind: 'dmgPct', value: 15, uptime: 1, elements: /fire/i, note: '+15% to Fire moves - all of it, on Fire moves, and nothing on the rest. It also turns Strike into a Fire move (so Strike takes the 15%, Cast Amplify and the Dragon series, and loses Fractured\'s Physical bonus); the 15% Volcano defence is location-gated and not counted.' },
    'Dragon Memoir': { kind: 'status', self: [], enemy: ['bleed', 'fractured'], uptime: 0.5, party: true, note: 'Your first Strike or Magic Missile puts 2 Bleed on the target, the next three put 2 Fractured (the site\'s x1.35 on Physical/Magic hits), then 2 Bleed per basic for the rest of the fight. Counted as a Bleed and Fractured applier for the gates it opens; the x1.35 window is not priced because it costs Strike turns.' },
    'Blazing Brand': { kind: 'status', self: [], enemy: ['burn'], uptime: 0.5, party: true, note: 'When enemies attack your summons they take unstated small damage and 3 Burn. Counted as a Burn applier for the gates it opens, only on a kit that summons; the reflect damage has no number and is not priced.' },
    'Gelat Band': { kind: 'note', note: 'No combat effect: it lets you speak with the King Slime statue. Worn for ARC 2 and nothing else.' },
    'Blazing Perforator': { kind: 'note', note: 'Half of all burn damage becomes healing instead, Ghostflame excluded - but the text never says whose burn (the Burn you take, or the Burn you deal), so it is reported, not priced. The site\'s Burn tick is 0.7% max HP +0.2% per stack, so \'half\' is at most 0.35% + 0.1%/stack a turn.' },
    'Vow of Ruin': { kind: 'note', party: true, note: 'Party-only active (1 energy, cd 3): link an ally for 3 turns, take 25% of the damage dealt to them, then explode for an unstated amount that scales with what you absorbed. Costs your turn and your HP; solo it does nothing.' },
    'Imbuement Reliquary': { kind: 'note', note: 'Summons get the full effects of your enchant. Worth whatever the enchant is worth, on the summons only - no number of its own, and nothing at all on a kit that summons nothing (GEAR_NEEDS already refuses it there).' },
    'Focused Mind': { kind: 'multi', effects: [{ kind: 'dmgPct', value: 20 }, { kind: 'dr', value: -15 }], uptime: 0.3, note: '+20% damage and 15% MORE damage taken for the turn after a Meditate. Both halves counted at the same 0.3 uptime; the Meditate turn itself is a turn you do not attack, which the engine does not charge.' },
    'Tainted Quiver': { kind: 'status', self: [], enemy: ['sundered'], uptime: 0.3, note: 'Your first hit always puts 3 Sundered on the enemy; later hits no longer apply it, and instead have a 15% chance to take 1 energy off the target. The Sundered lands ON the first hit and lasts about 3 turns, so it feeds the follow-up attacks of the opening turns - not a nuke opener, and not a whole fight; the energy drain is not priced.' },
    'Open Hand': { kind: 'note', note: 'Poison, Bleed, Burn, Cold, Ghostflame and Weakened on YOU decay 2 a turn instead of 1 (Poison itself now loses 20% of its stacks a turn, rounding unstated; how the item combines with that is unstated too). Shortens the damage-over-time you eat and the Weakened you carry - no number for how much, so not scored - and halves the self-stacks that Reversing, Deranged Fighter and Lasting Life are paid by.' },
    'Dread Fang': { kind: 'note', note: 'Not in the game yet - the changelog lists it, no passive text exists anywhere. Stat block only (STR 2 / LCK 2). Re-price when the text lands.' },
    'Empty Blade': { kind: 'note', note: 'Not in the game yet - the changelog lists it, no passive text exists anywhere. Stat block only (STR 4). Re-price when the text lands.' },
    'Faded Heirloom': { kind: 'note', note: 'Not in the game yet - the changelog lists it, no passive text exists anywhere. Stat block only (LCK 1, the weakest stat block of any gear). Re-price when the text lands - with 1 stat point its passive will be the whole item.' },
    'Ring of Heroism': { kind: 'note', note: 'Not in the game yet - the changelog lists it, no passive text exists anywhere. Stat block only (STR 3). Re-price when the text lands.' },
  });
  Object.assign(MARK_ABILITIES, {
    'Venia': { uptime: 0, effects: [{ kind: 'note' }], note: 'Permuth trades 5% HP, 2 energy and a turn for a random +40% stat buff for 3 turns (the data field says 2) every 10, landing on your top invested stat about half the time; Muto (artifact shop) and Venian (gold 5x level) do nothing in a fight. The current note\'s "crit-and-status engine" wording describes Astra\'s Starborn, not Venia.' },
  });
  Object.assign(MASTERY_ABILITIES, {
    'Simple Domain Proficiency': { kind: 'note', note: 'Reworked: the Taunt Simple Domain puts on every enemy lasts 5 turns instead of 2, and the cooldown drops from 6 to 4, so the counter stance is up more often and more attacks are pulled into it - the parry build this node is meant to enable. The counter copies the base damage of the move it parries (capped at 25), which the data cannot supply, so it is reported, not scored.' },
    'Flowing Dance Proficiency': { kind: 'onSite', note: 'Flowing Dance scales STR/75 + SPD/50 in place of STR/75 + SPD/75; that is already applied by the move override. The bonus against bleeding targets is dead text.' },
    'Delayed Hex': { kind: 'note', party: true, note: 'When an ally or your own summon dies, its killer gets 2 Hexed, so the next two hits on it deal double. A Hexer has no summons, so solo it never triggers. In a party it depends on a teammate dying, which a build should not plan for, and the count is unstated.' },
    'Inverse Abyss Proficiency': { kind: 'note', party: true, note: 'Each Inverse Abyss proc gives you +1 energy and puts 3 random statuses at 3 stacks on the debuffer. Procs depend on how often enemies debuff your team and are capped at ARC/65 per cast. The statuses are random, so no status gate can rely on them.' },
    'Death Edge': { kind: 'note', note: '-1 cooldown on Darklight Drain each time anything on the field dies. How many deaths a fight has is unstated, and masteries have no cooldown-cut column. Free skeletons (Call Skeleton Proficiency) and multi-mob encounters are what feed it.' },
    'Raise Death Proficiency': { kind: 'note', party: true, note: 'Raise Dead revives at 80% HP instead of 60%, the ally cannot die until their next turn, and the cooldown drops from 16 to 11. The revived ally still loses their turn. Raise Dead now also summons a Skeleton for every death this combat, so the shorter cooldown means more of those summons, solo as well. The engine models neither revives nor deaths, so it is not scored.' },
    'Trapper': { kind: 'note', party: true, note: 'Poison Trap can go on allies, and a proc spreads half its poison to the whole enemy team. It is reactive (needs an enemy melee hit), and DoT is not modelled, so no number.' },
    'Poison Trap Proficiency': { kind: 'status', self: [], enemy: ['weakened', 'vulnerable'], uptime: 0.3, party: true, note: 'The trap\'s final proc bursts for more damage (unstated) and applies 2 Weakened and 2 Vulnerable. It only fires if an enemy melees the trapped unit, so the uptime is a guess. [assumed]' },
    'Dagger Spread Proficiency': { kind: 'status', self: [], enemy: ['poison'], uptime: 0.4, note: 'Dagger Spread now applies 2 Poisoned to every enemy it hits (full AoE). A kill with it bursts poison for small, unstated damage.' },
    'Slash Barrage Proficiency': { kind: 'status', self: [], enemy: ['sundered'], uptime: 0.4, needsStatus: /poison/i, party: true, note: 'Against a poisoned target, Slash Barrage deals extra damage (amount unstated) and applies 2 Sundered. Only the Sundered is scoreable, as a status.' },
    'Shadow Form Proficiency': { kind: 'status', self: [], enemy: ['sundered', 'poison'], uptime: 1, note: 'The attack out of Shadow Form applies 2 Sundered and 3 Poison BEFORE its damage, so that same hit already counts as poisoned and sundered. It adds no damage number of its own; its value is turning on poison-gated effects on the opener.' },
    'Toxic Vitality': { kind: 'note', note: 'Every auto-dodge fires a poison dagger back: \'a small amount\' of damage (no number given) and 3 Poison. It triggers off Shadow\'s unconfirmed 15%(?) phase chance, and the kit already poisons, so there is nothing to price.' },
    'Risk Taker': { kind: 'note', note: 'Raises Shadow\'s autododge chance while below 40% HP, by an unstated amount. It is never up on an opener, since fights start at full health.' },
    'Holy Mantra Proficiency': { kind: 'note', party: true, note: 'When Holy Mantra\'s resist blocks a status during its defence buff, the target heals 15% of max HP. The heal size is stated, but how often it procs depends on enemy debuffs, which the data does not give. It can be cast on an ally.' },
    'Fire Sutra Proficiency': { kind: 'note', party: true, note: 'Fire Sutra\'s target becomes immune to Burning, Ghostflame and Inferno and gets a higher (unstated) chance to burn on hit. The immunity only matters against enemy fire or self-burn; the burn chance raises uptime for the Monk\'s burn-gated masteries.' },
    'Burst Combo Proficiency': { kind: 'status', self: [], enemy: ['sundered'], uptime: 0.7, needsStatus: /vulnerab/i, note: 'Burst Combo also applies 2 Sundered if the target is already Vulnerable (the text is unsure whether this still happens on a dodge). It adds no damage by itself; its value is in what reads Sundered.' },
    'Call Darkbeast Proficiency': { kind: 'status', self: [], enemy: ['weakened', 'vulnerable'], uptime: 0.5, party: true, note: 'The Darkbeast\'s Void Bite now always applies 2 Weakened and 2 Vulnerable, whatever the core count. The damage and energy buff at 5+ cores has no number and is suspected bugged, so it is not counted.' },
    'Jolting Dodges': { kind: 'note', note: 'Dodging a ranged attack fires a shockwave. No damage figure is given and it only triggers on ranged attacks, so it is reported, not scored.' },
    'Rallying Shout Proficiency': { kind: 'note', party: true, note: 'The aggro increase is bugged in game (the text says so). Rallying Shout also gives all allies 10% HP Regen for 3 turns, but the text does not say whether that is 10% of max HP a turn or a 10% regen buff, so it is not scored.' },
    // value 0 and onSite, as Holy Crash Proficiency: the node adds nothing on
    // top of the rewrite, which MOVE_OVERRIDES 'Discharge' prices through the move.
    'Discharge Proficiency': { kind: 'onSite', value: 0, uptime: 1, note: 'Discharge fires 4 projectiles at 100% / 38% / 33% / 33%, about 2.05x the single hit on one target (10 base becomes 20.47), and each applies 2 Weakened. Priced as a move rewrite (MOVE_OVERRIDES) that mirrors the site\'s own calculator, measured through the move.' },
    'Blood Mastery': { kind: 'bugged', uptime: 0, note: 'Does nothing in the game right now. It raises the stack cap on the old Bloody Berserker, and that version was reverted. Bloody Berserker is now +1% damage per 1% HP missing, with no stacks. Worth nothing, and the 5 points go elsewhere.' },
    'Daybreak Proficiency': { kind: 'note', note: 'Each Daybreak cast grants 10 temporary Courage stacks for 3 turns, and they can exceed the Courage cap. Nothing in the site\'s data says what a Courage stack does or where the cap sits, so it cannot be priced. On Daybreak\'s 6-turn cooldown it would be up about half the time.' },
    'Courageous Heart': { kind: 'note', openerFull: true, note: '5 Courage stacks for the whole fight, still subject to Courage scaling. It would be up on turn one, but nothing in the data says what a Courage stack is worth, so it is reported, not scored.' },
    'Puristic Heart': { kind: 'note', note: 'Each Torrefy (shield guard) halves how well your defence buffs work and converts an unstated portion of that into max-HP regen for 3 turns, stacking multiplicatively. The defence loss is certain; the regen gained has no number. On a Lionheart stacking Vulcanised Vigor DR this is likely a net loss until the conversion rate is known.' },
    'Cauterisation Proficiency': { kind: 'note', note: 'When Cauterisation ends, all damage Vulcanised Vigor has stored gets its duration reset to 3 turns, so your Vigor stacks last longer. While Cauterisation is up, any DR you gain heals you for 3% max HP instead of being wasted; that heal ignores healing bonuses. Neither half has a frequency the data states: Vigor stacks held, DR gains per cast, and the move\'s duration are all unknown. The base move\'s self-Sunder is the cost it builds on.' },
    'Blinding Vow Proficiency': { kind: 'note', party: true, note: 'When you take damage, the ally you blessed with Sonority also gains a defence buff equal to the damage buff Sonority gave them, and that defence ignores DR negation. Sonority\'s buff has no stated number, so it is not priced, and it is worth nothing solo.' },
    'Weight of Sin': { kind: 'note', needsStatus: /karma/i, note: 'When Karma triggers, the target takes Pressure stacks equal to half the Karma consumed (Pronouncement consumes 1/3/5, so 0-2 Pressure). Pressure has no stated effect in the data and nothing here reads it, so it is not scored.' },
    'Litigate Proficiency': { kind: 'status', self: [], enemy: ['weakened', 'vulnerable'], uptime: 0.8, needsStatus: /karma/i, party: true, note: 'Litigate now always triggers Karma if the target has any, keeps the stacks, and instead applies 1 Weakened and 1 Vulnerable per stack that would have been consumed. That puts Vulnerable into an Arbiter kit that otherwise never applies it; the stack count is not stated.' },
    'Tetradeath': { kind: 'note', note: 'Every 4 negative statuses you put on an enemy also give it 1 Karma. Arbiter already gets Karma from Affidavit (1 per 5 base damage) and Litigate (+5 per cast), so this small trickle only matters to Pronouncement\'s stack thresholds. Not scored: the engine does not model Karma.' },
    'Injunction Proficiency': { kind: 'note', note: 'Injuction\'s base damage goes from 2 to 5 (2.5x the hit, still on ARC/185), which also makes Affidavit put 1 Karma per cast. If it applies more than 4 negative statuses it keeps the target\'s Karma; that part is not scored.' },
    'The Bell Tolls': { kind: 'note', needsStatus: /karma/i, note: 'An activated Karma lasts 2 turns longer. Neither Karma\'s effect nor its base duration is stated in the data, so there is nothing to extend in the model.' },
  });
  Object.assign(WEAPON_PASSIVES, {
    'Jade': { kind: 'onSite', party: true, note: '+30% incoming and outgoing healing. Already applied by the site (weaponBonuses to model.js pctSources), so it is listed, not priced again.' },
    'Dragon': { kind: 'dmgPct', value: 15, uptime: 0.45, needsStatus: /burn/i, note: '+15% damage only while the enemy has Burn. The weapon does not apply Burn itself, so it pays only on a kit or enchant that does. Burn is not on the target for the first hit unless something applied it earlier.' },
    'Sandstone': { kind: 'status', self: [], enemy: ['sundered'], uptime: 0.2, note: '20% chance per attack to apply 2 Sundered, with no damage of its own. It pays through the Cursed enchant (+20% vs Sundered) and the Shattering shard (per debuff on target). It does NOT feed Blight, which gates on Weakened/Vulnerable.' },
    'Icerind': { kind: 'dmgPct', value: 20, uptime: 0.45, needsStatus: /cold|freez/i, note: '+20% damage while the enemy has Cold. Its own Cold chance is unstated, so it only counts on a kit that applies Cold. The series is currently unavailable.' },
    'Ivory': { kind: 'onSite', note: 'The site already adds +15% crit (weaponBonuses), so that part is listed, not priced. The on-crit proc (~15%: +1 energy and a 5% max-HP heal, at most twice a turn) is reported, not scored. The series is unavailable (event ended).' },
  });
  // ── AUDIT 2026-09-13 END ────────────────────────────────────────────────

  return { VOCAB, ALIASES, FLAVOUR, ARCHETYPES, DEFAULT_GOAL, GOAL_PRIORITY, CLASS_WEAPONS,
           CLASS_ROLE, classRole,
           ROLES, roleOf, ROLE_ITEMS, roleItemNote, ROLE_ITEM_MARGIN, SCROLL_NOTES,
           ROLE_GOALS, ROLE_ORDER, goalsForRoles, goalWeights,
           MILESTONES, milestonesFor, MILESTONE_DMG_TYPE, milestoneDmgStat, isSummonSlot,
           STAT_DECAY, PERMUTH,
           STAT_LINE_RULES, statCeilings,
           STAT_LINE_RULES, statCeilings,
           STAT_LINE_RULES, statCeilings,
           GEAR_NEEDS, gearNeedNote, gearNeedIsCaution,
           UNAVAILABLE, AVOID, MASTERY_ABILITIES, masteryRulePriced, MASTERY_ABILITY_DEFAULT_UPTIME, MOVE_OVERRIDES, movePartTypes,
           MOVE_CONDITIONAL_DMG, moveConditionalLive, INVISIBLE_UPTIME,
           WEAPON_PASSIVES,
           PARTY_SIZE, PARTY_SPREAD, PLAY_STYLES, DAMAGE_MODELS, SUPERCLASS_MIN_LEVEL,
           BOSS_TACTICS, BOSS_PENALTIES, BOSS_SOLO_MIN_SPEED, STATUS_WORDS,
           bossProfile, debuffLoad, statusLoad, PROCS, procStatusGain,
           ARTIFACT_ABILITIES, MARK_ABILITIES,
           COVENANTS, COVENANT_MIN_LEVEL, COVENANT_ASSUMED_RANK, COVENANT_BOSS_HOST,
           HP_STANCE, HP_GATED, HP_GATE_UPTIME, hpStance, hpGateFor,
           ENERGY, energyScalingOf, SUSTAIN, drDamageTakenMult, drSurvivalMult, PLAY_NOTES, TRAITS, PASSIVES, GEAR_PASSIVES, RACE_ROLES, GOAL_RACE_ROLES, RACE_TECH,
           SETUP_MOVES,
           SHARDS, SHARD_SLOTS, ENCHANTS,
           QUIRKS, CORRUPTION, CORRUPTION_DAMAGE, CORRUPTION_ASSUMED, FORM_GEAR, formGearCrit, formBaseTrueFlat, MAX_TIER, maxTierFor,
           SELF_STUN, selfStunTurns, raceReasonFor,
           CORRUPTION_ENTRY_TURNS, TRAPS };
}));
