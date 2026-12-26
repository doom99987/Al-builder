// § RACE SYSTEM
// Base stat bonuses granted by each race. Values are added on top of the
// player's invested points before percentage formulas are applied.
// Rarity percentages are approximate in-game encounter rates.
// Ob = Obtainable
// To add a race: "RaceName (X%)": { str, arc, end, spd, lck }
const races = {
  "Estella (24%)": {str: 2, arc: 2, end: 2, lck: 1, spd: 1},
  "Stultus (20%)": {str: 2, arc: 1, end: 1, lck: 1, spd: 1},
  "Nisse (20%)": {str: 1, arc: 3, end: 1, lck: 2, spd: 1},
  "Vastayan (9%)": {str: 1, arc: 2, end: 1, lck: 1, spd: 3},
  "Veneri (6%)": {str: 2, arc: 1, end: 2, lck: 2, spd: 2},
  "Ophimar (6%)": {str: 2, arc: 1, end: 1, lck: 3, spd: 4},
  "Drauga (6%)": {str: 1, arc: 2, end: 2, lck: 2, spd: 2},
  "Corvolus (3%)": {str: 1, arc: 4, end: 1, lck: 2, spd: 2},
  "Daminos (3%)": {str: 1, arc: 2, end: 3, lck: 1, spd: 3},
  "Dullahan (1%)": {str: 3, arc: 2, end: 4, lck: 2, spd: 1},
  "Vydeer (1%)": {str: 1, arc: 1, end: 3, lck: 2, spd: 2},
  "Boreas (1%)": {str: 3, arc: 3, end: 4, lck: 1, spd: 1},
  "Lentum (Ob)": {str: 3, arc: 3, end: 1, lck: 1, spd: 2},
  "Amorus (Ob)": {str: 4, arc: 4, end: 4, lck: 4, spd: 4},
  "Sheea (Ob)": {str: 3, arc: 3, end: 1, lck: 1, spd: 2},
  "Inferion (Ob)": {str: 3, arc: 1, end: 4, lck: 1, spd: 1},
  "Gynx (Ob)": {str: 4, arc: 1, end: 8, lck: 1, spd: 1},
  // Withered Grove races. APPEND ONLY — _L.race is positional in the share
  // encoding, so inserting above would repoint every existing link.
  //
  // Base stats supplied by the site owner from the game (2026-09-10). The
  // changelog documents both races' passives and actives in full but never
  // published these, so they sat at zero until then.
  "Arborivia (3%)": {str: 1, arc: 3, end: 2, lck: 3, spd: 1},
  "Calvariae (3%)": {str: 2, arc: 1, end: 4, lck: 2, spd: 1},
  // Owner, 2026-10-18 (Halloween update): obtainable; base stats from the owner.
  "Pumpulp (Ob)": {str: 1, arc: 4, end: 4, lck: 1, spd: 2},
  // Owner, 2026-12-03: new 1% race. Appended last, like every race above.
  "Fulgora (1%)": {str: 5, arc: 5, end: 1, lck: 1, spd: 2},
  // Winter update (2026-12-23), base stats from its patch notes.
  "Cresdan (3%)": {str: 2, arc: 1, end: 1, lck: 1, spd: 3},
  "Flurie (3%)": {str: 1, arc: 3, end: 1, lck: 2, spd: 1},
  "Cyendal (Ob)": {str: 3, arc: 3, end: 3, lck: 1, spd: 1}
};

let raceBase = { str: 0, arc: 0, end: 0, lck: 0, spd: 0 };

const racePicker = document.getElementById("race-picker");
Object.keys(races).forEach(name => {
  const opt = document.createElement("option");
  opt.value = name;
  opt.textContent = name;
  racePicker.appendChild(opt);
});

racePicker.addEventListener("change", e => {
  raceBase = races[e.target.value] || { str: 0, arc: 0, end: 0, spd: 0, lck: 0 };
  document.querySelectorAll(".stat-row").forEach(row => {
    const base = raceBase[row.dataset.stat] ?? 0;
    row.querySelector(".stat-base").textContent = base > 0 ? `+${base}` : "";
  });
  const total = getEffectiveTotal();
  if (spent > total) {
    const rows = [...document.querySelectorAll(".stat-row")].reverse();
    for (const row of rows) {
      if (spent <= total) break;
      const input = row.querySelector(".stat-val");
      const cur = +input.value;
      const reduce = Math.min(cur, spent - total);
      input.value = cur - reduce;
      input.dataset.prev = input.value;
      spent -= reduce;
    }
  }
  updatePoints();
  updatePecents();
});

// § STAT SYSTEM
// Manages the level input and the six stat counters (STR, ARC, END, SPD, LCK).
// Total allocatable points = level × POINTS_PER_LEVEL, plus a racial bonus for
// Dullahan.
// When level decreases or race changes, excess spent points are trimmed automatically.
const Max_Lvl = 50;
const Min_Lvl = 1;

// Allocatable points per level. The changelog states a level-50 character has
// 150 allocatable points, which is 50 x 3 — so the count runs from level 1, not
// from (level - 1).
const POINTS_PER_LEVEL = 3;

// Dullahan's racial bonus, granted every LEVEL_STAT_BONUS_EVERY levels. Named
// and extracted rather than inlined because the engine has to mirror it, and a
// number drifting between the page and the build AI would have the AI
// recommending allocations the page cannot fit. Owner, 2026-10-06: Dullahan
// gets +20 points in all, so 4 every 10 levels (it was 1 here, 5 at level 50).
const DULLAHAN_POINTS_PER_10_LEVELS = 4;

// Every N levels, all five stats gain +1.
//
// The changelog puts this at every 10 levels: a level-50 character "sits at ~7
// in every stat before spending any of them (racial base plus the +1-to-all
// every 10 levels)" — racial base 1-4 plus 5 lands on ~7. This file previously
// used every 5 levels, which at level 50 would give +10 and put the baseline
// around 12. Change this one number to go back.
const LEVEL_STAT_BONUS_EVERY = 10;

// The +1-to-all-stats bonus at a given level. Six call sites computed this
// inline and would have drifted apart the moment the interval changed.
function levelStatBonus(lvl) {
  return Math.floor(Math.min(Max_Lvl, Math.max(Min_Lvl, lvl || Min_Lvl)) / LEVEL_STAT_BONUS_EVERY);
}
let spent = 0; // total stat points currently allocated across all stat rows

const lvlInput = document.getElementById("Lvl");

// Returns the total number of stat points the player can allocate at the current level.
// Dullahan gets 4 extra points every 10 levels on top of the base formula - 20
// at level 50, on top of the 150 everyone gets.
function getEffectiveTotal() {
  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const base = lvl * POINTS_PER_LEVEL;
  const isDullahan = racePicker.value === "Dullahan (1%)";
  const bonus = isDullahan
    ? Math.floor(lvl / LEVEL_STAT_BONUS_EVERY) * DULLAHAN_POINTS_PER_10_LEVELS
    : 0;
  return base + bonus;
}

function resetSubPicker() {
  updateGold(prevSubSelection, "");
  prevSubSelection = "";
  subPicker.value = "";
}

// Enables/disables the class, superclass, subclass, and covenant pickers based on level.
// Thresholds: base class at 5, covenant at 10, superclass at 15.
// Resets and removes gold costs for any selections that fall below their unlock level.
function updateClassPickerLock() {
  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const locked = lvl < 5;
  const superLocked = lvl < 15;
  const covLocked = lvl < 10;
  classPicker.disabled = locked;
  subPicker.disabled = locked || subClasses.length === 0;
  if (locked) {
    updateGold(prevClassSelection, "");
    updateGold(prevSuperSelection, "");
    prevClassSelection = "";
    prevSuperSelection = "";
    classPicker.value = "";
    superPicker.innerHTML = "";
    superPicker.disabled = true;
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "— Select Class First —";
    superPicker.appendChild(opt);
    resetSubPicker();
  } else if (superLocked && classPicker.value) {
    updateGold(prevSuperSelection, "");
    prevSuperSelection = "";
    superPicker.innerHTML = "";
    superPicker.disabled = true;
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Req. Lvl 15";
    superPicker.appendChild(opt);
  }
  const covPicker = document.getElementById("covenant-picker");
  const covRankEl = document.getElementById("covenant-rank");
  if (covPicker) {
    covPicker.disabled = covLocked;
    if (covRankEl) covRankEl.disabled = covLocked;
    if (covLocked && covPicker.value) {
      covPicker.value = "";
      renderMoves();
      updatePecents();
    }
  }
}

function updateLvlBonusDisplay() {
  const bonus = levelStatBonus(+lvlInput.value);
  document.querySelectorAll(".stat-lvl-bonus").forEach(el => {
    el.textContent = bonus > 0 ? `+${bonus}` : "";
  });
}

lvlInput.addEventListener("change", () => {
  lvlInput.value = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const total = getEffectiveTotal();
  if (spent > total) {
    const rows = [...document.querySelectorAll(".stat-row")].reverse();
    for (const row of rows) {
      if (spent <= total) break;
      const input = row.querySelector(".stat-val");
      const cur = +input.value;
      const reduce = Math.min(cur, spent - total);
      input.value = cur - reduce;
      input.dataset.prev = input.value;
      spent -= reduce;
    }
  }
  updateLvlBonusDisplay();
  updateClassPickerLock();
  updatePoints();
  updatePecents();
  renderMoves();
});

document.getElementById("points-left").textContent = getEffectiveTotal();

document.querySelectorAll(".stat-row").forEach(row => {
  const plus = row.querySelector(".plus");
  const minus = row.querySelector(".minus");
  const val = row.querySelector(".stat-val");

  plus.addEventListener("click", () => {
    if (spent >= getEffectiveTotal()) return;
    val.value = +val.value + 1;
    val.dataset.prev = val.value;
    spent++;
    updatePoints();
    updatePecents();
    renderDmgBonusSection();
    recalcOpenDetails();
  });

  minus.addEventListener("click", () => {
    if (+val.value <= 0) return;
    val.value = +val.value - 1;
    val.dataset.prev = val.value;
    spent--;
    updatePoints();
    updatePecents();
    renderDmgBonusSection();
    recalcOpenDetails();
  });

  val.dataset.prev = 0;
  val.addEventListener("change", () => {
    const prev = +val.dataset.prev;
    let newVal = Math.max(0, Math.floor(+val.value || 0));
    const diff = newVal - prev;
    if (spent + diff > getEffectiveTotal()) {
      newVal = prev + (getEffectiveTotal() - spent);
    }
    val.value = newVal;
    spent += newVal - prev;
    val.dataset.prev = newVal;
    updatePoints();
    updatePecents();
    renderDmgBonusSection();
    recalcOpenDetails();
  });
});

// § EQUIPMENT DATA
// Armour items — total cost = 750 (craft fee) + item.cost (material/purchase price).
// pct values add directly to the displayed percentage output, not to the raw stat.
// Flat stat keys (str, arc, end, spd, lck, endFlat) are added before the formula runs.
// To add armour: "Item Name": { cost, str, arc, end, spd, lck, endFlat, pct: { ... } }
const armourItems = {
  "Paladin Cuirass": {
    cost: 250,
    endFlat: 20,
    pct: { end: 17.5 }
    // Also grants: +10% Physical Armor, -5% Run Speed, +5% Holy Armor, +5% Magic Armor, +5% Fire Armor
  },
  "Adept Warrior": {
    cost: 250,
    endFlat: 15,
    pct: { end: 10, str: 5, energy: 16.6 }
    // Also grants: +5% Physical Armor, +20% Fall Resistance, +10% Dark Armor
  },
  "Raging Warrior": {
    cost: 250,
    endFlat: 16,
    pct: { end: 10, "inc-heal": 10, energy: 10 }
    // Also grants: +5% Physical Armor, +10% Hex Armor, +5% Fire Armor
  },
  "Arcane Robes": {
    cost: 250,
    arc: 4,
    endFlat: 15,
    pct: { arc: 7.5 }
    // Also grants: +10% Magic Armor, +10% Poison Armor, +10% Holy Armor, +10% Fire Armor
  },
  "Magister Apprentice": {
    cost: 250,
    arc: 3,
    endFlat: 15,
    pct: { arc: 5 }
    // Also grants: +15% Magic Armor, +10% Poison Armor, +10% Fire Armor, +1 HP Regen
  },
  "Corrupt Caster": {
    cost: 250,
    arc: 2,
    endFlat: 16,
    pct: { end: 5, arc: 5, energy: 10 }
    // Also grants: +15% Magic Armor, +10% Poison Armor, +10% Holy Armor
  },
  "Lifebound Archer": {
    cost: 250,
    arc: 3,
    endFlat: 15,
    pct: { end: 5, arc: 5 }
    // Also grants: +10% Magic Armor, +10% Poison Armor, +10% Nature Armor, +1 HP Regen, +15% Run Speed
  },
  "Rogue Hunter": {
    cost: 250,
    endFlat: 15,
    pct: { end: 7.5, spd: 10, energy: 10 }
    // Also grants: +5% Physical Armor, +20% Run Speed, +5% Fire Armor, +1 HP Regen, +25% Fall Resistance
  },
  "Shadow Cloak": {
    cost: 250,
    endFlat: 13,
    pct: { end: 7.5, energy: 12.5 }
    // Also grants: +5% Physical Armor, +30% Run Speed, +5% Dark Armor, +1 HP Regen, +30% Fall Resistance
  },
  "Traveling Pasmark": {
    cost: 250,
    str: 5,
    endFlat: 16,
    pct: { end: 7.5, str: 5 }
    // Also grants: +5% Physical Armor, +5% Holy Armor, +1 HP Regen, +10% Fall Resistance, +5% Fire Armor, +5% Dark Armor
  },
  "Wandering Practitioner": {
    cost: 250,
    endFlat: 18,
    pct: { end: 7.5, str: 10, energy: 16.6 }
    // Also grants: +5% Physical Armor, +10% Fall Damage Resistance, +10% Fire Armor
  },
  "Shade Walker": {
    cost: 250,
    endFlat: 18,
    pct: { end: 7.5, arc: 5 }
    // Also grants: +5% Physical Armor, +10% Hex Armor, +10% Fall Resistance, +20% Dark Armor
  },
  "Pathfinder Martyr": {
    cost: 250,
    arc: 3,
    spd: 1,
    endFlat: 20,
    pct: { end: 7.5 }
    // Also grants: +5% Physical Armor, +15% Holy Armor, +1 HP Regen
  },
  "Armored Lancer": {
    cost: 250,
    endFlat: 20,
    pct: { end: 15, energy: 12.5 }
    // Also grants: +10% Physical Armor, -5% Run Speed, +10% Magic Armor, +5% Fire Armor
  },
  "Bloody Menace": {
    cost: 250,
    endFlat: 22,
    pct: { end: 10, "inc-heal": 20 }
    // Also grants: +10% Physical Armor, +5% Hex Armor, +5% Poison Armor
  },
  "Venerated Legionnaire": {
    cost: 250,
    endFlat: 17,
    pct: { end: 12.5 }
    // Also grants: +15% Physical Armor, +15% Fire Armor, +10% Ice Armor, +10% Nature Armor, +5% Dark Armor, +5% Magic Armor
  },
  "Fortified Seer": {
    cost: 250,
    endFlat: 35,
    pct: { end: 5 }
    // Also grants: +15% Dark Armor, +15% Hex Armor, +10% Holy Armor, +10% Ice Armor, +10% Fire Armor, +10% Physical Armor
  },
  "Deathmantle": {
    cost: 3000,
    endFlat: 25,
    pct: { end: 2.5, arc: 10 }
    // Also grants: +10% Magic Armor, +5% Physical Armor, +10% Ice Armor, +15% Holy Armor, +20% Dark Armor
  },
  "Shadowy Crook": {
    cost: 250,
    spd: 1,
    lck: 2,
    endFlat: 10
    // Also grants: +5% Physical Armor, +10% Run Speed
  }
};
const soulTreeBonuses = { "crit-dmg": 0, "crit-chance": 0, endFlat: 0 };

// Flat percentage bonuses granted by specific equipped weapons.
// Applied on top of the base stat percentage inside updatePecents().
// Key format: { "stat-key": percentageValue }
// Flat stats a weapon itself grants (owner, 2026-10-31), counted with gear's
// base stats in gearStatContributions(). Not a tier roll: untiered weapons too.
const weaponBaseStats = {
  "Icerind Sai": { str: 1, arc: 1, spd: 2 },
};

const weaponBonuses = {
  "Jade Broadsword":  { "out-heal": 30, "inc-heal": 30 },
  "Jade Prayerstaff": { "out-heal": 30, "inc-heal": 30 },
  "Ivory Sword":      { "crit-chance": 15 },
  "Ivory Dagger":     { "crit-chance": 15 },
  "Ivory Spear":      { "crit-chance": 15 },
  "Ivory Axe":        { "crit-chance": 15 },
  "Ivory Hammer":     { "crit-chance": 15 },
  "Ivory Greatsword": { "crit-chance": 15 },
  "Ivory Bow":        { "crit-chance": 15 },
};

// Rank-gated percentage bonuses unlocked at specific covenant ranks.
// Structure: { "Covenant Name": [{ minRank, bonuses: { "stat-key": value } }, ...] }
// Multiple threshold entries per covenant are supported and stack additively.
const covenantBonuses = {
  "Way of Life": [
    { minRank: 5, bonuses: { "out-heal": 15 } }
  ]
};

// § STAT MILESTONES
// Changelog §9. Every stat has three milestones at the same thresholds.
//
// A level-50 character has 150 allocatable points and sits at ~7 in every stat
// before spending any (racial base plus the +1-to-all every 10 levels), which is
// what these thresholds are balanced against.
//
// The Strength and Arcane *final* milestones were reworked from cooldown cuts
// into damage buffs (patch 2026-09-16): 110 STR is +20% damage on Physical
// moves, 110 ARC is +20% on magic moves - every other type (owner, 2026-09-17;
// the patch notes said "melee" and "ranged"). The DMG calculator applies them
// as a +20 term of the Multi sum (§ STAT MILESTONE DAMAGE: getMilestoneDmgPct).
// 110 SPD is 15% autododge (was 5%). In-fight stat buffs count toward every
// milestone, so the calculator measures them on the buffed total.
const STAT_MILESTONE_TIERS = [25, 60, 110];
const statMilestones = {
  str: ["Strike's base damage becomes 6.5.",
        "Take 10% less damage when blocking.",
        "Physical damage increased by 20%."],
  arc: ["Use one extra potion.",
        "15% chance to gain an extra energy at the start of your turn.",
        "Magic damage (every non-Physical type) increased by 20%."],
  spd: ["Enemies are less likely to dodge your attacks.",
        "The dodge bar gets bigger.",
        "15% chance to auto-dodge attacks."],
  end: ["Take 20% less damage from status effects.",
        "Gain 35% Incoming healing.",
        "Passive regen increased by 2."],
  lck: ["Crit Damage increased by 10%.",
        "Gain 35% Outgoing healing.",
        "Gain gold after battles end."],
};

// § STAT IDENTITIES
// The redesign gives each stat a job beyond scaling move damage. "Dexterity" in
// the changelog is this game's Speed stat.
//   Strength  — blocking adds DR points equal to 10% of STR
//   Arcane    — 10% of ARC as a chance for a bonus energy each turn
//   Speed     — 10% of SPD as Initiative (turn order, highest first)
//   Endurance — +1 MaxHP per END, and END/4 to both healing stats
//   Luck      — Crit Chance at half rate (2 Luck = 1%), no Crit Damage
const STAT_IDENTITY_RATIO = 0.10;   // STR block DR, ARC energy chance, SPD initiative
const END_HEAL_DIVISOR    = 4;
// Crit Damage is now a flat base multiplier; a higher crit tier adds +1 to it.
const CRIT_DMG_BASE       = 2;
// Luck buys Crit Chance at HALF rate - 2 Luck for 1%. Named rather than inlined
// because the build AI has to invert it: snapping a build onto the 100 / 200 /
// 300 crit thresholds means knowing what a missing percent costs in Luck, and a
// hard-coded 1:1 there undershoots every threshold silently.
const LUCK_CRIT_RATIO     = 0.5;

// Damage reduction adds up as points from every source (block DR, shields, gear,
// passives), and the game turns the total into damage taken with an armour
// formula (owner, 2026-09-17):
//   DR >= 0  →  damage × 100 / (100 + DR)      reduced by DR / (100 + DR), never 100%
//   DR <  0  →  damage × (2 − 100 / (100 − DR)) between 1× and 2×
// The readouts keep showing the DR points; this is what a total actually stops.
// tools/ai/knowledge.js drDamageTakenMult is the same function.
function drDamageTakenMult(dr) {
  const v = +dr || 0;
  return v >= 0 ? 100 / (100 + v) : 2 - 100 / (100 - v);
}

// § STAT FORMULAS
// Converts a raw stat total into its displayed percentage value.
// Each stat uses a distinct formula derived from in-game data:
//   str / arc  — linear scaling
//   end        — linear with a fixed base offset (finalized)
//   spd        — linear at 2× rate
//   crit-chance — linear with a fixed base, capped at 100% by the caller
//   crit-dmg   — quartic polynomial fitted to observed game values
//   out-heal / inc-heal — always base 100% (additive bonuses applied separately)
//   energy     — formula unused; handled entirely via pct bonuses
function calcPercentage(stat, val){
  const formulas = {
    str:           v => v * 1.65,
    arc:           v => v * 1.65,
    end:           v => 45 + v * 1.00248, //finalized
    spd:           v => v * 2,
    // Reworked (§9): Luck grants Crit Chance at LUCK_CRIT_RATIO, and Crit Damage
    // is a flat 2x base that Luck no longer scales — each higher crit tier adds
    // +1 instead. Crit Fatigue no longer exists.
    "crit-chance": v => v * LUCK_CRIT_RATIO,
    "crit-dmg":    () => CRIT_DMG_BASE,
    "out-heal":    () => 100,
    "inc-heal":    () => 100,
    "energy":      () => 0,
    // Stat identities (§9), each derived from its own stat total.
    "block-dr":    v => v * STAT_IDENTITY_RATIO,
    "nrg-chance":  v => v * STAT_IDENTITY_RATIO,
    "initiative":  v => v * STAT_IDENTITY_RATIO,
  };
  return formulas[stat] ? formulas[stat](val).toFixed(stat === "crit-dmg" ? 2 : 1) : "—";
}

const _gearSlotIds = ["gear-1","gear-2","gear-3","gear-4"];

// Returns true if the named gear item is equipped in any of the four gear slots.
function hasGearEquipped(name) {
  return _gearSlotIds.some(id => document.getElementById(id)?.value === name);
}

// § GEAR TIERS & TRAITS
// Tier, stat allocation and traits describe a *player's copy* of a gear, not the
// item itself — so none of this lives in gearItems, which stays the base stat
// table. A new gear from a new area therefore needs no tier data at all.
//
// Declared here rather than beside the gear data further down because
// updatePecents() reads it and runs long before that point in the file.

// A tier does not grant loose points to spend freely. It grants one of a fixed
// set of SHAPES, and you choose which stats receive the shape's fixed values.
// Straight from the changelog's "Gear Stats > Tiers" table:
//
//     T0: {0}
//     T1: {2}
//     T2: {3} or {1,1}
//     T3: {4} or {2,1}
//     T4: {5} or {2,2}
//     T5: {6} or {3,2}
//     T6: {9} or {5,3} or {2,2,2,2}
//
// Mono puts everything on one stat, Duo splits across two, and T6 alone offers
// a Quad. The stats in a shape must all be DIFFERENT — the changelog is
// explicit that a Duo cannot be {Strength, Strength} — so no stat ever receives
// more than one of a shape's values.
//
// In game the stats are rolled at random; here you pick them, because this is a
// planner and the point is to describe the copy you have (or want).
const GEAR_TIER_SHAPES = [
  [[]],                    // T0 — no stats at all
  [[2]],                   // T1
  [[3], [1, 1]],           // T2
  [[4], [2, 1]],           // T3
  [[5], [2, 2]],           // T4
  [[6], [3, 2]],           // T5
  [[9], [5, 3], [2, 2, 2, 2]], // T6
];
const MAX_GEAR_TIER    = GEAR_TIER_SHAPES.length - 1;
// Weapons share the shape table but most only reach T4 — so they never offer
// the T5 {6}/{3,2} or T6 {9}/{5,3}/{2,2,2,2} rolls. The Halloween Candy (Jolly)
// and Ghostgrave sets go all the way to T6 (owner, 2026-10-19). Ceilings above
// T4 are listed per series, and per name for shields (offhandSeries files every
// shield under one "Shields" key); see weaponMaxTier().
const MAX_WEAPON_TIER  = 4;
const WEAPON_SERIES_MAX_TIER = { "Candy": 6, "Ghostgrave": 6 };
const OFFHAND_MAX_TIER       = { "Ghostgrave Shield": 6 };
const GEAR_ALLOC_STATS = ["str", "arc", "end", "spd", "lck"];
// Widest shape anywhere, which sets how many stat picks an instance carries.
const MAX_SHAPE_LEN    = Math.max(...GEAR_TIER_SHAPES.flat().map(s => s.length));

function gearShapesFor(tier) { return GEAR_TIER_SHAPES[tier] || [[]]; }
function gearShapeValues(inst) {
  const shapes = gearShapesFor(inst.tier);
  return shapes[inst.shape] || shapes[0] || [];
}
function gearShapeLabel(vals) {
  if (!vals.length) return "—";
  return vals.length === 1 ? "Mono " + vals[0] : (vals.length === 2 ? "Duo " : "Quad ") + vals.join("/");
}

// Gears show three trait slots but only one accepts a trait today: the
// 2026-11-24 patch lowered gear orb slots from 2 to 1 (an orb left in the
// second slot stays on the gear in game but gives nothing). Two constants
// rather than a bare number so unlocking a slot is a one-number change.
const TRAIT_SLOTS          = 3;
const TRAIT_SLOTS_UNLOCKED = 1;
// Same trait on more than TRAIT_FULL_COPIES orbs: each further copy gives
// TRAIT_EXTRA_COPY_SHARE of its value (2026-11-24 patch: "After 2 of the same
// orb type, it is 75% less effective").
const TRAIT_FULL_COPIES       = 2;
const TRAIT_EXTRA_COPY_SHARE  = 0.25;
// Traits come from orbs, and the changelog is explicit that T1 and T2 "are the
// final values" — there is no T3 or T4.
const MAX_TRAIT_TIER       = 2;

// The 25 gear traits, five per family. Traits come from orbs; an orb rolls one
// trait at random out of the five in its family, so a trait's family is also
// the orb that grants it.
//
// `gearOnly` cannot roll onto an artifact. `cap` is the ceiling on the stacked
// total (duplicates do stack); absent means uncapped. `noStack` means extra
// copies do nothing at all.
//
// APPEND ONLY, and never reorder: _L.trait is positional in the share encoding,
// so moving an entry repoints every link that referenced it.
const gearTraits = {
  // Strength — Force
  heavyHand:    { name: "Heavy Hand",   family: "Strength",  t1: 5,  t2: 9,  unit: "%",    desc: "Skills costing 2 or more energy deal increased damage." },
  riposte:      { name: "Riposte",      family: "Strength",  t1: 8,  t2: 14, unit: "%",    cap: 50, desc: "A successful block returns a portion of the blocked damage." },
  cleave:       { name: "Cleave",       family: "Strength",  t1: 7,  t2: 11, unit: "%",    desc: "Deal increased damage to targets below half health." },
  momentum:     { name: "Momentum",     family: "Strength",  t1: 2,  t2: 4,  unit: "%",    gearOnly: true, desc: "Each consecutive turn you attack, your damage rises. Caps at three turns." },
  sunder:       { name: "Sunder",       family: "Strength",  t1: 3,  t2: 5,  unit: "flat", gearOnly: true, desc: "Your hits reduce the target's damage reduction for one turn." },

  // Endurance — Attrition
  vital:        { name: "Vital",        family: "Endurance", t1: 3,  t2: 6,  unit: "%",    desc: "Increases your maximum health." },
  convalescent: { name: "Convalescent", family: "Endurance", t1: 2,  t2: 4,  unit: "%",    cap: 20, gearOnly: true, desc: "Heal a share of max health at the start of a turn in which you took no damage." },
  lifebound:    { name: "Lifebound",    family: "Endurance", t1: 4,  t2: 7,  unit: "%",    cap: 35, gearOnly: true, desc: "Recover a portion of the damage you take." },
  unyielding:   { name: "Unyielding",   family: "Endurance", t1: 20, t2: 30, unit: "%",    cap: 60, desc: "The first hit you take each fight is heavily reduced." },
  stalwart:     { name: "Stalwart",     family: "Endurance", t1: 5,  t2: 8,  unit: "flat", gearOnly: true, desc: "Gain damage reduction while above half health." },

  // Arcane — Tempo
  conduit:      { name: "Conduit",      family: "Arcane",    t1: 6,  t2: 10, unit: "%",    cap: 40, desc: "Chance to gain an extra energy at the start of your turn." },
  attuned:      { name: "Attuned",      family: "Arcane",    t1: 5,  t2: 8,  unit: "%",    cap: 35, desc: "Chance to refund energy when you land an attack." },
  channeling:   { name: "Channeling",   family: "Arcane",    t1: 15, t2: 25, unit: "%",    cap: 60, gearOnly: true, desc: "A successful block has a chance to grant energy." },
  resonant:     { name: "Resonant",     family: "Arcane",    t1: 1,  t2: 1,  unit: "flat", gearOnly: true, noStack: true, desc: "Your first skill each fight costs one less energy. Extra copies do nothing." },
  overflow:     { name: "Overflow",     family: "Arcane",    t1: 1,  t2: 2,  unit: "flat", gearOnly: true, noStack: true, desc: "Increases your maximum energy." },

  // Speed — Initiative
  preemptive:   { name: "Preemptive",   family: "Speed",     t1: 2,  t2: 3,  unit: "flat", desc: "Increases your Initiative." },
  fleet:        { name: "Fleet",        family: "Speed",     t1: 10, t2: 16, unit: "%",    gearOnly: true, desc: "Deal increased damage on the opening turn of a fight." },
  opportunist:  { name: "Opportunist",  family: "Speed",     t1: 5,  t2: 8,  unit: "%",    desc: "Deal increased damage to targets that act after you." },
  fleeting:     { name: "Fleeting",     family: "Speed",     t1: 8,  t2: 14, unit: "%",    gearOnly: true, desc: "A successful dodge makes your next attack deal increased damage." },
  evasive:      { name: "Evasive",      family: "Speed",     t1: 12, t2: 20, unit: "%",    cap: 40, gearOnly: true, desc: "Widens your dodge window." },

  // Luck — Crits and Spoils
  fortunate:    { name: "Fortunate",    family: "Luck",      t1: 2,  t2: 4,  unit: "flat", cap: 25, desc: "Increases your critical hit chance." },
  devastating:  { name: "Devastating",  family: "Luck",      t1: 10, t2: 16, unit: "%",    desc: "Critical hits deal additional damage." },
  scavenger:    { name: "Scavenger",    family: "Luck",      t1: 8,  t2: 13, unit: "%",    gearOnly: true, desc: "Increases gold and drop chance from kills." },
  windfall:     { name: "Windfall",     family: "Luck",      t1: 12, t2: 20, unit: "%",    cap: 50, gearOnly: true, desc: "A kill has a chance to refund the energy you spent that turn." },
  uncanny:      { name: "Uncanny",      family: "Luck",      t1: 8,  t2: 13, unit: "%",    cap: 40, gearOnly: true, desc: "Chance to ignore a hit entirely. Once per fight." },
};

// A trait's value at a given tier, formatted for display.
function traitValue(id, tier) {
  const t = gearTraits[id];
  if (!t) return "";
  const v = (tier >= 2) ? t.t2 : t.t1;
  return t.unit === "%" ? v + "%" : "+" + v;
}

// Gear and artifacts share the tier/shape/trait model but differ in how many
// trait slots they carry and which traits may fill them. One config object per
// kind keeps every difference in a single place.
//
// Artifacts carry 2 slots, both usable. Since the 2026-11-24 patch a gear holds
// one orb, so the ceiling is 4x1 + 1x2 = 6 copies of a trait (it was 10).
// `gearOnly` traits cannot roll onto an artifact.
//
// Weapons use the same tier/shape model but stop at T4 (T6 for the series in
// WEAPON_SERIES_MAX_TIER) and roll no traits at all, so SPEC_WEAPON carries zero
// slots and its own tier ceiling; specForWeaponName() raises it where needed.
const SPEC_GEAR     = { slots: TRAIT_SLOTS, unlocked: TRAIT_SLOTS_UNLOCKED, allowGearOnly: true };
const SPEC_ARTIFACT = { slots: 2,           unlocked: 2,                    allowGearOnly: false };
const SPEC_WEAPON   = { slots: 0,           unlocked: 0,                    allowGearOnly: false,
                        maxTier: MAX_WEAPON_TIER };
// Fixed gears (see § FIXED GEAR) grant their base stats and nothing else: no
// tier roll and no trait slots. Zero slots plus hideTier leaves the editor with
// nothing to draw, which is the point.
const SPEC_GEAR_FIXED = { slots: 0, unlocked: 0, allowGearOnly: false,
                          maxTier: 0, hideTier: true };

// The tier ceiling for a kind of item. Only weapons override it today; gear and
// artifacts run the full T0-T6 range.
function specMaxTier(cfg) {
  const c = cfg || SPEC_GEAR;
  return c.maxTier == null ? MAX_GEAR_TIER : c.maxTier;
}

function makeGearInstance(cfg) {
  const c = cfg || SPEC_GEAR;
  return {
    tier:  0,
    shape: 0,                                   // index into GEAR_TIER_SHAPES[tier]
    stats: new Array(MAX_SHAPE_LEN).fill(""),   // which stat takes each shape value
    traits: new Array(c.slots).fill(null),
    ut:    null,                                // Unique Tier (§ UNIQUE TIERS); null = max
  };
}

// Traits a given kind of item can actually hold.
function traitIdsFor(cfg) {
  return Object.keys(gearTraits).filter(id => (cfg || SPEC_GEAR).allowGearOnly || !gearTraits[id].gearOnly);
}

// One instance per gear slot, index-aligned with _gearSlotIds, plus one for the
// single artifact slot.
const gearInstances = _gearSlotIds.map(() => makeGearInstance(SPEC_GEAR));
let artifactInstance = makeGearInstance(SPEC_ARTIFACT);

// § WEAPON TIERS
// Only some weapon families roll tiers. The rest are fixed items and show no
// tier box at all.
const _weaponSlotIds       = ["weapon-main", "weapon-offhand"];
const TIERED_WEAPON_SERIES = new Set(["Dragon", "Blight", "Sun", "Sandstone", "Primordial", "Candy", "Ghostgrave"]);
// offhandSeries groups everything under a flat "Shields" key, so the shields
// belonging to the tiered families have to be named individually.
const TIERED_OFFHAND_NAMES = ["Dragonflame Shield", "Sandstone Shield", "Primordial Shield", "Ghostgrave Shield"];
// The bows sit in one "Bows" series, so the sets that roll tiers name theirs here.
const TIERED_BOWS = {
  "Dragonbone Bow": "Dragon", "Blightwood Bow": "Blight", "Sun Bow": "Sun", "Sandstone Bow": "Sandstone",
  "Primordial Bow": "Primordial", "Candykiller Bow": "Candy", "Ghostgrave Bow": "Ghostgrave",
};

const weaponInstances = _weaponSlotIds.map(() => makeGearInstance(SPEC_WEAPON));

// Built on first use rather than at declaration: mainWeaponSeries is defined
// much further down the file and is still in its temporal dead zone when
// updatePecents() makes its first pass at load. Nothing is equipped that early,
// so returning an empty set until the data exists is correct — and the result
// is only cached once it is real. Each tiered name's ceiling is worked out in
// the same pass (weaponMaxTier).
let _tieredWeaponNames = null;
let _weaponTierCaps    = {};
function tieredWeaponNames() {
  if (_tieredWeaponNames) return _tieredWeaponNames;
  const s = new Set(), caps = {};
  try {
    Object.entries(mainWeaponSeries).forEach(([series, items]) => {
      if (!TIERED_WEAPON_SERIES.has(series)) return;
      Object.keys(items).forEach(n => { s.add(n); caps[n] = WEAPON_SERIES_MAX_TIER[series] ?? MAX_WEAPON_TIER; });
    });
  } catch (e) {
    return s;   // still in TDZ — don't cache
  }
  Object.entries(TIERED_BOWS).forEach(([n, series]) => { s.add(n); caps[n] = WEAPON_SERIES_MAX_TIER[series] ?? MAX_WEAPON_TIER; });
  TIERED_OFFHAND_NAMES.forEach(n => { s.add(n); caps[n] = OFFHAND_MAX_TIER[n] ?? MAX_WEAPON_TIER; });
  _weaponTierCaps    = caps;
  _tieredWeaponNames = s;
  return s;
}

function weaponHasTiers(name) {
  return !!name && tieredWeaponNames().has(name);
}

// The highest tier a weapon can roll: T4, or T6 for Candy and Ghostgrave.
// An untiered weapon shows no tier box, so its answer never matters.
function weaponMaxTier(name) {
  return weaponHasTiers(name) ? _weaponTierCaps[name] : MAX_WEAPON_TIER;
}

// The editor config for a named weapon: SPEC_WEAPON with that weapon's own
// ceiling. One shared object per ceiling, so callers can compare by identity.
const _weaponSpecs = {};
function specForWeaponName(name) {
  const t = weaponMaxTier(name);
  if (t === MAX_WEAPON_TIER) return SPEC_WEAPON;
  return _weaponSpecs[t] || (_weaponSpecs[t] = Object.assign({}, SPEC_WEAPON, { maxTier: t }));
}

function resetWeaponInstance(i) {
  weaponInstances[i] = makeGearInstance(SPEC_WEAPON);
}

// § FIXED GEAR
// A few gears are exactly what they are: they grant their base stat block from
// gearItems and nothing else — no tier roll, no traits. Listed by name because
// there is no flag on the item itself; gearItems stays the plain base stat table.
const FIXED_GEAR = new Set([
  "Narthana's Leaf",
]);

function gearHasTiers(name) { return !!name && !FIXED_GEAR.has(name); }

// The editor config for a named gear: the standard tier model, or the same thing
// pinned to T0 with the stepper suppressed.
function specForGearName(name) {
  return gearHasTiers(name) ? SPEC_GEAR : SPEC_GEAR_FIXED;
}

// § UNIQUE TIERS
// Some items unlock their effects in steps - U0, U1, ... - as the player
// completes the item's challenges (the Timelocked weapons, the Shade Gears).
// Like a gear tier, it belongs to a player's copy, so it lives on the slot's
// instance as `ut` and travels in share links; unset means fully upgraded.
// An item's passive text marks each tier's effect with a "U<n>:" paragraph,
// and an Active carrying `unlockU` appears only from that tier, so the tier
// decides the text shown, the DMG calc rows parsed from it, and the moves.
// Listed by name, literally: weaponMoves and gearMoves are declared far below,
// and this table is read before they exist.
const UNIQUE_TIER_MAX = {
  "Timelocked Steel": 3, "Timelocked Sanctuary": 3, "Timelocked Fragment": 3, "Timelocked Crater": 3,
  "Timelocked Sky": 3,   "Timelocked Moon": 3,      "Timelocked Epoch": 3,    "Timelocked Monolith": 3,
  "Timelocked Bow": 3,
  "Broken Compass": 2, "Dark Diary": 2, "Nameless King's Coffin": 2, "Soul Collector": 2,
};
const UNIQUE_TIER_BITS = 3;   // share link: 0 = unset (fully upgraded), else U+1

function hasUniqueTiers(name) { return !!name && UNIQUE_TIER_MAX[name] != null; }

// The Unique Tier an equipped copy is at: its own `ut`, or the item's max.
function uniqueTierOf(inst, name) {
  const max = UNIQUE_TIER_MAX[name];
  if (max == null) return null;
  const u = inst && Number.isInteger(inst.ut) ? inst.ut : max;
  return Math.min(max, Math.max(0, u));
}

// An item's move data with only the effects its Unique Tier has unlocked.
// Returns the data untouched for every other item. Passive objects are copied,
// never edited: they are shared by every item of a family and the encyclopedia.
function movesAtUniqueTier(data, name, inst) {
  const u = uniqueTierOf(inst, name);
  if (!data || u == null) return data;
  const learns = [];
  (data.learns || []).forEach(m => {
    if (m.unlockU != null && u < m.unlockU) return;
    if (m.type !== "Passive" || !/(^|\n)U\d:/.test(m.effect || "")) { learns.push(m); return; }
    const paras = m.effect.split("\n\n").filter(p => {
      const t = /^U(\d):/.exec(p);
      return !t || +t[1] <= u;
    });
    learns.push(Object.assign({}, m, { effect: paras.join("\n\n") }));
  });
  return Object.assign({}, data, { learns });
}

// The equipped items' move data at their Unique Tiers - what every builder
// panel reads (moves, DMG calc rows, gear info), in place of the raw tables.
function equippedWeaponMoves(slot) {
  const name = document.getElementById(_weaponSlotIds[slot])?.value || "";
  return name ? movesAtUniqueTier(weaponMoves[name], name, weaponInstances[slot]) : null;
}
function equippedGearMoveList() {
  return _gearSlotIds.map((id, i) => {
    const name = document.getElementById(id)?.value || "";
    const data = name ? gearMoves[name] : null;
    return data ? { name, data: movesAtUniqueTier(data, name, gearInstances[i]) } : null;
  }).filter(Boolean);
}

// The stat block a gear instance actually grants: each shape value applied to
// the stat chosen for that position. Unassigned positions simply contribute
// nothing, so a half-configured gear is still a valid build.
function gearInstanceAlloc(inst) {
  const alloc = {};
  GEAR_ALLOC_STATS.forEach(s => { alloc[s] = 0; });
  if (!inst) return alloc;
  const vals = gearShapeValues(inst);
  const seen = new Set();
  vals.forEach((v, i) => {
    const s = inst.stats[i];
    // Duplicate picks are ignored rather than summed — the game forbids two
    // positions landing on the same stat.
    if (!s || seen.has(s) || !(s in alloc)) return;
    seen.add(s);
    alloc[s] += v;
  });
  return alloc;
}
function gearAllocSpent(inst) {
  const a = gearInstanceAlloc(inst);
  return GEAR_ALLOC_STATS.reduce((n, s) => n + a[s], 0);
}
// How many of the shape's positions still need a stat picked.
function gearUnassigned(inst) {
  const vals = gearShapeValues(inst);
  const seen = new Set();
  let n = 0;
  vals.forEach((v, i) => {
    const s = inst.stats[i];
    if (!s || seen.has(s)) n++; else seen.add(s);
  });
  return n;
}

const _int = (v, lo, hi) => {
  const n = Math.floor(Number(v));
  return isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo;
};

// Instances arrive from share links (any stranger's URL) and from the account
// sync row, so every field is clamped rather than trusted. Anything invalid
// degrades to "not chosen" rather than rejecting the whole build.
function clampGearInstance(raw, cfg) {
  const c    = cfg || SPEC_GEAR;
  const inst = makeGearInstance(c);
  if (!raw || typeof raw !== "object") return inst;

  inst.tier  = _int(raw.tier, 0, specMaxTier(c));
  inst.shape = _int(raw.shape, 0, gearShapesFor(inst.tier).length - 1);
  // Clamped to the widest range here; uniqueTierOf() clamps to the item's own.
  inst.ut    = Number.isInteger(raw.ut) ? _int(raw.ut, 0, 6) : null;

  // Stat picks: only the five real stats, only as many as the shape has
  // positions, and never the same stat twice — a crafted payload cannot use
  // duplicate picks to double a value.
  const picks = Array.isArray(raw.stats) ? raw.stats : [];
  const used  = new Set();
  const width = gearShapeValues(inst).length;
  for (let i = 0; i < MAX_SHAPE_LEN; i++) {
    const s = picks[i];
    if (i >= width) { inst.stats[i] = ""; continue; }
    if (typeof s !== "string" || !GEAR_ALLOC_STATS.includes(s) || used.has(s)) {
      inst.stats[i] = "";
      continue;
    }
    used.add(s);
    inst.stats[i] = s;
  }

  const traits  = Array.isArray(raw.traits) ? raw.traits : [];
  const allowed = new Set(traitIdsFor(c));
  for (let i = 0; i < c.slots; i++) {
    const t = traits[i];
    // A locked slot cannot hold a trait no matter what the payload claims.
    if (i >= c.unlocked) continue;
    if (!t || typeof t !== "object" || typeof t.id !== "string") continue;
    // Unknown ids are dropped, as are gear-only traits on an artifact — a
    // crafted payload cannot smuggle a trait onto an item that cannot roll it.
    if (!allowed.has(t.id)) continue;
    inst.traits[i] = { id: t.id, tier: _int(t.tier, 1, MAX_TRAIT_TIER) };
  }
  return inst;
}

function resetGearInstance(i) {
  gearInstances[i] = makeGearInstance();
}

// Which traits feed a number this page actually shows, and which number.
//
// Everything absent from this map is real but has nowhere to land: Riposte
// needs a successful block, Cleave needs a wounded target, Scavenger is loot.
// Those stay planning-only and the editor now says so rather than leaving the
// player to wonder why the panel did not move.
//
// Devastating is deliberately NOT here. It reads like it belongs - "critical
// hits deal additional damage" against a crit-dmg readout - but the site owner
// has tested it in game repeatedly and it does nothing. Wiring it up would put
// a number on the page that the game does not honour, which is worse than
// leaving it planning-only. Add it here if it is ever fixed.
const TRAIT_APPLIES_TO = {
  conduit:    "nrg-chance",   // "chance to gain an extra energy at the start of
                              // your turn" IS what nrg-chance measures
  fortunate:  "crit-chance",  // flat crit chance
  preemptive: "initiative",   // flat initiative
  vital:      "end",          // percentage max health, so it lands on the HP readout
};

// Plain English for one trait: which readout it feeds, or why it feeds none.
const _TRAIT_READOUT_LABEL = {
  "nrg-chance": "NRG chance", "crit-chance": "crit chance",
  "initiative": "initiative", "end": "max HP",
};
function _traitReachNote(id) {
  const target = TRAIT_APPLIES_TO[id];
  if (target) return "Applied to the " + (_TRAIT_READOUT_LABEL[target] || target) + " readout.";
  if (id === "devastating") {
    return "Planning only \u2014 tested in game as non-functional, so it is not " +
           "added to crit damage here.";
  }
  return "Planning only \u2014 situational, with no readout on this page to land on.";
}

// What the equipped traits add up to right now.
//
// Traits used to be display-only: the picker stored them, the tier stepper
// showed each one's value, and not a single number on the page moved. This is
// the one place that turns them into totals, shared by updatePecents() and the
// editor for the same reason gearStatContributions() is shared - two
// independent sums drift the moment anything changes.
//
// Stacking rules come from the trait table itself: `noStack` means extra copies
// are worth nothing and the best one wins, `cap` limits the total across every
// copy, and `gearOnly` traits cannot sit on an artifact. Locked slots and fixed
// gear contribute nothing, matching exactly what the editor lets you set.
function equippedTraitTotals() {
  const per = {};
  const collect = (inst, cfg) => {
    if (!inst) return;
    for (let i = 0; i < cfg.unlocked; i++) {
      const t = inst.traits[i];
      if (!t || !t.id) continue;
      const def = gearTraits[t.id];
      if (!def) continue;
      if (!cfg.allowGearOnly && def.gearOnly) continue;
      (per[t.id] = per[t.id] || []).push(t.tier >= 2 ? def.t2 : def.t1);
    }
  };
  _gearSlotIds.forEach((id, slot) => {
    const name = document.getElementById(id)?.value || "";
    if (!name || !gearHasTiers(name)) return;   // a fixed gear rolls no traits
    collect(gearInstances[slot], SPEC_GEAR);
  });
  if (document.getElementById("artifact-picker")?.value) {
    collect(artifactInstance, SPEC_ARTIFACT);
  }

  const out = {};
  Object.entries(per).forEach(([id, vals]) => {
    const def = gearTraits[id];
    // The best TRAIT_FULL_COPIES copies count in full, every further copy at
    // TRAIT_EXTRA_COPY_SHARE (2026-11-24 patch).
    const sorted = vals.slice().sort((a, b) => b - a);
    let total = def.noStack ? sorted[0]
      : sorted.reduce((a, v, i) => a + (i < TRAIT_FULL_COPIES ? v : v * TRAIT_EXTRA_COPY_SHARE), 0);
    if (def.cap != null) total = Math.min(def.cap, total);
    out[id] = { total, copies: vals.length, capped: def.cap != null && total === def.cap };
  });
  return out;
}

// One trait's current contribution, or 0 when it is not equipped.
function traitBonus(totals, id) {
  return id && totals && totals[id] ? totals[id].total : 0;
}

// Everything the equipped traits add to one readout, with the parts kept so the
// tooltip can name them. A number that moves without saying why reads as a bug,
// which is how this whole area got reported in the first place.
function _traitBonusFor(totals, stat) {
  const parts = [];
  let total = 0;
  Object.entries(TRAIT_APPLIES_TO).forEach(([id, target]) => {
    if (target !== stat) return;
    const v = traitBonus(totals, id);
    if (!v) return;
    total += v;
    const def = gearTraits[id];
    parts.push((def && def.name || id) + " +" + v + (def && def.unit === "%" ? "%" : "") +
               (totals[id].copies > 1 ? " (x" + totals[id].copies + ")" : "") +
               (totals[id].capped ? ", at cap" : ""));
  });
  return { total, parts };
}

// Append the trait parts to a readout's tooltip, keeping whatever the markup
// already said. The original is stashed on the element the first time through,
// so repeated passes never stack copies of the same sentence.
function _setTraitTitle(el, tb) {
  if (!el) return;
  if (el.dataset.baseTitle == null) el.dataset.baseTitle = el.title || "";
  const base = el.dataset.baseTitle;
  el.title = tb.parts.length ? (base ? base + "\n" : "") + "Traits: " + tb.parts.join(", ")
                             : base;
}

// What each equipped gear contributes to the stats: the item's own stat block
// plus the tier points allocated to that particular copy.
//
// Shared by updatePecents() (which wants the total) and _buildStatDetail()
// (which wants the per-item breakdown). They used to sum gear independently and
// silently disagreed the moment tier points were added — one source now.
function gearStatContributions() {
  const out = [];
  _gearSlotIds.forEach((id, slot) => {
    const name = document.getElementById(id)?.value || "";
    if (!name) return;
    const base  = gearItems[name] || {};
    const inst  = gearInstances[slot];
    const tiered = gearHasTiers(name);
    // A fixed gear keeps its full base stat block and simply adds no tier points.
    // Zeroing here rather than trusting the instance means a share link claiming
    // a roll on a fixed gear still cannot smuggle the points in.
    const alloc = tiered ? gearInstanceAlloc(inst) : {};
    const stats = {};
    Object.entries(base).forEach(([k, v]) => { if (v) stats[k] = (stats[k] || 0) + v; });
    let tierPts = 0;
    GEAR_ALLOC_STATS.forEach(s => {
      const v = alloc[s] || 0;
      if (v) { stats[s] = (stats[s] || 0) + v; tierPts += v; }
    });
    out.push({
      name, slot,
      tier:  inst ? inst.tier : 0,
      fixed: !tiered,                         // no tier — label accordingly
      stats,                                  // base + tier values, merged
      baseFor:  k => base[k] || 0,
      tierFor:  k => alloc[k] || 0,
      tierPts,
    });
  });

  // The artifact contributes through the same path. artifactItems carries no
  // stat block of its own today, so everything it grants comes from its tier.
  const artName = document.getElementById("artifact-picker")?.value || "";
  if (artName) {
    const base  = artifactItems[artName] || {};
    const alloc = gearInstanceAlloc(artifactInstance);
    const stats = {};
    Object.entries(base).forEach(([k, v]) => {
      if (v && GEAR_ALLOC_STATS.includes(k)) stats[k] = (stats[k] || 0) + v;
    });
    let tierPts = 0;
    GEAR_ALLOC_STATS.forEach(s => {
      const v = alloc[s] || 0;
      if (v) { stats[s] = (stats[s] || 0) + v; tierPts += v; }
    });
    out.push({
      name: artName, slot: -1, artifact: true,
      tier: artifactInstance.tier,
      stats,
      baseFor: k => (GEAR_ALLOC_STATS.includes(k) ? (base[k] || 0) : 0),
      tierFor: k => alloc[k] || 0,
      tierPts,
    });
  }

  // Weapons contribute through the same path: their own flat stats
  // (weaponBaseStats, e.g. Icerind Sai) and, when tiered, their tier roll.
  // weaponBonuses is percentage-only and is applied separately in updatePecents().
  _weaponSlotIds.forEach((id, slot) => {
    const name = document.getElementById(id)?.value || "";
    if (!name) return;
    const base   = weaponBaseStats[name] || {};
    const tiered = weaponHasTiers(name);
    if (!tiered && !Object.keys(base).length) return;
    const alloc = tiered ? gearInstanceAlloc(weaponInstances[slot]) : {};
    const stats = {};
    Object.entries(base).forEach(([k, v]) => {
      if (v && GEAR_ALLOC_STATS.includes(k)) stats[k] = (stats[k] || 0) + v;
    });
    let tierPts = 0;
    GEAR_ALLOC_STATS.forEach(s => {
      const v = alloc[s] || 0;
      if (v) { stats[s] = (stats[s] || 0) + v; tierPts += v; }
    });
    out.push({
      name, slot: -2 - slot, weapon: true,
      tier: tiered ? weaponInstances[slot].tier : 0,
      fixed: !tiered,
      stats,
      baseFor: k => (GEAR_ALLOC_STATS.includes(k) ? (base[k] || 0) : 0),
      tierFor: k => alloc[k] || 0,
      tierPts,
    });
  });
  const grain = grainOfBalanceContribution(out);
  if (grain) out.push(grain);
  return out;
}

// § GRAIN OF BALANCE
// "Takes 25% off your highest stat and grants half of the stat points lost to
// your other stats." The owner's reading (2026-11-23): the half is shared
// evenly by the other four stats, and both amounts round down to whole points.
// With 170 SPD that is -42 SPD and +5 to each of STR / ARC / END / LCK.
//
// It rides in gearStatContributions() as one more entry, so the stat rows,
// updatePecents(), _buildStatDetail() and getTotalStat() all get it from the
// one place gear stats are summed. "Highest" is measured on the stat-row total
// before any buff (invested + race + level, the stat % on that, then armour,
// mastery and every gear's stats); ties go to the first in STR, ARC, END, SPD,
// LCK order. tools/ai/model.js grainOfBalance() mirrors this - keep them equal.
const GRAIN_OF_BALANCE      = "Grain Of Balance";
const GRAIN_TAKE_FRACTION   = 0.25;  // of the highest stat
const GRAIN_GIVE_FRACTION   = 0.5;   // of what was taken, shared by the others
function grainOfBalanceContribution(parts) {
  if (!hasGearEquipped(GRAIN_OF_BALANCE)) return null;
  const gear = {};
  parts.forEach(c => Object.entries(c.stats).forEach(([k, v]) => { gear[k] = (gear[k] || 0) + v; }));
  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const lvlBonus = levelStatBonus(lvl);
  const mastery = getMasteryStatBonuses();
  const armour = armourItems?.[document.getElementById("armour-main")?.value] || {};
  const armourPct = armour.pct || {};
  const INNATE = { str: 15, arc: 15 };
  const PCT_KEYS = new Set(["str", "arc", "spd"]);
  const totals = {};
  GEAR_ALLOC_STATS.forEach(k => {
    const row = document.querySelector(`.stat-row[data-stat="${k}"] .stat-val`);
    const pctBase = (row ? +row.value : 0) + (raceBase[k] ?? 0) + lvlBonus;
    const pct = (INNATE[k] ?? 0) + (PCT_KEYS.has(k) ? (armourPct[k] ?? 0) : 0);
    totals[k] = Math.round(pctBase * (1 + pct / 100)) + (armour[k] ?? 0) + (mastery[k] ?? 0) + (gear[k] ?? 0);
  });
  return grainOfBalanceSplit(totals);
}
// The arithmetic alone, given the five pre-Grain totals.
function grainOfBalanceSplit(totals) {
  let top = GEAR_ALLOC_STATS[0];
  GEAR_ALLOC_STATS.forEach(k => { if (totals[k] > totals[top]) top = k; });
  const taken = Math.floor(totals[top] * GRAIN_TAKE_FRACTION);
  if (taken <= 0) return null;
  const others = GEAR_ALLOC_STATS.filter(k => k !== top);
  const each = Math.floor(taken * GRAIN_GIVE_FRACTION / others.length);
  const stats = { [top]: -taken };
  if (each) others.forEach(k => { stats[k] = each; });
  return {
    name: GRAIN_OF_BALANCE + " (balance)", slot: -9, grain: true,
    tier: 0, fixed: true,
    stats,
    baseFor: k => stats[k] || 0,
    tierFor: () => 0,
    tierPts: 0,
  };
}

// Updates the "points remaining" counter displayed below the stat rows.
function updatePoints() {
  document.getElementById("points-left").textContent = getEffectiveTotal() - spent;
}

// § COUNTER ROWS
// "So much per stack" effects from the winter update, one table instead of a
// hand-written switch, counter and price for each. Keyed by the name of the
// passive, buff, mastery or enchant that grants them; each entry is one DMG
// BONUS row. collectDmgBonusPassives adds the rows (and does not read a
// percentage out of that item's text), the panel draws the counter, and the
// fields below say what the row is worth. A field is a number, a list (one value
// per step of the counter) or a function of the counter.
//
//   dmg      % added to the Multi sum (§12), like every "+X% damage"
//   base     base damage added to the move named in `move`
//   crit     crit chance          critMult  factor on the crit multiplier
//   heal     outgoing + incoming healing %      outHeal  outgoing only
//   target   % more damage the TARGET takes: multiplies, like Haunted
//   proc     % of the hit dealt again as its own hit: multiplies, like SSB
//   types / notTypes   the elements it applies to
//   applies  which moves it applies to
//   min, max, start, count     the counter: range, first value, what it counts
//
// Declared above updatePecents' load-time pass, which reads the totals.
const counterState = {};   // row name -> counter value; missing = the row's start
const _ownMove  = m => !isSummonAttack(m);
const _moveCost = m => parseInt(m.cost, 10) || 0;
const _isMove   = name => m => m.name === name;
// One hit per target. Heaven Piercer's other hits are bounces off that one hit,
// so what a single-hit move gets reaches all of them (reported from play).
const _singleHit = m => m.name === "Heaven Piercer" || !/[x+]/i.test(String(m.damage));
const _seedPowerRow = name => ({ name: `${name}: Corrupt Power`, dmg: n => n / 5, min: 25, max: 100, step: 25, start: 100, count: "Corrupt Power spent (in a form)" });
const HEAVEN_CHARGES = "Heaven Piercer: charges";
const COUNTER_ROWS = {
  // Winter event gears
  "Lost Light":        [{ dmg: n => 1.5 * n, outHeal: n => 1.5 * n, types: ["Holy"], max: 10, start: 10, count: "statuses held", note: "Holy" }],
  "Snowspark Scarf":   [{ dmg: -15, notTypes: ["Ice", "Fire"], note: "not Ice or Fire" }],
  "Elven Tidings":     [{ heal: n => 7.5 * n, max: 10, start: 10, count: "turns unhurt" }],
  "Snowflake Charm":   [{ dmg: n => 5 * n, max: 6, start: 6, count: "turns applying Cold" }],
  "Woven Mistletoe":   [{ heal: 25 }],
  "Icicle Spine":      [{ dmg: n => 1.5 * n, max: 25, start: 25, count: "Icicles used", applies: m => _ownMove(m) && _singleHit(m), note: "single-hit moves" }],
  // Tundra Outskirts gears
  "Freeze Ring":       [{ dmg: 10, note: "attack after meditating" }],
  "Frigid Stave":      [{ dmg: n => 10 * n, max: 5, start: 5, count: "Freezing on you" }],
  "Mark of the Pack":  [{ dmg: n => 2 * n, max: 5, count: "players wearing it" }],
  // Judge No.42 gears
  "Natural 21":        [{ crit: n => [15, 7.5, 5][n] ?? -5 * n, critMult: n => [1.15, 1.075, 1.05][n] ?? 1, min: 0, max: 20, start: 0, count: "away from 21" }],
  "Snake Eyes":        [{ dmg: 11, crit: 11 }],
  "Loaded Die":        [{ dmg: [-10, 0, 5, 10, 20, 30], max: 6, start: 6, count: "die face" }],
  "Arcane Slots":      [{ dmg: 25 }],
  // Phoenix gears
  "Scorched Wreath":   [{ dmg: 30, types: ["Fire"], note: "Fire" }],
  "Pyre Bellows":      [{ dmg: 30, note: "attack after meditating" }],
  "Cinder Maw":        [{ dmg: n => 1.5 * n, max: 20, start: 20, count: "Burning eaten", applies: m => _ownMove(m) && _moveCost(m) >= 3, note: "moves costing 3+" }],
  "Ashen Halo":        [{ crit: n => 2 * n, max: 10, start: 10, count: "Cinderflame on the target" }],
  "Phoenix's Witness": [{ dmg: n => n, max: 10, start: 10, count: "Verses" }],
  "Blazing Sycophant": [{ dmg: n => 10 * n, max: 3, start: 3, count: "turns burned" }],
  // Reworked Withered Grove gears
  "Ages Pages":        [{ crit: n => 4 * n, max: 8, start: 8, count: "Pages" }],
  "Blooming Eye":      [{ dmg: n => 10 + 0.05 * n, min: 0, max: 500, step: 50, start: 0, count: "Corrupt Power (in a form)", note: "Marked and Sundered target" }],
  "Crystalline Spike": [{ target: n => 2 * n, max: 5, start: 5, count: "Crystals on the target" }],
  "Lucky Horns":       [{ proc: 40 }],
  // Weapon sets
  "Emberwrought":      [{ dmg: [25, 35], max: 2, count: "1 = applies Burn, 2 = Ghostflame" }],
  "Ashreaped":         [{ proc: 33 }],
  "Cinderscorn":       [{ dmg: 20 }],
  "Wildcard":          [{ dmg: 10, note: "used at 5+ energy" }],
  "Deathbloom":        [{ dmg: n => 5 * n, max: 5, start: 5, count: "Seeds" }, _seedPowerRow("Deathbloom")],
  "Shadow Deathbloom": [{ dmg: n => 4 * n, max: 5, start: 5, count: "Seeds in you" }, _seedPowerRow("Shadow Deathbloom")],
  "Jolly":             [{ outHeal: 33 }],
  // Marks
  "Conisura":          [{ base: n => 4 * n, move: "Conisura", min: 0, max: 10, start: 0, count: "different statuses (Hexed = 2)" }],
  "Dominioneer":       [{ name: "Dominioneer: damage", dmg: n => 10 * n, max: 3, start: 3, count: "tier" },
                        { name: "Dominioneer: crit", crit: n => 10 * n, max: 3, start: 3, count: "tier" }],
  "Retrograde":        [{ base: n => 3 * n, move: "Retrograde", min: 3, max: 6, start: 3, count: "Temporal Anchors" }],
  // "25% reduced effectiveness for every 10 on the field, down to 25%", read as
  // the whole bonus losing 25% at 10, 20 and 30 Blades.
  "Blade Lineage":     [{ dmg: n => bladeLineagePct(n), outHeal: n => bladeLineagePct(n), max: 40, start: 5, count: "Blades on the field" }],
  // Classes
  // Its crit chance follows your HP and is always counted (deadeyeCritPct).
  "Deadeye":           [{ dmg: 10, applies: _ownMove, note: "with a bow" }],
  "Predation":         [{ skip: true }],
  "Heaven Piercer Proficiency": [{ name: HEAVEN_CHARGES, dmg: n => 10 * n, max: 3, start: 3, count: "charges, each adds a bounce", applies: _isMove("Heaven Piercer"), note: "Heaven Piercer" }],
  "Blinding Light":    [{ dmg: n => n, max: 10, start: 10, count: "Blinded on the target" }],
  "Sun Sigil":         [{ crit: 25, note: "the hit that detonates it" }],
  "Divination":        [{ dmg: n => n, min: 0, max: 50, step: 5, start: 30, count: "damage %: 50 minus the % HP your team lost" }],
  "Bear Witness":      [{ name: "Tremble", dmg: 10, crit: 20, note: "after a 10+ base damage hit" }],
  "Reverence":         [{ skip: true }],
  "Miracle":           [{ skip: true }],
  "Dark Caster":       [{ dmg: 10 }],
  "Dark Siphon":       [{ dmg: n => 5 * n, types: ["Dark"], max: 5, start: 5, count: "Umbral Spheres", note: "Dark" }],
  "Grave Spark":       [{ dmg: 15, applies: m => isSummonAttack(m), note: "next summon hit" }],
  "Dead Man's Gift":   [{ dmg: 8 }],
  "Death Dragon — 2 energy attack": [{ name: "Death Dragon: Burning", dmg: n => 3 * n, max: 15, start: 15, count: "Burning on the target", applies: _isMove("Death Dragon — 2 energy attack") }],
  "Death Dragon — finisher":        [{ name: "Death Dragon: turns out", dmg: n => 4 * n, max: 10, start: 10, count: "turns", applies: _isMove("Death Dragon — finisher") }],
  "Call Skeleton Proficiency":      [{ name: "Dark Skeleton", dmg: 30, applies: m => isSummonAttack(m), note: "summon" }],
  "Darklight Drain Proficiency":    [{ name: "Darklight Drain: enraged summons", dmg: [14, 28, 35], max: 3, count: "uses", applies: m => isSummonAttack(m), note: "summons" }],
  "Life Absorption":   [{ skip: true }],
  "Final Goodbye":     [{ skip: true }],
  "Raise Dead Proficiency": [{ skip: true }],
  // Races
  "Burning Fury":      [{ dmg: 15, note: "while you have Burning, Ghostflame or Inferno" }],
  "Carnivore":         [{ dmg: 10, applies: m => _ownMove(m) && _moveCost(m) >= 1, note: "moves costing 1+" }],
  "Overwinter":        [{ skip: true }],
  "Black Garden Blood":[{ name: "True Poison", target: 5 }],
  "Waxing Moon":       [{ skip: true }],
  "Gorge":             [{ dmg: n => 10 * n, max: 10, start: 5, count: "Bleed on the target", applies: _isMove("Gorge") }],
  "Moon Eater":        [{ name: "Moon Eater: Mooncharm", base: n => 3 * (n - 1), move: "Moon Eater", max: 15, start: 10, count: "Mooncharm eaten" },
                        { name: "Moon Eater: turns in Wolf Moon", dmg: n => 15 * n, max: 4, count: "turns", applies: _isMove("Moon Eater") }],
};

Object.entries(COUNTER_ROWS).forEach(([key, list]) => list.forEach(row => { row.name = row.name || key; }));

function bladeLineagePct(n) {
  return 2.5 * n * Math.max(0.25, 1 - 0.25 * Math.floor(n / 10));
}

function counterValue(row) {
  const n = counterState[row.name];
  return n === undefined ? (row.start ?? row.min ?? 1) : n;
}
// One field of a row at its counter's current value.
function counterField(row, field) {
  const v = row[field];
  if (v === undefined) return 0;
  const n = counterValue(row);
  if (typeof v === "function") return v(n);
  return Array.isArray(v) ? v[n - (row.min ?? 1)] : v;
}
// A field summed over the rows that are on. Read inside a try: updatePecents
// runs at load, before the list of rows leaves its dead zone.
function counterSum(field) {
  try {
    return dmgBonusPassives.reduce((s, p) => (p.row && dmgBonusActive[p.key]) ? s + counterField(p.row, field) : s, 0);
  } catch (e) { return 0; }
}
function counterCritMult() {
  try {
    return dmgBonusPassives.reduce((f, p) => (p.row && p.row.critMult && dmgBonusActive[p.key]) ? f * counterField(p.row, "critMult") : f, 1);
  } catch (e) { return 1; }
}
// Base damage the rows that are on add to move `m`.
function counterBaseBonus(m) {
  return dmgBonusPassives.reduce((s, p) => (p.row && p.row.move === m.name && dmgBonusActive[p.key]) ? s + counterField(p.row, "base") : s, 0);
}
// What the row adds to a hit's Multi sum; null when it does not reach this hit.
function counterRowPct(row, moveType, m) {
  if (moveType && row.types && !row.types.includes(moveType)) return null;
  if (moveType && row.notTypes && row.notTypes.includes(moveType)) return null;
  // moveType set = a hit is being priced; without a move to test, a row that
  // only reaches some moves is left out rather than guessed.
  if (moveType && row.applies && !(m && row.applies(m))) return null;
  return counterField(row, "dmg");
}
// The figure at the right of the row.
function counterRowLabel(row) {
  const parts = [];
  const pct = (v, tail) => { if (v) parts.push(`${fmtSignedPct(v)}%${tail}`); };
  pct(counterField(row, "dmg"), "");
  if (row.base) parts.push(`+${counterField(row, "base")} base`);
  pct(counterField(row, "crit"), " Crit");
  if (row.critMult && counterField(row, "critMult") !== 1) parts.push(`×${counterField(row, "critMult")} Crit dmg`);
  pct(counterField(row, "heal"), " healing");
  pct(counterField(row, "outHeal"), " outgoing heal");
  if (row.target) parts.push(`×${(1 + counterField(row, "target") / 100).toFixed(2)}`);
  if (row.proc) parts.push(`×${(1 + counterField(row, "proc") / 100).toFixed(2)}`);
  const note = row.target ? "on the target" : row.proc ? "separate hit" : row.note;
  return (parts.join(" · ") || "+0%") + (note ? ` <span style="color:#888;font-size:11px">[${note}]</span>` : "");
}
function changeCounterRow(btn, dir) {
  const p = dmgBonusPassives[+btn.dataset.counterRow];
  if (!p || !p.row) return;
  const row = p.row;
  counterState[row.name] = Math.min(row.max, Math.max(row.min ?? 1, counterValue(row) + dir * (row.step ?? 1)));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

// Marksman's Deadeye: up to 15% crit chance, falling evenly from full health to
// half. Reads the DMG calculator's HP slider (100% unless you move it).
function deadeyeCritPct() {
  try {
    return classPicker.value === "Marksman" ? 15 * Math.max(0, (playerHpPct - 50) / 50) : 0;
  } catch (e) { return 0; }
}

// Peacekeeper's masteries that change a move's hits: a fuller Seeker volley
// (cap 8), 3 base a Holy-Blitz arrow, and one more 6-damage bounce for each
// Heaven Piercer charge while its row is on. Every other move comes back as is.
function masteryMove(m) {
  if (superPicker.value !== "Peacekeeper (Or)") return m;
  let damage = m.damage;
  if (m.name === "Holy Seekers" && masteryState["lm1"]) damage = "1.5x8";
  if (m.name === "Holy-Blitz" && masteryState["lm2"]) damage = "3x5";
  if (m.name === "Heaven Piercer") {
    const row = dmgBonusPassives.find(p => p.row && p.row.name === HEAVEN_CHARGES && dmgBonusActive[p.key]);
    damage = "12" + "+6".repeat(2 + (row ? counterValue(row.row) : 0));
  }
  return damage === m.damage ? m : { ...m, damage };
}

// Flat stats that come and go in a fight: Crystalized Star's Luck a crit, and
// the Vastic Glaive's Speed proc (+25 to every stat but Speed). One helper, so
// the stat rows, crit chance and the calculator all count the same.
const CRYSTAL_STAR_LCK = 3;
const VASTIC_SPD_FLAT  = 25;
const VASTIC_LCK_CRIT = 30;   // crit chance per Luck proc
const VASTIC_LCK_MAX  = 3;    // Luck procs that stack
let vasticSpdProcActive = false;
function crystalStarLck()        { return crystalStarStacks * CRYSTAL_STAR_LCK; }
function vasticFlatStat(statKey) { return vasticSpdProcActive && statKey !== "spd" ? VASTIC_SPD_FLAT : 0; }
function combatFlatStat(statKey) { return (statKey === "lck" ? crystalStarLck() : 0) + vasticFlatStat(statKey); }

// Everything the rows that are on add to the stats panel, as one string: the
// panel is redrawn when a change of gear or class moves it.
function counterReadoutKey() {
  return [counterSum("crit"), counterCritMult(), counterSum("heal"), counterSum("outHeal")].join("|");
}

// Permuth (Venia tier 2): '' none; 'str'.. = 500 gold, +40% to a random stat;
// 'str:30'.. = 2,000 gold, +30% to the stat you pick; 'all' = 1,250 gold, +15%
// to every stat. A bare stat is what builds saved before the winter update hold.
// Declared up here because updatePecents() reads it during page load.
let permuthStat = '';
const PERMUTH_CODES = ['', 'str', 'arc', 'end', 'spd', 'lck', 'str:30', 'arc:30', 'end:30', 'spd:30', 'lck:30', 'all'];
function permuthPct(statKey) {
  if (!permuthStat || markPicker?.value !== 'Venia') return 0;
  if (permuthStat === 'all') return 15;
  const [stat, pct] = permuthStat.split(':');
  return stat === statKey ? +(pct || 40) : 0;
}
function permuthMult(statKey) { return 1 + permuthPct(statKey) / 100; }

// Ivory enchant: "Gaining energy increases all your stats by 3% for 3 turns."
// (4% until the 2026-11-24 patch.)
// No hard cap in game; realistically 12-16 stacks.
//
// Declared here rather than with the other damage-calculator state because the
// initial updatePecents() render runs before that point in the file. A `let` is
// in its temporal dead zone until its declaration executes, and reading one from
// that first render throws — which aborts module evaluation and takes the whole
// builder down with it.
let ivoryNrgStacks = 0;

// The multiplier, in ONE place. Three separate call sites used to decide for
// themselves whether Ivory applied, which is how the stats panel ended up
// showing a smaller number than the damage calculator was using for the same
// build. Reads the picker out of the DOM for the same dead-zone reason.
function ivoryStatMult() {
  if (!(ivoryNrgStacks > 0)) return 1;
  const picker = document.getElementById("enchant-picker");
  return (picker && picker.value === "Ivory") ? 1 + ivoryNrgStacks * IVORY_STAT_PCT / 100 : 1;
}
const IVORY_STAT_PCT = 3;

// Midas enchant: each proc gives +5% LCK for 2 turns, up to +20% (4 stacks).
// Declared up here for the same dead-zone reason as the Ivory stack count:
// the initial updatePecents() render reads it.
let midasLckStacks = 0;
function midasLckMult() {
  if (!(midasLckStacks > 0)) return 1;
  const picker = document.getElementById("enchant-picker");
  return (picker && picker.value === "Midas") ? 1 + Math.min(4, midasLckStacks) * 0.05 : 1;
}

// Lifesong enchant: each proc gives +20% incoming and outgoing healing for 3
// turns, up to 3 stacks (owner). Up here for the same dead-zone reason: the
// initial updatePecents() render reads it.
let lifesongStacks = 0;
function lifesongHealPct() {
  if (!(lifesongStacks > 0)) return 0;
  const picker = document.getElementById("enchant-picker");
  return (picker && picker.value === "Lifesong") ? 20 * Math.min(3, lifesongStacks) : 0;
}

// DOM references built once at startup and reused on every updatePecents() call
// to avoid repeated querySelectorAll hits during stat recalculation.
const _pctCache = (() => {
  const items = [...document.querySelectorAll(".percent-item")].map(el => ({
    el,
    stat: el.dataset.stat,
    valEl: el.querySelector(".percent-val"),
    statInput: document.querySelector(`.stat-row[data-stat="${el.dataset.stat}"] .stat-val`)
  }));
  const statRows = [...document.querySelectorAll(".stat-row[data-stat]")].map(rowEl => ({
    rowEl,
    stat: rowEl.dataset.stat,
    input: rowEl.querySelector(".stat-val"),
    totalEl: rowEl.querySelector(".stat-total"),
    investedEl: rowEl.querySelector(".stat-invested-n"),
    bonusEl: rowEl.querySelector(".stat-bonus-n")
  }));
  const spdInput = document.querySelector('.stat-row[data-stat="spd"] .stat-val');
  const lckInput = document.querySelector('.stat-row[data-stat="lck"] .stat-val');
  const artifactPicker = document.getElementById("artifact-picker");
  return { items, statRows, spdInput, lckInput, artifactPicker };
})();

// Main stat recalculation engine — called whenever any stat, equipment, or level changes.
// Aggregation order:
//   1. Armour flat stats + pct bonuses
//   2. Weapon pct bonuses
//   3. Covenant rank-gated pct bonuses
//   4. Gear flat stats + pct bonuses
//   5. Race base stats + level bonus (these are the pct-multiplied portion)
//   6. Mastery stat bonuses
//   7. Special-case bonuses (Stultus speed→crit, Frozen Diadem, Vastic proc, Paranoxian Crux HP split)
// Results are written directly to the .percent-val elements in the UI.
function updatePecents() {
  const armourEl = document.getElementById("armour-main");
  const armour = armourItems?.[armourEl?.value] || {};
  const armourPct = armour.pct || {};

  // Collect flat % bonuses from equipped weapons
  const equippedWeapons = [
    document.getElementById("weapon-main")?.value,
    document.getElementById("weapon-offhand")?.value,
  ];
  const weaponPct = {};
  equippedWeapons.forEach(w => {
    if (!w || !weaponBonuses[w]) return;
    Object.entries(weaponBonuses[w]).forEach(([k, v]) => {
      weaponPct[k] = (weaponPct[k] || 0) + v;
    });
  });

  const covName = document.getElementById("covenant-picker")?.value;
  const covRank = Math.min(20, Math.max(1, +document.getElementById("covenant-rank")?.value || 1));
  const covPct = {};
  if (covName && covenantBonuses[covName]) {
    covenantBonuses[covName].forEach(({ minRank, bonuses }) => {
      if (covRank >= minRank) {
        Object.entries(bonuses).forEach(([k, v]) => {
          covPct[k] = (covPct[k] || 0) + v;
        });
      }
    });
  }

  // Collect flat stat bonuses and pct bonuses from equipped gear
  const gearStatBonuses = {};
  const gearPct = {};
  // Base stats + tier points, from the shared breakdown the Details panel uses.
  gearStatContributions().forEach(c => {
    Object.entries(c.stats).forEach(([k, v]) => {
      if (v) gearStatBonuses[k] = (gearStatBonuses[k] || 0) + v;
    });
  });
  _gearSlotIds.forEach(id => {
    const name = document.getElementById(id)?.value;
    if (name && gearPctBonuses[name]) {
      Object.entries(gearPctBonuses[name]).forEach(([k, v]) => {
        gearPct[k] = (gearPct[k] || 0) + v;
      });
    }
  });

  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const lvlStatBonus = levelStatBonus(lvl);

  const masteryStats = getMasteryStatBonuses();
  // Equipped traits, totalled once for the whole pass. See TRAIT_APPLIES_TO for
  // which of them reach a readout and why the rest do not.
  const traitTot = equippedTraitTotals();
  const coagNailActive = hasGearEquipped("Coagulated Finger Nail") && dmgBonusActive["passive:Coagulated Finger Nail"];
  const coagNailBonus = coagNailActive ? coagNailStacks * 1.5 : 0;
  const lckRow = _pctCache.lckInput;
  // Crit Chance reads Luck (§9), so this has to be the SAME total the Luck
  // stat row shows — gear base stats, gear/artifact/weapon tier points and the
  // armour's flat Luck included. Leaving them out silently capped crit builds:
  // 45 tier points of Luck through Permuth is 31.5 crit chance at the current
  // ratio - a third of the way to the next crit tier, dropped on the floor.
  let totalLck = (lckRow ? +lckRow.value : 0) + (raceBase.lck ?? 0) + (masteryStats.lck ?? 0)
               + (gearStatBonuses.lck ?? 0) + (armour.lck ?? 0) + lvlStatBonus + combatFlatStat("lck");
  if (coagNailActive) totalLck += coagNailBonus;
  // Looter (Rogue (N) rm1): +15.75% Luck a kill stack, gated as getTotalStat
  // gates it. Read inside a try: its state is declared far below this load-time
  // pass. Same order as getTotalStat: coag, Looter, Permuth, Ivory, Midas.
  let _looterLckMult = 1;
  try {
    if (dmgBonusActive["passive:Looter"] && masteryState["rm1"]
        && getActiveMasteryData()?.nodes?.rm1?.name === "Looter") _looterLckMult = 1 + looterStacks * 0.1575;
  } catch (e) { _looterLckMult = 1; }
  if (_looterLckMult > 1) totalLck = Math.round(totalLck * _looterLckMult);
  // (Overload no longer touches Luck: since 2026-10-18 it is +5% Strength.)
  if (permuthPct('lck')) totalLck = Math.round(totalLck * permuthMult('lck'));
  // Ivory (every stat +4% a stack), after Permuth as in getTotalStat.
  { const _ivoryLckMult = ivoryStatMult(); if (_ivoryLckMult > 1) totalLck = Math.round(totalLck * _ivoryLckMult); }
  // Midas LCK stacks (+5% each, up to 4) reach crit chance through this total.
  { const _midasMult = midasLckMult(); if (_midasMult > 1) totalLck = Math.round(totalLck * _midasMult); }

  // Armour stat pct keys that boost the actual stat (not a direct % output bonus)
  const STAT_PCT_KEYS = new Set(["str", "arc", "spd"]);
  // Innate stat % bonuses applied to (invested + race base + level bonus) portion only
  const INNATE_STAT_PCT = { str: 15, arc: 15 };

  const isStultus = racePicker.value === "Stultus (20%)";
  let stultusBonus = 0;
  if (isStultus) {
    // Use getTotalStat so active SPD buffs (Focus Step, Rallying, etc.) are included
    stultusBonus = getTotalStat("spd") / 10;
  }

  // Stat totals as this pass derives them, so later items (END -> healing, and
  // the identity stats) can reuse them. Relies on DOM order: str/arc/end/spd
  // are all rendered before the items that read them.
  const _statVals = {};

  _pctCache.items.forEach(({ el, stat, valEl, statInput }) => {
    const allocated = statInput ? +statInput.value : 0;
    const otherFlat = (armour[stat] ?? 0) + (masteryStats[stat] ?? 0) + (gearStatBonuses[stat] ?? 0);
    const levelBonus = statInput ? lvlStatBonus : 0;
    const isCritStat = stat === "crit-chance" || stat === "crit-dmg";
    // The reworked identity stats read off another stat's total rather than
    // having a stat row of their own. They reuse the value this same loop
    // already derived — calling getTotalStat() here would touch dmgBonusActive,
    // which is declared far below and still in its temporal dead zone when
    // updatePecents() runs at load.
    const IDENTITY_SOURCE = { "block-dr": "str", "nrg-chance": "arc", "initiative": "spd" };
    if (IDENTITY_SOURCE[stat]) {
      // Traits add on top of the identity formula rather than inside it, so the
      // "10% of another stat" rule stays a single readable line.
      const tb = _traitBonusFor(traitTot, stat);
      const idv = parseFloat(calcPercentage(stat, _statVals[IDENTITY_SOURCE[stat]] ?? 0));
      valEl.textContent = (idv + tb.total).toFixed(1);
      _setTraitTitle(el, tb);
      // Block DR is points, not a percentage: say what it stops on its own.
      if (stat === "block-dr") {
        const _bdr = idv + tb.total;
        const _stops = (1 - drDamageTakenMult(_bdr)) * 100;
        el.title += (el.title ? "\n" : "") +
          `${_bdr.toFixed(1)} DR on its own takes ${_stops.toFixed(1)}% less damage (damage × 100 / (100 + DR)); DR from other sources adds to it first.`;
      }
      return;
    }
    // Combined pct for this stat: innate + armour. Applied only to (invested + race base + level bonus).
    const totalStatPct = (INNATE_STAT_PCT[stat] ?? 0) + (STAT_PCT_KEYS.has(stat) ? (armourPct[stat] ?? 0) : 0);
    const isStatMult = !isCritStat && totalStatPct > 0;
    let val;
    if (isCritStat) {
      val = totalLck;
    } else if (isStatMult) {
      const pctBase = allocated + (raceBase[stat] ?? 0) + levelBonus;
      val = pctBase * (1 + totalStatPct / 100) + otherFlat;
    } else {
      val = allocated + (raceBase[stat] ?? 0) + otherFlat + levelBonus;
    }
    if (statInput) {
      if (coagNailActive) val += coagNailBonus;
      val = (val + vasticFlatStat(stat)) * permuthMult(stat);
    }
    _statVals[stat] = val;
    const base = calcPercentage(stat, val);
    const armourStatPct = isStatMult ? 0 : (armourPct[stat] ?? 0); // pct already in val for stat-mult stats
    const _masteryHealPct = (stat === "inc-heal" && document.getElementById("super-picker")?.value === "Saint (Or)" && masteryState["cm1"]) ? 40 : 0;
    // Endurance now grants END/4 to both healing stats (§9), on top of the
    // existing percentage sources. `end` is computed earlier in this same pass
    // (DOM order), so its value is already cached by the time we get here.
    const _endHealPct = (stat === "out-heal" || stat === "inc-heal")
      ? (_statVals.end ?? 0) / END_HEAL_DIVISOR : 0;
    // The Luck 25 milestone reads "Crit Damage increased by 10%": +0.1 on the
    // crit multiplier, on the same Luck total crit chance uses. It was shown in
    // the milestone panel and never added here (reported from play). The build
    // AI's model.js critMultiplier mirrors this line.
    const _lckMsCritDmg = (stat === "crit-dmg" && totalLck >= STAT_MILESTONE_TIERS[0]) ? 0.1 : 0;
    // Lifesong stacks (DMG calc tracker): +20% to both healing stats a stack.
    const _lifesongHealPct = (stat === "out-heal" || stat === "inc-heal") ? lifesongHealPct() : 0;
    const pctBonus = armourStatPct + (soulTreeBonuses[stat] ?? 0) + (weaponPct[stat] ?? 0) + (covPct[stat] ?? 0) + (gearPct[stat] ?? 0) + _masteryHealPct + _endHealPct + _lckMsCritDmg + _lifesongHealPct
      // Winter update effects that are on (COUNTER_ROWS), and Marksman's Deadeye.
      + (stat === "crit-chance" ? counterSum("crit") + deadeyeCritPct() : 0)
      + (stat === "inc-heal" || stat === "out-heal" ? counterSum("heal") : 0)
      + (stat === "out-heal" ? counterSum("outHeal") : 0);
    let display;
    if (base === "—") {
      display = "—";
    } else if (stat === "end") {
      const hpBase = parseFloat(base);
      const flatHP = (soulTreeBonuses.endFlat ?? 0) + (armour.endFlat ?? 0) + (gearStatBonuses.endFlat ?? 0);
      // Vital is "increases your maximum health", so it joins the other health
      // percentages rather than the Endurance stat itself.
      const _vitalTb = _traitBonusFor(traitTot, "end");
      const hpPct = (armourPct.end ?? 0) + (gearPct.end ?? 0) + _vitalTb.total;
      _setTraitTitle(el, _vitalTb);
      display = (hpBase * (1 + hpPct / 100) + flatHP).toFixed(1);
      if (_pctCache.artifactPicker?.value === "Paranoxian Crux") {
        const fullHP = parseFloat(display);
        const currentHP = (fullHP * 0.25).toFixed(1);
        const shieldHP = (fullHP - fullHP * 0.25).toFixed(1);
        display = `${currentHP} (${shieldHP} Shield)`;
      }
    } else if (stat === "energy") {
      display = pctBonus > 0 ? pctBonus.toFixed(1) : "—";
    } else {
      display = stat === "crit-dmg"
        ? ((parseFloat(base) + pctBonus) * counterCritMult()).toFixed(2)
        : (parseFloat(base) + pctBonus).toFixed(1);
    }
    if (stat === "crit-chance" && isStultus) {
      display = (parseFloat(display) + Math.min(100, stultusBonus)).toFixed(1);
    }
    if (stat === "crit-chance" && hasGearEquipped("Frozen Diadem")) {
      if (frozenDiademColdActive) display = (parseFloat(display) + 5).toFixed(1);
      if (frozenDiademIceActive)  display = (parseFloat(display) + 10).toFixed(1);
    }
    if (stat === "crit-chance" && vasticLckProcActive) {
      // Each Luck proc adds 30 for 4 turns, up to 3 at once (winter update).
      display = (parseFloat(display) + VASTIC_LCK_CRIT * Math.min(VASTIC_LCK_MAX, Math.max(1, vasticLckProcs || 1))).toFixed(1);
    }
    if (stat === "crit-chance" && _pctCache.artifactPicker?.value === "Stellian Core" && dmgBonusActive["passive:Stellian Core"] && playerHpPct >= 95) {
      display = (parseFloat(display) + 15).toFixed(1);
    }
    if (stat === "crit-chance" && tearBloodCrystalActive) {
      display = (parseFloat(display) + 5).toFixed(1);
    }
    // Rallying Shout (team buff): "+20% Crit Chance" for 3T. Poised Slayer: +5%
    // crit chance a stack. Read inside a try: this pass also runs during page
    // load, before those states leave their dead zone.
    if (stat === "crit-chance") {
      let _buffCrit = 0;
      try {
        if (teamBuffsActive.rallying) _buffCrit += 20;
        if (dmgBonusPassives.some(p => p.name === "Poised Slayer" && dmgBonusActive[p.key])) _buffCrit += 5 * poisedSlayerStacks;
      } catch (e) { _buffCrit = 0; }
      if (_buffCrit) display = (parseFloat(display) + _buffCrit).toFixed(1);
    }
    if (stat === "crit-chance") {
      const tb = _traitBonusFor(traitTot, "crit-chance");
      if (tb.total) display = (parseFloat(display) + tb.total).toFixed(1);
      _setTraitTitle(el, tb);
    }
    // Shadow Form: the attack out of Invisible "has ~20% more critical chance"
    // as well as its damage buff - reported from play: the toggle applied the
    // damage and dropped the crit. The class is checked first, and the toggle
    // list read inside a try, because this pass also runs during page load,
    // before dmgBonusPassives exists.
    if (stat === "crit-chance" && document.getElementById("super-picker")?.value === "Assassin (Ch)") {
      let _shadowFormOn = false;
      try { _shadowFormOn = dmgBonusPassives.some(p => p.name === "Shadow Form" && dmgBonusActive[p.key]); }
      catch (e) { _shadowFormOn = false; }
      if (_shadowFormOn) display = (parseFloat(display) + 20).toFixed(1);
    }
    if (stat === "crit-chance" && racePicker.value === "Vydeer (1%)" && dmgBonusActive["passive:Crit Buildup"] && vydeerCritStacks > 0) {
      display = (parseFloat(display) + vydeerCritStacks * 1.5).toFixed(1);
    }
    // Halloween gears: Witch Broom gives the attack after 3 turns of Speed
    // boosts +33 Crit Chance; Haunted Cloth gives half the Blinded stacks on
    // enemies (cap 25) while you are Blinded. Both are combat states, so they
    // count only while their DMG calc row is on.
    if (stat === "crit-chance") {
      let _hwCrit = 0;
      try {
        if (hasGearEquipped("Witch Broom") && dmgBonusActive["passive:Witch Broom"]) _hwCrit += 33;
        if (hasGearEquipped("Haunted Cloth") && dmgBonusActive["passive:Haunted Cloth"]) _hwCrit += Math.min(25, hauntedClothBlind / 2);
      } catch (e) { _hwCrit = 0; }
      if (_hwCrit) display = (parseFloat(display) + _hwCrit).toFixed(1);
    }
    const suffix = stat === "end" ? "" : stat === "crit-dmg" ? "x" : stat === "energy" && display === "—" ? "" : "%";
    valEl.textContent = display + suffix;
  });

  // Update stat total display (merged, uses same cached stat rows)
  _pctCache.statRows.forEach(({ stat, input, totalEl, investedEl, bonusEl }) => {
    const allocated = input ? +input.value : 0;
    const crystalBonus = combatFlatStat(stat);
    const otherFlat = (armour[stat] ?? 0) + (masteryStats[stat] ?? 0) + (gearStatBonuses[stat] ?? 0) + crystalBonus;
    const totalStatPct = (INNATE_STAT_PCT[stat] ?? 0) + (STAT_PCT_KEYS.has(stat) ? (armourPct[stat] ?? 0) : 0);
    // pct only boosts: invested + race base + level bonus
    const pctBase = allocated + (raceBase[stat] ?? 0) + lvlStatBonus;
    let displayTotal = Math.round(pctBase * (1 + totalStatPct / 100)) + otherFlat;
    if (hasGearEquipped("Coagulated Finger Nail") && dmgBonusActive["passive:Coagulated Finger Nail"]) {
      displayTotal += coagNailStacks * 1.5;
    }
    if (permuthPct(stat)) displayTotal = Math.round(displayTotal * permuthMult(stat));
    // Ivory: "Gaining energy increases all your stats by 3% for 3 turns."
    // getTotalStat() applies this after Permuth, so it has to be applied in the
    // same place and the same way here — otherwise the stat shown to the player
    // is smaller than the one the damage calculator is using.
    const _ivoryMult = ivoryStatMult();
    if (_ivoryMult > 1) displayTotal = Math.round(displayTotal * _ivoryMult);
    // Midas LCK stacks, after Ivory, same order as getTotalStat().
    if (stat === "lck") { const _midasMult = midasLckMult(); if (_midasMult > 1) displayTotal = Math.round(displayTotal * _midasMult); }
    displayTotal = Math.round(displayTotal);
    if (totalEl) totalEl.textContent = displayTotal || "";
    if (investedEl) investedEl.textContent = allocated;
    if (bonusEl) {
      const bonus = displayTotal - allocated;
      bonusEl.textContent = bonus > 0 ? `(+${bonus})` : bonus < 0 ? `(${bonus})` : "";
    }
    // Refresh any open detail panel for this stat
    const panel = document.querySelector(`.stat-detail-panel[data-stat="${stat}"]`);
    if (panel && panel.style.display !== 'none') panel.innerHTML = _buildStatDetail(stat);
  });
  autoSave();
}

// Build breakdown HTML for the stat detail panel
function _buildStatDetail(statKey) {
  const row = document.querySelector(`.stat-row[data-stat="${statKey}"] .stat-val`);
  const allocated = row ? +row.value : 0;
  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const lvlBonus = levelStatBonus(lvl);
  const masteryStats = getMasteryStatBonuses();
  const armourEl = document.getElementById("armour-main");
  const armourData = armourItems?.[armourEl?.value] || {};
  const armourPct = armourData.pct || {};
  // Same source updatePecents() uses, so the breakdown always sums to the total.
  const gearParts = gearStatContributions();
  const gearStatBonuses = {};
  gearParts.forEach(c => Object.entries(c.stats).forEach(([k, v]) => {
    if (v) gearStatBonuses[k] = (gearStatBonuses[k] || 0) + v;
  }));
  const crystalBonus = combatFlatStat(statKey);
  const STAT_PCT_SET = new Set(["str", "arc", "spd"]);
  const INNATE = { str: 15, arc: 15 };
  const innatePct   = INNATE[statKey] ?? 0;
  const armourSPct  = STAT_PCT_SET.has(statKey) ? (armourPct[statKey] ?? 0) : 0;
  const totalPct    = innatePct + armourSPct;
  const pctBase     = allocated + (raceBase[statKey] ?? 0) + lvlBonus;
  const pctEffect   = totalPct > 0 ? Math.round(pctBase * (1 + totalPct / 100)) - pctBase : 0;

  const sources = [];
  const race = raceBase[statKey] ?? 0;
  if (race)        sources.push({ label: "Race",         val: race });
  if (lvlBonus)    sources.push({ label: "Level",        val: lvlBonus });
  if (pctEffect)   sources.push({ label: `Stat % (${totalPct}%)`, val: pctEffect });
  const mastery = masteryStats[statKey] ?? 0;
  if (mastery)     sources.push({ label: "Mastery",      val: mastery });
  const armFlat = armourData[statKey] ?? 0;
  if (armFlat)     sources.push({ label: "Armour",       val: armFlat });
  // One row per contributing gear rather than a single lumped "Gear" line, so
  // it's clear which item a bonus came from. Base stats and tier points are
  // split when a gear grants both, since they come from different places.
  gearParts.forEach(c => {
    const base = c.baseFor(statKey);
    const tier = c.tierFor(statKey);
    if (base) sources.push({ label: c.name, val: base, sub: true });
    // A fixed gear has no tier to cite, so its chosen value is labelled plainly.
    if (tier) sources.push({ label: c.fixed ? c.name : c.name + " · T" + c.tier, val: tier, sub: true });
  });
  if (statKey === "lck" && crystalStarLck()) sources.push({ label: "Crystal Stars", val: crystalStarLck() });
  if (vasticFlatStat(statKey)) sources.push({ label: "Vastic Glaive SPD proc", val: vasticFlatStat(statKey) });
  const coagNailBonus = (hasGearEquipped("Coagulated Finger Nail") && dmgBonusActive["passive:Coagulated Finger Nail"])
    ? Math.round(coagNailStacks * 1.5 * 10) / 10 : 0;
  if (coagNailBonus) sources.push({ label: `Coag. Nail ×${coagNailStacks}`, val: coagNailBonus });

  let displayTotal = Math.round(
    Math.round(pctBase * (1 + totalPct / 100)) +
    (armourData[statKey] ?? 0) + (masteryStats[statKey] ?? 0) +
    (gearStatBonuses[statKey] ?? 0) + crystalBonus + coagNailBonus
  );
  if (permuthPct(statKey)) {
    const permuthTotal = Math.round(displayTotal * permuthMult(statKey));
    sources.push({ label: `Permuth (+${permuthPct(statKey)}%)`, val: permuthTotal - displayTotal });
    displayTotal = permuthTotal;
  }
  // Ivory enchant, in the same position in the order as getTotalStat() applies
  // it — after Permuth, so it multiplies the Permuth'd total. Given its own row
  // rather than folded into the total: it is a stack count you can slide, and
  // the point of this panel is to say where every point came from.
  const ivoryMult = ivoryStatMult();
  if (ivoryMult > 1) {
    const ivoryTotal = Math.round(displayTotal * ivoryMult);
    // Only list it when it is actually worth a point. On a stat sitting at 2,
    // +20% rounds to nothing, and every other source here follows the same rule
    // rather than printing a "+0" row.
    if (ivoryTotal !== displayTotal) {
      sources.push({ label: `Ivory NRG ×${ivoryNrgStacks} (+${ivoryNrgStacks * IVORY_STAT_PCT}%)`,
                     val: ivoryTotal - displayTotal });
    }
    displayTotal = ivoryTotal;
  }
  // Midas enchant LCK stacks, after Ivory as in getTotalStat(). Same rules as
  // the Ivory row: its own line, and only when it is worth a point.
  const midasMult = statKey === "lck" ? midasLckMult() : 1;
  if (midasMult > 1) {
    const midasTotal = Math.round(displayTotal * midasMult);
    if (midasTotal !== displayTotal) {
      sources.push({ label: `Midas ×${midasLckStacks} (+${Math.min(4, midasLckStacks) * 5}% LCK)`,
                     val: midasTotal - displayTotal });
    }
    displayTotal = midasTotal;
  }

  // Labels are interpolated into innerHTML below. Item names are our own data
  // rather than user input, but escaping costs nothing and keeps it that way if
  // a name ever becomes dynamic.
  const esc = s => String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const rows = sources.length
    ? sources.map(s => `<div class="stat-detail-row${s.sub ? ' stat-detail-sub' : ''}"><span class="stat-detail-label">${esc(s.label)}</span><span class="stat-detail-val">${s.val < 0 ? '−' + (-s.val) : '+' + s.val}</span></div>`).join('')
    : '<div class="stat-detail-empty">No active bonuses</div>';

  const totalRow = `<div class="stat-detail-row stat-detail-total"><span class="stat-detail-label">Total</span><span class="stat-detail-val stat-detail-total-val">${displayTotal}</span></div>`;

  // Milestones (§9). Shown against the same total the panel just derived, so
  // "24 more" is always measured from the number directly above it.
  const tiers = statMilestones[statKey];
  let milestones = "";
  if (tiers) {
    milestones = '<div class="stat-detail-ms">' +
      STAT_MILESTONE_TIERS.map((need, i) => {
        const hit  = displayTotal >= need;
        const away = need - displayTotal;
        return `<div class="stat-detail-row stat-ms-row${hit ? ' stat-ms-hit' : ''}">` +
               `<span class="stat-detail-label"><span class="stat-ms-n">${need}</span>${esc(tiers[i])}</span>` +
               `<span class="stat-detail-val">${hit ? '✓' : away + ' more'}</span></div>`;
      }).join('') + '</div>' +
      // In-fight buffs count toward milestones, but the switch-on ones
      // (Overload, Fire Sutra, Looter, the Speed buffs) are not in this total.
      '<div class="stat-ms-note">In-fight stat buffs count toward milestones. ' +
      'The DMG calculator uses your buffed total, so a buff you switch on there ' +
      'can reach a milestone this total does not show.</div>';
  }
  return rows + totalRow + milestones;
}

// Details button click handler (event delegation on stat-list)
document.querySelector('.stat-list').addEventListener('click', e => {
  const btn = e.target.closest('.stat-details-btn');
  if (!btn) return;
  const stat = btn.closest('.stat-row')?.dataset.stat;
  if (!stat) return;
  const panel = document.querySelector(`.stat-detail-panel[data-stat="${stat}"]`);
  if (!panel) return;
  const open = panel.style.display !== 'none';
  panel.style.display = open ? 'none' : '';
  btn.textContent = open ? 'Details \u25be' : 'Details \u25b4';
  if (!open) panel.innerHTML = _buildStatDetail(stat);
});

// Run the initial stat render on page load so all percentage displays are populated.
updatePecents();

// § MARKS
// Mark items available in the picker. No stat data needed — marks are informational only.
// To add a mark: "Mark Name": {}
const markItems = {
  "Venia": {},
  "Astra": {},
  "Petent": {},
  "Tempurus": {},
  "Ferrea": {}
};

// Move and passive definitions for each mark, shown in the Info tab.
// To add mark abilities: "Mark Name": { innatePassives: [...], learns: [...] }
// Winter update (2026-12-23): Venia, Astra and Petent reworked into three tiers,
// Tempurus and Ferrea added.
const markMoves = {
  "Venia": {
    innatePassives: [],
    learns: [
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Muto",
        quote: "",
        effect: "Opens a shop of rare items. Selling gives Primal Essence, and buying costs it.\n\n• It now sells pseudo artifacts, boss artifacts and boss weapons. Event weapons are not included.\n• Every item starts locked. Selling one copy in the Muto shop unlocks it for good on that slot.\n• Bought items come with an unidentified tier.\n• Selling pays a share of the buy price depending on the tier. For an item that rolls T2-T5: T2 10%, T3 15%, T4 20%, T5 25%. T6 pays 50% and an unidentified one 20%."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Active",
        name: "Permuth",
        quote: "",
        moveType: "Magic",
        category: "Buff",
        duration: 3,
        effect: "Bonus Action: it does not end your turn. Opens a menu, each choice lasting 3 turns:\n\n• 500 gold: a 40% buff to a random stat, leaning towards the ones you invested in. 5 turn cooldown.\n• 2,000 gold: a 30% buff to a stat of your choice. 8 turn cooldown.\n• 1,250 gold: a 15% buff to all of your stats. 10 turn cooldown.\n\nGold in the Venian Coffer is used first.",
        image: "https://trello.com/1/cards/67c2f3cde91e26bd11540f15/attachments/697898d91022e8aec0bfecbc/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127154927.png"
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Passive",
        name: "Venian",
        quote: "",
        effect: "You receive more gold at the end of a fight than you used to. The new amount is not published.\n\nVenian Coffer: stores up to 50,000 gold for Permuth to use before your own. It survives death and wipes, but cannot be taken back out."
      }
    ]
  },
  "Astra": {
    innatePassives: [],
    learns: [
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Starborn",
        quote: "",
        effect: "Critting or applying debuffs gives you stars, up to 8. Your other Astra moves use them up. Your stars are shown next to your Corrupt Energy."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Active",
        name: "Edo",
        quote: "",
        moveType: "Magic",
        category: "Buff",
        duration: 3,
        effect: "Opens a menu of buffs for you and all your allies, paid for with stars. Only one can be active at a time.\n\n• 2 stars: 10% Speed for 3 turns. 3 turn cooldown.\n• 3 stars: 15% DR for 3 turns. 6 turn cooldown.\n• 5 stars: +10% enchant proc chance for 3 turns. 6 turn cooldown.\n• 6 stars: cleanses basic debuffs. 6 turn cooldown.\n• 8 stars: heals the whole team for 20%. 8 turn cooldown.",
        image: "https://trello.com/1/cards/67c2f3cfa9460f3f089beb7a/attachments/69789bb19879fb04c0f15530/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127160327.png"
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Active",
        name: "Utor",
        quote: "",
        cooldown: 6,
        moveType: "Magic",
        category: "Buff",
        // % of max HP for the heal-only choice, by how many stars you hold:
        // 1-4 stars, 4-7 stars, 8 stars. No base heal, no stat scaling. Healing
        // and energy together gives half of it.
        healingPctHpByTier: { 1: 10, 2: 20, 3: 30 },
        effect: "Opens a menu of effects for yourself. Any choice uses up all your stars, and is stronger the more you hold: tier 1 at 1-4 stars, tier 2 at 4-7, tier 3 at 8.\n\n• Heal: 10 / 20 / 30% of max HP.\n• Energy: 2 / 3 / 4.\n• Both: 5% and 1 energy / 10% and 1 energy / 15% and 2 energy.",
        image: "https://trello.com/1/cards/67c2f3cfa9460f3f089beb7a/attachments/69789bb279be04ca19c84ad2/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127160357.png"
      }
    ]
  },
  "Petent": {
    innatePassives: [],
    learns: [
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Rima",
        quote: "",
        effect: "Gives you the item \"Rima\", which teleports you to various locations.\n\nIt also gives a passive depending on where you are:\n\n• The Crossing / Icerift Approach: Mulligan against a killing attack.\n• Waving Sands / Handaconda: 5% chance to dodge attacks.\n• Mount Thul / Yar'thul: 10% DR against Fire moves and immunity to lava.\n• Deeproot / Metrom's Vessel: 15% more drops.\n• Cessgrounds / Thorian: Cursed affects you 10% less, and Cess anomalies hurt you 20% less.\n• Deeproot Depths: falling into the void returns you to the beginning, and void damage is lower.\n• Withered Grove: 20% more corruption gain.\n• Tundra Outskirts: Cold builds up half as fast."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Active",
        name: "Conisura",
        quote: "Open a rift on an enemy that swallows half of every negative status effect on them, then explodes.",
        cost: 3,
        cooldown: 10,
        moveType: "Magic",
        category: "Attack",
        damage: 5,
        scaling: "STR/75 + ARC/75",
        effect: "Swallows half of every negative status on the target, then explodes for 4 more base damage per different status, up to 10 of them. Hexed counts for double.",
        image: "https://trello.com/1/cards/67c2f3caf633ab0ca6ab3ffd/attachments/6978984d4c3facdd6ccd7db6/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127154847.png"
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Passive",
        name: "Dominioneer",
        quote: "",
        effect: "After Conisura, spend the debuffs it swallowed on a buff of your choice. 10 debuffs give tier 1, 24 give tier 2 and 50 give tier 3:\n\n• 10 / 20 / 30% damage\n• 10 / 20 / 30% DR\n• 10 / 20 / 30% Speed\n• 10 / 20 / 30% crit chance\n• 1 / 2 / 3 energy\n\nAlso unlocks every Rima location at once, and keeps them through a wipe."
      }
    ]
  },
  "Tempurus": {
    innatePassives: [],
    learns: [
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Paradoxical Plication",
        quote: "",
        effect: "World Chronos. Dodging, a perfect QTE, taking damage, dealing damage or doing an action records its time into a Temporal Anchor, up to 6. Each one lasts 12 turns and cannot be replaced early.\n\nTempurus's later abilities use Anchors. 3 can also be sealed for good to save you from dying in combat, or used to execute an enemy: up to 7.5% health on a boss, 35% on others."
      },
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Space Time Space",
        quote: "",
        effect: "Utility. Slams a World Time key into the ground and sends you and anyone within 100 studs into the World Time Space for as long as you hold the key. It heals you to full, starts your next combat at max energy and prevents encounters. You can meditate inside."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Active",
        name: "Retrograde",
        quote: "",
        cooldown: 16,
        moveType: "Magic",
        category: "Attack",
        damage: 6,
        scaling: "ARC/80 + SPD/80",
        effect: "Needs at least 3 Temporal Anchors. Creates the World Time Space in combat and stops the fight for 2 turns with 3-4 Anchors, or 3 turns with 5-6. The 16 turn cooldown is shared.\n\nMeanwhile you choose one: cleanse negative statuses, put your HP back to what it was at the start of combat, fill your energy, or damage all enemies for 6 base damage, +3 per Anchor.\n\nThe damage element is not published; it is counted as Magic."
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Passive",
        name: "Speaker of Eras",
        quote: "",
        effect: "For the first 10 turns of combat your hits deal between -5% and +15% true damage on top. For the next 10 turns you get 2x rewards, whatever the reward is. After 30 turns you regenerate 1 more energy naturally and your energy cap moves between -1 and +2.\n\nThis repeats, and runs 5 times faster inside the World Time Space."
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Active",
        name: "Soul Time and Shatter",
        quote: "",
        moveType: "Magic",
        category: "Buff",
        duration: 3,
        effect: "Only usable with 6 Anchors. Lowers your cooldowns by 2 for 3 turns, then raises them by 2 for 3 turns.\n\nIf you choose not to use a skill during this time, you create a body double with half of your Anchors, half of your skills at random, and all of your stats, gears and health. It takes half of your max energy, and what it has left is given back to you, good or bad.\n\nSpeaker of Eras stops working until this is off cooldown."
      }
    ]
  },
  "Ferrea": {
    innatePassives: [],
    learns: [
      {
        slot: "Tier 1",
        level: 1,
        type: "Passive",
        name: "Blade Lineage",
        quote: "",
        effect: "Gain 2.5% damage and outgoing healing per Blade on the field. Dual wielding counts as two. At Tier 3 your allies share it.\n\nIt is 25% less effective for every 10 Blades on the field, down to 25%."
      },
      {
        slot: "Tier 1",
        level: 1,
        type: "Active",
        name: "Soulformed Steel",
        quote: "",
        cost: 0,
        cooldown: 15,
        moveType: "Physical",
        category: "Buff",
        duration: 3,
        effect: "Pick a Blade from your inventory. For 3 turns your weapon uses that Blade's effects, stats and shards instead."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Active",
        name: "Unison Raid",
        quote: "",
        cost: 2,
        cooldown: 12,
        moveType: "Physical",
        category: "Attack",
        effect: "Bonus Action. You and allies wielding Blades use Strike on the target for up to 5 hits, giving you the extra one if it is uneven. Each hit counts as that player's own Strike. Calls 3 Broken Blades to the field, plus 1 per enemy.\n\nAs a Swordmancer you get 1 energy back and Aria joins in, for up to 5 AoE strikes together."
      },
      {
        slot: "Tier 2",
        level: 1,
        type: "Passive",
        name: "Master of Shards",
        quote: "",
        effect: "Utility. Add and remove weapon shards anywhere, for free. At Tier 3 you can merge weaker shards into stronger ones."
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Active",
        name: "Eonic Perspicacity",
        quote: "",
        cost: 2,
        cooldown: 10,
        moveType: "Physical",
        category: "Buff",
        effect: "Gives a target bonuses based on your highest stat.\n\n• On you: 10% of your highest stat is added to your 3 lowest. As a Swordmancer, another 5% of it is added to all 5 stats.\n• On an ally: they gain 10% of their highest stat, plus 5% of the median of your stats. As a Swordmancer, this also heals them for the total stats you give.\n\nThe target also gets your Blade Lineage bonus. On you, that bonus is raised by 50% instead. As a Swordmancer it calls 5 Broken Blades to the field."
      },
      {
        slot: "Tier 3",
        level: 1,
        type: "Passive",
        name: "Expert Learning",
        quote: "",
        effect: "Lets you teleport to your Super Class trainer at any time."
      }
    ]
  }
};

const markPickers = document.querySelectorAll(".mark-picker");

const markPicker = document.getElementById("mark-1");

// Same searchable dropdown as enchants/artifacts. buildSimpleDropdown is a
// hoisted declaration, so calling it here (before its definition) is fine.
// onSelect dispatches 'change' so the listener below runs exactly as it did
// when this was a native select.
markPickers.forEach(picker => {
  buildSimpleDropdown(picker, Object.keys(markItems), () => {
    picker.dispatchEvent(new Event('change'));
  });
});

markPicker.addEventListener("change", () => {
  if (markPicker.value !== 'Venia') permuthStat = '';
  renderMoves();
});

// § ENCHANTS
// Weapon enchant data shown in the picker description panel.
// level: minimum player level required (null = no requirement).
// To add an enchant: "Enchant Name": { level: N | null, effect: "..." }
const enchantItems = {
  "Cursed": {
    level: 35,
    effect: "Attacks have a 16.6% chance to apply 3 stacks of one of: Cursed, Poisoned, Blinded, Sundered, Weakened, Vulnerable, or Burning.\n\nGrants immunity to Cess Anomalies in Cessgrounds and removes Cess Horror from encounters in Deeproot Canopy.\n\nIncreases damage by 30% against Cursed enemies or 20% against Sundered enemies. Does not stack — only the highest buff applies."
  },
  "Blessed": {
    level: null,
    effect: "Attacks build up light within enemies. After 3 stacks it explodes, dealing 2% of max HP and applying 2 Sundered. Cannot trigger twice in one turn."
  },
  "Inferno": {
    level: 25,
    effect: "Attacks have a 25% chance to apply 3 Burning, even if the enemy dodges.\n\nAll attacks deal 20% more damage when Burn is applied, including the attack that inflicts Burning."
  },
  "Midas": {
    level: null,
    effect: "Increased drop rates (untested).\n\nGain gold on enemy death.\n\nAttacks have a 16.6% chance to deal 15% extra damage.\n\nEach proc also grants a 5% LCK buff for 2 turns, stacking up to 20% (4 stacks)."
  },
  "Reaper": {
    level: 35,
    effect: "On proc: boosts damage up to 25% based on the enemy's current HP (similar to Striking Shards). Also heals for 10% of damage dealt, excluding the Reaper damage increase.\n\nGrants a regen buff of 1% of max HP per missing life, affected by your Outgoing stat. Bonus lives from Daminos, Sheea, and Dullahan count. Mortal trial players receive no buff."
  },
  "Lifesong": {
    level: null,
    effect: "On hitting an enemy or healing an ally (Parasitic Leech lifesteal does not count), you have a ?% chance to trigger a 20% Incoming and Outgoing healing buff for 3 turns. Can only proc once per turn from an attack, and up to 3 times total per turn combined with heals."
  },
  "Spectral": {
    level: null,
    effect: "25% chance to extend a field effect for 1 more turn (a single field effect cannot be extended for more than 3 turns). On proc, gain a +10% proc coefficient buff for 5 turns (+50% cap)."
  },
  "Hiemal": {
    level: null,
    effect: "Attacks have a 25% chance to apply 2 Cold and 2 Weakened.\n\nAttacks have a 10% chance to apply 1 Stun.\n\nProc chances are independent and can both trigger simultaneously."
  },
  "Frosted": {
    level: null,
    effect: "Attacks have a ~16?% chance (needs testing) to apply 2 Cold. Not increased by Icerind weapon, though Icerind itself can apply 2 Cold.\n\nCritical hits on Cold enemies cause a small AOE explosion (cannot execute targets, 10 base damage, pseudo-scales with damage modifiers). Triggers once per attack, then goes on cooldown."
  },
  "Ivory": {
    level: null,
    effect: "Gaining energy increases all your stats by 3% for 3 turns. 7.5% chance to gain extra energy."
  },
  "Storm (mod)": {
    level: null,
    effect: "Attacks have a ?% chance to inflict Stun.\n\nAttacks have a ?% chance to increase damage dealt by 50%.\n\nOnly one effect can trigger per attack — Stun and the damage increase cannot proc simultaneously."
  },
  "Frost Burn (mod)": {
    level: null,
    effect: "Attacks have a ?% chance to inflict Stun.\n\nAttacks have a ?% chance to increase damage dealt by 50%.\n\nOnly one effect can trigger per attack — Stun and the damage increase cannot proc simultaneously."
  },
  // Withered Grove enchants. APPEND ONLY — _L.ench is positional.
  //
  // All three serve the Corruption Forms. The changelog notes the percentages
  // were tuned against an earlier version of the forms (10 turns to charge,
  // 9-10 turns in) and were NOT re-tuned when the forms changed, so treat the
  // numbers as the shipped values rather than balanced ones.
  "Polaris": {
    level: null,
    effect: "Of Sun — Burst.\n\nCorrupt Energy Burn: +20%\nRecoil Self Damage: -20%\nCorrupt Power Gain: +15%\n\nDesigned so you reach your form faster, at the cost of it ending sooner.\n\nObtained by turning a Starpoint Charm in to the Lieutenant after Quest 4. Charms drop from shadow bosses."
  },
  "Octantis": {
    level: null,
    effect: "Of Moon — Uptime.\n\nCorrupt Energy Burn: -20%\nRecoil Self Damage: -30%\n\nThe opposite of Polaris: hold your form for longer. Particularly useful for forms that want uptime, so Heresy and Tyranny.\n\nObtained by turning a Moonlit Charm in to the Lieutenant after Quest 4. Charms drop from shadow bosses."
  },
  "Skyblaze": {
    level: null,
    effect: "Of Other Planes — Both.\n\nCorrupt Energy Burn: -20%\nRecoil Self Damage: -30%\nCorrupt Power Gain: +15%\nCorrupt Energy Gain: +30%\n\nPassive health drain: 2% max health damage at the end of your turn, ramping by 0.5% per turn to a cap of 6%. It stops while your health is above 75% max, never takes you below 10 HP, and resets and switches off while you are in a Corrupt Form.\n\nObtained by turning in both the Starpoint and Moonlit Charms at the same time."
  },
  // Owner, 2026-10-17 (a screenshot, then the full text).
  "Ghoststeel": {
    level: null,
    effect: "15% chance to steal energy on proc. Successful steals grant a +5% damage buff and +12% resistance bypass, up to 5 stacks."
  },
  "Wraith": {
    level: null,
    effect: "Hits apply 1 stack of Haunted (2 if the attack is above 15 base damage). Haunted makes the target deal 1% less damage and take 3% more damage per stack, up to 5 stacks, and decays normally."
  },
  "Spooked": {
    level: null,
    effect: "At the start of your turn, either gain 1 energy and heal 5% of max HP, or lose 1 energy and lose 5% of max HP. The chance of the good outcome increases by 5% per energy you hold."
  },
  // Winter update (2026-12-23).
  "Ignition": {
    level: null,
    effect: "Attacks have a 15% chance to apply 5 Burning to the enemy and to you.\n\nIncreases damage by 20% against enemies with Burning or Ghostflame.\n\nObtained by combining the Inferno enchant with an Ember Heart at the Scorchforge."
  },
  "Jolly": {
    level: null,
    effect: "When you overheal an ally, half of the extra goes to your ally with the lowest HP. If that heals them for more than 10% of their max HP, you get +33% outgoing healing for 4 turns.\n\nObtained from Unopened Presents and Frostbound Sacks."
  },
  "Fervor": {
    level: null,
    effect: "Attacks have a 15% chance to apply 2 Burning. Applying Burning heals you for half the stacks, up to 15 HP a turn.\n\nObtained from the Phoenix or the Scorchforge."
  },
  "Ardour": {
    level: null,
    effect: "Attacks have a 20% chance to apply 2 Burning. Any Burning you apply has a 15% chance to become Cinderflame.\n\nObtained from the Dark Phoenix or the Scorchforge."
  }
};

const enchantPicker = document.getElementById("enchant-picker");
const enchantDesc   = document.getElementById("enchant-desc");

// --- Artifacts ---
// To add: "Artifact Name": { learns: [...] }
const artifactItems = {
  "Reality Watch": {},
  "Narthana's Sigil": {},
  "Shifting Hourglass": {},
  "Metrom's Amulet": {},
  "Heaven's Authority": {},
  "Darksigil": {},
  "Stellian Core": {},
  "Chaos Orb": {},
  "Arkhaia's Visage": {},
  "Paranoxian Crux": {},
  "Ancient Insignia": {},
  "Celestial Emblem": {}
};

const artifactMoves = {
  "Reality Watch": {
    learns: [
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Chronos",
        quote: "",
        cost: 0,
        cooldown: 12,
        moveType: "N/A",
        category: "Buff",
        effect: "Saves your point in time for 3 turns, after which time reverts and your health and energy rewind. Will not revive you if you die within these 3 turns.",
        image: "https://trello.com/1/cards/67b18f753aaf3bb967408434/attachments/69789abaaf1e0df695c50d73/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127155958.png"
      }
    ]
  },
  "Narthana's Sigil": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Narthana's Sigil",
        quote: "",
        effect: "When healing 270 HP, deals X damage (scales on level) and heals X to allies.\n\nNote: Equipping this artifact may boost passive regen (unconfirmed — needs testing)."
      }
    ]
  },
  "Shifting Hourglass": {
    learns: [
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Sands Of Time",
        quote: "",
        cost: 1,
        cooldown: 15,
        moveType: "N/A",
        category: "Buff",
        effect: "Enter Heavy Stun for a turn. If Heavy Stun passes and you haven't lost 20% of your HP, grants a 20% Dmg buff and DR.\n\nCapped at 5 uses per fight.",
        image: "https://trello.com/1/cards/67b18f72fc91f2c663d38db9/attachments/69789a2040497cfe15daec75/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260127155456.png"
      }
    ]
  },
  "Darksigil": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Darksigil",
        quote: "",
        effect: "After applying 6 different instances of statuses to opponents, shoots a Dark Orb at them. Deals damage equal to your current Level×2 and applies 2 Vulnerable and 2 Weakened to all opponents."
      }
    ]
  },
  "Metrom's Amulet": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Metrom's Amulet",
        quote: "",
        effect: "When you kill an enemy, the overkill damage from that hit scales an AoE attack that hits all enemies. Bypasses reflects. Can crit. Heals MV if used in the raid and cannot damage Seraphon/Arkhaia.\n\nExample: If your attack deals 20 damage against a 15 HP enemy, the AoE base damage is 5."
      }
    ]
  },
  "Stellian Core": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Stellian Core",
        quote: "",
        effect: "Grants 30% Dmg buff, 20% DR, and 15% Crit rate while active. Only activates when you are above 95% of your Max HP."
      }
    ]
  },
  "Chaos Orb": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Chaos Orb",
        quote: "",
        effect: "When applying a status, you have a 33% chance to apply an additional random status. Excludes Heavy Stunned, Fractured, Hex, Stunned, and any boss-exclusive statuses.\n\nNote: Can apply Ghostflame only if you have the Dullahan race."
      }
    ]
  },
  "Celestial Emblem": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Celestial Emblem",
        quote: "",
        effect: "When fighting a Goblin, Night Raider, Sentient Darkness, Star Slime, or Arkhaia, they become empowered with special effects unique to each enemy type.\n\nYou must be the one who starts the fight."
      }
    ]
  },
  "Heaven's Authority": {
    learns: [
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Calling Light",
        quote: "",
        cost: 3,
        cooldown: 9,
        moveType: "N/A",
        category: "Summon",
        effect: "Randomly summon one of three Sheeas: Saint, Paladin, or Elementalist. Summons have 50 base HP, and their damage and health scale the same way as a Necromancer's Skeletons. They start with only Strike and Skyward Bolt. If you have their respective weapon type equipped, they gain all abilities of their Super Class.\n\nIf you are at or below 20% Max HP, summon 2 Sheeas instead of 1."
      }
    ]
  },
  "Arkhaia's Visage": {
    learns: [
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Infernal Pledge",
        quote: "",
        cost: 1,
        cooldown: 8,
        moveType: "Dark",
        category: "Buff",
        effect: "Creates a link with an enemy for 3 turns. While active, damage taken is shared with the linked target. Excludes self-damage."
      }
    ]
  },
  "Paranoxian Crux": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Paranoxian Crux",
        quote: "",
        effect: "When equipped, reduces your max HP by 75%. The removed HP is converted into Shield HP. This can stack with other sources of Shield HP."
      },
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Congeal Flesh",
        quote: "",
        cost: "X",
        cooldown: 6,
        moveType: "Ice",
        category: "Buff",
        effect: "Restores 15×X% of your Shield HP, where X is the amount of energy consumed by the move."
      }
    ]
  },
  "Ancient Insignia": {
    learns: [
      {
        slot: "Passive",
        level: 1,
        type: "Passive",
        name: "Ancient Insignia",
        quote: "",
        effect: "Start with a random Stance. Stances switch randomly every 3 turns.\n\n• Paper: Gain 1 Resist for each debuff inflicted on you.\n• Rock: Gain 15% Damage Reduction.\n• Scissors: Gain 5 Energy."
      },
      {
        slot: "Active",
        level: 1,
        type: "Active",
        name: "Written in Stone",
        quote: "",
        cost: 1,
        cooldown: 12,
        moveType: "Physical",
        category: "Buff",
        effect: "Immediately switch your current Stance. The new Stance lasts for 4 turns instead of 3."
      }
    ]
  }
};

const artifactPicker = document.getElementById("artifact-picker");
const artifactDescSection = document.getElementById("artifact-desc-section");
const artifactDesc = document.getElementById("artifact-desc");

// --- Shards ---
const shardItems = {
  "Striking (R)":    { effect: "Hitting an enemy above 80% of their max HP will increase the damage of your hit.\n\nRadiant: ~8.2%", rVal: 8.2,  pVal: null, bonusType: "conditional-hp-above" },
  "Striking (P)":    { effect: "Hitting an enemy above 80% of their max HP will increase the damage of your hit.\n\nPure: ~7.5%",    rVal: null, pVal: 7.5,  bonusType: "conditional-hp-above" },
  // Nerfed to 25% of the previous values (3% / 2.5%) — reported in the game's
  // Discord, not measured here. If that turns out wrong, these two numbers and
  // the two in the effect text are the only things to change.
  "Shattering (R)":  { effect: "Increases your damage for every negative status effect currently applied to your target.\n\nRadiant: ~0.75% per debuff",  rVal: 0.75,  pVal: null, bonusType: "per-debuff-target" },
  "Shattering (P)":  { effect: "Increases your damage for every negative status effect currently applied to your target.\n\nPure: ~0.625% per debuff",    rVal: null, pVal: 0.625,  bonusType: "per-debuff-target" },
  "Regenerative (R)":{ effect: "Grants lifesteal to all your attacks.\n\nRadiant: 0.75%", rVal: 0.75, pVal: null, bonusType: "lifesteal" },
  "Regenerative (P)":{ effect: "Grants lifesteal to all your attacks.\n\nPure: 0.7%",     rVal: null, pVal: 0.7,  bonusType: "lifesteal" },
  "Voltaic (R)":     { effect: "Hitting an enemy has a small chance of granting you one energy.\n\nRadiant: Unknown", rVal: null, pVal: null, bonusType: "energy-chance" },
  "Voltaic (P)":     { effect: "Hitting an enemy has a small chance of granting you one energy.\n\nPure: ~10% chance", rVal: null, pVal: null, bonusType: "energy-chance" },
  "Executing (R)":   { effect: "Hitting an enemy below ~25% of their max HP increases the damage of your hit.\n\nRadiant: ~10%", rVal: 10.0, pVal: null, bonusType: "conditional-hp-below" },
  "Executing (P)":   { effect: "Hitting an enemy below ~25% of their max HP increases the damage of your hit.\n\nPure: Unknown",  rVal: null, pVal: null, bonusType: "conditional-hp-below" },
  "Reversing (R)":   { effect: "Increases your damage for each negative status effect currently applied to you.\n\nRadiant: ~5.12% per debuff", rVal: 5.12, pVal: null, bonusType: "per-debuff-self" },
  "Reversing (P)":   { effect: "Increases your damage for each negative status effect currently applied to you.\n\nPure: ~4.5% per debuff",  rVal: null, pVal: 4.5,  bonusType: "per-debuff-self" },
  "Empowering (R)":  { effect: "Passively increases the damage of your attacks.\n\nRadiant: ~4.1%", rVal: 4.1, pVal: null, bonusType: "passive-dmg" },
  "Empowering (P)":  { effect: "Passively increases the damage of your attacks.\n\nPure: ~3.5%",   rVal: null, pVal: 3.5, bonusType: "passive-dmg" },
};

const shardPickers = document.querySelectorAll(".shard-picker");

function getShardBonusEntries() {
  const typeCounts = {};
  const entries = [];
  document.querySelectorAll('.shard-picker').forEach(p => {
    const name = p.value;
    if (!name || !shardItems[name]) return;
    const baseType = name.replace(/ \([RP]\)$/, '');
    typeCounts[baseType] = (typeCounts[baseType] || 0) + 1;
    const drMult = typeCounts[baseType] <= 2 ? 1.0 : 0.25;
    const shard = shardItems[name];
    const rawVal = name.endsWith('(R)') ? shard.rVal : shard.pVal;
    entries.push({ name, baseType, drMult, rawVal, bonusType: shard.bonusType });
  });
  return entries;
}

function updateShardDRDisplay() {
  const typeCounts = {};
  document.querySelectorAll('.shard-picker').forEach(p => {
    const name = p.value;
    const slot = p.closest('.shard-slot');
    if (!slot) return;
    if (!name) { slot.classList.remove('shard-dr'); return; }
    const baseType = name.replace(/ \([RP]\)$/, '');
    typeCounts[baseType] = (typeCounts[baseType] || 0) + 1;
    slot.classList.toggle('shard-dr', typeCounts[baseType] > 2);
  });
}

shardPickers.forEach(picker => {
  buildSimpleDropdown(picker, Object.keys(shardItems), () => {
    renderMoves();
    collectDmgBonusPassives();
    renderDmgBonusSection();
    updateShardDRDisplay();
  });
});


const enchantDescSection = document.getElementById("enchant-desc-section");

function updateEnchantDesc() {
  const item = enchantItems[enchantPicker.value];
  if (!item) {
    enchantDesc.innerHTML = "";
    enchantDescSection.style.display = "none";
    return;
  }
  const lvlLine = item.level ? `<span class="enchant-level">Req. Level ${item.level}</span>` : `<span class="enchant-level">No level requirement</span>`;
  enchantDesc.innerHTML = `<div class="enchant-name">${enchantPicker.value}</div>` + lvlLine + "<br><br>" + item.effect.replace(/\n/g, "<br>");
  enchantDescSection.style.display = "";
}

buildSimpleDropdown(enchantPicker, Object.keys(enchantItems), () => {
  updateEnchantDesc();
  Object.keys(enchantCondActive).forEach(k => { enchantCondActive[k] = false; });
  enchantReaperEnemyHp = 100;
  ivoryNrgStacks = 0;
  midasLckStacks = 0;
  lifesongStacks = 0;
  ghoststeelStacks = 0;
  hauntedStacks = 0;
  // updatePecents too: the enchants' stacks change the stat rows, crit chance and healing.
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
});
buildSimpleDropdown(artifactPicker, Object.keys(artifactItems), () => { onArtifactSwapped(); renderArtifactDesc(); renderMoves(); updatePecents(); renderDmgBonusSection(); recalcOpenDetails(); });

function renderArtifactDesc() {
  const section = artifactDescSection;
  const content = artifactDesc;
  if (!section || !content) return;
  const name = artifactPicker.value;
  const data = name ? artifactMoves[name] : null;
  if (!name || !data) { section.style.display = "none"; content.innerHTML = ""; return; }
  let html = `<div class="enchant-name">${name}</div>`;
  (data.learns || []).forEach(m => {
    if (m.type === "Passive") {
      html += `<div style="margin-top:6px"><strong>${m.name}</strong></div>`;
      html += `<div class="enchant-desc" style="margin-top:2px">${m.effect.replace(/\n/g, "<br>")}</div>`;
    } else if (m.type === "Active") {
      html += `<div style="margin-top:6px"><strong>${m.name}</strong> <span class="enchant-level">Active</span></div>`;
      const stats = [
        m.cost !== undefined ? `Cost: ${m.cost}` : null,
        m.cooldown !== undefined ? `CD: ${m.cooldown}` : null,
        m.moveType ? `Type: ${m.moveType}` : null,
        m.damage !== undefined ? `Dmg: ${m.damage}` : null,
        m.scaling ? `Scl: ${m.scaling}` : null,
      ].filter(Boolean).join(" | ");
      if (stats) html += `<div class="enchant-level" style="margin-top:2px">${stats}</div>`;
      html += `<div class="enchant-desc" style="margin-top:2px">${m.effect.replace(/\n/g, "<br>")}</div>`;
      if (m.image) html += `<img class="move-image" src="${m.image}" alt="${m.name}" style="margin-top:6px;max-width:100%">`;
    }
  });
  content.innerHTML = html;
  section.style.display = "";
}

function renderGearInfo() {
  const section = document.getElementById("gear-desc-section");
  const content = document.getElementById("gear-desc");
  if (!section || !content) return;
  // Each gear at its own Unique Tier, so only unlocked effects are listed.
  const withMoves = equippedGearMoveList();
  if (!withMoves.length) { section.style.display = "none"; content.innerHTML = ""; return; }
  let html = "";
  withMoves.forEach(({ name, data }, i) => {
    if (i > 0) html += `<hr style="border-color:rgba(255,255,255,0.1);margin:10px 0">`;
    const gi = _gearSlotIds.findIndex(id => document.getElementById(id)?.value === name);
    const ut = hasUniqueTiers(name) ? ` <span class="enchant-level">U${uniqueTierOf(gearInstances[gi], name)}</span>` : "";
    html += `<div class="enchant-name">${name}${ut}</div>`;
    (data.learns || []).filter(m => !isSummonMove(m)).forEach(m => {
      if (m.type === "Passive") {
        html += `<div style="margin-top:6px"><strong>${m.name}</strong></div>`;
        html += `<div class="enchant-desc" style="margin-top:2px">${m.effect.replace(/\n/g, "<br>")}</div>`;
      } else if (m.type === "Active") {
        const slotLabel = m.slot ? `<span class="enchant-level" style="margin-right:4px">${m.slot}</span>` : "";
        html += `<div style="margin-top:6px">${slotLabel}<strong>${m.name}</strong> <span class="enchant-level">Active</span></div>`;
        const stats = [
          m.cost !== undefined ? `Cost: ${m.cost}` : null,
          m.cooldown !== undefined ? `CD: ${m.cooldown}` : null,
          m.moveType ? `Type: ${m.moveType}` : null,
          m.duration !== undefined ? `Dur: ${m.duration}` : null,
          m.damage !== undefined ? `Dmg: ${m.damage}` : null,
          m.scaling ? `Scl: ${m.scaling}` : null,
        ].filter(Boolean).join(" | ");
        if (stats) html += `<div class="enchant-level" style="margin-top:2px">${stats}</div>`;
        html += `<div class="enchant-desc" style="margin-top:2px">${m.effect.replace(/\n/g, "<br>")}</div>`;
        if (m.image) html += `<img class="move-image" src="${m.image}" alt="${m.name}" style="margin-top:6px;max-width:100%">`;
        if (m.hpCalc) {
          html += `
            <div class="gear-hp-calc" style="margin-top:10px;padding:10px 12px;background:#0e0e16;border:1px solid #2a2a3a;border-radius:6px;display:flex;flex-direction:column;gap:8px">
              <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#555">Damage Calculator</div>
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-size:11px;color:#666;width:72px;flex-shrink:0">Summon HP</span>
                <input type="range" min="0" max="100" value="90" style="flex:1;accent-color:#7755cc;cursor:pointer"
                  oninput="(function(s){s.parentNode.querySelector('.sd-hp-pct').textContent=s.value+'%';s.parentNode.parentNode.querySelector('.sd-dmg').textContent='≈ '+selfDestructBase(+s.value).toFixed(1)})(this)">
                <span class="sd-hp-pct" style="font-size:12px;font-weight:600;color:#aaa;width:34px;text-align:right;flex-shrink:0">90%</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-size:11px;color:#666;width:72px;flex-shrink:0">Damage</span>
                <span class="sd-dmg" style="font-size:14px;font-weight:700;color:#cc4444">≈ 121.5</span>
              </div>
            </div>`;
        }
      }
    });
    // Summon moves grouped by slot (e.g. Snowman, Sylph)
    const _sumMoves = (data.learns || []).filter(isSummonMove);
    if (_sumMoves.length) {
      const _sumGroups = {};
      _sumMoves.forEach(m => { if (!_sumGroups[m.slot]) _sumGroups[m.slot] = []; _sumGroups[m.slot].push(m); });
      Object.entries(_sumGroups).forEach(([slotName, gmoves]) => {
        html += `<div style="margin-top:8px;border-top:1px solid rgba(255,255,255,0.07);padding-top:6px">`;
        html += `<div style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#5577aa;margin-bottom:4px">${slotName}</div>`;
        gmoves.forEach(m => {
          if (m.type === "Active") {
            const stats = [
              m.cost !== undefined ? `Cost: ${m.cost}` : null,
              m.cooldown !== undefined ? `CD: ${m.cooldown}` : null,
              m.moveType ? `Type: ${m.moveType}` : null,
              m.damage !== undefined ? `Dmg: ${m.damage}` : null,
              m.scaling ? `Scl: ${m.scaling}` : null,
            ].filter(Boolean).join(" | ");
            html += `<div style="margin-top:4px"><strong>${m.name}</strong> <span class="enchant-level">Active</span></div>`;
            if (stats) html += `<div class="enchant-level" style="margin-top:2px">${stats}</div>`;
            html += `<div class="enchant-desc" style="margin-top:2px">${m.effect.replace(/\n/g, "<br>")}</div>`;
          }
        });
        html += `</div>`;
      });
    }
  });
  content.innerHTML = html;
  section.style.display = "";
}

// § CORRUPTION FORMS
// Three forms; one may be active at a time. Everything here is reference text —
// the forms are turn-by-turn combat state (Notch, Mandate, Force, Recoil) that
// this planner does not simulate, so none of it feeds the stat maths. It is
// documentation the builder can show beside a build.
//
// Phase raises stack caps and ratios. It exists in game but there is currently
// no way to increase it (Corrupt Essence Shards were cut), so it is presented
// as a what-if selector.
const CORRUPTION_MAX_PHASE = 5;

// Caps that scale with phase: 2 at Phase 0-2, 3 at Phase 3-4, 4 at Phase 5.
function corruptionStackCap(phase) {
  const p = Math.min(CORRUPTION_MAX_PHASE, Math.max(0, phase | 0));
  return p >= 5 ? 4 : (p >= 3 ? 3 : 2);
}

// Systems shared by all three forms.
const CORRUPTION_GENERAL = [
  { name: "Corrupt Energy", text: "Runs 0-100. You gain some each turn, plus 2 per energy you are actively holding. While in your Corruption Form it drains each turn instead." },
  { name: "Soul Ignition",  text: "At 100 Corrupt Energy you can spend it to enter your Corruption Form in its default stance." },
  { name: "Recoil",         text: "Certain actions build Recoil while you are in form. When the form ends — however it ends — Recoil triggers a backlash dealing Max Health damage scaled to how much you had." },
  { name: "Corrupt Power",  text: "Builds over the course of a battle and does not fade easily; it only resets when you leave combat. Corrupt gear and some weapons use it for a powerup." },
];

const corruptionForms = {
  "Tyranny": {
    subtitle: "Two stances — Tyrant and Regent. You start in Tyrant.",
    variants: ["Base", "Flower"],
    mechanics: [
      { name: "Subject",   text: "Strike or Magic Missile marks your target as your Subject. Only one at a time; marking a new one releases the old." },
      { name: "Mandate",   text: "Builds on your Subject as you trade damage with it. The first 2 stacks are guaranteed; beyond that it is a chance roll that improves with Corrupt Power." },
      { name: "Meditate",  text: "Swaps your stance and harvests all Mandate on your Subject into your own pool — the only pool your abilities spend from." },
      { name: "Tyrant",    text: "Entering converts harvested Mandate into a Shield. A move costing 2+ NRG spends 1 Mandate to apply or refresh Condemned. Attacking builds Recoil; a non-attack action reduces it." },
      { name: "Condemned", text: "Grants 10% bonus true damage against the target, plus 10% per 75 Corrupt Power on you, up to 50%. Each extra Condemn on the same enemy is half as effective (10% at 1, 5% at 2, 2.5% at 3...). It used to make the target take 20% more damage." },
      { name: "Regent",    text: "Guarding redirects part of the damage your Subjects deal to allies onto you, and grants a shared party Damage Reduction pool. A move costing 2+ NRG spends 1 Mandate to cast King's Rally. Guarding costs 1 Mandate and cuts Recoil; a successful block cuts it further." },
      { name: "King's Rally", text: "Gives each ally 1 Rally: their next attack grants a shield equal to 10% of the damage dealt (+5% per 75 Corrupt Power on you, up to +30%) and spends the Rally. The shield is capped at 50% of the attacker's HP. Also heals all allies for 2.5% of their HP for 4 turns after casting." },
      { name: "Of the People", text: "On allies: each Mandate on you sends 15% of the damage your Subject deals them to you instead, up to 60%. On yourself (King's Sacrifice): each Mandate makes you take 2.5% less damage, and 10% of the damage taken by your allies goes to you instead, up to 60% redirected." },
      { name: "Declare",   text: "In Regent form you can declare yourself as Subject. Condemned and Subject icons show your soul color." },
      { name: "Corrupt Power", text: "Gained from spending Mandate in either stance, and passively each turn split across your Subjects." },
    ],
  },
  "Heresy": {
    subtitle: "Two stances — Dark Wing and White Wing. You always start in Dark Wing.",
    variants: ["Base", "Flower and Decay", "Bone and Blood", "Fire and Ice", "Sun and Moon", "Sword"],
    mechanics: [
      { name: "Dark / Light Force", text: "Two separate resources; neither carries over if you leave the form. Gaining Corrupt Power also grants Force 1:1 into your current stance. Attacking grants Force to whichever your stance builds. Since the 2026-11-24 patch each hit grants Light Force equal to the move's base damage x (1 + Crit Tier), and Light Force is capped at 500 (owner's earlier tests: Corrupt Power equal to half the Light Force gained)." },
      { name: "Dark Wing",  text: "Inflicting Bleeding, Burning or Poisoned also creates a Shadow copy of that status on yourself for White Wing to spend. Failing to apply a status grants Corrupt Power. Light Force gives Crit Chance on your next attack: about 30–40% of the Light Force (owner's tests, 2026-10-21 - it is no longer converted 1:1, and probably not 50%)." },
      { name: "White Wing", text: "Daybreak rerolls any status about to hit you, with odds scaling off Light Force, and deflecting one grants Light Force. Successfully applying a status grants Corrupt Power. As a bonus action, spend 50 Dark Force to trigger a Conversion." },
      { name: "Conversion — Burning",  text: "Detonate + Shadowflamed. Instantly procs all Burning and Ghostflamed on the target (Burning 0.5% + 0.2% of max HP per stack, capped at 20 stacks; Ghostflamed a flat 3.5% of max HP), then applies Shadowflamed for 3 turns: +30% damage to both on that target." },
      { name: "Conversion — Bleeding", text: "Creates a healing pool worth 0.5% of the target's max health per stack, capped at 5%, split across the party weighted by missing health." },
      { name: "Conversion — Poisoned", text: "Contagion. Reshapes existing poison rather than adding damage: against one enemy stacks x1.10; against several the target's stacks x0.90 and every other living enemy is seeded with 20% of the original count." },
      { name: "Recoil",     text: "Generated by gaining Corrupt Power, by holding Shadow statuses, and in White Wing by each Daybreak deflection. Reduced by removing a Shadow status, landing crits, or applying statuses." },
    ],
  },
  "Blasphemy": {
    subtitle: "Builds stacks, turns them into Notches, and spends them with N-Consume.",
    variants: ["Base", "Flower", "Lightbane", "Sun and Moon"],
    mechanics: [
      { name: "Stacks",     text: "Every move stores stacks: a move costing 0-2 NRG gives 1 stack, a move costing 3+ NRG gives 2." },
      { name: "Notches",    text: "Stored stacks are transferred into usable Notches, up to your cap." },
      { name: "N-Consume",  text: "Spends your Notches so that your next attack or support skill procs the Notch effect below, whatever its NRG cost." },
      { name: "On damage",  text: "Consuming Notches on an attack deals bonus damage — 10% at 1 Notch, scaling to 30% at your cap — and converts part of it into a temporary Shield (5% to 25%, same scaling)." },
      { name: "On support", text: "Consuming Notches on a support skill grants lifesteal on your next hit (2% to 8%, same scaling), expiring after 3 turns if unused." },
      { name: "Refunds",    text: "Consuming Notches also cuts Recoil by 10-30%, grants 2 NRG per Notch consumed, and grants 15 Corrupt Power per Notch." },
      { name: "Saved NRG",  text: "Your NRG count is kept when you generate a Notch (5/3 becomes 2/3), including NRG over the 6 NRG cap (7/3 becomes 1/3 after generating 2 Notches)." },
      { name: "Holding cost", text: "Holding Notches costs Recoil every turn, scaling with how full the stack is relative to your cap and ramping up to +50% over 3 turns. You also gain 15 Corrupt Power per Notch held, each turn." },
    ],
  },
  // Announced in the winter update (2026-12-23) with a name and a title only.
  "Usury": {
    subtitle: "The monarch of chance. The game's patch notes do not describe what it does yet.",
    variants: [],
    mechanics: [],
  },
};

// Phase is a display-only what-if: it changes the caps shown in the Info panel
// and nothing else, so it deliberately stays out of the build state.
let corruptionPhase = 0;

const corruptionPicker     = document.getElementById("corruption-picker");
const corruptionDescSect   = document.getElementById("corruption-desc-section");
const corruptionDescBody   = document.getElementById("corruption-desc");

function renderCorruptionDesc() {
  if (!corruptionDescSect || !corruptionDescBody) return;
  const name = corruptionPicker?.value;
  const data = name ? corruptionForms[name] : null;
  corruptionDescBody.innerHTML = "";
  if (!name || !data) { corruptionDescSect.style.display = "none"; return; }
  corruptionDescSect.style.display = "";

  const line = (cls, text, el) => {
    const d = document.createElement(el || "div");
    d.className = cls;
    d.textContent = text;
    return d;
  };

  // The panel already carries a "Corruption Form" heading, so this names which
  // form is equipped rather than repeating the category.
  corruptionDescBody.appendChild(line("enchant-name", name));
  if (data.subtitle) {
    const sub = line("enchant-desc corr-subtitle", data.subtitle);
    corruptionDescBody.appendChild(sub);
  }

  // Phase raises stack caps. There is no way to raise it in game yet, so this
  // is a what-if control rather than part of the build.
  const phaseRow = document.createElement("div");
  phaseRow.className = "corr-phase-row";
  phaseRow.appendChild(line("corr-phase-lbl", "Phase", "span"));
  const sel = document.createElement("select");
  sel.className = "corr-phase-pick";
  for (let p = 0; p <= CORRUPTION_MAX_PHASE; p++) {
    const o = document.createElement("option");
    o.value = String(p);
    o.textContent = String(p);
    sel.appendChild(o);
  }
  sel.value = String(corruptionPhase);
  sel.addEventListener("change", () => {
    corruptionPhase = Math.min(CORRUPTION_MAX_PHASE, Math.max(0, +sel.value || 0));
    renderCorruptionDesc();
  });
  phaseRow.appendChild(sel);
  const capName = name === "Tyranny" ? "Mandate cap" : (name === "Blasphemy" ? "Notch cap" : "Stack cap");
  phaseRow.appendChild(line("corr-phase-cap", capName + " " + corruptionStackCap(corruptionPhase), "span"));
  corruptionDescBody.appendChild(phaseRow);

  (data.mechanics || []).forEach(m => {
    const wrap = document.createElement("div");
    wrap.className = "corr-mech";
    wrap.appendChild(line("corr-mech-name", m.name, "strong"));
    wrap.appendChild(line("enchant-desc", m.text));
    corruptionDescBody.appendChild(wrap);
  });

  if (data.variants && data.variants.length) {
    const v = document.createElement("div");
    v.className = "corr-mech";
    v.appendChild(line("corr-mech-name", "Visual variants", "strong"));
    v.appendChild(line("enchant-desc", data.variants.join(" · ") + " — cosmetic only, no stat effect."));
    corruptionDescBody.appendChild(v);
  }

  // Shared systems, last, since they read the same for every form.
  const gen = document.createElement("div");
  gen.className = "corr-general";
  gen.appendChild(line("corr-mech-name", "How Corruption works", "strong"));
  CORRUPTION_GENERAL.forEach(m => {
    const w = document.createElement("div");
    w.className = "corr-mech";
    w.appendChild(line("corr-mech-name", m.name, "strong"));
    w.appendChild(line("enchant-desc", m.text));
    gen.appendChild(w);
  });
  corruptionDescBody.appendChild(gen);
}

if (corruptionPicker) {
  buildSimpleDropdown(corruptionPicker, Object.keys(corruptionForms), () => {
    renderCorruptionDesc();
    // The calculator only offers the selected form's buffs, so it has to be
    // rebuilt here or a Blasphemy toggle survives a switch to Tyranny.
    if (typeof renderDmgBonusSection === "function") renderDmgBonusSection();
    if (typeof recalcOpenDetails === "function") recalcOpenDetails();
    updatePecents();
    if (typeof autoSave === "function") autoSave();
  });
  renderCorruptionDesc();
}

// § INFO JUMP BUTTONS
// Every equipment picker carries a ⓘ that switches to the Info tab and scrolls
// to that item's section. One delegated listener rather than a handler each, so
// adding a button anywhere is a markup-only change: give it .info-jump and a
// data-info-target selector.
//
// Targets are either a fixed panel (#enchant-desc-section) or a column that
// renderMoves() rebuilds on every change ([data-info='mark']) — hence resolving
// the selector at click time rather than caching an element.
document.addEventListener("click", e => {
  const btn = e.target.closest(".info-jump");
  if (!btn) return;
  if (typeof _switchBuilderTab === "function") _switchBuilderTab("Moves");
  const sel = btn.dataset.infoTarget;
  if (!sel) return;
  const target = document.querySelector(sel);
  // Nothing equipped in that slot yet: the Info tab already explains itself
  // with "Make a selection to view moves", so just land there.
  if (!target || target.offsetParent === null) return;
  target.scrollIntoView({ block: "nearest", behavior: "smooth" });
  // Brief highlight, otherwise on a crowded Info tab it isn't obvious which
  // section the jump landed on.
  target.classList.remove("info-jump-flash");
  void target.offsetWidth;                 // restart the animation
  target.classList.add("info-jump-flash");
});

// --- Gear ---
// Percentage bonuses granted by gear items (e.g. crit-chance, energy)
const gearPctBonuses = {
  // Crit Damage is the multiplier itself (2x base), so "+5% Crit Damage" is
  // +0.05 on it - the unit the soul tree's Critical Point (+2% a rank = 0.02)
  // uses. model.js critMultiplier reads it from here through pctSources.
  "Crystal Sphere":  { "crit-chance": 5, "crit-dmg": 0.05 },
  "Narthana's Leaf": { "out-heal": 75, "end": -25 },
};

// To add gear: "Item Name": { str, arc, end, spd, lck }
// Gear the changelog lists but the game does not have yet. The data entries stay
// — a build saved with one still has to load, and the encyclopedia still lists
// them — but they are not offered in the picker, because picking one builds
// something you cannot equip.
//
// Declared HERE rather than beside buildGearDropdown: the pickers are built
// partway down this file, and a `const` read before its declaration executes is
// a dead-zone throw that aborts the whole script. That is not a hypothetical —
// putting it next to the function it is used in did exactly that.
//
// Kept in step with the build AI's own list by a test (tools/ai/test.js).
const UNRELEASED_GEAR = new Set([
  "Dread Fang",
  "Empty Blade",
  "Faded Heirloom",
  "Ring of Heroism",
]);

const gearItems = {
  // Was Lethal Blackjack until the winter update reworked it (GEAR_RENAMES).
  "Natural 21":          { str: 0, arc: 0, end: 0, spd: 0, lck: 7 },
  "Everbeating Drums":   { str: 4, arc: 0, end: 0, spd: 0, lck: 0 },
  // Easter Gears
  "Rabbit Pelt":         { str: 0, arc: 0, end: 2, spd: 0, lck: 0 },
  "Egg Shelmet":         { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Chocolate Egg":       { str: 0, arc: 0, end: 0, spd: 0, lck: 1 },
  "Party Egg":           { str: 1, arc: 0, end: 0, spd: 0, lck: 0 },
  "Gleaming Carrot":     { str: 0, arc: 0, end: 1, spd: 0, lck: 0 },
  "Rabbit's Foot":       { str: 0, arc: 0, end: 0, spd: 0, lck: 2 },
  // Winter Solstice Gears
  "Snorb":               { str: 0, arc: 0, end: 2, spd: 0, lck: 0 },
  "Elementary Resonance":{ str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Frosty Topper":       { str: 0, arc: 2, end: 0, spd: 0, lck: 0 },
  // Forest Gears
  "7 Leafed Everthistle":{ str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Shattered Clock Hand":{ str: 0, arc: 0, end: 0, spd: 3, lck: 0 },
  "The Biggest Pebble":  { str: 0, arc: 0, end: 0, spd: 1, lck: 0 },
  "Arbusta Tear":        { str: 0, arc: 0, end: 1, spd: 0, lck: 0 },
  "Parasitic Leech":     { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Spore Root":          { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Forest Charm":        { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Elemental Infuser":   { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Crystalized Star":   { str: 0, arc: 0, end: 0, spd: 0, lck: 4 },
  "Pathfinder Mark":     { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Gilded Pouch":        { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  // Desert Gears
  "Crystal Sphere":      { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Dust Storm":          { str: 0, arc: 0, end: 0, spd: 3, lck: 0 },
  "Golem Rune Core":     { str: 0, arc: 2, end: 0, spd: 0, lck: 0 },
  "Spiked Steel Ball":   { str: 3, arc: 0, end: 0, spd: 0, lck: 0 },
  "Stone Brand":         { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Ramizcan Idol":       { str: 3, arc: 0, end: 0, spd: 0, lck: 0 },
  "Band of Crushing Force":{ str: 2, arc: 0, end: 1, spd: 0, lck: 0 },
  "Grain Of Balance":    { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Madseer's Codex":     { str: 0, arc: 5, end: 0, spd: 0, lck: 0 },
  "Impure Crown":        { str: 0, arc: 4, end: 0, spd: 0, lck: 0 },
  "The Last Straw":      { str: 0, arc: 0, end: 0, spd: 4, lck: 0 },
  "Imbued Chains":       { str: 0, arc: 0, end: 0, spd: 4, lck: 0 },
  "Delicate Purse":      { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Desert Escutcheon":   { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  // Deeproot Gears
  "Cursed Brand":          { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Narthana's Leaf":       { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "Wicked Crown":          { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Sanguine Fang":         { str: 1, arc: 0, end: 0, spd: 0, lck: 2 },
  "Coagulated Finger Nail":{ str: 2, arc: 2, end: 0, spd: 0, lck: 0 },
  "Shard of Blight":       { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "Traveler's Lamp":       { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Expedite Anklet":       { str: 0, arc: 0, end: 0, spd: 3, lck: 0 },
  "Phantom Ooze":          { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  // Volcano Gears
  "Imperial Headband":     { str: 1, arc: 2, end: 0, spd: 0, lck: 0 },
  "Magma Charm":           { str: 0, arc: 0, end: 1, spd: 2, lck: 0 },
  "Vulcan Knuckle":        { str: 2, arc: 0, end: 1, spd: 0, lck: 0 },
  "Dragon Memoir":         { str: 4, arc: 0, end: 0, spd: 0, lck: 0 },
  "Blazing Brand":         { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Molten Carapace":       { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  // Bosses/Minibosses Gears
  "Gelat Band":            { str: 0, arc: 2, end: 0, spd: 0, lck: 0 },
  "Tear Blood Crystal":    { str: 0, arc: 0, end: 1, spd: 0, lck: 2 },
  "Ptera's Heart":         { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "DeathBeak Dagger":      { str: 2, arc: 0, end: 0, spd: 0, lck: 2 },
  "Blazing Perforator":    { str: 0, arc: 4, end: 0, spd: 0, lck: 0 },
  "Yar'thul's Wrath":      { str: 2, arc: 0, end: 0, spd: 2, lck: 0 },
  "Frostburned Rune":      { str: 0, arc: 4, end: 0, spd: 0, lck: 0 },
  "Vow of Ruin":           { str: 0, arc: 0, end: 4, spd: 0, lck: 0 },
  "Frozen Diadem":         { str: 0, arc: 0, end: 0, spd: 0, lck: 4 },
  "Imbuement Reliquary":   { str: 0, arc: 5, end: 0, spd: 0, lck: 0 },
  "Divine Promise":        { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Focused Mind":          { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Aspect of Maladaptation":{ str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  "Tainted Quiver":        { str: 0, arc: 2, end: 0, spd: 1, lck: 0 },
  "Vainglorious Locket":   { str: 0, arc: 0, end: 0, spd: 5, lck: 0 },
  "The Smallest Boulder":  { str: 2, arc: 0, end: 0, spd: 0, lck: 0 },
  "Eroded Blade":          { str: 0, arc: 0, end: 0, spd: 3, lck: 0 },
  "Dust Devil's Eye":      { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Open Hand":             { str: 0, arc: 0, end: 3, spd: 0, lck: 0 },
  // Withered Grove — source given by the game dev, not the changelog table
  "Dread Fang":            { str: 2, arc: 0, end: 0, spd: 0, lck: 2 },
  "Empty Blade":           { str: 4, arc: 0, end: 0, spd: 0, lck: 0 },
  "Faded Heirloom":        { str: 0, arc: 0, end: 0, spd: 0, lck: 1 },
  "Ring of Heroism":       { str: 3, arc: 0, end: 0, spd: 0, lck: 0 },
  // Withered Grove — the "Corrupt Power" gears, reworked in the winter update.
  "Ages Pages":            { str: 0, arc: 0, end: 0, spd: 0, lck: 4 },
  "Blooming Eye":          { str: 0, arc: 5, end: 0, spd: 0, lck: 0 },
  "Crystalline Spike":     { str: 4, arc: 0, end: 0, spd: 0, lck: 0 },
  "Shadow Gauntlets":      { str: 0, arc: 0, end: 4, spd: 0, lck: 0 },
  "Infected Skin":         { str: 2, arc: 0, end: 2, spd: 0, lck: 0 },
  "Lucky Horns":           { str: 0, arc: 0, end: 0, spd: 4, lck: 0 },
  // Halloween Gears (2026 event). Base stats from the owner (2026-10-19).
  "Witch Broom":           { str: 0, arc: 1, end: 0, spd: 3, lck: 0 },
  "Witch Cap":             { str: 0, arc: 3, end: 0, spd: 1, lck: 0 },
  "Stained Mask":          { str: 2, arc: 0, end: 2, spd: 0, lck: 0 },
  "Haunted Cloth":         { str: 0, arc: 0, end: 0, spd: 3, lck: 2 },
  "Spider Hairclip":       { str: 0, arc: 2, end: 0, spd: 2, lck: 0 },
  "Pumpkin Guts":          { str: 0, arc: 0, end: 2, spd: 0, lck: 0 },
  "Ectoplasmic Gel":       { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "Tooth and Nail":        { str: 1, arc: 0, end: 3, spd: 0, lck: 0 },
  "Coiled Cobwebs":        { str: 0, arc: 0, end: 3, spd: 0, lck: 3 },
  // Shade Gears (Shade boss drops, 2026-12, Trello). Rare: roll T0-T3 in game.
  "Broken Compass":         { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Dark Diary":             { str: 0, arc: 0, end: 0, spd: 0, lck: 3 },
  "Nameless King's Coffin": { str: 1, arc: 1, end: 2, spd: 0, lck: 0 },
  "Soul Collector":         { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  // Winter Event Gears (winter update, 2026-12-23)
  "Everfrost Horn":        { str: 0, arc: 5, end: 0, spd: 0, lck: 0 },
  "Vela's Scarf":          { str: 0, arc: 0, end: 4, spd: 0, lck: 0 },
  "Rurik's Whistle":       { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "The Faceless":          { str: 0, arc: 0, end: 5, spd: 0, lck: 0 },
  "Lost Light":            { str: 0, arc: 2, end: 0, spd: 0, lck: 0 },
  "Snowspark Scarf":       { str: 0, arc: 2, end: 0, spd: 0, lck: 2 },
  "Elven Tidings":         { str: 0, arc: 0, end: 0, spd: 2, lck: 2 },
  "Santa's Machinegun":    { str: 3, arc: 0, end: 3, spd: 0, lck: 0 },
  "Snowflake Charm":       { str: 0, arc: 2, end: 0, spd: 2, lck: 0 },
  "Gingerbread Talisman":  { str: 0, arc: 0, end: 5, spd: 0, lck: 0 },
  "Sack of Gifts":         { str: 0, arc: 0, end: 0, spd: 2, lck: 2 },
  "Woven Mistletoe":       { str: 0, arc: 1, end: 3, spd: 0, lck: 0 },
  "Icicle Spine":          { str: 0, arc: 0, end: 2, spd: 0, lck: 1 },
  "Ulfhednar":             { str: 2, arc: 0, end: 2, spd: 0, lck: 0 },
  // Tundra Outskirts Gears (winter update, 2026-12-23)
  "Freeze Ring":           { str: 0, arc: 3, end: 0, spd: 0, lck: 0 },
  "Crystalized Moon":      { str: 1, arc: 0, end: 2, spd: 0, lck: 0 },
  "Frigid Stave":          { str: 2, arc: 2, end: 0, spd: 0, lck: 0 },
  "Alpha Claws":           { str: 2, arc: 0, end: 0, spd: 0, lck: 1 },
  "Mark of the Pack":      { str: 2, arc: 0, end: 2, spd: 0, lck: 0 },
  "Yeti's Paw":            { str: 2, arc: 2, end: 0, spd: 0, lck: 0 },
  "Static Frost":          { str: 0, arc: 1, end: 0, spd: 0, lck: 3 },
  "Blizzard in a Bottle":  { str: 0, arc: 2, end: 0, spd: 2, lck: 0 },
  "Frozen Remains":        { str: 0, arc: 1, end: 3, spd: 0, lck: 0 },
  "Revenant Glacier":      { str: 2, arc: 0, end: 2, spd: 0, lck: 0 },
  "Frosted Slush":         { str: 0, arc: 0, end: 2, spd: 3, lck: 0 },
  "Leaking Core":          { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  // Judge No.42 Gears (winter update, 2026-12-23)
  "Poker Face":            { str: 0, arc: 0, end: 0, spd: 0, lck: 7 },
  "Double or Nothing":     { str: 0, arc: 0, end: 0, spd: 0, lck: 7 },
  "Snake Eyes":            { str: 0, arc: 0, end: 0, spd: 0, lck: 7 },
  "Loaded Die":            { str: 0, arc: 0, end: 0, spd: 0, lck: 4 },
  "Arcane Slots":          { str: 0, arc: 0, end: 0, spd: 0, lck: 7 },
  // Phoenix Gears (winter update, 2026-12-23)
  "Rekindled Coal":        { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "Embernest":             { str: 0, arc: 2, end: 2, spd: 0, lck: 0 },
  "Scorched Wreath":       { str: 0, arc: 2, end: 0, spd: 0, lck: 2 },
  "Pyre Bellows":          { str: 2, arc: 2, end: 0, spd: 0, lck: 0 },
  "Cinder Maw":            { str: 2, arc: 0, end: 0, spd: 2, lck: 0 },
  "Ashen Halo":            { str: 0, arc: 0, end: 0, spd: 0, lck: 4 },
  "Phoenix's Witness":     { str: 0, arc: 2, end: 0, spd: 0, lck: 2 },
  "Undying Charm":         { str: 0, arc: 0, end: 4, spd: 0, lck: 0 },
  "Everlasting Flame":     { str: 0, arc: 4, end: 0, spd: 0, lck: 0 },
  "Blazing Sycophant":     { str: 0, arc: 0, end: 5, spd: 0, lck: 0 },
  "Phoenix's Fury":        { str: 2, arc: 0, end: 0, spd: 2, lck: 0 },
  "Overscorch Rune":       { str: 0, arc: 4, end: 0, spd: 0, lck: 0 },
};

// Gears the game renamed or replaced in place. The share link stores a position,
// so only builds and banks saved by name need this.
const GEAR_RENAMES = { "Lethal Blackjack": "Natural 21" };
window._gearRenames = GEAR_RENAMES;
const gearSeries = {
  "Easter Gears":         ["Rabbit Pelt", "Egg Shelmet", "Chocolate Egg", "Party Egg", "Gleaming Carrot", "Rabbit's Foot"],
  "Winter Solstice Gears":["Snorb", "Elementary Resonance", "Frosty Topper"],
  "Forest":               ["7 Leafed Everthistle", "Shattered Clock Hand", "The Biggest Pebble", "Arbusta Tear", "Parasitic Leech", "Spore Root", "Forest Charm", "Elemental Infuser", "Crystalized Star", "Pathfinder Mark", "Gilded Pouch"],
  "Desert":               ["Crystal Sphere", "Dust Storm", "Golem Rune Core", "Spiked Steel Ball", "Stone Brand", "Ramizcan Idol", "Band of Crushing Force", "Grain Of Balance", "Madseer's Codex", "Impure Crown", "The Last Straw", "Imbued Chains", "Delicate Purse", "Desert Escutcheon"],
  "Deeproot":             ["Cursed Brand", "Narthana's Leaf", "Wicked Crown", "Sanguine Fang", "Coagulated Finger Nail", "Shard of Blight", "Traveler's Lamp", "Expedite Anklet", "Phantom Ooze"],
  "Volcano":              ["Imperial Headband", "Magma Charm", "Vulcan Knuckle", "Dragon Memoir", "Blazing Brand", "Molten Carapace"],
  "Bosses/Minibosses":    ["Gelat Band", "Tear Blood Crystal", "Ptera's Heart", "DeathBeak Dagger", "Blazing Perforator", "Yar'thul's Wrath", "Frostburned Rune", "Vow of Ruin", "Frozen Diadem", "Imbuement Reliquary", "Divine Promise", "Focused Mind", "Aspect of Maladaptation", "Tainted Quiver", "Vainglorious Locket", "The Smallest Boulder", "Eroded Blade", "Dust Devil's Eye", "Open Hand"],
  // APPEND ONLY. _L.gear is Object.values(gearSeries).flat(), so an item's
  // position in this structure IS its share-link id. Inserting into an existing
  // series shifts every gear after it and repoints every link ever generated.
  // New gears go at the end of the last series, or in a new series appended here.
  "Other":                ["Natural 21", "Everbeating Drums"],
  "Withered Grove":       ["Ages Pages", "Blooming Eye", "Crystalline Spike", "Dread Fang", "Empty Blade", "Faded Heirloom", "Infected Skin", "Lucky Horns", "Ring of Heroism", "Shadow Gauntlets"],
  "Halloween Gears":      ["Witch Broom", "Witch Cap", "Stained Mask", "Haunted Cloth", "Spider Hairclip", "Pumpkin Guts", "Ectoplasmic Gel", "Tooth and Nail", "Coiled Cobwebs"],
  "Shade Gears":          ["Broken Compass", "Dark Diary", "Nameless King's Coffin", "Soul Collector"],
  "Winter Event Gears":   ["Everfrost Horn", "Vela's Scarf", "Rurik's Whistle", "The Faceless", "Lost Light", "Snowspark Scarf", "Elven Tidings", "Santa's Machinegun", "Snowflake Charm", "Gingerbread Talisman", "Sack of Gifts", "Woven Mistletoe", "Icicle Spine", "Ulfhednar"],
  "Tundra Outskirts Gears":["Freeze Ring", "Crystalized Moon", "Frigid Stave", "Alpha Claws", "Mark of the Pack", "Yeti's Paw", "Static Frost", "Blizzard in a Bottle", "Frozen Remains", "Revenant Glacier", "Frosted Slush", "Leaking Core"],
  "Judge No.42 Gears":    ["Poker Face", "Double or Nothing", "Snake Eyes", "Loaded Die", "Arcane Slots"],
  "Phoenix Gears":        ["Rekindled Coal", "Embernest", "Scorched Wreath", "Pyre Bellows", "Cinder Maw", "Ashen Halo", "Phoenix's Witness", "Undying Charm", "Everlasting Flame", "Blazing Sycophant", "Phoenix's Fury", "Overscorch Rune"],
};

const gearPickers = document.querySelectorAll(".gear-picker");
gearPickers.forEach(picker => buildGearDropdown(picker, gearSeries));

// --- Gear tier / allocation / trait controls ---
// Built in JS rather than markup so the four slots cannot drift apart, and so
// TRAIT_SLOTS / TRAIT_SLOTS_UNLOCKED stay the single source of truth for how
// many slots exist and how many accept input.
//
// Each slot's box is rebuilt wholesale on change. There is no focused text
// input to lose, and rebuilding keeps the render a pure function of state.
const GEAR_STAT_LABELS = { str: "STR", arc: "ARC", end: "END", spd: "SPD", lck: "LCK" };

function _gtBtn(label, cls, title, onClick, disabled) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = label;
  if (title) b.title = title;
  if (disabled) b.disabled = true;
  else b.addEventListener("click", onClick);
  return b;
}

// Generic gear-spec editor. Renders tier / allocation / trait controls for one
// instance into `box` and calls onChange() after every mutation. The builder
// drives its four gear slots through it; bank.js reuses it for a bank entry via
// window._gearSpecRender, so neither the controls nor the rules are duplicated.
function renderGearSpec(box, inst, onChange, cfg) {
  if (!box || !inst) return;
  const c = cfg || SPEC_GEAR;
  const redraw = () => { renderGearSpec(box, inst, onChange, c); onChange && onChange(); };
  box.innerHTML = "";
  // The editor's styles used to be scoped to #page-builder, which meant the
  // bank - which renders this exact component through window._gearSpecRender -
  // got none of them and collapsed into a column of unstyled selects. The class
  // travels with the component, so it is styled wherever it is rendered.
  box.classList.add("gear-spec");

  const shapes    = gearShapesFor(inst.tier);
  const vals      = gearShapeValues(inst);
  const unset     = gearUnassigned(inst);

  // Tier stepper — suppressed entirely for items that never roll a tier, which
  // would otherwise render a stepper frozen at T0 and read as a bug. Such an
  // item has no allocation either, so only its traits remain.
  if (c.hideTier) { _gtRenderTraitRow(box, inst, c, redraw); return; }
  const tierRow = document.createElement("div");
  tierRow.className = "gt-tier-row";
  tierRow.appendChild(_gtBtn("−", "gt-step", "Lower tier", () => { specSetTier(inst, inst.tier - 1, c); redraw(); }, inst.tier <= 0));
  const tierLbl = document.createElement("span");
  tierLbl.className = "gt-tier-lbl";
  tierLbl.textContent = "T" + inst.tier;
  tierRow.appendChild(tierLbl);
  tierRow.appendChild(_gtBtn("+", "gt-step", "Raise tier", () => { specSetTier(inst, inst.tier + 1, c); redraw(); }, inst.tier >= specMaxTier(c)));

  // Shape picker — only shown when the tier actually offers a choice.
  if (shapes.length > 1) {
    const sel = document.createElement("select");
    sel.className = "gt-shape-pick";
    sel.title = "How this tier's stats are split";
    shapes.forEach((sh, i) => {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = gearShapeLabel(sh);
      sel.appendChild(o);
    });
    sel.value = String(inst.shape);
    sel.addEventListener("change", () => { specSetShape(inst, +sel.value); redraw(); });
    tierRow.appendChild(sel);
  } else if (vals.length) {
    const only = document.createElement("span");
    only.className = "gt-shape-fixed";
    only.textContent = gearShapeLabel(vals);
    tierRow.appendChild(only);
  }

  const leftLbl = document.createElement("span");
  leftLbl.className = "gt-left" + (vals.length && !unset ? " gt-left-done" : "");
  leftLbl.textContent = !vals.length ? "no stats"
    : unset ? "pick " + unset + " stat" + (unset > 1 ? "s" : "")
            : "+" + gearAllocSpent(inst) + " total";
  tierRow.appendChild(leftLbl);
  box.appendChild(tierRow);

  // One picker per shape position. Each holds a fixed value from the shape; you
  // choose which stat receives it. A stat already used by another position is
  // omitted, because the game forbids the same stat appearing twice.
  if (vals.length) {
    const allocRow = document.createElement("div");
    allocRow.className = "gt-alloc-row";
    vals.forEach((v, i) => {
      const cell = document.createElement("div");
      cell.className = "gt-alloc";
      const amt = document.createElement("span");
      amt.className = "gt-alloc-n" + (inst.stats[i] ? " gt-alloc-on" : "");
      amt.textContent = "+" + v;
      cell.appendChild(amt);
      const sel = document.createElement("select");
      sel.className = "gt-stat-pick";
      const none = document.createElement("option");
      none.value = "";
      none.textContent = "—";
      sel.appendChild(none);
      GEAR_ALLOC_STATS.forEach(stat => {
        const takenElsewhere = inst.stats.some((s, j) => j !== i && s === stat);
        if (takenElsewhere) return;
        const o = document.createElement("option");
        o.value = stat;
        o.textContent = GEAR_STAT_LABELS[stat];
        sel.appendChild(o);
      });
      sel.value = inst.stats[i] || "";
      sel.addEventListener("change", () => { specSetStatAt(inst, i, sel.value); redraw(); });
      cell.appendChild(sel);
      allocRow.appendChild(cell);
    });
    box.appendChild(allocRow);
  }

  _gtRenderTraitRow(box, inst, c, redraw);
}

// Trait slots — all of a kind's slots rendered, only the unlocked ones
// interactive. Split out of renderGearSpec so a fixed gear, which skips the tier
// stepper entirely, still gets the identical trait UI.
function _gtRenderTraitRow(box, inst, c, redraw) {
  // Weapons roll no traits at all, so they skip the row entirely rather than
  // leaving an empty one behind.
  if (!c.slots) return;
  const traitIds = traitIdsFor(c);
  const traitRow = document.createElement("div");
  traitRow.className = "gt-trait-row";

  for (let i = 0; i < c.slots; i++) {
    const cell = document.createElement("div");
    cell.className = "gt-trait";
    if (i >= c.unlocked) {
      cell.classList.add("gt-trait-locked");
      cell.title = "This trait slot is locked";
      const lock = document.createElement("span");
      lock.className = "gt-trait-lock";
      lock.textContent = "Locked";
      cell.appendChild(lock);
      traitRow.appendChild(cell);
      continue;
    }
    const sel = document.createElement("select");
    sel.className = "gt-trait-pick";
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "— Trait —";
    sel.appendChild(none);
    // Grouped by family, which is also the orb that rolls the trait.
    const byFamily = {};
    traitIds.forEach(id => {
      const f = gearTraits[id].family || "Other";
      (byFamily[f] = byFamily[f] || []).push(id);
    });
    Object.entries(byFamily).forEach(([fam, ids]) => {
      const grp = document.createElement("optgroup");
      grp.label = fam;
      ids.forEach(id => {
        const o = document.createElement("option");
        o.value = id;
        o.textContent = gearTraits[id].name || id;
        grp.appendChild(o);
      });
      sel.appendChild(grp);
    });
    sel.value = inst.traits[i] ? inst.traits[i].id : "";
    if (inst.traits[i]) {
      const d = gearTraits[inst.traits[i].id];
      if (d) sel.title = d.name + " — " + d.desc + (d.cap ? "  (cap " + d.cap + "%)" : "") +
                         "\n" + _traitReachNote(inst.traits[i].id);
    }
    sel.addEventListener("change", () => { specSetTrait(inst, i, sel.value, c); redraw(); });
    cell.appendChild(sel);

    if (inst.traits[i]) {
      const t = inst.traits[i];
      cell.appendChild(_gtBtn("−", "gt-mini", "Lower trait tier", () => { specSetTraitTier(inst, i, t.tier - 1); redraw(); }, t.tier <= 1));
      const tn = document.createElement("span");
      // A dot marks a trait that moves a number on the panel. Without it the
      // only way to tell a live trait from a planning-only one was to equip it
      // and watch for a readout that never changed.
      const live = !!TRAIT_APPLIES_TO[t.id];
      tn.className = "gt-trait-tier" + (live ? " gt-trait-live" : " gt-trait-plan");
      // Tier plus what it actually grants, so the number means something
      // without opening the Info tab.
      tn.textContent = "T" + t.tier + " " + traitValue(t.id, t.tier) + (live ? " \u2022" : "");
      tn.title = _traitReachNote(t.id);
      cell.appendChild(tn);
      cell.appendChild(_gtBtn("+", "gt-mini", "Raise trait tier", () => { specSetTraitTier(inst, i, t.tier + 1); redraw(); }, t.tier >= MAX_TRAIT_TIER));
    }
    traitRow.appendChild(cell);
  }
  box.appendChild(traitRow);
}

// --- spec mutators (operate on an instance, no slot/DOM knowledge) ---

// Changing tier keeps the stat picks the player already made where the new
// shape still has room for them, so nudging T4 -> T5 doesn't wipe their work.
// The shape index resets, since shape lists differ per tier.
function specSetTier(inst, tier, cfg) {
  inst.tier  = _int(tier, 0, specMaxTier(cfg));
  inst.shape = 0;
  specTrimStats(inst);
}

function specSetShape(inst, shape) {
  inst.shape = _int(shape, 0, gearShapesFor(inst.tier).length - 1);
  specTrimStats(inst);
}

// Drop stat picks beyond the current shape's width, and any duplicate that
// slipped in — a shape's positions must land on distinct stats.
function specTrimStats(inst) {
  const width = gearShapeValues(inst).length;
  const seen  = new Set();
  for (let i = 0; i < MAX_SHAPE_LEN; i++) {
    const s = inst.stats[i];
    if (i >= width || !s || seen.has(s)) { inst.stats[i] = ""; continue; }
    seen.add(s);
  }
}

// Picking a stat another position already holds moves it rather than
// duplicating it, which is friendlier than silently refusing the click.
function specSetStatAt(inst, i, stat) {
  if (i < 0 || i >= MAX_SHAPE_LEN) return;
  if (stat && !GEAR_ALLOC_STATS.includes(stat)) return;
  if (stat) {
    for (let j = 0; j < MAX_SHAPE_LEN; j++) if (j !== i && inst.stats[j] === stat) inst.stats[j] = "";
  }
  inst.stats[i] = stat || "";
}

function specSetTrait(inst, i, id, cfg) {
  const c = cfg || SPEC_GEAR;
  if (i >= c.unlocked) return;
  const ok = id && gearTraits[id] && (c.allowGearOnly || !gearTraits[id].gearOnly);
  inst.traits[i] = ok ? { id, tier: 1 } : null;
}

function specSetTraitTier(inst, i, tier) {
  const t = inst.traits[i];
  if (!t) return;
  t.tier = _int(tier, 1, MAX_TRAIT_TIER);
}

// --- builder's four gear slots ---

function renderGearTierBox(slot) {
  const picker = document.getElementById(_gearSlotIds[slot]);
  const box    = document.getElementById("gear-tier-" + (slot + 1));
  if (!picker || !box) return;
  const hasGear = !!picker.value;
  box.classList.toggle("gt-empty", !hasGear);
  // An empty slot keeps its box in the layout but takes no input — otherwise
  // the four gear rows would jump around as items are picked and cleared.
  if (!hasGear) { box.innerHTML = ""; return; }
  const onChange = () => {
    renderUniqueTierRow(box, gearInstances[slot], picker.value);   // the redraw dropped it
    updatePecents();
    if (typeof autoSave === "function") autoSave();
  };
  // Fixed items grant their base stats and nothing else, so the editor has
  // nothing to draw. Labelled rather than left blank, so an empty box reads as
  // "this item has no rolls" instead of looking like the controls failed.
  // Tier, allocation and traits are normalised here as well as on load, so
  // switching an already-rolled gear into a fixed one cannot leave stale values
  // behind to be packed into a share link.
  if (!gearHasTiers(picker.value)) {
    const inst = gearInstances[slot];
    inst.tier = 0;
    inst.shape = 0;
    inst.stats.fill("");
    inst.traits.fill(null);
    renderGearSpec(box, inst, onChange, SPEC_GEAR_FIXED);
    const note = document.createElement("div");
    note.className = "gt-untiered";
    note.textContent = "Fixed item — no tier or traits";
    box.insertBefore(note, box.firstChild);
    renderUniqueTierRow(box, gearInstances[slot], picker.value);
    return;
  }
  renderGearSpec(box, gearInstances[slot], onChange);
  renderUniqueTierRow(box, gearInstances[slot], picker.value);
}

// The U0..Un picker for an item with Unique Tiers (§ UNIQUE TIERS), put at the
// top of its slot's box. A pick changes which effects apply, so everything that
// reads them is redrawn.
function renderUniqueTierRow(box, inst, name) {
  if (!box) return;
  // renderGearSpec redraws the box on every tier click, so this is re-run after
  // each change and replaces its own row rather than stacking a second one.
  box.querySelectorAll(":scope > .gt-ut-row").forEach(r => r.remove());
  if (!inst || !hasUniqueTiers(name)) return;
  const max = UNIQUE_TIER_MAX[name];
  const cur = uniqueTierOf(inst, name);
  const row = document.createElement("div");
  row.className = "gt-ut-row";
  const lbl = document.createElement("span");
  lbl.className = "gt-ut-lbl";
  lbl.textContent = "Unique";
  lbl.title = "Unique Tier: which of this item's effects your copy has unlocked";
  row.appendChild(lbl);
  for (let u = 0; u <= max; u++) {
    const b = _gtBtn("U" + u, "gt-ut-btn" + (u === cur ? " active" : ""), "Unique Tier " + u,
                     () => { inst.ut = u; onUniqueTierChanged(); }, false);
    b.setAttribute("aria-pressed", u === cur ? "true" : "false");
    row.appendChild(b);
  }
  box.insertBefore(row, box.firstChild);
}

function onUniqueTierChanged() {
  renderAllGearTierBoxes();
  renderMoves();
  renderGearInfo();
  updatePecents();
  if (typeof autoSave === "function") autoSave();
}

function renderAllGearTierBoxes() {
  gearInstances.forEach((_, i) => renderGearTierBox(i));
  renderArtifactTierBox();
  weaponInstances.forEach((_, i) => renderWeaponTierBox(i));
}

// --- the two weapon slots ---
// Same editor as gear, minus traits and capped at the weapon's own ceiling (T4,
// T6 for Candy and Ghostgrave). Untiered weapon families get no box at all, so
// the slot looks exactly as it did before this existed.
const _weaponTierBoxIds = ["weapon-tier-main", "weapon-tier-off"];

function renderWeaponTierBox(slot) {
  const picker = document.getElementById(_weaponSlotIds[slot]);
  const box    = document.getElementById(_weaponTierBoxIds[slot]);
  if (!picker || !box) return;
  const tiered = weaponHasTiers(picker.value);
  // A weapon with Unique Tiers but no stat tier (Timelocked) shows its box with
  // the Unique Tier picker alone.
  const unique = hasUniqueTiers(picker.value);
  box.classList.toggle("gt-empty", !tiered && !unique);
  box.classList.toggle("gt-hidden", !tiered && !unique);
  if (!tiered) {
    box.innerHTML = "";
    if (unique) { box.classList.add("gear-spec"); renderUniqueTierRow(box, weaponInstances[slot], picker.value); }
    return;
  }
  renderGearSpec(box, weaponInstances[slot], () => {
    renderUniqueTierRow(box, weaponInstances[slot], picker.value);   // the redraw dropped it
    updatePecents();
    if (typeof autoSave === "function") autoSave();
  }, specForWeaponName(picker.value));
  renderUniqueTierRow(box, weaponInstances[slot], picker.value);
}

// A different weapon is a different physical copy, so its tier and allocation
// reset — same rule as swapping a gear or artifact.
const _weaponLastNames = _weaponSlotIds.map(() => "");

function onWeaponSwapped(picker) {
  const slot = _weaponSlotIds.indexOf(picker.id);
  if (slot < 0) return;
  const name = picker.value || "";
  if (name !== _weaponLastNames[slot]) {
    resetWeaponInstance(slot);
    _weaponLastNames[slot] = name;
  }
  renderWeaponTierBox(slot);
}

// Adopt weapon instances from a loaded build (share link, saved build, autosave).
// The pickers are set first, so each slot is clamped to its own weapon's ceiling.
function setWeaponInstances(list) {
  weaponInstances.forEach((_, i) => {
    const name = document.getElementById(_weaponSlotIds[i])?.value || "";
    weaponInstances[i] = clampGearInstance(Array.isArray(list) ? list[i] : null, specForWeaponName(name));
    _weaponLastNames[i] = name;
    renderWeaponTierBox(i);
  });
}

// --- the single artifact slot ---
// Same editor, different config: 2 trait slots, both usable, and gear-only
// traits are filtered out of the picker.
function renderArtifactTierBox() {
  const picker = document.getElementById("artifact-picker");
  const box    = document.getElementById("artifact-tier-box");
  if (!picker || !box) return;
  const has = !!picker.value;
  box.classList.toggle("gt-empty", !has);
  if (!has) { box.innerHTML = ""; return; }
  renderGearSpec(box, artifactInstance, () => {
    updatePecents();
    if (typeof autoSave === "function") autoSave();
  }, SPEC_ARTIFACT);
}

// A different artifact is a different physical copy, so its tier and traits
// reset — same rule as swapping a gear.
let _artifactLastName = "";
function onArtifactSwapped() {
  const name = document.getElementById("artifact-picker")?.value || "";
  if (name !== _artifactLastName) {
    artifactInstance = makeGearInstance(SPEC_ARTIFACT);
    _artifactLastName = name;
  }
  renderArtifactTierBox();
}

// Last name seen in each slot, so a swap can be told from a re-pick of the same
// item. The picker stays the single source of truth for what is equipped; this
// only exists to answer "did it change?".
const _gearLastNames = _gearSlotIds.map(() => "");

// A different item in the slot is a different physical copy, so its tier,
// allocation and traits reset. Re-picking the same gear leaves them alone.
function onGearSlotSwapped(picker) {
  const slot = _gearSlotIds.indexOf(picker.id);
  if (slot < 0) return;
  const name = picker.value || "";
  if (name !== _gearLastNames[slot]) {
    resetGearInstance(slot);
    _gearLastNames[slot] = name;
  }
  renderGearTierBox(slot);
}

// Adopt instances from a loaded build (share link, saved build, autosave).
function setGearInstances(list) {
  gearInstances.forEach((_, i) => {
    const name = document.getElementById(_gearSlotIds[i])?.value || "";
    // Clamped against the config for whatever is actually in the slot, so a link
    // claiming a T6 roll on a fixed gear loses it rather than importing it.
    gearInstances[i] = clampGearInstance(Array.isArray(list) ? list[i] : null, specForGearName(name));
    _gearLastNames[i] = name;
  });
  renderAllGearTierBoxes();
}

renderAllGearTierBoxes();

// Shared with bank.js so a bank gear entry is edited by the same controls and
// the same rules as a builder slot. The bank popout renders without builder.js,
// so bank.js treats these as optional and formats its own row labels.
window._gearSpecRender = renderGearSpec;
window._gearSpecNew    = makeGearInstance;
window._gearSpecClamp  = clampGearInstance;
// Per-item config lookup, so a bank row for a fixed gear gets the same tier-less
// editor and restricted stat choice the builder slot shows.
window._gearSpecFor    = specForGearName;

// --- Weapons ---
// mainWeaponSeries: weapons for the main hand slot
// offhandSeries: weapons for the off-hand slot (different items)
// weaponMoves: shared passive lookup for any weapon by name

const mainWeaponSeries = {
  "Ferrus": {
    "Ferrus Sword":      { type: "Sword" },
    "Old Staff":         { type: "Staff" },
    "Ferrus Dagger":     { type: "Dagger" },
    "Ferrus Cestus":     { type: "Gauntlets" },
    "Ferrus Spear":      { type: "Spear" },
    "Ferrus Axe":        { type: "Axe" },
    "Ferrus Tenderizer": { type: "Hammer" },
  },
  "Blacksteel": {
    "Blacksteel Sabre": { type: "Sword" },
    "Blacksteel Staff": { type: "Staff" },
    "Blacksteel Knife": { type: "Dagger" },
    "Blacksteel Claws": { type: "Gauntlets" },
    "Blacksteel Spear": { type: "Spear" },
    "Blacksteel Axe":   { type: "Axe" },
    "Greatsword":       { type: "Greatsword" },
  },
  "Jade": {
    "Jade Broadsword":  { type: "Sword" },
    "Jade Prayerstaff": { type: "Staff" },
  },
  "Corealloy": {
    "Corealloy Manadagger": { type: "Dagger" },
    "Corealloy Manaclaws":  { type: "Gauntlets" },
    "Corealloy Manablade":  { type: "Greatsword" },
  },
  "Dragon": {
    "Dragontooth Blade":    { type: "Sword" },
    "Dragontooth Staff":    { type: "Staff" },
    "Dragontooth Dagger":   { type: "Dagger" },
    "Dragonbone Gauntlets": { type: "Gauntlets" },
    "Dragonbone Spear":     { type: "Spear" },
    "Dragonpyre Axe":       { type: "Axe" },
    "Dragonbone Hammer":    { type: "Hammer" },
  },
  "Blight": {
    "Blightrock Sword":     { type: "Sword" },
    "Blightwood Staff":     { type: "Staff" },
    "Blightrock Dagger":    { type: "Dagger" },
    "Blightrock Gauntlets": { type: "Gauntlets" },
    "Blightrock Spear":     { type: "Spear" },
  },
  "Sun": {
    "Sun Sword":      { type: "Sword" },
    "Sun Staff":      { type: "Staff" },
    "Sun Dagger":     { type: "Dagger" },
    "Sun Spear":      { type: "Spear" },
    "Sun Greatsword": { type: "Greatsword" },
  },
  "Darkblood": {
    "Darkblood Sword":  { type: "Sword" },
    "Darkblood Staff":  { type: "Staff" },
    "Darkblood Dagger": { type: "Dagger" },
    "Darkblood Cestus": { type: "Gauntlets" },
    "Darkblood Spear":  { type: "Spear" },
    "Darkblood Hexer":  { type: "Greatsword" },
  },
  "Sandstone": {
    "Sandstone Staff":     { type: "Staff" },
    "Sandstone Dagger":    { type: "Dagger" },
    "Sandstone Gauntlets": { type: "Gauntlets" },
    "Sandstone Spear":     { type: "Spear" },
    "Sandstone Axe":       { type: "Axe" },
    "Sandstone Hammer":    { type: "Hammer" },
  },
  "Primordial": {
    "Primordial Sword":      { type: "Sword" },
    "Primordial Greatsword": { type: "Greatsword" },
    "Primordial Staff":      { type: "Staff" },
    "Primordial Dagger":     { type: "Dagger" },
    "Primordial Gauntlets":  { type: "Gauntlets" },
    "Primordial Spear":      { type: "Spear" },
    "Primordial Axe":        { type: "Axe" },
    "Primordial Hammer":     { type: "Hammer" },
  },
  "Icerind": {
    "Icerind Sword":      { type: "Sword" },
    "Icerind Staff":      { type: "Staff" },
    "Icerind Sai":        { type: "Dagger" },
    "Icerind Cestus":     { type: "Gauntlets" },
    "Icerind Spear":      { type: "Spear" },
    "Icerind Greatsword": { type: "Greatsword" },
  },
  "Ivory": {
    "Ivory Sword":      { type: "Sword" },
    "Ivory Dagger":     { type: "Dagger" },
    "Ivory Spear":      { type: "Spear" },
    "Ivory Axe":        { type: "Axe" },
    "Ivory Hammer":     { type: "Hammer" },
    "Ivory Greatsword": { type: "Greatsword" },
  },
  "Unique": {
    "Vastic Glaive":      { type: "Spear" },
    "Star-Seeing Hammer": { type: "Hammer" },
  },
  "Candy": {
    "Candy Corn Sword":      { type: "Sword" },
    "Pop Greatsword":        { type: "Greatsword" },
    "Smarties Spear":        { type: "Spear" },
    "Lollistaff":            { type: "Staff" },
    "Jolly Dagger":          { type: "Dagger" },
    "Choco Axe":             { type: "Axe" },
    "Rock Candy Hammer":     { type: "Hammer" },
    "Caramel Fists":         { type: "Gauntlets" },
  },
  "Ghostgrave": {
    "Ghostgrave Sword":      { type: "Sword" },
    "Ghostgrave Greatsword": { type: "Greatsword" },
    "Ghostgrave Spear":      { type: "Spear" },
    "Ghostgrave Staff":      { type: "Staff" },
    "Ghostgrave Dagger":     { type: "Dagger" },
    "Ghostgrave Scythe":     { type: "Axe" },
    "Ghostgrave War Scythe": { type: "Hammer" },
    "Ghostgrave Gauntlets":  { type: "Gauntlets" },
  },
  // Shade boss drops (2026-12). Appended last: share links index weapons by position.
  "Timelocked": {
    "Timelocked Steel":      { type: "Sword" },
    "Timelocked Sanctuary":  { type: "Staff" },
    "Timelocked Fragment":   { type: "Dagger" },
    "Timelocked Crater":     { type: "Gauntlets" },
    "Timelocked Sky":        { type: "Spear" },
    "Timelocked Moon":       { type: "Axe" },
    "Timelocked Epoch":      { type: "Hammer" },
    "Timelocked Monolith":   { type: "Greatsword" },
  },
  // Winter update (2026-12-23). The patch notes describe the seven sets but not the
  // weapons in them, so each set is one entry until their names are known.
  "Winter Update Sets": {
    "Snowchime Weapon":          { type: "Any type" },
    "Emberwrought Weapon":       { type: "Any type" },
    "Ashreaped Weapon":          { type: "Any type" },
    "Cinderscorn Weapon":        { type: "Any type" },
    "Wildcard Weapon":           { type: "Any type" },
    "Deathbloom Weapon":         { type: "Any type" },
    "Shadow Deathbloom Weapon":  { type: "Any type" },
  },
  // One bow for each set that has an arrow ("20 new bows and arrows"). Only the
  // Wildcard Bow's name is confirmed; the others take their arrow's name.
  "Bows": {
    "Ferrus Bow":            { type: "Bow" },
    "Blacksteel Bow":        { type: "Bow" },
    "Corealloy Bow":         { type: "Bow" },
    "Dragonbone Bow":        { type: "Bow" },
    "Blightwood Bow":        { type: "Bow" },
    "Sun Bow":               { type: "Bow" },
    "Darkblood Bow":         { type: "Bow" },
    "Sandstone Bow":         { type: "Bow" },
    "Primordial Bow":        { type: "Bow" },
    "Icerind Bow":           { type: "Bow" },
    "Ivory Bow":             { type: "Bow" },
    "Candykiller Bow":       { type: "Bow" },
    "Ghostgrave Bow":        { type: "Bow" },
    "Timelocked Bow":        { type: "Bow" },
    "Wildcard Bow":          { type: "Bow" },
    "Deathbloom Bow":        { type: "Bow" },
    "Snowchime Bow":         { type: "Bow" },
    "Ashreaped Bow":         { type: "Bow" },
    "Cinderscorn Bow":       { type: "Bow" },
    "Emberwrought Bow":      { type: "Bow" },
    "Shadow Deathbloom Bow": { type: "Bow" },
  },
};

const offhandSeries = {
  "Shields": {
    "Targe":              { type: "Shield" },
    "Ferrus Towershield": { type: "Shield" },
    "Dragonflame Shield": { type: "Shield" },
    "Slimy Buckler":      { type: "Shield" },
    "Icerind Shield":     { type: "Shield" },
    "Sandstone Shield":   { type: "Shield" },
    "Primordial Shield":  { type: "Shield" },
    "Ivory Shield":       { type: "Shield" },
    "Thoreo":             { type: "Shield" },
    "Ghostgrave Shield":  { type: "Shield" },
  },
  // Winter update (2026-12-25): for the bow classes. A new off-hand item goes in a
  // series after this one: share links index weapons by position.
  "Arrows": {
    "Ferrus Arrow":             { type: "Arrow" },
    "Blacksteel Arrow":         { type: "Arrow" },
    "Corealloy Arrow":          { type: "Arrow" },
    "Dragonbone Arrow":         { type: "Arrow" },
    "Blightwood Arrow":         { type: "Arrow" },
    "Sun Arrow":                { type: "Arrow" },
    "Darkblood Arrow":          { type: "Arrow" },
    "Sandstone Arrow":          { type: "Arrow" },
    "Primordial Arrow":         { type: "Arrow" },
    "Icerind Arrow":            { type: "Arrow" },
    "Ivory Arrow":              { type: "Arrow" },
    "Candykiller Arrow":        { type: "Arrow" },
    "Ghostgrave Arrow":         { type: "Arrow" },
    "Timelocked Arrow":         { type: "Arrow" },
    "Wildcard Arrow":           { type: "Arrow" },
    "Deathbloom Arrow":         { type: "Arrow" },
    "Snowchime Arrow":          { type: "Arrow" },
    "Ashreaped Arrow":          { type: "Arrow" },
    "Cinderscorn Arrow":        { type: "Arrow" },
    "Emberwrought Arrow":       { type: "Arrow" },
    "Shadow Deathbloom Arrow":  { type: "Arrow" },
  },
};

// --- Shared weapon passives ---
function mkPassive(name, effect) {
  return { slot: "", level: 1, type: "Passive", name, quote: "", effect };
}

const blacksteelPassive = mkPassive("Blacksteel", "Grants a 10% damage buff.");
const jadePassive       = mkPassive("Jade",        "Increases incoming and outgoing healing by a flat 30%.");
const corealloyPassive  = mkPassive("Corealloy",   "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 5% damage buff per Energy. (calculated after Energy consumption of moves)\n\nWeapon color changes with your soul color.");
const dragonPassive     = mkPassive("Dragon",      "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 15% damage buff if the enemy has the Burn status effect.");
const blightPassive     = mkPassive("Blight",      "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 20% damage buff if the enemy has the Weakened and/or Vulnerable status effect. (does not stack)\n\nApplies 2 stacks of Cursed per hit if the enemy has the Weakened and/or Vulnerable status effect. (guaranteed, does not stack)");
const sunPassive        = mkPassive("Sun",         "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants your attacks a 10% chance to increase your Defense for 3 turns and a 20% chance to decrease the enemy's Defense by 10% for 3 turns. The Defense Down applies to the hit which triggers it.");
const sunDaggerPassive   = mkPassive("Sun",        "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants your attacks a 10% chance to increase your Defense for 3 turns and a 20% chance to decrease the enemy's Defense by 10% for 3 turns. The Defense Down applies to the hit which triggers it. (bugged)");
const darkbloodPassive    = mkPassive("Darkblood",  "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 10% damage buff.\n\nShares status effects applied to you with the attacker. (does not work on Metrom's Vessel)");
const sandstoneWepPassive = mkPassive("Sandstone",  "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants your attacks a 20% chance to apply 2 Sundered.");
const primordialWepPassive = mkPassive("Primordial", "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 20% damage buff.\n\nHas a chance to apply the Soulless status effect on hit. (currently does nothing)");
const icerindWepPassive    = mkPassive("Icerind",    "Allows the use of Sword locked skills.\n\nGrants a 20% damage buff if the enemy has the Cold status effect.\n\nGrants your attacks a ?% chance to apply Cold.");
const candyWepPassive      = mkPassive("Candy",      "Increases your HP regen by 1.5x.\n\nGain a damage boost equal to your current HP regen % x2. (capped at 25%)");
const ghostgraveWepPassive = mkPassive("Ghostgrave", "Deal increased damage based off of how much your HP % has changed in the last 2 turns.\n\nGrants your attacks a 20% chance to apply 3 stacks of Blind.\n\nDeal 10% more damage to enemies with the Blind status effect.");
// Timelocked: effects unlock by Unique Tier (U0-U3). The U1 line is what
// parseDmgBonus reads as the +10% DMG calc row (switch it on at U1+ when the
// enemy has Subspace); the cooldown effects (U2, U3) compute nothing here.
const timelockedWepPassive = mkPassive("Timelocked", "Allows the use of weapon locked skills in respect to their weapon type.\n\nU0: 15% chance to apply 3 stacks of Subspace. (Subspace: each stack gives the enemy's skills that cost less than 2 energy a 2.5% chance to fail, capped at 15% / 7 stacks.)\n\nU1: Deal 10% more damage and have +10% Proc Chance against enemies with stacks of Subspace.\n\nU2: Using a move has a 20% chance to reduce its cooldown by 1 turn, at the cost of its energy increasing by 1.\n\nU3: All moves have their cooldowns reduced by 1 turn if the enemy has more than 6 stacks of Subspace.");
// Winter update sets (2026-12-23).
const snowchimeWepPassive = mkPassive("Snowchime", "Allows the use of weapon locked skills in respect to their weapon type.\n\nYour hits have a 15% chance to apply 2 stacks of Freezing. At 10 Freezing, 10 stacks are used up and the enemy's next move costing 2 or more energy is locked for 3 turns.");
const emberwroughtWepPassive = mkPassive("Emberwrought", "Allows the use of weapon locked skills in respect to their weapon type.\n\nGrants a 25% damage buff if the attack applies any Burn, or 35% if it applies Ghostflame.\n\nAlso has a 10% chance to apply 2 stacks of Burn.");
const ashreapedWepPassive = mkPassive("Ashreaped", "Allows the use of weapon locked skills in respect to their weapon type.\n\nYour hits have a 15% chance to apply 2 stacks of Cinderflame.\n\nWhile the target has Cinderflame, you have a chance to land a bonus hit for 33% of the attack's damage. The chance is half of the Burning stacks on the enemy, up to 25%.");
const cinderscornWepPassive = mkPassive("Cinderscorn", "Allows the use of weapon locked skills in respect to their weapon type.\n\nYour hits build up Lesser Kindling on the enemy based on your base damage. Crits add 30% more of it.\n\nGrants a 20% damage buff.");
const wildcardWepPassive = mkPassive("Wildcard", "Allows the use of weapon locked skills in respect to their weapon type.\n\nApplies Fated depending on the energy you have right before paying for a damage move:\n\n• 0: 10 to the target, 3 to you\n• 1: 8 to the target, 3 to you\n• 2: 8 to the target, 2 to you\n• 3: 10 to the target, 1 to you\n• 4: 15 to the target, 2 to you\n• 5: 18 to the target, and a 10% damage or DR boost\n• 6: 25 to the target, and a 10% damage and DR boost for 3 turns\n\nEvery energy used beyond this point applies 5 more.");
const deathbloomWepPassive = mkPassive("Deathbloom", "Allows the use of weapon locked skills in respect to their weapon type.\n\nEach move plants a Seed in its target. Each Seed gives you a +5% damage buff.\n\nAt 5 Seeds, or when the target dies, they bloom: your party heals 2% max HP per Seed, or 4% if the target died. Extra healing becomes Shield HP, up to 20% of max HP.\n\nGives you Seed Throw, which throws a Seed at an enemy.\n\nIn a Corruption Form: also spends up to 100 Corrupt Power for up to a +20% damage buff for 3 turns, and gives 5 Corrupt Energy per turn for 5 turns.");
const shadowDeathbloomWepPassive = mkPassive("Shadow Deathbloom", "Allows the use of weapon locked skills in respect to their weapon type.\n\nEach move plants a Seed in you, up to 5. Each one gives a +4% damage buff but drinks 1% of your current HP per turn.\n\nWhen you drop below 30% health they bloom: each Seed heals you for 4% max HP and deals 3 base Dark damage, split between all enemies.\n\nGives you Seed Throw, which throws a Seed at an enemy.\n\nIn a Corruption Form: also spends up to 100 Corrupt Power for up to a +20% damage buff for 3 turns, and gives 5 Corrupt Energy per turn for 5 turns.\n\nA thrown Seed counts as your own and does not drink your HP.");
const arrowPassive = mkPassive("Arrow", "Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge.\n\nWhat an arrow does by itself is not known yet, so it changes no numbers here.");
const ivoryWepPassive      = mkPassive("Ivory",     "Allows the use of weapon locked skills in respect to their weapon type.\n\nIncreases your luck stat by X amount.\n\nCritical attacks have a ~15% chance to grant you 1 energy and heal you by 5% of your max hp. (can only happen twice in one turn)");

function w(passive) { return { learns: passive ? [passive] : [] }; }

const weaponMoves = {
  // Ferrus (no passive)
  "Ferrus Sword":      w(null),
  "Old Staff":         w(null),
  "Ferrus Dagger":     w(null),
  "Ferrus Cestus":     w(null),
  "Ferrus Spear":      w(null),
  "Ferrus Axe":        w(null),
  "Ferrus Tenderizer": w(null),
  // Blacksteel
  "Blacksteel Sabre":  w(blacksteelPassive),
  "Blacksteel Staff":  w(blacksteelPassive),
  "Blacksteel Knife":  w(blacksteelPassive),
  "Blacksteel Claws":  w(blacksteelPassive),
  "Blacksteel Spear":  w(blacksteelPassive),
  "Blacksteel Axe":    w(blacksteelPassive),
  "Greatsword":        w(blacksteelPassive),
  // Jade
  "Jade Broadsword":   w(jadePassive),
  "Jade Prayerstaff":  w(jadePassive),
  // Shields (unique passives)
  "Targe":              { learns: [mkPassive("Targe",              "Grants a 20% Damage Reduction.")] },
  "Ferrus Towershield": { learns: [mkPassive("Ferrus Towershield", "Grants a 40% Damage Reduction.")] },
  "Dragonflame Shield": { learns: [mkPassive("Dragonflame Shield", "Grants a 30% Damage Reduction.\n\nReflects incoming melee damage by 200%.")] },
  "Slimy Buckler":      { learns: [mkPassive("Slimy Buckler",      "Grants a 15% Damage Reduction.\n\nApplies 2 Weakened and 1 Blindness upon blocking a Melee attack. Does not stack with Slimy Shield passive (Lentum passive).")] },
  "Icerind Shield":     { learns: [mkPassive("Icerind Shield",     "Grants a 30% Damage Reduction.\n\nApplies 2 stacks of Cold upon blocking a melee attack.")] },
  "Sandstone Shield":   { learns: [mkPassive("Sandstone Shield",   "Grants a 30% Damage Reduction.")] },
  "Primordial Shield":  { learns: [mkPassive("Primordial Shield",  "Grants a ~15% Damage Reduction.")] },
  "Ivory Shield":       { learns: [mkPassive("Ivory Shield",       "Grants a 30% Damage Reduction.")] },
  // Corealloy
  "Corealloy Manadagger": w(corealloyPassive),
  "Corealloy Manaclaws":  w(corealloyPassive),
  "Corealloy Manablade":  w(corealloyPassive),
  // Dragon
  "Dragontooth Blade":    w(dragonPassive),
  "Dragontooth Staff":    w(dragonPassive),
  "Dragontooth Dagger":   w(dragonPassive),
  "Dragonbone Gauntlets": w(dragonPassive),
  "Dragonbone Spear":     w(dragonPassive),
  "Dragonpyre Axe":       w(dragonPassive),
  "Dragonbone Hammer":    w(dragonPassive),
  // Blight
  "Blightrock Sword":     w(blightPassive),
  "Blightwood Staff":     w(blightPassive),
  "Blightrock Dagger":    w(blightPassive),
  "Blightrock Gauntlets": w(blightPassive),
  "Blightrock Spear":     w(blightPassive),
  // Sun
  "Sun Sword":      w(sunPassive),
  "Sun Staff":      w(sunPassive),
  "Sun Dagger":     w(sunDaggerPassive),
  "Sun Spear":      w(sunPassive),
  "Sun Greatsword": w(sunPassive),
  // Darkblood
  "Darkblood Sword":   w(darkbloodPassive),
  "Darkblood Staff":   w(darkbloodPassive),
  "Darkblood Dagger":  w(darkbloodPassive),
  "Darkblood Cestus":  w(darkbloodPassive),
  "Darkblood Spear":   w(darkbloodPassive),
  "Darkblood Hexer":   w(darkbloodPassive),
  // Sandstone
  "Sandstone Staff":    w(sandstoneWepPassive),
  "Sandstone Dagger":   w(sandstoneWepPassive),
  "Sandstone Gauntlets":w(sandstoneWepPassive),
  "Sandstone Spear":    w(sandstoneWepPassive),
  "Sandstone Axe":      w(sandstoneWepPassive),
  "Sandstone Hammer":    w(sandstoneWepPassive),
  // Primordial
  "Primordial Sword":      w(primordialWepPassive),
  "Primordial Greatsword": w(primordialWepPassive),
  "Primordial Staff":      w(primordialWepPassive),
  "Primordial Dagger":     w(primordialWepPassive),
  "Primordial Gauntlets":  w(primordialWepPassive),
  "Primordial Spear":      w(primordialWepPassive),
  "Primordial Axe":        w(primordialWepPassive),
  "Primordial Hammer":     w(primordialWepPassive),
  // Icerind
  "Icerind Sword":      w(icerindWepPassive),
  "Icerind Staff":      w(icerindWepPassive),
  "Icerind Sai":        w(icerindWepPassive),
  "Icerind Cestus":     w(icerindWepPassive),
  "Icerind Spear":      w(icerindWepPassive),
  "Icerind Greatsword": w(icerindWepPassive),
  // Ivory
  "Ivory Sword":      w(ivoryWepPassive),
  "Ivory Dagger":     w(ivoryWepPassive),
  "Ivory Spear":      w(ivoryWepPassive),
  "Ivory Axe":        w(ivoryWepPassive),
  "Ivory Hammer":     w(ivoryWepPassive),
  "Ivory Greatsword": w(ivoryWepPassive),
  // Unique
  "Vastic Glaive":      { learns: [mkPassive("Vastic Glaive", "Allows the use of Spear locked skills.\n\nOn hit, you have a 12.5% chance to proc a random effect based on your highest stat. (16.6% if Vastayan)\n\nSTR — Places a bomb on the enemy: 7 base damage with STR/75, affected by your damage buffs. Can kill, cannot crit.\nARC — The same bomb, 7 base damage with STR/75. It can now kill too.\nEND — Heals you for 5% of your max HP, affected by incoming and outgoing healing, up to 20% of your HP. 5 turn cooldown.\nLCK — +30% crit chance for 4 turns, up to 3 stacks.\nSPD — +25 to every stat except Speed for 3 turns.")] },
  "Star-Seeing Hammer": { learns: [mkPassive("Star-Seeing Hammer", "Allows the use of Hammer locked skills.\n\nDoes nothing.")] },
  // Candy
  "Candy Corn Sword":      w(candyWepPassive),
  "Pop Greatsword":        w(candyWepPassive),
  "Smarties Spear":        w(candyWepPassive),
  "Lollistaff":            w(candyWepPassive),
  "Jolly Dagger":          w(candyWepPassive),
  "Choco Axe":             w(candyWepPassive),
  "Rock Candy Hammer":     w(candyWepPassive),
  "Caramel Fists":         w(candyWepPassive),
  // Ghostgrave
  "Ghostgrave Sword":      w(ghostgraveWepPassive),
  "Ghostgrave Greatsword": w(ghostgraveWepPassive),
  "Ghostgrave Spear":      w(ghostgraveWepPassive),
  "Ghostgrave Staff":      w(ghostgraveWepPassive),
  "Ghostgrave Dagger":     w(ghostgraveWepPassive),
  "Ghostgrave Scythe":     w(ghostgraveWepPassive),
  "Ghostgrave War Scythe": w(ghostgraveWepPassive),
  "Ghostgrave Gauntlets":  w(ghostgraveWepPassive),
  // Timelocked
  "Timelocked Steel":      w(timelockedWepPassive),
  "Timelocked Sanctuary":  w(timelockedWepPassive),
  "Timelocked Fragment":   w(timelockedWepPassive),
  "Timelocked Crater":     w(timelockedWepPassive),
  "Timelocked Sky":        w(timelockedWepPassive),
  "Timelocked Moon":       w(timelockedWepPassive),
  "Timelocked Epoch":      w(timelockedWepPassive),
  "Timelocked Monolith":   w(timelockedWepPassive),
  // Winter update sets
  "Snowchime Weapon":        w(snowchimeWepPassive),
  "Emberwrought Weapon":     w(emberwroughtWepPassive),
  "Ashreaped Weapon":        w(ashreapedWepPassive),
  "Cinderscorn Weapon":      w(cinderscornWepPassive),
  "Wildcard Weapon":         w(wildcardWepPassive),
  "Deathbloom Weapon":       w(deathbloomWepPassive),
  "Shadow Deathbloom Weapon":w(shadowDeathbloomWepPassive),
  // Bows: each has its set's passive.
  "Ferrus Bow":            w(null),
  "Blacksteel Bow":        w(blacksteelPassive),
  "Corealloy Bow":         w(corealloyPassive),
  "Dragonbone Bow":        w(dragonPassive),
  "Blightwood Bow":        w(blightPassive),
  "Sun Bow":               w(sunPassive),
  "Darkblood Bow":         w(darkbloodPassive),
  "Sandstone Bow":         w(sandstoneWepPassive),
  "Primordial Bow":        w(primordialWepPassive),
  "Icerind Bow":           w(icerindWepPassive),
  "Ivory Bow":             w(ivoryWepPassive),
  "Candykiller Bow":       w(candyWepPassive),
  "Ghostgrave Bow":        w(ghostgraveWepPassive),
  "Timelocked Bow":        w(timelockedWepPassive),
  "Wildcard Bow":          w(wildcardWepPassive),
  "Deathbloom Bow":        w(deathbloomWepPassive),
  "Snowchime Bow":         w(snowchimeWepPassive),
  "Ashreaped Bow":         w(ashreapedWepPassive),
  "Cinderscorn Bow":       w(cinderscornWepPassive),
  "Emberwrought Bow":      w(emberwroughtWepPassive),
  "Shadow Deathbloom Bow": w(shadowDeathbloomWepPassive),
  // Arrows: what one does by itself is not published, so none computes anything.
  "Ferrus Arrow":             w(arrowPassive),
  "Blacksteel Arrow":         w(arrowPassive),
  "Corealloy Arrow":          w(arrowPassive),
  "Dragonbone Arrow":         w(arrowPassive),
  "Blightwood Arrow":         w(arrowPassive),
  "Sun Arrow":                w(arrowPassive),
  "Darkblood Arrow":          w(arrowPassive),
  "Sandstone Arrow":          w(arrowPassive),
  "Primordial Arrow":         w(arrowPassive),
  "Icerind Arrow":            w(arrowPassive),
  "Ivory Arrow":              w(arrowPassive),
  "Candykiller Arrow":        w(arrowPassive),
  "Ghostgrave Arrow":         w(arrowPassive),
  "Timelocked Arrow":         w(arrowPassive),
  "Wildcard Arrow":           w(arrowPassive),
  "Deathbloom Arrow":         w(arrowPassive),
  "Snowchime Arrow":          w(arrowPassive),
  "Ashreaped Arrow":          w(arrowPassive),
  "Cinderscorn Arrow":        w(arrowPassive),
  "Emberwrought Arrow":       w(arrowPassive),
  "Shadow Deathbloom Arrow":  w(arrowPassive),
  // Halloween shields: the set passive (Damage Reduction not known yet)
  "Thoreo":                w(candyWepPassive),
  "Ghostgrave Shield":     w(ghostgraveWepPassive),
};

// --- Gear passives ---
const easterGearsPassive = mkPassive("Easter Gears", "Gain a stacking 5% defense buff per consecutive damaging move used on an enemy, buff is cleared when you stop attacking. (capped at 30%)");

const gearMoves = {
  "Rabbit Pelt": { learns: [easterGearsPassive] },
  "Egg Shelmet": { learns: [
    mkPassive("Egg Shelmet", "Start the fight with 10% more of your max HP in the form of an HP shield.\nWhen the shield breaks, gain a permanent 10% DR."),
  ]},
  "Chocolate Egg": { learns: [
    { slot: "", level: 1, type: "Active", name: "Easter Snack", quote: "", cost: 0, cooldown: 99, effect: "Target an ally with this skill. The ally you choose will be healed for 7.5 HP and be given regen equal to 1% of their max HP for 2 turns." },
  ]},
  "Party Egg": { learns: [
    { slot: "", level: 1, type: "Active", name: "Egg Throw", quote: "", cost: 2, cooldown: 6, moveType: "Physical", duration: 3, damage: 5, scaling: "SPD/80", effect: "Throw an egg at a target. If it hits, you gain a 7.5% speed boost and apply 2 random status effects (including ghostflame) to the target." },
  ]},
  "Gleaming Carrot": { learns: [
    { slot: "", level: 1, type: "Active", name: "Carrot Munch", quote: "", cost: 2, cooldown: 99, effect: "Gives yourself +1% critical chance per turn for 6 turns." },
  ]},
  "Rabbit's Foot": { learns: [
    mkPassive("Rabbit's Foot", "+5 Luck Stat.\n+5 Speed Stat.\nEvery turn, have a 33% chance to gain a 5% luck and speed boost for that turn, a 33% chance to gain 2 cursed stacks on yourself, and a 33% chance to gain 1 cursed stack and 1 hex stack on yourself."),
  ]},

  // Withered Grove — the Corrupt Power gears, reworked in the winter update.
  // What each is worth in the DMG calculator is in COUNTER_ROWS.
  "Lucky Horns": { learns: [
    mkPassive("Lucky Horns", "Your hits have a 10% chance to deal 40% more damage as true damage. The chance goes up to 20% at 100 Corrupt Energy.\n\nIn a Corruption Form: the chance is always 40%. Each one costs 5 Corrupt Energy and 10 Corrupt Power, taking health for what you cannot pay, and your Corrupt Energy drains 15% faster."),
  ]},
  "Ages Pages": { learns: [
    mkPassive("Ages Pages", "A Page orbits you for every turn you do not attack and every hit that does not crit, up to 8. Each Page gives +4% Crit Chance. A crit uses up all your Pages.\n\nIn a Corruption Form: critting with more than 3 Pages gives 10 Corrupt Power and 2 Corrupt Energy."),
  ]},
  "Blooming Eye": { learns: [
    mkPassive("Blooming Eye", "Your first hit on an enemy Marks it for 3 turns and ends its Invisibility. Your hits on Marked enemies pierce 15% of their defenses and resistances, and get a 10% damage boost if they are Sundered.\n\nIn a Corruption Form: they pierce 30%, and the Sundered boost grows by 0.05% for each Corrupt Power you have."),
  ]},
  "Crystalline Spike": { learns: [
    mkPassive("Crystalline Spike", "Your hits put a Crystal on the target, and it grows by 1 each turn. Each Crystal makes the target take 2% more damage from you, up to 10%.\n\nAt 5 Crystals they shatter for 5% of the damage you dealt since the first one, or 10% if the fifth Crystal grows between hits.\n\nIn a Corruption Form: your hits add 2."),
  ]},
  "Shadow Gauntlets": { learns: [
    mkPassive("Shadow Gauntlets", "Always grants +1% Lifesteal. Once per turn while in a Corruption Form, spending 45 Corrupt Power raises this to +25% Lifesteal for that attack."),
  ]},
  "Infected Skin": { learns: [
    mkPassive("Infected Skin", "20% of the damage you take is held back and dealt to you over your next 2 turns.\n\nIn a Corruption Form: 35% is held back, and that part gets up to 3x your Damage Resist, growing with your Corrupt Energy. Whatever is left when the fight ends is gone."),
  ]},

  // Winter Solstice Gears
  "Snorb": { learns: [
    mkPassive("Snorb", "Whenever you are attacked this gear will trigger, applying 2 Cold and dealing 10% of your total HP to all opponents. Has an internal proc cooldown of 2 turns, cannot execute, and only procs on the first hit.\n\nSnorb's damage proc can trigger Parasitic Leech and Sanguine Fang's life steal.\n\nThe orb will display yellow particles around it when it is off cooldown."),
  ]},
  "Elementary Resonance": { learns: [
    mkPassive("Elementary Resonance", "Changes colour every turn. If you use an attack that's under the same type/colour as the colour of this gear it does a special effect and makes that attack do 10% more damage.\n\nPhysical — Your attack applies 2 Weakened and 2 Vulnerable.\nArcane — You regain 1 Energy.\nFire — Your attack applies 5 Burn.\nIce — Your attack applies 3 Cold.\nNature — Heal 10% of your MAX HP.\nPoison — Your attack applies 6 Poison.\nHoly — You gain 1 Resist.\nDark — Your attack gains 25% Lifesteal.\nHex — Your attack applies 3 Sundered."),
  ]},
  "Frosty Topper": { learns: [
    { slot: "Snowman", level: 1, type: "Active", name: "Call Snowman", quote: "", cost: 2, cooldown: 10, moveType: "Ice", scaling: "ARC/6", effect: "Summon a Snowman when used. The Snowman has 75 base HP." },
    { slot: "Snowman", level: 1, type: "Active", name: "Snowball", quote: "", cost: 0, cooldown: 0, moveType: "Ice", damage: 4, scaling: "ARC/75", effect: "The Snowman pelts an enemy with a Snowball, applying 1 Blinded and having a chance to apply 1 Cold.", image: "https://trello.com/1/cards/694bb3dd24c8b1bf9c0bcb02/attachments/69abab13ec8f2e26741ea1f0/previews/69abab14ec8f2e26741ea23b/download/image.webp" },
    { slot: "Snowman", level: 1, type: "Active", name: "Hidden Presents", quote: "", cost: 2, cooldown: 6, moveType: "Ice", effect: "Creates a bundle of presents, healing the party for 12 base HP and granting 5% DR for 4 turns.", image: "https://trello.com/1/cards/694bb3dd24c8b1bf9c0bcb02/attachments/69abab18abe4d8d8191e1fde/previews/69abab19abe4d8d8191e2033/download/image.webp" },
    { slot: "Snowman", level: 1, type: "Active", name: "Jolly Spirit", quote: "", cost: 3, cooldown: 8, moveType: "Ice", effect: "Target an ally and infuse them with energy.\n\nIf they are a player: provides an additional hit on their attack, fully AoE, applying 2 Cold to all enemies. Base damage equals the triggering move's base damage, scaling ARC/75 + STR/75.\n\nIf they are a summon: provides approximately 50% of their health as a shield for an indefinite duration.", image: "https://trello.com/1/cards/694bb3dd24c8b1bf9c0bcb02/attachments/69abab2c4c4cb2217416cb3d/previews/69abab2c4c4cb2217416cba6/download/image.webp" },
    { slot: "Snowman", level: 1, type: "Active", name: "Drifting Snow", quote: "", cost: 1, cooldown: 0, moveType: "Ice", effect: "The Snowman buffs its allies with a flurry of snow, granting a flat +10 Speed for 2 turns.", image: "https://trello.com/1/cards/694bb3dd24c8b1bf9c0bcb02/attachments/69abab3ad069ad3044d4a057/previews/69abab3ad069ad3044d4a0d4/download/image.webp" },
  ]},

  // Forest
  "7 Leafed Everthistle": { learns: [
    mkPassive("7 Leafed Everthistle", "Increase drop rate and gold by 1.85x at the end of the fight."),
  ]},
  "Shattered Clock Hand": { learns: [
    mkPassive("Shattered Clock Hand", "Every 2 Strikes, all your move cooldowns are reduced by 1 turn."),
  ]},
  "The Biggest Pebble": { learns: [
    { slot: "", level: 1, type: "Active", name: "Pebble", quote: "", cost: 0, cooldown: 4, effect: "Throw the rock, increasing the chance to escape from the fight by 300%." },
  ]},
  "Arbusta Tear": { learns: [
    { slot: "", level: 1, type: "Active", name: "Arbusta's Fragrance", quote: "", cost: 0, cooldown: 7, effect: "Grants you a 50% aggro buff for 4 turns when used.", image: "https://trello.com/1/cards/67c3fd496f7b29feb166cd72/attachments/697ec9244cff4a03226d59af/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131203232.png" },
  ]},
  "Parasitic Leech": { learns: [
    mkPassive("Parasitic Leech", "Only works on Strike: heal all teammates for 4% of the damage you deal to opponents with Strike. This healing is classified as a proper heal (not lifesteal), meaning it scales with your Outgoing Healing stat and the Incoming Healing of whoever is being healed."),
  ]},
  "Spore Root": { learns: [
    mkPassive("Spore Root", "Apply 2 Poison and have a 30% chance to apply 2 Weakened when blocking a melee attack."),
  ]},
  "Forest Charm": { learns: [
    mkPassive("Forest Charm", "Increase your damage by 15% while in the forest.\n\nGive a 25% damage buff for Nature elemental attacks. (Nature element buff works everywhere)"),
  ]},
  "Elemental Infuser": { learns: [
    { slot: "", level: 1, type: "Active", name: "From Sky to Soul", quote: "", cost: 3, cooldown: 10, moveType: "Physical", effect: "Suffuse your soul with elemental essence. Applies 3 Vulnerable to yourself for 3 turns. Magic, Fire, Ice, and Hex abilities deal increasing damage over the next 3 turns (10% / 20% / 30%).\n\nFixed in the 2026-11-24 patch: the buff now works as described.", image: "https://trello.com/1/cards/696ab334c45d0880564f11ad/attachments/697eca8f8218c2bff4726102/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131203726.png" },
  ]},
  "Crystalized Star": { learns: [
    mkPassive("Crystalized Star", "You gain a flat +3 Luck buff every successful crit for 2 effective turns. The stacks have no cap."),
  ]},
  "Pathfinder Mark": { learns: [
    mkPassive("Pathfinder Mark", "Your Strike now scales with END at a rate of END/75."),
  ]},

  // Desert
  "Crystal Sphere": { learns: [
    mkPassive("Crystal Sphere", "Increases your crit chance by 5% and your crit damage by 5%.\n\nNote: Its \"removes crit fatigue\" effect no longer does anything — Crit Fatigue was removed from the game."),
  ]},
  "Dust Storm": { learns: [
    mkPassive("Dust Storm", "Gives a 10% chance to phase through an attack, negating all damage taken (debuffs will still apply).\n\nThis will trigger passives that proc on dodge effects, such as Swift Fighter (Slayer base class) or Verdant Archer (Ranger super class)."),
  ]},
  "Golem Rune Core": { learns: [
    { slot: "", level: 1, type: "Active", name: "Call Sand Golem", quote: "", cost: 2, cooldown: 14, moveType: "Physical", scaling: "ARC/6", effect: "Summon a Sand Golem when used. The Sand Golem has 75 base HP, and its damage now scales with ARC (the rate is not stated).", image: "https://trello.com/1/cards/67c45e0e2acb83d103823cde/attachments/697ed647ed829742fa6f1894/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201092721.png" },
    { slot: "Sand Golem", level: 1, type: "Active", name: "Smash", quote: "", cost: 0, cooldown: 0, moveType: "Physical", damage: 10, effect: "Basic attack.", image: "https://trello.com/1/cards/67c45e0e2acb83d103823cde/attachments/697ed6415e251a5b21d26b41/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201091747.png" },
    { slot: "Sand Golem", level: 1, type: "Active", name: "Core Rage", quote: "", cost: 2, cooldown: 8, moveType: "Physical", effect: "Go into a resting state, applying 1 Heavy Stun to yourself. On your next turn, exit this state and gain a permanent 40% damage buff, 15% defense buff, and 2 extra regen.\n\nIf enough damage is dealt before you exit this state, it can be cancelled.", image: "https://trello.com/1/cards/67c45e0e2acb83d103823cde/attachments/697ed6430a18bfc46654e708/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201091904.png" },
    { slot: "Sand Golem", level: 1, type: "Active", name: "Dust Burst", quote: "", cost: 2, cooldown: 5, moveType: "Physical", damage: "6x3", effect: "Stuns the opponent if they have the Blinded status.", image: "https://trello.com/1/cards/67c45e0e2acb83d103823cde/attachments/697ed644e458694137159bb3/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201092257.png" },
    { slot: "Sand Golem", level: 1, type: "Active", name: "Sand Eruption", quote: "", cost: 3, cooldown: 7, moveType: "Physical", damage: 22, effect: "Applies 4 Crippled, 2 Weakened, and 1 Vulnerable. This move has a pseudo AoE effect if it successfully hits its target.", image: "https://trello.com/1/cards/67c45e0e2acb83d103823cde/attachments/697ed64638fd4da4aabe69d1/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201092624.png" },
  ]},
  "Spiked Steel Ball": { learns: [
    mkPassive("Spiked Steel Ball", "Your attacks have a 30–40% (?) chance to apply 1 Vulnerable and 1 Weakened.\n\nDespite the developer's claims, when it procs it also deals a separate hit for 35% of the attack's damage, added onto the final value."),
  ]},
  "Stone Brand": { learns: [
    { slot: "", level: 1, type: "Active", name: "Stone Skin", quote: "", cost: 2, cooldown: 999, moveType: "Physical", category: "Buff", effect: "Your summons gain the move \"Stone Skin\". When used, grants a permanent 60% defence reduction against most attacks. Its 999-turn cooldown means it can be used once per fight.", image: "https://trello.com/1/cards/67c456b08594a7ec9963c03c/attachments/697ecad5a010aa0619d29d75/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131203749.png" },
  ]},
  "Ramizcan Idol": { learns: [
    mkPassive("Ramizcan Idol", "Gives a 15% damage buff for 1 turn after blocking or parrying. Stacks up to 2 times."),
  ]},
  "Band of Crushing Force": { learns: [
    mkPassive("Band of Crushing Force", "Deal 25% more damage against blocking enemies.\n\nGives a 10% damage buff whenever an enemy blocks a hit of your attack, until the end of your next turn.\n\nNote: The 15% damage reduction while in desert described in-game does not actually apply."),
  ]},
  "Grain Of Balance": { learns: [
    mkPassive("Grain Of Balance", "Takes 25% off your highest stat and grants half of the stat points lost to your other stats (it used to grant a quarter)."),
  ]},
  "Madseer's Codex": { learns: [
    mkPassive("Madseer's Codex", "Increases the difficulty of QTEs.\n\nIn exchange, all Magic, Fire, Ice, and Hex attacks have a chance to apply a random status effect:\nPoisoned, Cursed, Blinded, Crippled, Weakened, or Vulnerable."),
  ]},
  "Impure Crown": { learns: [
    mkPassive("Impure Crown", "Every time you apply Poison, apply 1 additional stack. This does not count as a separate instance of Poison."),
  ]},
  "The Last Straw": { learns: [
    mkPassive("The Last Straw", "Gives you 1 stack of Invisibility every five turns."),
  ]},
  "Imbued Chains": { learns: [
    mkPassive("Imbued Chains", "Currently bugged."),
  ]},
  "Delicate Purse": { learns: [
    mkPassive("Delicate Purse", "Grants a random amount of gold at the end of an encounter. Taking damage during the encounter reduces the amount of gold received."),
  ]},
  "Desert Escutcheon": { learns: [
    mkPassive("Desert Escutcheon", "When you successfully block an attack, gain 1 Charge. At 3 Charges, the next damage you block is completely ignored.\n\nCharges persist through fights, but reset if you fail to block or if you dodge an attack."),
  ]},

  // Deeproot
  "Cursed Brand": { learns: [
    { slot: "", level: 1, type: "Active", name: "Curse Consumption", quote: "", cost: 2, cooldown: 5, moveType: "Physical", effect: "At the cost of 10% of your summon's HP, consume the selected target's status effects and give the summon a 5% damage buff per status consumed. (Cannot consume Heavy Stun)", image: "https://trello.com/1/cards/67c4625099eba39045d244a9/attachments/697ed088a579feb6744878bb/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131204123.png" },
  ]},
  "Narthana's Leaf": { learns: [
    mkPassive("Narthana's Leaf", "Sacrifice 25% of your max HP to gain a 1.75x outgoing heal buff. Does not affect regen."),
  ]},
  "Wicked Crown": { learns: [
    mkPassive("Wicked Crown", "When worn, turns all your physical moves into Dark element. Become immune to Poison and decrease all incoming DoT damage by 15%."),
  ]},
  "Sanguine Fang": { learns: [
    mkPassive("Sanguine Fang", "When hitting an enemy, you have a 25% chance to heal by 10% of the attack damage."),
  ]},
  "Coagulated Finger Nail": { learns: [
    mkPassive("Coagulated Finger Nail", "At the start of every turn, increase base stats by 1.5 points. Caps at 10 turns (15 stat points total to every stat).\n\nNote: Increasing the Endurance stat grants damage reduction instead of HP increase."),
  ]},
  "Shard of Blight": { learns: [
    mkPassive("Shard of Blight", "Gain a 15% defence increase while inside Deeproot Canopy, as well as a 25% increase to dark elemental attacks."),
  ]},
  "Traveler's Lamp": { learns: [
    mkPassive("Traveler's Lamp", "Start each fight with one extra energy and apply 3 Vulnerable to all enemies.\n\nProvides light outside of battle."),
  ]},
  "Expedite Anklet": { learns: [
    { slot: "", level: 1, type: "Active", name: "Godspeed", quote: "", cost: 0, cooldown: 12, moveType: "Magic", effect: "Increases your speed by a flat +30. Gives 1 energy per dodge while active and removes block/dodge bar fatigue.\n\nSpeculation: May increase movement speed outside of battle.", image: "https://trello.com/1/cards/67c488f6dfe5361a2078144b/attachments/697eca6a77fb9f0ee85ce040/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131203343.png" },
  ]},
  "Phantom Ooze": { learns: [
    { slot: "", level: 1, type: "Active", name: "Gluttony", quote: "", cost: 0, cooldown: 14, moveType: "Physical", effect: "Consumes up to 10 negative status effect stacks on yourself and applies 1 Cursemaw per stack consumed. Cursemaw grants DR up of (stacks × 5%) while it lasts (it was DR down before the 2026-11-24 patch).\n\nConsumption priority: Sundered > Poisoned > Bleeding > Weakened > Vulnerable." },
  ]},

  // Volcano
  "Imperial Headband": { learns: [
    { slot: "", level: 1, type: "Active", name: "Self Destruct", quote: "", cost: 2, cooldown: 0, moveType: "Physical", scaling: "ARC", effect: "When your summons drop below 90% HP, blow up your summons, dealing damage to all targets (scales with the summon's total HP × 2). Also has a chance to apply 2 Stun and 2 Weakened.\n\nNote: Can be blocked, and can be dodged with enough speed.", image: "https://trello.com/1/cards/67c45621e05f17e3f3e34bf1/attachments/697ed0babef5ea81d42c5af8/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260131204217.png", hpCalc: true },
  ]},
  "Magma Charm": { learns: [
    mkPassive("Magma Charm", "Give 10% resistance to fire attacks and increase movement speed by 15%."),
  ]},
  "Vulcan Knuckle": { learns: [
    mkPassive("Vulcan Knuckle", "Increase fire elemental move damage by 20%. Gives a 15% defence buff while in the Volcano and changes Strike type to Fire element."),
  ]},
  "Dragon Memoir": { learns: [
    mkPassive("Dragon Memoir", "Your first Strike or Magic Missile applies 2 stacks of Bleed. After this, your next 3 Strikes or Magic Missiles apply 2 stacks of Fractured. After those 3, it applies only 2 Bleed on Strike or Magic Missile for the rest of the fight."),
  ]},
  "Blazing Brand": { learns: [
    mkPassive("Blazing Brand", "When enemies attack your summons, they take small damage and receive 3 Burn."),
  ]},
  "Molten Carapace": { learns: [
    mkPassive("Molten Carapace", "Increase your defense by 30% when below 40% HP."),
  ]},

  // Bosses/Minibosses
  "Gelat Band": { learns: [
    mkPassive("Gelat Band", "Allows you to speak with the King Slime statue."),
    { slot: "", level: 1, type: "Active", name: "Slime Creation", quote: "", cost: 1, cooldown: 10, moveType: "Poison", scaling: "ARC/2", effect: "Summon a Slime when used. The Slime has 35 base HP, scaling with ARC/2.", image: "https://trello.com/1/cards/67d41c0244a2d23e350b851e/attachments/697ed2ef8e457c3cafdf421b/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201091316.png" },
    { slot: "Slime", level: 1, type: "Active", name: "Smack", quote: "", cost: 0, cooldown: 0, moveType: "Physical", damage: 14, scaling: "ARC/50", effect: "Le slime does the spin and wow that hurt!", image: "https://trello.com/1/cards/67d41c0244a2d23e350b851e/attachments/697ed2ece01efac571adf148/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201091038.png" },
    { slot: "Slime", level: 1, type: "Active", name: "Acid Spit", quote: "", cost: 2, cooldown: 4, moveType: "Poison", damage: 4, scaling: "ARC/75", effect: "Shoots off a ball of acid, inflicting 2 stacks of Poison.", image: "https://trello.com/1/cards/67d41c0244a2d23e350b851e/attachments/697ed2eebbe76e185c06a42d/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260201091230.png" },
  ]},
  "Tear Blood Crystal": { learns: [
    mkPassive("Tear Blood Crystal", "Give a 5% defense and crit chance buff for 5 turns when applying Bleed."),
  ]},
  "Ptera's Heart": { learns: [
    mkPassive("Ptera's Heart", "At the start of combat, apply 3 Poison to yourself and all enemies on the field. At the start of your turn, apply 1 Poison to yourself and all enemies on the field."),
  ]},
  "DeathBeak Dagger": { learns: [
    mkPassive("DeathBeak Dagger", "Whenever you crit, throw a dagger at the enemy dealing damage equal to BaseDMG × CritDMG × 0.15, or × 0.25 if the triggering attack applies any status effect.\n\nBaseDMG refers to the base damage of the triggering move. CritDMG is your critical damage multiplier.\n\nThe dagger works with multihits. It cannot crit, is non-lethal, and is not affected by your buffs. It can be affected by status effects on the enemy and by your enchant. If your attack crits but is dodged, the dagger will still trigger.\n\nThe dagger has a proc coefficient of 0.2, so it can proc effects."),
  ]},
  "Blazing Perforator": { learns: [
    mkPassive("Blazing Perforator", "Converts burn damage into healing, but only at half the magnitude. Does not work on Ghostflame."),
  ]},
  "Yar'thul's Wrath": { learns: [
    mkPassive("Yar'thul's Wrath", "Every 5 turns, gain a stack of Overheat: +8% damage and +7.5% speed per stack. Caps at 10 stacks.\n\nYou lose a stack of Overheat when healed by someone other than yourself. (Parasitic Leech counts as a heal)"),
  ]},
  "Frostburned Rune": { learns: [
    mkPassive("Frostburned Rune", "Fire affinity moves apply Cold, and Ice affinity moves apply Burn. Both status effects have a 30% chance to be applied.\n\nAlso grants a 7.5% damage increase against enemies that have both Cold and Burn."),
  ]},
  "Vow of Ruin": { learns: [
    { slot: "", level: 1, type: "Active", name: "Pact of Ruin", quote: "", cost: 1, cooldown: 3, moveType: "Physical", effect: "Link with an ally for 3 turns, causing you to take 25% of the damage dealt to them. After the link ends, release the absorbed damage in an explosion scaling with the total amount absorbed." },
  ]},
  "Frozen Diadem": { learns: [
    mkPassive("Frozen Diadem", "Have a 5% innate extra crit chance against enemies with the Cold status.\n\nApplying Cold gives a non-stacking 10% extra crit chance for 2 turns."),
  ]},
  "Imbuement Reliquary": { learns: [
    mkPassive("Imbuement Reliquary", "Summons now have the full effects of your enchant."),
  ]},
  "Divine Promise": { learns: [
    { slot: "", level: 1, type: "Active", name: "Divine Gift", quote: "", cost: 1, cooldown: 3, moveType: "Holy", effect: "Grants the targeted ally or summon 1 Energy and 10% Damage Reduction for 5 turns." },
  ]},
  "Focused Mind": { learns: [
    mkPassive("Focused Mind", "After Meditate, gain a 20% damage buff for 1 turn, but take 15% more damage."),
  ]},
  "Aspect of Maladaptation": { learns: [
    mkPassive("Aspect of Maladaptation", "When damaged by an attack, take 25% less damage from the same element, but take 30% more damage from ALL other elements."),
  ]},
  "Tainted Quiver": { learns: [
    mkPassive("Tainted Quiver", "Your first hit always applies 3 Sundered. Every hit after that has a 15% chance to reduce the target's energy by 1.\n\nLater hits no longer apply Sundered."),
  ]},
  "Vainglorious Locket": { learns: [
    mkPassive("Vainglorious Locket", "While equipped, your turn is before your opponents. Additionally gain a 10% damage buff which decreases by 5% every turn."),
  ]},
  "The Smallest Boulder": { learns: [
    { slot: "", level: 1, type: "Active", name: "Boulder Buddy", quote: "", cost: 1, cooldown: 14, moveType: "Physical", scaling: "LVL*2", effect: "Summon a Boulder with 35 base HP. When you take damage, the Boulder takes it for you instead. It has no HP regeneration but can still be healed. Unlike other summons, the Boulder does not take turns and you can only have one at a time.\n\nNote: The Vastayan's passive does not increase the HP of the Boulder." },
  ]},
  "Eroded Blade": { learns: [
    mkPassive("Eroded Blade", "Your attacks have a 10% chance to steal 1 NRG from the opponent, granting that energy to yourself on a successful steal.\n\nCannot grant energy more than twice per turn."),
  ]},
  "Dust Devil's Eye": { learns: [
    mkPassive("Dust Devil's Eye", "Has a 5% chance to proc when hitting an enemy. On proc, hits the target 3 additional times.\n\nThe extra 3 hits have their own base damage and scaling."),
  ]},
  "Open Hand": { learns: [
    mkPassive("Open Hand", "Poison, Bleed, Burn, Cold, Ghostflame, and Weakened applied to you decay by 2 instead of 1."),
  ]},

  // Halloween Gears. Witch Broom and Haunted Cloth also get DMG calc rows
  // (crit chance, added in updatePecents); the rest is utility, shown as text.
  "Witch Broom": { learns: [
    mkPassive("Witch Broom", "After gaining a speed boost for 3 consecutive turns, rise up into the sky and gain one stack of Invisible, and give your next attack +33% Crit Chance (expires after 1 turn)."),
  ]},
  "Witch Cap": { learns: [
    mkPassive("Witch Cap", "At the start of your turn, gain a 30% chance to throw a nerfed Dangerous Mixture at the enemy with the most health. The first time this happens, and every third time after that, it applies 3 stacks of Sundered."),
  ]},
  "Stained Mask": { learns: [
    mkPassive("Stained Mask", "For every 5 stacks of Bleed you apply to an enemy, apply 3 additional stacks of Bleed to both yourself and the enemy. (Bleed applied this way cannot trigger the effect again.)"),
  ]},
  "Haunted Cloth": { learns: [
    mkPassive("Haunted Cloth", "At the start of a fight, gain 5 stacks of Blinded (bypasses resist). If you have any stacks of Blinded on you, Meditating applies 2 stacks of Blinded to both you and all enemies on the field, whilst Guarding applies 4 stacks of Blinded to all enemies.\n\nAdditionally, if you have any stacks of Blinded on you, gain Crit Chance equal to the amount of stacks of Blinded on enemies divided by 2 (cap of 25%).\n\nAlso, QTE difficulty from shadow bosses is halved."),
  ]},
  "Spider Hairclip": { learns: [
    mkPassive("Spider Hairclip", "Whenever you lose 7.5% HP, summon a Spider (cap of 2 a turn, 2T CD between turns where spiders can be summoned).\n\nSpiders are a new summon that don't have a turn and don't count towards the summon cap, however 1 player can only have 2 at a time, with a party having a max of 5 at a time. They attack at the start of your turn, applying 2 stacks of Weakened, and dealing 7.5 Base Damage, which scales off of ARC/75. They have 10 Base HP which doesn't scale, and they absorb 20% of the damage you take. Cap of 5 Spiders at a time."),
  ]},
  "Pumpkin Guts": { learns: [
    mkPassive("Pumpkin Guts", "Taking more than 7.5% of your Max HP in one turn applies 2 stacks of 3 random status effects onto the enemy that dealt the damage. Taking more than 30% of your Max HP in one turn applies 10% HP regen for 2 turns."),
  ]},
  "Ectoplasmic Gel": { learns: [
    mkPassive("Ectoplasmic Gel", "Upon receiving DR, gain extra energy chance equal to the DR received for as long as the DR lasts. The extra energy chance is increased by 1.5x if the DR was given by an ally (extra energy chance cap is +75%)."),
  ]},
  "Tooth and Nail": { learns: [
    mkPassive("Tooth and Nail", "Using your highest energy cost super class move grants you DR equal to half your damage buffs on that turn."),
  ]},
  "Coiled Cobwebs": { learns: [
    mkPassive("Coiled Cobwebs", "Using moves below 3 energy applies 1 or 2 stacks of Crippled onto yourself based off of the energy cost. Reaching 5 stacks of Crippled this way locks all your moves for 1 turn, then sets all your moves that cost 3+ energy to 3 energy cost until they are used for the first time."),
  ]},

  // Shade Gears: effects unlock by Unique Tier (U0-U2). Nothing here feeds the
  // stat maths. Dark Diary's Wrath reads as a +10% DMG calc row (switch it on
  // while Wrath is up) - its text says "DR" because parseDmgBonus drops any
  // passive that says "damage reduction". Soul Collector says "per energy" so
  // parseDmgBonus skips it, as its bonus depends on the move's base cost.
  "Broken Compass": { learns: [
    mkPassive("Broken Compass", "U0: Nothing.\n\nU1: Using a move with the same element as your last move grants a 5% Arcane buff until you change element.\n\nU2: Using moves of the same element 3 times in a row grants your next move a 15% Arcane buff, whatever its element."),
  ]},
  "Dark Diary": { learns: [
    mkPassive("Dark Diary", "U0: Nothing.\n\nU1: Healing or buffing yourself or allies applies 1 random status effect to 1 random enemy.\n\nU2: Gain 1 Awakening every turn. At 6 Awakening your whole team gets a random buff for 2 turns: Wrath (~10% damage buff), Fortitude (DR buff), Overcharge, Energize or Clarity (Luck buff). Alongside it, your whole team gets 2 stacks of Hexed and 2 more random negative status effects."),
  ]},
  "Nameless King's Coffin": { learns: [
    mkPassive("Nameless King's Coffin", "U0: +5% Damage Reduction.\n\nU1: While below 50% max HP, gain 1 extra energy every 3 turns.\n\nU2: While below 20% max HP, taking damage heals you for 30% of the damage taken."),
  ]},
  "Soul Collector": { learns: [
    mkPassive("Soul Collector", "U0: Nothing.\n\nU1: Casting a skill gives you, for 1 turn, +5% damage per energy spent on it, and costs you 2% of your current HP per energy spent. Counts the base cost only: a 3+X move counts 3.\n\nU2: Grants the skill Soul Debt."),
    { slot: "", level: 1, type: "Active", name: "Soul Debt", quote: "", cost: 0, cooldown: 6, moveType: "Physical", category: "Utility", unlockU: 2,
      effect: "Unlocked at Soul Collector U2. Consume 20% of your current HP and gain 2 stacks of Soulless. Your next skill costs no energy and has no cooldown. Afterwards you cannot gain energy for 1 + that skill's energy cost turns (up to 4)." },
  ]},

  // Other
  "Everbeating Drums": { learns: [
    mkPassive("Everbeating Drums", "Gives every attack a 20% chance to deal a portion of the damage dealt to all enemies."),
  ]},
  "Natural 21": { learns: [
    mkPassive("Natural 21", "Meditating adds up the base damage of the skills you used in the last 3 turns. How close you are to 21 changes your crits:\n\n• Exactly 21: +15% crit chance and 1.15x crit damage for 4 turns.\n• 1 away: +7.5% crit chance and 1.075x crit damage for 3 turns.\n• 2 away: +5% crit chance and 1.05x crit damage for 2 turns.\n• 3 or more away: lose 5% crit chance for each point you were off by, for 5 turns."),
  ]},

  // Winter Event Gears (winter update, 2026-12-23)
  "Everfrost Horn": { learns: [
    mkPassive("Everfrost Horn", "At the start of your turn, every enemy gets 2 Cold and 2 Vulnerable."),
  ]},
  "Vela's Scarf": { learns: [
    mkPassive("Vela's Scarf", "At the start of your turn it wraps around your ally with the lowest HP, summons included. When one of you is healed, the other gets a third of it."),
  ]},
  "Rurik's Whistle": { learns: [
    mkPassive("Rurik's Whistle", "Using a move on an ally takes 1 turn off the cooldown of the next move they cast."),
  ]},
  "The Faceless": { learns: [
    mkPassive("The Faceless", "An enemy that hits you can't target you on its next turn. If it has nobody else to target, it deals 10% less damage to you that turn instead.\n\nMoves that hit your whole team always deal 10% less to you."),
  ]},
  "Lost Light": { learns: [
    mkPassive("Lost Light", "At the start of your turn, removes 1 stack of every bad status from the ally with the most and keeps them, up to 10. Each stack it holds gives you +1.5% healing and Holy damage. It loses 2 on a turn with nothing to take."),
  ]},
  "Snowspark Scarf": { learns: [
    mkPassive("Snowspark Scarf", "All your Ice and Fire moves count as both elements for buffs, passives and damage type.\n\nMoves that aren't Ice or Fire get a -15% damage penalty."),
  ]},
  "Elven Tidings": { learns: [
    mkPassive("Elven Tidings", "Gain +7.5% outgoing and incoming healing and +0.25 regen every turn that you don't take damage. Taking damage in a turn removes 3 of these stacks. Capped at 10 stacks."),
  ]},
  "Santa's Machinegun": { learns: [
    mkPassive("Santa's Machinegun", "Every energy you gain grants one Snowball, up to 25. Attacking while at max energy launches every Snowball from the cannon on your back. Each has a proc coefficient of 0.05. Applies 3 Cold for every 5 Snowballs."),
  ]},
  "Snowflake Charm": { learns: [
    mkPassive("Snowflake Charm", "Gain a stacking 5% damage boost on each turn you apply Cold, capped at 30%. Not applying Cold on a turn removes 10% of that boost."),
  ]},
  "Gingerbread Talisman": { learns: [
    mkPassive("Gingerbread Talisman", "Whenever you gain Shield HP, gain 20% more. Whenever you lose all your Shield HP, gain 1 energy."),
  ]},
  "Sack of Gifts": { learns: [
    mkPassive("Sack of Gifts", "Every turn you have a 30% chance to throw out a gift, doubled if you were hit the previous turn.\n\nThe gift depends on your alignment:\n• Orderly: 5% self heal\n• Neutral: +3 Energised\n• Chaotic: +10% proc coefficient for 2 turns"),
  ]},
  "Woven Mistletoe": { learns: [
    mkPassive("Woven Mistletoe", "Every turn, a random teammate is marked with Mistletoe. Healing or buffing that player gives you +25% outgoing and incoming healing for 3 turns."),
  ]},
  "Icicle Spine": { learns: [
    mkPassive("Icicle Spine", "Landing multi-hit moves builds up Icicles on your back equal to the number of hits, up to 25.\n\nLanding a single-hit move breaks them into your attack: each one costs 0.75% HP and adds a 1.5% damage boost.\n\nUsing over 10 Icicles gives the attack a 25% chance to apply that many stacks of Cold."),
  ]},
  "Ulfhednar": { learns: [
    mkPassive("Ulfhednar", "Once per round, the first bad status an enemy gives you goes back to them instead, with the same stacks."),
  ]},

  // Tundra Outskirts Gears (winter update, 2026-12-23)
  "Freeze Ring": { learns: [
    mkPassive("Freeze Ring", "Meditating makes your next attack Ice and gives it a 10% damage boost. If the attack was already Ice, it refunds 1 energy instead.\n\nAll Ice moves have a 10% chance of applying Freezing."),
  ]},
  "Crystalized Moon": { learns: [
    mkPassive("Crystalized Moon", "Guarding an attack that would otherwise do 10% of your max HP grants you 7.5% DR for 4 turns."),
  ]},
  "Frigid Stave": { learns: [
    mkPassive("Frigid Stave", "Dealing damage to yourself applies 3 stacks of Freezing to yourself. Gain a 10% damage boost per stack of Freezing you applied to yourself, up to 50%."),
  ]},
  "Alpha Claws": { learns: [
    mkPassive("Alpha Claws", "Applying Weakened has a 33% chance to turn it into the status the target has the most of. If this happens, the stacks of Weakened are given to you instead."),
  ]},
  "Mark of the Pack": { learns: [
    mkPassive("Mark of the Pack", "Applying Bleed gives the rest of your allies (not you) +3% damage and +3% crit chance against that target for 3 turns, up to 5 stacks.\n\nFor each player in your team wearing this, you included, gain a 2% damage and DR boost."),
  ]},
  "Yeti's Paw": { learns: [
    mkPassive("Yeti's Paw", "The duration of your field effects goes up by half of the energy you gained in the 2 turns before using them.\n\nEnergy you gain through extra energy chance is doubled."),
  ]},
  "Static Frost": { learns: [
    mkPassive("Static Frost", "Overcritting an enemy stops the statuses on it from decaying for 1 turn. 5 turn cooldown."),
  ]},
  "Blizzard in a Bottle": { learns: [
    mkPassive("Blizzard in a Bottle", "When applying Cold, you have a 15% chance to also apply 2 stacks of Freezing."),
  ]},
  "Frozen Remains": { learns: [
    mkPassive("Frozen Remains", "Whenever a summon dies, its killer gets 2 Freezing and 4 Cold.\n\nSummons have a 10% chance to apply 3 Cold. If this crits, it becomes 2 Freezing instead."),
  ]},
  "Revenant Glacier": { learns: [
    mkPassive("Revenant Glacier", "Gain lifesteal based on the number of Freezing stacks on your target.\n\nNote: the patch notes do not say how much."),
  ]},
  "Frosted Slush": { learns: [
    mkPassive("Frosted Slush", "Start the fight with a -25% speed boost. Whenever you gain a speed boost, it is doubled until you reach a speed boost of 50%."),
  ]},
  "Leaking Core": { learns: [
    mkPassive("Leaking Core", "On every second turn, your attack applies 1 Glassfrost."),
  ]},

  // Judge No.42 Gears (winter update, 2026-12-23)
  "Poker Face": { learns: [
    mkPassive("Poker Face", "You can no longer see the energy and health of allies or enemies.\n\nUsing a move with the same energy cost as your target's next move refunds the energy, applies 15 Fated and gives you a +10% proc coefficient buff for 4 turns."),
  ]},
  "Double or Nothing": { learns: [
    mkPassive("Double or Nothing", "Grants a Bonus Action you can only use on the first turn of the battle: a 50/50 roll for either double drops or none.\n\nAfterwards, gain a 50% chance to apply 7 Fated and a 50% chance to remove 5 Fated."),
  ]},
  "Snake Eyes": { learns: [
    mkPassive("Snake Eyes", "Using two 1-energy moves in a row gives your next attack an 11% damage boost, +11% crit chance and +11% proc coefficient."),
  ]},
  "Loaded Die": { learns: [
    mkPassive("Loaded Die", "A die over your head shows this turn's face, and a smaller one shows the next. Faces 1 to 6 change your damage by -10%, 0%, +5%, +10%, +20% and +30%. Your Fated lands on the same face."),
  ]},
  "Arcane Slots": { learns: [
    mkPassive("Arcane Slots", "All your moves' elements are randomised every turn.\n\nUsing the same element 3 turns in a row makes all your moves that element for 4 turns, gives them a 25% damage boost and makes them apply Fated equal to twice their base damage. 7 turn cooldown."),
  ]},

  // Phoenix Gears (winter update, 2026-12-23)
  "Rekindled Coal": { learns: [
    mkPassive("Rekindled Coal", "Whenever you would apply Cinderflame, apply 3 Burning instead. Every other Burning you apply gets 50% more stacks."),
  ]},
  "Embernest": { learns: [
    mkPassive("Embernest", "At the start of your turn, heal 0.25% of your max HP for each Burning and Cinderflame on your enemies, up to 5%. At full HP, the heal goes to your ally with the lowest HP instead."),
  ]},
  "Scorched Wreath": { learns: [
    mkPassive("Scorched Wreath", "Using any elemental move except Fire primes you for 2 turns. Your next Fire move uses it up for a 30% damage boost. One move can't do both."),
  ]},
  "Pyre Bellows": { learns: [
    mkPassive("Pyre Bellows", "Meditating while an enemy has 25 or more Burning makes your next attack Fire and gives it a 30% damage boost."),
  ]},
  "Cinder Maw": { learns: [
    mkPassive("Cinder Maw", "Moves that cost 3 or more energy eat up to 20 Burning from the target and get a 1.5% damage boost for each one eaten, up to +30%."),
  ]},
  "Ashen Halo": { learns: [
    mkPassive("Ashen Halo", "+2% crit chance for each Cinderflame on the target, up to +20%."),
  ]},
  "Phoenix's Witness": { learns: [
    mkPassive("Phoenix's Witness", "Every different move your team uses adds 1 Verse, up to 10. Each Verse gives the whole team a 1% damage boost."),
  ]},
  "Undying Charm": { learns: [
    mkPassive("Undying Charm", "Your tail has 4 flames. A hit for 15% or more of your max HP puts one out, and half of that hit comes back as healing over your next 2 turns. One flame relights every 5 turns."),
  ]},
  "Everlasting Flame": { learns: [
    mkPassive("Everlasting Flame", "The first enemy you burn always has at least 10 Burning until it dies. Then the flame moves to the next enemy you burn."),
  ]},
  "Blazing Sycophant": { learns: [
    mkPassive("Blazing Sycophant", "Each turn that fire damage over time hurts you gives a 10% damage boost for 3 turns, up to +30%.\n\nIt hurts you 1.5x as much instead of healing you, and 2x more on top of that for 4 turns after you guard."),
  ]},
  "Phoenix's Fury": { learns: [
    mkPassive("Phoenix's Fury", "Start the fight with 2 Overheat. Every 4 turns, gain 1 if you have more than 3 energy, or lose 1 if you don't, up to 10."),
  ]},
  "Overscorch Rune": { learns: [
    mkPassive("Overscorch Rune", "Your Fire and Ice hits have a 30% chance to apply 2 Burning. Applying Burning has a 50% chance to turn all Cold on the target into twice as much Burning."),
  ]},
};

function buildGearDropdown(picker, seriesData) {
  picker.style.display = "none";

  const allItems = [];
  Object.entries(seriesData).forEach(([series, names]) => {
    names.forEach(name => { if (!UNRELEASED_GEAR.has(name)) allItems.push({ name, series }); });
  });

  allItems.forEach(({ name }) => {
    const opt = document.createElement("option");
    opt.value = name;
    picker.appendChild(opt);
  });

  const wrap = document.createElement("div");
  wrap.className = "wpick-wrap";

  const display = document.createElement("div");
  display.className = "wpick-display";
  display.textContent = "— None —";

  const panel = document.createElement("div");
  panel.className = "wpick-panel";
  panel.style.display = "none";

  const search = document.createElement("input");
  search.type = "text";
  search.placeholder = "Search...";
  search.className = "wpick-search";

  const list = document.createElement("div");
  list.className = "wpick-list";

  panel.appendChild(search);
  panel.appendChild(list);
  wrap.appendChild(display);
  wrap.appendChild(panel);
  picker.parentNode.insertBefore(wrap, picker);

  function open() { panel.style.display = "block"; search.value = ""; buildList(""); search.focus(); }
  function close() { panel.style.display = "none"; }

  function buildList(q) {
    list.innerHTML = "";

    const none = document.createElement("div");
    none.className = "wpick-item" + (!picker.value ? " wpick-selected" : "");
    none.textContent = "— None —";
    none.addEventListener("mousedown", e => {
      e.preventDefault();
      picker.value = "";
      display.textContent = "— None —";
      close();
      onGearSlotSwapped(picker);
      renderMoves(); renderGearInfo(); updatePecents();
    });
    list.appendChild(none);

    const grouped = {};
    allItems.forEach(({ name, series }) => {
      const takenByOther = Array.from(gearPickers).some(p => p !== picker && p.value === name);
      if (takenByOther) return;
      if (q && !name.toLowerCase().includes(q.toLowerCase()) && !series.toLowerCase().includes(q.toLowerCase())) return;
      if (!grouped[series]) grouped[series] = [];
      grouped[series].push(name);
    });

    Object.entries(grouped).forEach(([series, names]) => {
      const header = document.createElement("div");
      header.className = "wpick-group";
      header.textContent = series;
      list.appendChild(header);

      names.forEach(name => {
        const item = document.createElement("div");
        item.className = "wpick-item" + (picker.value === name ? " wpick-selected" : "");
        item.textContent = name;
        item.addEventListener("mousedown", e => {
          e.preventDefault();
          picker.value = name;
          display.textContent = name;
          close();
          onGearSlotSwapped(picker);
          renderMoves(); renderGearInfo(); updatePecents();
        });
        list.appendChild(item);
      });
    });
  }

  display.addEventListener("click", () => panel.style.display === "none" ? open() : close());
  search.addEventListener("input", () => buildList(search.value));
  document.addEventListener("mousedown", e => { if (!wrap.contains(e.target)) close(); });
}

function buildWeaponDropdown(picker, seriesData) {
  // Hide the native select — we store the value there but render a custom UI
  picker.style.display = "none";

  const allWeapons = [];
  Object.entries(seriesData).forEach(([series, weapons]) => {
    Object.entries(weapons).forEach(([name, data]) => {
      allWeapons.push({ name, type: data.type, series });
    });
  });

  // --- DOM structure ---
  const wrap = document.createElement("div");
  wrap.className = "wpick-wrap";

  const display = document.createElement("div");
  display.className = "wpick-display";
  display.textContent = "— None —";

  const panel = document.createElement("div");
  panel.className = "wpick-panel";
  panel.style.display = "none";

  const search = document.createElement("input");
  search.type = "text";
  search.placeholder = "Search...";
  search.className = "wpick-search";

  const list = document.createElement("div");
  list.className = "wpick-list";

  // Populate hidden select with options so picker.value = name works correctly
  allWeapons.forEach(({ name }) => {
    const opt = document.createElement("option");
    opt.value = name;
    picker.appendChild(opt);
  });

  panel.appendChild(search);
  panel.appendChild(list);
  wrap.appendChild(display);
  wrap.appendChild(panel);
  picker.parentNode.insertBefore(wrap, picker);

  // --- Open / close ---
  function open() {
    panel.style.display = "block";
    search.value = "";
    buildList("");
    search.focus();
  }

  function close() {
    panel.style.display = "none";
  }

  // --- Build filtered list ---
  function buildList(q) {
    list.innerHTML = "";

    const none = document.createElement("div");
    none.className = "wpick-item" + (!picker.value ? " wpick-selected" : "");
    none.textContent = "— None —";
    none.addEventListener("mousedown", e => {
      e.preventDefault();
      picker.value = "";
      display.textContent = "— None —";
      close();
      onWeaponSwapped(picker);
      renderMoves();
      updatePecents();
    });
    list.appendChild(none);

    const grouped = {};
    allWeapons.forEach(({ name, type, series }) => {
      if (!q || `${name} ${type}`.toLowerCase().includes(q.toLowerCase())) {
        if (!grouped[series]) grouped[series] = [];
        grouped[series].push({ name, type });
      }
    });

    Object.entries(grouped).forEach(([series, weapons]) => {
      const header = document.createElement("div");
      header.className = "wpick-group";
      header.textContent = series;
      list.appendChild(header);

      weapons.forEach(({ name, type }) => {
        const item = document.createElement("div");
        item.className = "wpick-item" + (picker.value === name ? " wpick-selected" : "");
        item.textContent = `${name} (${type})`;
        item.addEventListener("mousedown", e => {
          e.preventDefault();
          picker.value = name;
          display.textContent = `${name} (${type})`;
          close();
          onWeaponSwapped(picker);
          renderMoves();
          updatePecents();
        });
        list.appendChild(item);
      });
    });
  }

  display.addEventListener("click", () => {
    panel.style.display === "none" ? open() : close();
  });

  search.addEventListener("input", () => buildList(search.value));

  document.addEventListener("mousedown", e => {
    if (!wrap.contains(e.target)) close();
  });
}

const mainWeaponPicker    = document.getElementById("weapon-main");
const offhandWeaponPicker = document.getElementById("weapon-offhand");

buildWeaponDropdown(mainWeaponPicker, mainWeaponSeries);
buildWeaponDropdown(offhandWeaponPicker, offhandSeries);

// § DROPDOWN BUILDER
// Replaces a native <select> with a searchable, keyboard-navigable custom dropdown.
// The original <select> is hidden but kept in the DOM so form logic still reads its .value.
// Parameters:
//   picker     — the <select> element to replace
//   names      — array of option name strings to populate
//   onSelect   — callback fired whenever the selection changes
//   isDisabled — (optional) whether the picker starts disabled
//   isHidden   — (optional) whether the picker starts hidden
function buildSimpleDropdown(picker, names, onSelect, isDisabled, isHidden) {
  picker.style.display = "none";

  const wrap = document.createElement("div");
  wrap.className = "wpick-wrap";

  const display = document.createElement("div");
  display.className = "wpick-display";
  display.textContent = "— None —";

  const panel = document.createElement("div");
  panel.className = "wpick-panel";
  panel.style.display = "none";

  const search = document.createElement("input");
  search.type = "text";
  search.placeholder = "Search...";
  search.className = "wpick-search";

  const list = document.createElement("div");
  list.className = "wpick-list";

  names.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    picker.appendChild(opt);
  });

  panel.appendChild(search);
  panel.appendChild(list);
  wrap.appendChild(display);
  wrap.appendChild(panel);
  picker.parentNode.insertBefore(wrap, picker);

  function open() {
    panel.style.display = "block";
    search.value = "";
    buildList("");
    search.focus();
  }

  function close() {
    panel.style.display = "none";
  }

  function buildList(q) {
    list.innerHTML = "";

    const none = document.createElement("div");
    none.className = "wpick-item" + (!picker.value ? " wpick-selected" : "");
    none.textContent = "— None —";
    none.addEventListener("mousedown", e => {
      e.preventDefault();
      picker.value = "";
      display.textContent = "— None —";
      close();
      onSelect();
    });
    list.appendChild(none);

    names
      .filter(name => !isHidden || !isHidden(name))
      .filter(name => !q || name.toLowerCase().includes(q.toLowerCase()))
      .forEach(name => {
        const disabled = isDisabled ? isDisabled(name) : false;
        const item = document.createElement("div");
        item.className = "wpick-item" +
          (picker.value === name ? " wpick-selected" : "") +
          (disabled ? " wpick-disabled" : "");
        item.textContent = name;
        if (!disabled) {
          item.addEventListener("mousedown", e => {
            e.preventDefault();
            picker.value = name;
            display.textContent = name;
            close();
            onSelect();
          });
        }
        list.appendChild(item);
      });
  }

  display.addEventListener("click", () => {
    panel.style.display === "none" ? open() : close();
  });

  search.addEventListener("input", () => buildList(search.value));

  document.addEventListener("mousedown", e => {
    if (!wrap.contains(e.target)) close();
  });
}

const armourPicker = document.getElementById("armour-main");
buildSimpleDropdown(armourPicker, Object.keys(armourItems), () => {
  const newVal = armourPicker.value;
  updateArmourGold(prevArmourSelection, newVal);
  prevArmourSelection = newVal;
  updatePecents();
  renderDmgBonusSection();
  recalcOpenDetails();
});

// --- Scrolls ---
// To add a lost scroll: "Item Name": { str, arc, end, spd, lck, pct: { str, arc, end, spd, lck } }
const lostScrollItems = {
  "Metrom's Grasp": {},
  "Absolute Radiance": {},
  "Heavenly Prayer": {},
  "Breath of Fungyir": {},
  "Permafrost Curse": {},
  "Wild Impulse": {}
};

const lostScrollMoves = {
  "Metrom's Grasp": {
    learns: [
      { level: 1, type: "Active", name: "Metrom's Grasp", quote: "", cost: 5, cooldown: 18, moveType: "Magic", category: "Buff", duration: 5, effect: "Decreases opponents' defense by 50%, makes them harder to block/dodge. Grants 40% more damage for DoT effects over 5 turns." }
    ]
  },
  "Absolute Radiance": {
    learns: [
      { level: 1, type: "Active", name: "Absolute Radiance", quote: "", cost: 4, cooldown: 18, moveType: "Fire", category: "Buff", duration: 5, effect: "Growing dmg/DR buff each turn — reaches up to 22.5% more damage by turn 5 (~7.5%/10%/12.5%/15%/22.5%)." }
    ]
  },
  "Heavenly Prayer": {
    learns: [
      { level: 1, type: "Active", name: "Heavenly Prayer", quote: "", cost: 5, cooldown: 22, moveType: "Holy", category: "Buff", duration: 3, effect: "Grants 10% Lifesteal for 5 turns, 3 Resist, 15% DR for 3 turns, and Death Defy for 2 turns." }
    ]
  },
  "Breath of Fungyir": {
    learns: [
      { level: 1, type: "Active", name: "Breath of Fungyir", quote: "", cost: 4, cooldown: 20, moveType: "Magic", category: "Buff", effect: "Enter a stance and unleash a heavy stun on the opponent. Also fully heals your entire team." }
    ]
  },
  "Permafrost Curse": {
    learns: [
      { level: 1, type: "Active", name: "Permafrost Curse", quote: "", cost: 4, cooldown: 10, moveType: "Ice", category: "Attack", damage: 14, scaling: "STR/80 + ARC/80", effect: "Applies 2 Cold and 1 Stun. Acts as a pseudo-AoE, hitting adjacent enemies as well." }
    ]
  },
  "Wild Impulse": {
    learns: [
      { level: 1, type: "Active", name: "Wild Impulse", quote: "", cost: 1, cooldown: 10, moveType: "Magic", category: "Buff", effect: "Your next hit becomes a pseudo-AoE, dealing 20% damage to all nearby enemies. Applies 2 Vulnerable and Weakened to all targets hit." }
    ]
  }
};

// To add a scroll: "Item Name": { str, arc, end, spd, lck, pct: { str, arc, end, spd, lck } }
const scrollItems = {
  "Lights Out": {},
  "Bulk Up": {},
  "Immolation": {},
  "Lesser Absorb": {},
  "Steel Body": {},
  "Self Cure": {},
  "Simple Curse": {},
  "Fireball": {},
  "Ice Shards": {},
  "Dark Slash": {},
  "Lesser Empower": {},
  "Torching Soul": {},
  "Wind Reflect": {},
  "Surprise Package": {},
  "Blizzard": {}
};

const scrollMoves = {
  "Lights Out": {
    learns: [
      { level: 1, type: "Active", name: "Lights Out", quote: "", cost: 1, cooldown: 5, moveType: "Holy", category: "Buff", effect: "Applies 3 Blinded and 1 Stunned to all enemies. Has a chance to backfire and apply to yourself instead." }
    ]
  },
  "Bulk Up": {
    learns: [
      { level: 1, type: "Active", name: "Bulk Up", quote: "", cost: 1, cooldown: 6, moveType: "Physical", category: "Buff", effect: "Increases damage by 20% and decreases the user's own defense by 20%. Defense decrease is multiplicative (2 stacks = 44% more dmg taken, 3 stacks = 72%)." }
    ]
  },
  "Immolation": {
    learns: [
      { level: 1, type: "Active", name: "Immolation", quote: "", cost: 2, cooldown: 999, moveType: "Fire", category: "Buff", effect: "Gain 1 Heat at the start of your turn, up to 5. Each Heat gives a 5% damage buff but makes you take 0.5% of your max HP as damage. While Immolation is active, attacks that hit you take 40% of their base damage back and give the attacker 2 Burning." }
    ]
  },
  "Lesser Absorb": {
    learns: [
      { level: 1, type: "Active", name: "Lesser Absorb", quote: "", cost: 1, cooldown: 9, moveType: "Magic", category: "Buff", duration: 2, effect: "Places an orb over an ally, redirecting 5% of the damage they take towards you. Cannot be used on yourself." }
    ]
  },
  "Steel Body": {
    learns: [
      { level: 1, type: "Active", name: "Steel Body", quote: "", cost: 2, cooldown: 8, moveType: "Physical", category: "Buff", duration: 1, effect: "Decrease all incoming damage by 80%. Does not work on boss ultimates." }
    ]
  },
  "Self Cure": {
    learns: [
      { level: 1, type: "Active", name: "Self Cure", quote: "", cost: 2, cooldown: 7, moveType: "Holy", category: "Buff", effect: "Take ~5% of your max HP as damage and remove all status effects applied to you (only one stack of Inferno/Plague removed)." }
    ]
  },
  "Simple Curse": {
    learns: [
      { level: 1, type: "Active", name: "Simple Curse", quote: "", cost: 2, cooldown: 6, moveType: "Hex", category: "Attack", damage: 5, scaling: "ARC/75", effect: "Applies 2 Vulnerable and 3 Weakened on hit." }
    ]
  },
  "Fireball": {
    learns: [
      { level: 1, type: "Active", name: "Fireball", quote: "", cost: 2, cooldown: 4, moveType: "Fire", category: "Attack", damage: 9, scaling: "ARC/75", effect: "Has a chance to apply 3 Burning on hit." }
    ]
  },
  "Ice Shards": {
    learns: [
      { level: 1, type: "Active", name: "Ice Shards", quote: "", cost: 3, cooldown: 8, moveType: "Ice", category: "Attack", damage: "3.5x4", scaling: "ARC/75", effect: "Applies 1 Weakened and 3 Cold on hit." }
    ]
  },
  "Dark Slash": {
    learns: [
      { level: 1, type: "Active", name: "Dark Slash", quote: "", cost: 2, cooldown: 6, moveType: "Dark", category: "Attack", damage: 11, scaling: "STR/75", effect: "Has a chance to apply 2 Weakened." }
    ]
  },
  "Lesser Empower": {
    learns: [
      { level: 1, type: "Active", name: "Lesser Empower", quote: "", cost: 2, cooldown: 6, moveType: "Magic", category: "Buff", duration: 2, effect: "Give the target a 15% damage buff for 2 turns." }
    ]
  },
  "Torching Soul": {
    learns: [
      { level: 1, type: "Active", name: "Torching Soul", quote: "", cost: 3, cooldown: 20, moveType: "Fire", category: "Buff", duration: 5, effect: "Heal 3% of max HP every time you consume or are inflicted with Burn. Gain a damage and defense buff per Burn (doesn't stack). Duration 5 turns." }
    ]
  },
  "Wind Reflect": {
    learns: [
      { level: 1, type: "Active", name: "Wind Reflect", quote: "", cost: 2, cooldown: 12, moveType: "Nature", category: "Buff", duration: 3, effect: "Place a shield on yourself or an ally, preventing physical attacks from hitting them. Does not fully work against bosses." }
    ]
  },
  "Surprise Package": {
    learns: [
      { level: 1, type: "Active", name: "Surprise Package", quote: "", cost: 2, cooldown: 11, moveType: "Physical", category: "Buff", effect: "Plant a bomb on a target for 3 turns, dealing 30% of max HP (5% for bosses). Explodes with effects based on triggering affinity — Physical/Magic: +35% bonus dmg; Fire: +15% fire dmg + 10 Burning; Holy: 1 Resist + 10% HP heal to party; Ice: 6 Cold to all + -5% def 4 turns; Poison: 20 Poison + 2 Weaken to all; Hex: 1 Hex + 100 true dmg; Dark: 3 Vulnerable + 3 Weakened + disable dodge 4 turns; Nature: Daminos Restructure + remove 1 debuff from each party member." }
    ]
  },
  "Blizzard": {
    learns: [
      { level: 1, type: "Active", name: "Blizzard", quote: "", cost: 2, cooldown: 15, moveType: "Ice", category: "Buff", duration: 4, effect: "Creates a snowstorm for 4 turns: all defense -20%, fire defense +25%, increasing ice damage by 20% for the team. Also increases the team's defense by 10%." }
    ]
  }
};

const scrollClassRestrictions = {
  "Lights Out":      null,
  "Immolation":      null,
  "Bulk Up":         null,
  "Self Cure":       null,
  "Steel Body":      null,
  "Ice Shards":      ["Wizard", "Thief", "Slayer"],
  "Simple Curse":    ["Wizard", "Slayer", "Martial Artist"],
  "Wind Reflect":    ["Wizard", "Slayer"],
  "Fireball":        ["Wizard"],
  "Blizzard":        ["Wizard"],
  "Dark Slash":      ["Thief", "Warrior", "Marauder"],
  "Lesser Absorb":   ["Thief", "Warrior", "Slayer"],
  "Surprise Package":["Thief", "Martial Artist"],
  "Torching Soul":   ["Warrior", "Martial Artist"],
  "Lesser Empower":  ["Warrior", "Slayer"],
};

const lostScrollClassRestrictions = {
  "Absolute Radiance": null,
  "Wild Impulse":      null,
  "Metrom's Grasp":    null,
  "Permafrost Curse":  ["Wizard"],
  "Breath of Fungyir": ["Slayer", "Warrior"],
  "Heavenly Prayer":   ["Slayer", "Warrior", "Wizard"],
};

function isScrollHidden(name) {
  // Pumpulp's Harvest Wind (innate): "You can use the scroll move Wind Reflect
  // on any class."
  if (name === "Wind Reflect" && racePicker.value === "Pumpulp (Ob)") return false;
  const allowed = scrollClassRestrictions[name];
  if (!allowed) return false;
  const cls = classPicker.value;
  if (!cls) return false;
  return !allowed.includes(cls);
}

function isLostScrollHidden(name) {
  const allowed = lostScrollClassRestrictions[name];
  if (!allowed) return false;
  const cls = classPicker.value;
  if (!cls) return false;
  return !allowed.includes(cls);
}

function clearRestrictedScrolls() {
  [
    ...scrollPickers.map(picker => ({ picker, hidden: isScrollHidden })),
    { picker: lostScrollPicker, hidden: isLostScrollHidden },
  ].forEach(({ picker, hidden }) => {
    if (picker.value && hidden(picker.value)) {
      picker.value = "";
      const wrap = picker.previousElementSibling;
      if (wrap?.classList.contains('wpick-wrap'))
        wrap.querySelector('.wpick-display').textContent = '— None —';
    }
  });
  renderMoves();
  updatePecents();
}

const lostScrollPicker = document.getElementById("scroll-lost");
buildSimpleDropdown(lostScrollPicker, Object.keys(lostScrollItems), () => { renderMoves(); updatePecents(); }, null, isLostScrollHidden);

const scroll1Picker = document.getElementById("scroll-1");
const scroll2Picker = document.getElementById("scroll-2");
const scroll3Picker = document.getElementById("scroll-3");
const scroll4Picker = document.getElementById("scroll-4");
// Everything scroll-related iterates this rather than naming slots, so a fifth
// slot is one entry here plus one block of markup.
const scrollPickers = [scroll1Picker, scroll2Picker, scroll3Picker, scroll4Picker];
scrollPickers.forEach(pk => {
  buildSimpleDropdown(pk, Object.keys(scrollItems), () => {
    // The same scroll cannot occupy two slots. This was a pairwise check
    // between the only two slots there were; with four it has to sweep.
    if (pk.value) {
      scrollPickers.forEach(other => {
        if (other !== pk && other.value === pk.value) setPickerDisplay(other, '');
      });
    }
    renderMoves(); updatePecents();
  }, null, isScrollHidden);
});

// --- Covenants ---
// To add a covenant: "Name": { learns: [...] }
// learns entry: { level: <rank_req>, type: "Active"|"Passive", name, quote, effect, [cost, cooldown, moveType, category, damage, scaling] }
const covenantItems = {
  "Blades of the World": {},
  "Way of Life": {},
  "Church of Raphion": {},
  "Cult of Thanasius": {}
};

const covenantMoves = {
  "Blades of the World": {
    learns: [
      { level: 1,  type: "Passive", name: "Mercenary",            quote: "", effect: "Gain more from guild requests by 50% and 3x the amount of the potion rewards." },
      { level: 3,  type: "Passive", name: "Initiate Blade",       quote: "", effect: "Grants access to the blades questboard." },
      { level: 5,  type: "Passive", name: "Assassin's Cape",      quote: "", effect: "Reward item." },
      { level: 10, type: "Active",  name: "Gilded Strike",        quote: "", cost: 2, cooldown: 9, moveType: "Holy", category: "Attack", damage: 12, scaling: "STR/75", effect: "Gain (?)% of the enemies hp in gold, 190% if you unlocked the Avarice passive. (Does not work on bosses)" },
      { level: 13, type: "Passive", name: "Mercenary's Cape",     quote: "", effect: "Reward item." },
      { level: 15, type: "Passive", name: "Avarice",              quote: "", effect: "Gain much more gold (30%). The mysterious merchant respects you. (~30% discount & sell price)." },
      { level: 20, type: "Passive", name: "Blessing of Survival", quote: "", effect: "Gives Mulligan upon reaching 0 health which makes you survive 1 more turn with 0.1 hp." }
    ]
  },
  "Way of Life": {
    learns: [
      { level: 1,  type: "Passive", name: "Gatherer",          quote: "", effect: "Have a chance of getting double of an ingredient when collecting." },
      { level: 5,  type: "Passive", name: "Lifebound",         quote: "", effect: "Gives 15% outgoing healing." },
      { level: 7,  type: "Passive", name: "Alchemist's Scarf", quote: "", effect: "Reward item." },
      { level: 10, type: "Active",  name: "Lesser Heal",       quote: "", cost: 2, cooldown: 6, moveType: "Nature", scaling: "Outgoing%", effect: "Heals for (?) at base." },
      { level: 13, type: "Passive", name: "Blindfold",         quote: "", effect: "Reward item." },
      { level: 15, type: "Passive", name: "Graced One",        quote: "", effect: "Lesser Heal now heals for (?) more." },
      { level: 20, type: "Passive", name: "Blessing of Life",  quote: "", effect: "Gives 2x for all passive regen in fights and 1% passive regen out of fights every 3s." }
    ]
  },
  "Church of Raphion": {
    learns: [
      { level: 1,  type: "Active",  name: "Bless",            quote: "", cost: 1, cooldown: 5, moveType: "Holy", scaling: "Unknown", effect: "Clears basic debuffs (burn, vulnerable, ?) on a target, and heals them for 2% per type of debuff cleansed." },
      { level: 5,  type: "Passive", name: "Supporting Light", quote: "", effect: "After buffing a target, recover some hp and gain a boost to damage reduction for 2 turns." },
      { level: 10, type: "Active",  name: "Holy Light",       quote: "", cost: 2, cooldown: 5, moveType: "Holy", scaling: "END/10", effect: "5% DR buff and regen for 4 turns upon usage. Also grants the targeted person a shield. No longer scales with % of max HP; it scales with Endurance at END/10. Dodging an attack will still reduce the shield." },
      { level: 15, type: "Passive", name: "Spreading Grace",  quote: "", effect: "Meditating gives one other person in the party +1 energy as well, and getting hit during your meditation creates a burst of healing for your team that recovers (?) hp." },
      { level: 20, type: "Passive", name: "N/A",              quote: "", effect: "Grants the ability to teleport/host and fight Seraphon." }
    ]
  },
  "Cult of Thanasius": {
    learns: [
      { level: 1,  type: "Active",  name: "Soul Absorb",        quote: "", cost: 1, cooldown: 4, moveType: "Dark", category: "Attack", damage: 2, scaling: "N/A", effect: "Deal 2 damage, but instantly kill enemy if they have 5% (2.5% of max hp for bosses) or less of max hp and the attack hits them. Will not kill if the enemy blocks or dodges it; being immune to dark damage also prevents the kill." },
      { level: 5,  type: "Passive", name: "Internal Corruption", quote: "", effect: "Killing enemies gives you +2 energy. Summons get only +1 energy from killing." },
      { level: 10, type: "Active",  name: "Death Curtain",       quote: "", cost: 2, cooldown: 6, moveType: "Dark", category: "Attack", damage: "6x2", scaling: "STR/75 + ARC/75", effect: "Pull down a hail of projectiles upon enemy and adjacent enemies. Heals 25% of max hp over 4 turns per enemy killed (6.25% per turn), capping at 2 enemies for a total of 50% max hp over 4 turns, and gives 1 energy. Deals double damage if enemy has the Cursed status effect." },
      { level: 15, type: "Passive", name: "Dark Inversion",      quote: "", effect: "Dark and Hex affinity attacks deal 10% less damage to you. If they deal more than 20% of your max hp, gain 1 energy." },
      { level: 20, type: "Passive", name: "N/A",                 quote: "", effect: "Grants the ability to teleport/host and fight Arkhaia." }
    ]
  }
};

const covenantPicker = document.getElementById("covenant-picker");
const covenantRankInput = document.getElementById("covenant-rank");

Object.keys(covenantItems).forEach(name => {
  const opt = document.createElement("option");
  opt.value = name;
  opt.textContent = name;
  covenantPicker.appendChild(opt);
});

covenantPicker.addEventListener("change", () => { renderMoves(); updatePecents(); });
covenantRankInput.addEventListener("change", () => {
  covenantRankInput.value = Math.min(20, Math.max(1, +covenantRankInput.value || 1));
  renderMoves();
  updatePecents();
});


// § CLASS SYSTEM
// Class progression: Base Class (lvl 5) → Super Class (lvl 15) → Sub Class (independent).
// Suffixes: (Or) = Order, (N) = Neutral, (Ch) = Chaotic.
// To add a base class:  "ClassName": ["SuperClass1 (Or)", "SuperClass2 (N)", ...]
// To add a sub-class:   push the name into the subClasses array below.
const subClasses = ["Bard", "Beastmaster", "Alchemist", "Blacksmith", "Miner", "Fisher"];

const classes = {
  "Thief": ["Ranger (Or)", "Rogue (N)", "Assassin (Ch)"],
  "Warrior":["Paladin (Or)", "Blade Dancer (N)", "Berserker (Ch)"],
  "Wizard":["Elementalist (Or)", "Hexer (N)", "Necromancer (Ch)"],
  "Martial Artist":["Monk (Or)", "Brawler (N)", "Darkwraith (Ch)"],
  "Slayer":["Saint (Or)", "Lancer (N)", "Impaler (Ch)"],
  "Marauder":["Lionheart (N)", "Apostate (Ch)"],
  "Sentry":["Citadel (Or)", "Arbiter (N)"],
  "Marksman":["Peacekeeper (Or)", "Thaumaturge (N)"]
};

const classPicker = document.getElementById("class-picker");
const superPicker = document.getElementById("super-picker");
const subPicker   = document.getElementById("sub-picker");
const goldDisplay = document.getElementById("Gold");

const CLASS_GOLD_COST = {
  "Warrior": 200, "Thief": 200, "Slayer": 200, "Wizard": 120,
  "Martial Artist": 220, "Sentry": 500,
  "Paladin (Or)": 2400, "Ranger (Or)": 2000, "Elementalist (Or)": 2000,
  "Monk (Or)": 2400, "Saint (Or)": 2000, "Citadel (Or)": 2000,
  "Rogue (N)": 3750, "Hexer (N)": 3750, "Lancer (N)": 3750,
  "Blade Dancer (N)": 3750, "Brawler (N)": 3750,
  "Lionheart (N)": 6250, "Arbiter (N)": 6250,
  // Winter update: 625 a skill, Marksman 125. Fisher's price is not published.
  "Marksman": 500,
  "Peacekeeper (Or)": 3125, "Thaumaturge (N)": 3750,
  "Assassin (Ch)": 2000, "Berserker (Ch)": 2000, "Necromancer (Ch)": 2000,
  "Darkwraith (Ch)": 2000, "Impaler (Ch)": 2400, "Apostate (Ch)": 3125,
  "Bard": 1200,
  "Beastmaster": 750,
  "Alchemist": 800,
  "Blacksmith": 3000,
  "Miner": 1000
};
let totalGold = 0;
let prevClassSelection = "";
let prevSuperSelection = "";
let prevSubSelection   = "";
let prevArmourSelection = "";

const ARMOUR_CRAFT_COST = 750;

function _armourTotalCost(name) {
  return ARMOUR_CRAFT_COST + (armourItems[name]?.cost || 0);
}

// Updates the gold total when the armour selection changes.
// Total armour cost = craft fee (750g) + item material cost.
function updateArmourGold(oldArmour, newArmour) {
  if (oldArmour) totalGold -= _armourTotalCost(oldArmour);
  if (newArmour) totalGold += _armourTotalCost(newArmour);
  goldDisplay.textContent = totalGold;
}

// Updates the gold total when a class, superclass, or subclass selection changes.
// Pass an empty string as newClass to remove the previous cost without adding a new one.
function updateGold(oldClass, newClass) {
  if (CLASS_GOLD_COST[oldClass]) totalGold -= CLASS_GOLD_COST[oldClass];
  if (CLASS_GOLD_COST[newClass]) totalGold += CLASS_GOLD_COST[newClass];
  goldDisplay.textContent = totalGold;
}

Object.keys(classes).forEach(name => {
  const opt = document.createElement("option");
  opt.value = name;
  opt.textContent = name;
  classPicker.appendChild(opt);
});

subClasses.forEach(name => {
  const opt = document.createElement("option");
  opt.value = name;
  opt.textContent = name;
  subPicker.appendChild(opt);
});
subPicker.disabled = true;

classPicker.addEventListener("change", () => {
  const selected = classPicker.value;
  updateGold(prevClassSelection, selected);
  updateGold(prevSuperSelection, "");
  prevClassSelection = selected;
  prevSuperSelection = "";
  superPicker.innerHTML = "";
  resetSubPicker();

  if (!selected) {
    superPicker.disabled = true;
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "— Select Class First —";
    superPicker.appendChild(opt);
    return;
  }

  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  if (lvl < 15) {
    superPicker.disabled = true;
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "Req. Lvl 15";
    superPicker.appendChild(opt);
    return;
  }
  superPicker.disabled = false;
  const defaultOpt = document.createElement("option");
  defaultOpt.value = "";
  defaultOpt.textContent = "— Select Super Class —";
  superPicker.appendChild(defaultOpt);

  (classes[selected] || []).forEach(superName => {
    const opt = document.createElement("option");
    opt.value = superName;
    opt.textContent = superName;
    superPicker.appendChild(opt);
  });
});


// § DMGCALC ENGINE
// State variables and helper functions used by the damage calculator.
// All of these are toggled or adjusted via the UI in renderDmgBonusSection().

let dmgCalcMoveList = [];
let healCalcMoveList = [];
// Cursed status on either end of a heal (Support section switches): self halves
// your outgoing healing, target halves the healing it receives.
const healCursedActive = { self: false, target: false };
let utorStars = 1;          // 1-8: Astra stars you hold when Utor uses them all
let utorWithEnergy = false; // Utor's "heal and energy" choice: half the heal
// Tier 1 at 1-4 stars, 2 at 4-7, 3 at 8. The notes put 4 stars in both of the
// first two; read as the higher one.
function utorTier() { return utorStars >= 8 ? 3 : utorStars >= 4 ? 2 : 1; }
let energyCount = 0;
let darkCoreCount = 0;
let playerHpPct = 100; // 1-100: current player HP% — used by Bloody Berserker, Stellian Core
let absRadTurn = 1; // 1-5: current turn for Absolute Radiance buff
const ABS_RAD_BONUSES = [7.5, 10, 12.5, 15, 22.5];
let bulkUpStacks = 1; // 1-10: number of Bulk Up uses (additive 20% per stack)
let verdantArcherStacks = 1; // 1+: number of Verdant Archer procs (additive 15%/30% per stack; no cap since the winter update)
let poisedSlayerStacks = 1;  // 1-5: Poised Slayer block/dodge stacks (+5% damage and +5% crit chance each)
const POISED_SLAYER_CAP = 50;  // Poised Slayer's damage buff can not exceed 50%
let swiftFighterStacks = 1;  // 1-2: Swift Fighter dodges (20% SPD, capped at 30%)
let runicShieldStacks = 1;   // 1+: number of Runic Shield block procs (additive 10% per stack, Holy only)
let bloodlustStacks = 1;     // 1-11: Berserker Bloodlust stacks (capped at 11 since 2026-11-24) (+5% damage each, +10% each in Rage; added together)
let bloodlustRage = false;   // Berserker: in Rage (toggled by Rage Empower), so each Bloodlust stack is +10% instead of +5%
let enhancedBloodlustStacks = 1; // 1-4: Drauga Enhanced Bloodlust kills (+15% damage and +15% Speed each, added together; capped at 4 since 2026-11-24)
let looterStacks = 1;        // 1+: Looter kill stacks (15.75% LCK + 20% SPD per stack)
let hourglassStacks = 1; // 1-5: Sands Of Time stacks (20% per stack, capped at 5)
let boreasStacks = 1; // 1-5: Boreas Frost Stacks (7% dmg + 4% DR per stack, max 5 = +35% dmg / 20% DR)
let vydeerCritStacks = 0; // 0-10: Vydeer Crit Buildup turns (1.5% crit per turn, max 15%)
let vydeerSenseConsumed = 1; // 1-10: Sense consumed by Vydeer's Soul Reversal (+10% dmg per Sense, party-wide until your next turn)
let vydeerSenseHeld = 1;     // 1-10: Sense you hold (+7.5% dmg per Sense, 2026-11-24)
let immolationHeat = 1;      // 1-5: Immolation Heat (+5% dmg per Heat, 2026-11-24 rework)
// Fulgora: the element its Star Core holds. Spatial Attunement's +15% reaches
// only moves of that (effective) element.
const FULGORA_CORES = ["Physical", "Magic", "Fire", "Ice", "Nature", "Poison", "Holy", "Dark", "Hex"];
let fulgoraCore = "Physical";
let apostateStacks = 0;      // 0+: Apostate Resonance or Bloodied on you (Expurgation +2 base each)
let castAmplifyStacks = 1; // 1-4 (or 1-5 if Corvolus): Cast Amplify stacks (+20% each, added together)
const statusEffectsActive = { vulnerable: false, hexed: false, sundered: false, fractured: false, poisoned: false, overheat: false };
const teamBuffsActive = { mg: false, rallying: false, lesserEmp: false, castAmplify: false, blizzard: false, arcaneRitual: false, surprisePkg: false };
const summonBuffsActive = { spiritAwakening: false };
const statBuffsActive = { empPierceSpd: false, flourishSpd: false, focusStepSpd: false, fireSutraStr: false, swiftFighterSpd: false, lightspeedSpd: false, overloadStr: false };
let exposeActive = false;
let _flourishSpdAmt = 25; // 25 normally, 48 with Flourish Proficiency mastery
let ramiIdolStacks = 1;    // 1-2: Ramizcan Idol block/parry stacks (+15% each; it stacks twice since 2026-10-18)
let vaingLocketTurn = 1;   // 1-3: Vainglorious Locket current turn (10%→5%→0%)
let sinisterGazeDebuffs = 0;   // 0-3: debuffs on you when casting Sinister Gaze (+35% each, 2026-11-24)
let overcoreActive = false;      // Overcore (Darkwraith rm1): crits one tier higher (+1 crit mult) at max darkcores
let unendingFlowStacks = 1;    // 1-10: Blade Dancer Unending Flow consecutive hits (5% additive per stack, max 50%)
let rendingBarrageStacks = 1;  // 1-10: Impaler Rending Barrage Prof combined bleed stacks (2.5% per stack)
let demonicPresenceStacks = 1; // 1-5: Demonic Presence stacks (5% dmg per stack)
let goldRushGold = 0; // 0-50000: gold amount for Veneri Gold Rush (0.2% per 500 gold, cap 20%)
let candyRegenPct = 0; // 0-12.5: your HP regen % for the Candy weapon passive (2x regen %, cap 25%)
// `pct` is what the buff adds to a hit's Multi sum (Withered Grove §12: every
// "+X% damage" is added, not multiplied). Metrom's Grasp's +40% is for damage
// over time only, so it is never added to a direct hit; its -50% Defense on the
// enemy doubles direct hits instead (x2, in getStatusMultiplier).
const TEAM_BUFFS = [
  { key: 'mg',          label: "MG",            pct: 40, dotOnly: true, desc: "Metrom's Grasp: the enemy's Defense -50%, so direct hits deal x2 (a debuff on the target, so it multiplies), and +40% damage for DoT effects." },
  { key: 'rallying',    label: "Rallying Shout", pct: 10, desc: "Rallying Shout: all allies get a 10% damage buff, 10% DR and +20% crit chance for 3 turns." },
  { key: 'lesserEmp',  label: "Lesser Empower", pct: 15, desc: "+15% damage buff for 2 turns." },
  { key: 'castAmplify',label: "Cast Amplify",   pct: 20, desc: "+20% damage buff to magic/holy/fire/nature/ice/dark moves for 3 turns. Stacks add: +20% each." },
  { key: 'blizzard',   label: "Blizzard",       pct: 20, desc: "+20% ice damage for the team for 4 turns." },
  { key: 'arcaneRitual',label: "Arcane Ritual", pct: 40, desc: "~40% damage buff to magic/holy/fire/nature/ice/dark moves for 5 turns." },
  // Surprise Package is a scroll (Thief, Martial Artist): a bomb planted for 3
  // turns that the next hit detonates. Only a Physical or Magic hit gets the
  // +35%; every other affinity sets off a different payload instead.
  { key: 'surprisePkg', label: "Surprise Package", pct: 35, desc: "Scroll bomb (2 energy, 11 turn cooldown): the Physical or Magic hit that detonates it deals +35% bonus damage. The bomb itself deals 30% of max HP (5% on bosses). Other affinities trigger a different payload instead: Fire +15% fire damage and 10 Burning, Ice 6 Cold to all, Poison 20 Poison and 2 Weakened, Hex 1 Hex and 100 true damage, Dark 3 Vulnerable and 3 Weakened." },
];
// Cast Amplify and Arcane Ritual only reach these types.
const AMPLIFY_TYPES = ["Magic", "Holy", "Fire", "Nature", "Ice", "Dark"];
// --- Corruption form ---
// Being in your Corruption Form changes what a hit is worth, so the calculator
// can show the in-form number next to the normal one. Everything here is OFF by
// default: out of form is the ordinary case and the one people compare against.
//
// Only the form selected in the Corruption picker is offered. Where the game
// states a number it is used as written; where it does not — how much Crit
// Chance Light Force gives (30-40% of it, owner's tests) — the control is a
// slider you set yourself
// rather than a figure presented as fact.
const corruptionBuffsActive = { notch: false, condemned: false, lightForce: false };
let notchSpent     = 5;   // 1..cap  Notch consumed by this hit
let notchCap       = 5;   // 1..12   your max energy, which is also the Notch cap
let condemnedPct   = 10;  // 10..50  bonus true damage: 10, +10 per 75 Corrupt Power, max 50 (2026-11-24)
let lightForceAmt   = 0;   // 0..500  your Light Force (capped at 500 since 2026-11-24)
let lightForceRatio = 35;  // 30..40  Crit Chance per Light Force, in % (owner's tests: 30-40%, not 1:1)
function lightForceCritPct() { return lightForceAmt * lightForceRatio / 100; }

let overheatStacks = 1; // 1-10: Overheat stacks (+8% dmg each)
const enchantCondActive = { cursed: false, cursedSundered: false, inferno: false, midasProc: false, reaperProc: false, frostedColdEnemy: false, ignition: false };
let enchantReaperEnemyHp = 100; // 0-100: enemy HP% for Reaper proc damage calc
let ghoststeelStacks = 0;  // Ghoststeel: successful steals, 0-5, +5% damage each
let hauntedStacks = 0;     // Wraith: Haunted on the target, 0-5, +3% damage taken each
let hauntedClothBlind = 0;  // Haunted Cloth: Blinded stacks on enemies, 0-50 -> +stacks/2 Crit Chance (cap 25)
// Stealth Strike: "Increases damage dealt by 100% if invisible while attacking".
// On, that one move gets +100 in its Multi sum. Invisibility's own +20% (and
// Shadow Master's +30%) stays on the Shadow Form row.
let stealthStrikeInvisible = false;

// The formula's Flat (added to the SCALED base, so it rides the Multi sum,
// statuses and crits) and TrueFlat (added to each hit after everything). The
// winter update reworked the two gears that fed them, Crystalline Spike and
// Blooming Eye, so nothing does now. Every damage path still reads both: a new
// source only has to be priced here.
function getFlatDmgBonus() { return 0; }
function getTrueFlatDmg()  { return 0; }
let crusherStacks = 1; // 1-11: Crusher status applications (+7% each, total capped at +75%)
// Crusher (Brawler): every status you apply, new or already on the target,
// grants +7%, and the game caps what Crusher can give at +75%. Additive like
// every other damage buff (§12), so 7 a status: the cap first binds at 11
// (77 -> 75), which is why the counter goes to 11.
const CRUSHER_CAP_PCT = 75;
const CRUSHER_MAX_STACKS = 11;
function getCrusherPct() { return Math.min(CRUSHER_CAP_PCT, 7 * crusherStacks); }
// Crusher's other half: "Instead of dealing 20% extra damage to vulnerable
// enemies, now deal 25%." A target status, so it stays a multiplier.
function getVulnerableMult() {
  return dmgBonusPassives.some(p => p.name === "Crusher") ? 1.25 : 1.20;
}
let coagNailStacks = 1; // 1-10: Coagulated Finger Nail turns (+1.5 to all base stats per stack)
let ssbProcChance = 35; // 30-40: Spiked Steel Ball per-hit proc chance (dev claims ~30-40%); shown for reference - the row is the proc (a separate hit, x1.35)
let oppressionCount = 1; // 1-5: unique status effects on target for Oppression (+5% each)
let curseConsumeCount = 1; // 1-10: statuses Curse Consumption (Cursed Brand) consumed, +5% each
let shatteringDebuffCount = 1; // debuffs on target for Shattering
let reversingDebuffCount  = 1; // debuffs on self for Reversing
let karmaStacks = 0;          // 0+: Karma stacks on target for Arbiter (N) Pronouncement calc
const shardToggleActive = { striking: false, executing: false };
let selectedBoss = null;
let bossCorrupted = false;
let dcTargetGroupOpen = "bosses"; // which target group is expanded: "bosses" | "mobs" | null

// Entries in BOSS_DATA that belong under the "Bosses" group; everything else is a mob.
const DC_BOSS_NAMES = new Set([
  "Yar'Thul, The Blazing Dragon",
  "Thorian, The Rotten",
  "Seraphon",
  "Arkhaia",
  "Metrom's Vessel",
  "Pterathanaian",
  "Handaconda",
  "Shadeblade",
  "Slime King",
  "Carnis",
  "Shade of Rex",
  "Shade of Ozurie",
  "Shade of Sylvanis",
  "Shade of Loras",
  "Shade of Kartha",
]);

const BOSS_DATA = {
  "Yar'Thul, The Blazing Dragon": {
    hp: 800,
    hpVariants: { "Corrupted": 1200 },
    res: { Physical: 0.85, Fire: 0.50, Hex: 1.10 },
  },
  "Thorian, The Rotten": {
    hp: 2000,
    hpVariants: { "Corrupted": 3000 },
    res: { Dark: 0.70, Physical: 0.70, Hex: 0.70, Poison: 0.75, Nature: 0.90, Fire: 1.10, Holy: 1.35 },
  },
  "Seraphon": {
    hp: 3500,
    hpVariants: { "Corrupted": 5250 },
    res: { Physical: 0.80, Holy: 0.90, Dark: 1.20 },
  },
  "Arkhaia": {
    hp: 4000,
    hpVariants: { "Corrupted": 6000 },
    res: { Dark: 0.80, Physical: 0.80, Holy: 1.20 },
  },
  "Metrom's Vessel": {
    hp: 10000,
    hpVariants: { "Corrupted": 15000 },
    res: { Hex: 0.90, Dark: 0.90, Nature: 1.10, Holy: 1.20 },
  },
  "Pterathanaian": {
    hp: 2500,
    hpVariants: { "Corrupted": 3750 },
    res: { Hex: 0.75, Dark: 0.75, Holy: 1.20, Fire: 1.20, Nature: 1.20 },
  },
  "Handaconda": {
    hp: 7500,
    hpVariants: { "Corrupted": 10000 },
    res: { Physical: 0.50, Holy: 0.50, Arcane: 0.50, Fire: 1.25 },
  },
  "Shadeblade": {
    hp: 200,
    hpVariants: { "Corrupted": 300 },
    res: {},
  },
  "Slime King": {
    hp: 400,
    hpVariants: { "Corrupted": 600 },
    res: { Physical: 0.90, Magic: 0.70, Poison: 0.70, Fire: 1.20, Nature: 1.20 },
  },
  "Carnis": {
    hp: 380,
    hpVariants: { "Corrupted": 570 },
    res: {},
  },
  // Shade bosses (2026-12, Trello): solo HP - it rises with party size - and
  // no Corrupted variant is known.
  "Shade of Rex": {
    hp: 9000,
    hpVariants: {},
    res: { Hex: 1.10, Physical: 0.85, Holy: 1.35, Nature: 0.85, Fire: 1.15, Poison: 0.70, Magic: 1.10, Dark: 0.60 },
  },
  "Shade of Ozurie": {
    hp: 6000,
    hpVariants: {},
    res: { Physical: 0.95, Holy: 1.35, Nature: 0.85, Fire: 1.15, Dark: 0.60, Poison: 0.70 },
  },
  "Shade of Sylvanis": {
    hp: 6000,
    hpVariants: {},
    res: { Hex: 1.10, Physical: 0.95, Holy: 1.35, Fire: 1.15, Dark: 0.60, Poison: 0.70, Nature: 0.85 },
  },
  "Shade of Loras": {
    hp: 7500,
    hpVariants: {},
    res: { Physical: 0.90, Holy: 1.35, Nature: 0.85, Fire: 1.15, Dark: 0.60, Poison: 0.70 },
  },
  "Shade of Kartha": {
    hp: 7500,
    hpVariants: {},
    res: { Physical: 0.95, Holy: 1.35, Nature: 0.85, Fire: 0.70, Dark: 0.60, Poison: 0.70, Magic: 0.90 },
  },
  "White Bunny":    { hp: 50,  hpVariants: {}, res: {} },
  "Frosted Slime":  { hp: 20,  hpVariants: { "Corrupted": 30   }, res: { Ice: 0.70, Magic: 0.80, Dark: 1.10, Fire: 1.30 } },
  "Joyous Spirit":  { hp: 30,  hpVariants: { "Corrupted": 45   }, res: { Ice: 0.70, Magic: 0.80, Dark: 1.10, Fire: 1.30 } },
  "Thief":          { hp: 12,  hpVariants: { "Corrupted": 18   }, res: { Physical: 0.90, Magic: 1.10, Fire: 1.10 } },
  "Slime":          { hp: 15,  hpVariants: { "Corrupted": 22.5 }, res: { Poison: 0.80, Magic: 0.90, Fire: 1.20 } },
  "Grass Spirit":   { hp: 20,  hpVariants: { "Corrupted": 30   }, res: { Nature: 0.60, Hex: 0.85, Magic: 0.85, Physical: 1.10, Dark: 1.20 } },
  "Zombie Mushroom":{ hp: 35,  hpVariants: { "Corrupted": 52.5 }, res: { Poison: 0.80, Hex: 0.90, Fire: 1.10, Holy: 1.20 } },
  "Sand Elemental": { hp: 30,  hpVariants: { "Corrupted": 45   }, res: { Physical: 0.90, Nature: 1.10 } },
  "Desert Bandit":  { hp: 35,  hpVariants: { "Corrupted": 52.5 }, res: { Fire: 0.80, Physical: 0.95, Poison: 1.20 } },
  "Stray Sandstorm":{ hp: 65,  hpVariants: { "Corrupted": 97.5 }, res: { Hex: 0.80, Dark: 0.80, Nature: 0.80, Poison: 1.10 } },
  "Sand Golem":     { hp: 70,  hpVariants: { "Corrupted": 105  }, res: { Physical: 0.75, Dark: 1.10, Nature: 1.10, Magic: 1.10 } },
  "Fog Spirit":     { hp: 45,  hpVariants: { "Corrupted": 67.5 }, res: { Hex: 0.60, Poison: 0.60, Physical: 0.80, Magic: 1.20, Fire: 1.20 } },
  "Venom Shroom":   { hp: 50,  hpVariants: { "Corrupted": 75   }, res: { Poison: -1.50, Hex: 0.70, Physical: 0.90, Magic: 1.10, Fire: 1.30 } },
  "Cursed Corpse":  { hp: 95,  hpVariants: { "Corrupted": 142.5}, res: { Hex: 0.20, Poison: 0.50, Dark: 0.70, Physical: 0.85, Fire: 1.20, Holy: 1.30 } },
  "Cess Horror":    { hp: 110, hpVariants: { "Corrupted": 165  }, res: { Poison: 0.50, Dark: 0.50, Hex: 0.70, Physical: 0.90, Holy: 1.10, Fire: 1.30 } },
  "Lava Crab":      { hp: 80,  hpVariants: { "Corrupted": 120  }, res: { Fire: 0.45, Physical: 0.85, Dark: 1.20 } },
  "Magma Golem":       { hp: 120, hpVariants: { "Corrupted": 180  }, res: { Fire: 0.60, Physical: 0.80, Nature: 0.90, Magic: 1.20 } },
  "Star Slime":        { hp: 20,  hpVariants: { "Corrupted": 30   }, res: { Dark: 0.70, Magic: 0.80, Poison: 0.80, Fire: 1.10, Holy: 1.20 } },
  "Goblin":            { hp: 35,  hpVariants: { "Corrupted": 52.5 }, res: { Physical: 0.90, Magic: 1.10, Fire: 1.10 } },
  "Gon":               { hp: 20,  hpVariants: { "Corrupted": 30   }, res: { Hex: 0.80, Poison: 0.80, Nature: 0.80, Holy: 1.20, Magic: 1.20, Physical: 1.20, Fire: 1.20 } },
  "Thanasludd":        { hp: 30,  hpVariants: { "Corrupted": 45   }, res: { Physical: 0.60, Poison: 0.60, Fire: 0.60, Hex: 0.60, Nature: 0.60, Holy: 1.10 } },
  "Night Raider":      { hp: 65,  hpVariants: { "Corrupted": 97.5 }, res: { Fire: 0.80, Physical: 0.95, Poison: 1.20 } },
  "Duneguard":         { hp: 100, hpVariants: { "Corrupted": 150  }, res: { Physical: 0.75, Holy: 0.75, Fire: 0.75, Magic: 1.25, Dark: 1.25 } },
  "Sentient Darkness": { hp: 250, hpVariants: { "Corrupted": 375  }, res: { Hex: 0.50, Dark: 0.50, Physical: 0.80, Poison: 0.80, Fire: 1.10, Holy: 1.30 } },
  "Ptoruco":           { hp: 50,  hpVariants: { "Corrupted": 75   }, res: { Hex: 0.80, Dark: 0.80, Fire: 1.30, Holy: 1.30 } },
  "Sand Bunny":     { hp: 600, hpVariants: {}, res: {} },
  "Magmatic Bunny": { hp: 600, hpVariants: {}, res: {} },
  "Malevolent Bunny": { hp: 215, hpVariants: {}, res: {} },
  "Gigapascha":     { hp: 250, hpVariants: {}, res: {} },
  // Withered Grove, level 35-50 band. HP and resistances straight from the
  // changelog. No Corrupted variants are documented for these, hence the empty
  // hpVariants — the Corrupted toggle simply has nothing to switch to.
  "Reanimant":        { hp: 145, hpVariants: {}, res: { Physical: 0.85, Poison: 0.40, Dark: 0.70, Ice: 1.10, Fire: 1.25, Holy: 1.40 } },
  "Infused Mushroom": { hp: 110, hpVariants: {}, res: { Poison: 0.20, Nature: 0.70, Physical: 0.90, Ice: 1.10, Holy: 1.10, Fire: 1.35 } },
  "Tunechudd":        { hp: 155, hpVariants: {}, res: { Dark: 0.60, Magic: 1.10, Holy: 1.30 } },
  "Zealot":           { hp: 120, hpVariants: {}, res: { Dark: 0.60, Poison: 0.70, Holy: 1.35 } },
  "Magical Zealot":   { hp: 130, hpVariants: {}, res: { Fire: 0.60, Magic: 0.80, Nature: 0.90, Dark: 0.90, Holy: 1.15, Physical: 1.20 } },
  "Arboreal Animant": { hp: 175, hpVariants: {}, res: { Nature: 0.40, Poison: 0.60, Dark: 0.75, Physical: 0.85, Holy: 1.10, Ice: 1.15, Fire: 1.50 } },
};

// Withered Grove enemies get their own collapsible group in the damage-calc
// target list rather than being lost in the general Mobs bucket.
const DC_WITHERED_GROVE = new Set([
  "Reanimant", "Infused Mushroom", "Tunechudd", "Zealot", "Magical Zealot", "Arboreal Animant",
]);

const STAT_LABEL_MAP = { STR: "str", ARC: "arc", END: "end", SPD: "spd", LCK: "lck" };

// Parses a move scaling string (e.g. "STR/75 + ARC/100") into a structured array.
// Returns [{ stat, scaling, label }, ...], or null if the string is missing or unparseable.
// Strings containing "?", "*", or "%" are treated as unknown and return null.
function parseScaling(scalingStr) {
  if (!scalingStr) return null;
  const s = scalingStr.trim();
  if (s === "N/A" || s === "Unknown" || s === "" || s.includes("%") || s.includes("*") || s.includes("?")) return null;
  const parts = s.split("+").map(p => p.trim());
  const result = [];
  for (const part of parts) {
    const m = part.match(/^(STR|ARC|END|SPD|LCK)\/(\d+(?:\.\d+)?)$/);
    if (!m) return null;
    result.push({ stat: STAT_LABEL_MAP[m[1]], scaling: +m[2], label: m[1] });
  }
  return result.length ? result : null;
}

// Returns the fully-calculated total for a given stat key (e.g. "str", "arc"),
// combining allocated points, race base, level bonus, armour, mastery, gear,
// and innate percentage multipliers — the same value used in damage formulas.
function getTotalStat(statKey) {
  const row = document.querySelector(`.stat-row[data-stat="${statKey}"] .stat-val`);
  const allocated = row ? +row.value : 0;
  const lvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
  const lvlBonus = levelStatBonus(lvl);
  const masteryStats = getMasteryStatBonuses();
  const armourEl = document.getElementById("armour-main");
  const armourData = armourItems?.[armourEl?.value] || {};
  // Third consumer of the shared gear breakdown. It used to sum gear on its own
  // and, like _buildStatDetail, silently omitted tier points — so getTotalStat
  // disagreed with the stat row it was supposed to describe.
  const gearBonuses = {};
  gearStatContributions().forEach(c => Object.entries(c.stats).forEach(([k, v]) => {
    if (v) gearBonuses[k] = (gearBonuses[k] || 0) + v;
  }));
  const crystalBonus = combatFlatStat(statKey);
  // Combined pct: innate (str/arc +15%) + armour stat pct. Applied only to (invested + race base + level bonus).
  const INNATE_PCT = { str: 15, arc: 15 };
  const armourStatPct = (armourData.pct || {})[statKey] ?? 0;
  const totalStatPct  = (INNATE_PCT[statKey] ?? 0) + armourStatPct;
  const pctBase   = allocated + (raceBase[statKey] ?? 0) + lvlBonus;
  const otherFlat = (armourData[statKey] ?? 0) + (masteryStats[statKey] ?? 0) + (gearBonuses[statKey] ?? 0) + crystalBonus;
  let total = Math.round(pctBase * (1 + totalStatPct / 100)) + otherFlat;
  if (hasGearEquipped("Coagulated Finger Nail") && dmgBonusActive["passive:Coagulated Finger Nail"]) {
    total += coagNailStacks * 1.5;
  }
  if (dmgBonusActive["passive:Looter"] && masteryState["rm1"] && getActiveMasteryData()?.nodes?.rm1?.name === "Looter") {
    if (statKey === "lck") total = Math.round(total * (1 + looterStacks * 0.1575));
    if (statKey === "spd") total = Math.round(total * (1 + looterStacks * 0.20));
  }
  if (statKey === "str" && statBuffsActive.fireSutraStr) total = Math.round(total * 1.25);
  // Overload (Lancer cm1): "Poised Slayer also grants you a 5% Strength Buff."
  if (statKey === "str" && statBuffsActive.overloadStr) total = Math.round(total * 1.05);
  if (permuthPct(statKey)) total = Math.round(total * permuthMult(statKey));
  const _ivoryMult = ivoryStatMult();
  if (_ivoryMult > 1) total = Math.round(total * _ivoryMult);
  if (statKey === "lck") { const _midasMult = midasLckMult(); if (_midasMult > 1) total = Math.round(total * _midasMult); }
  if (statKey === "spd") {
    const spdPct = (statBuffsActive.empPierceSpd ? 25 : 0)
                 + (statBuffsActive.swiftFighterSpd ? Math.min(30, 20 * swiftFighterStacks) : 0)
                 + ((racePicker.value === "Drauga (6%)" && dmgBonusActive["passive:Enhanced Bloodlust"]) ? 15 * enhancedBloodlustStacks : 0);
    const spdFlat = (statBuffsActive.flourishSpd ? _flourishSpdAmt : 0)
                  + (statBuffsActive.focusStepSpd ? Math.max(1, +lvlInput.value || 1) * 2 : 0)
                  + (statBuffsActive.lightspeedSpd ? Math.round(getTotalStat("arc") * 0.10) : 0);
    if (spdPct || spdFlat) total = Math.round(total * (1 + spdPct / 100)) + spdFlat;
  }
  return total;
}

function recalcOpenDetails() {
  // Self Destruct is not a .dc-detail, so it was never caught by this sweep.
  // Without it, toggling Fractured updated every move on the page except the
  // one whose whole display is a computed number.
  refreshSelfDestructBoxes();
  document.querySelectorAll(".dc-detail").forEach(detail => {
    if (detail.style.display === "none") return;
    const rowEl = detail.previousElementSibling;
    if (!rowEl) return;
    if (rowEl.dataset.hidx !== undefined) { toggleHealDetail(rowEl, +rowEl.dataset.hidx, true); return; }
    const idx = rowEl.dataset.idx;
    if (idx === undefined) return;
    toggleDmgDetail(rowEl, +idx, true);
  });
}

// Returns outgoing / incoming heal multipliers from displayed stat panel
function getOutHealMult() {
  const el = document.querySelector('.percent-item[data-stat="out-heal"] .percent-val');
  return el ? (parseFloat(el.textContent) || 100) / 100 : 1;
}
// Max HP for heals that add a share of it — Holy Grace is "18 + 4%".
// Read off the same percent panel the heal multipliers come from, so it can
// never drift from what the page is showing. With Paranoxian Crux the cell
// reads "X (Y Shield)" and parseFloat takes the current-HP half, which is the
// right number to heal a fraction of anyway.
function getMaxHp() {
  const el = document.querySelector('.percent-item[data-stat="end"] .percent-val');
  return el ? (parseFloat(el.textContent) || 0) : 0;
}
function getIncHealMult() {
  const el = document.querySelector('.percent-item[data-stat="inc-heal"] .percent-val');
  return el ? (parseFloat(el.textContent) || 100) / 100 : 1;
}

// Cursed halves healing (patch 2026-09-16): a Cursed caster's outgoing heals
// and a Cursed target's incoming heals, x0.25 when both are Cursed. Kept apart
// from the two readers above: those come off the percent panel, which knows
// nothing about statuses, and the heal working shows each step on its own.
const CURSED_HEAL_MULT = 0.5;
const HEAL_CURSED_DEFS = [
  { key: "self",   label: "You are Cursed",   tag: "outgoing", desc: "Cursed halves the healing you give." },
  { key: "target", label: "Target is Cursed", tag: "incoming", desc: "Cursed halves the healing the target receives." },
];
function getCursedOutHealMult() { return healCursedActive.self   ? CURSED_HEAL_MULT : 1; }
function getCursedIncHealMult() { return healCursedActive.target ? CURSED_HEAL_MULT : 1; }
function renderHealCursedToggles() {
  return `<div class="dc-bonus-list dc-heal-cursed">` + HEAL_CURSED_DEFS.map(d => {
    const on = healCursedActive[d.key];
    return `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-heal-cursed="${d.key}" onclick="toggleHealCursed('${d.key}')" title="${d.desc}">
      <div class="dc-bonus-check">${on ? "✓" : ""}</div>
      <span class="dc-bonus-name">${d.label}</span>
      <span class="dc-bonus-pct">×${CURSED_HEAL_MULT.toFixed(2)} ${d.tag}</span>
    </div>`;
  }).join("") + `</div>`;
}
// Repaints the two switches in place rather than re-rendering the move list,
// which would close every open working.
function toggleHealCursed(key) {
  if (!Object.prototype.hasOwnProperty.call(healCursedActive, key)) return;
  healCursedActive[key] = !healCursedActive[key];
  document.querySelectorAll(".dc-heal-cursed").forEach(el => { el.outerHTML = renderHealCursedToggles(); });
  recalcOpenDetails();
}

// A move the DMG calc's Support list works out: a base heal figure (Holy Grace),
// or only a share of max HP by the stars you hold (Astra's Utor).
function isHealMove(m) {
  return m.type === "Active" && (m.healing !== undefined || m.healingPctHpByTier !== undefined);
}

// The counter sits in Utor's own working, so repainting the open workings is enough.
function changeUtorStars(delta) {
  utorStars = Math.min(8, Math.max(1, utorStars + delta));
  recalcOpenDetails();
}
function toggleUtorEnergy() {
  utorWithEnergy = !utorWithEnergy;
  recalcOpenDetails();
}

function toggleHealDetail(rowEl, idx, forceOpen = false) {
  const detail = rowEl.nextElementSibling;
  if (!detail || !detail.classList.contains("dc-detail")) return;
  if (!forceOpen && detail.style.display !== "none") {
    detail.style.display = "none"; rowEl.classList.remove("dc-row-open"); return;
  }

  const m = healCalcMoveList[idx];

  // Utor: the share of max HP for the stars on its counter, through the same
  // heal multipliers as below.
  if (m.healingPctHpByTier) {
    const pct = m.healingPctHpByTier[utorTier()] * (utorWithEnergy ? 0.5 : 1);
    const maxHp = getMaxHp();
    let v = maxHp * pct / 100;
    let line = `${utorStars} star${utorStars === 1 ? "" : "s"} (tier ${utorTier()}): ${pct}% of ${Math.round(maxHp)} max HP = <b>${v.toFixed(1)}</b>`;
    [[getOutHealMult(), "outgoing heal"], [getCursedOutHealMult(), "you are Cursed"],
     [getIncHealMult(), "incoming heal"], [getCursedIncHealMult(), "target is Cursed"]].forEach(([mult, tag]) => {
      if (mult === 1) return;
      v *= mult;
      line += ` × ${mult.toFixed(2)} <span class="dc-bonus-tag">[${tag}]</span> = <b>${v.toFixed(1)}</b>`;
    });
    detail.innerHTML = `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stars held <span style="color:#aaa;font-size:11px">(1–8, all used up)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeUtorStars(-1)">−</button>
          <span class="dc-energy-val">${utorStars}</span>
          <button class="dc-energy-btn" onclick="changeUtorStars(1)">+</button>
        </div>
      </div><div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Heal and energy <span style="color:#aaa;font-size:11px">(half the heal)</span></span>
        <div class="dc-bonus-check dc-toggle-btn${utorWithEnergy ? " dc-bonus-on" : ""}" onclick="toggleUtorEnergy()" style="cursor:pointer;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid #555;border-radius:3px;">${utorWithEnergy ? "✓" : ""}</div>
      </div><div class="dc-calc">${line}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open");
    return;
  }

  const scalings = parseScaling(m.scaling);
  const baseHeal = +m.healing;
  // Some heals add a share of your own max HP on top of the scaled base —
  // Holy Grace is "18 + 4%". Added AFTER the stat scaling, because the
  // percentage is of your health rather than of the base.
  const pctHp = parseFloat(m.healingPctHp);
  const hpPart = isFinite(pctHp) ? getMaxHp() * pctHp / 100 : 0;

  let statLine = "";
  let scaledHeal = baseHeal;

  if (scalings) {
    const statParts = scalings.map(({ stat, scaling, label }) => {
      const val = getTotalStat(stat);
      return { label, val, scaling, contrib: val / scaling };
    });
    const totalContrib = statParts.reduce((s, p) => s + p.contrib, 0);
    scaledHeal = baseHeal * (1 + totalContrib);
    const partsStr = statParts.map(p => `${p.label}(${p.val})/${p.scaling}`).join(" + ");
    statLine = `${baseHeal}(1 + ${partsStr}) = <b>${scaledHeal.toFixed(1)}</b>`;
  } else {
    statLine = `Base heal: <b>${baseHeal}</b>`;
  }

  if (hpPart) {
    scaledHeal += hpPart;
    statLine += ` &nbsp;+&nbsp; ${pctHp}% of ${Math.round(getMaxHp())} max HP ` +
                `(${hpPart.toFixed(1)}) = <b>${scaledHeal.toFixed(1)}</b>`;
  }

  const outMult = getOutHealMult();
  const incMult = getIncHealMult();
  const cursedOut = getCursedOutHealMult();
  const cursedInc = getCursedIncHealMult();
  const outgoing = scaledHeal * outMult * cursedOut;
  const received = outgoing * incMult * cursedInc;

  let formula = statLine;

  if (outMult !== 1) {
    formula += ` × ${outMult.toFixed(2)} <span class="dc-bonus-tag">[outgoing heal]</span> = <b>${(scaledHeal * outMult).toFixed(1)}</b>`;
  }
  if (cursedOut !== 1) {
    formula += ` × ${cursedOut.toFixed(2)} <span class="dc-bonus-tag">[you are Cursed]</span> = <b>${outgoing.toFixed(1)}</b>`;
  }

  formula += `<br><span class="dc-heal-out-line">Outgoing heal: <b>${outgoing.toFixed(1)}</b></span>`;

  if (incMult !== 1 || cursedInc !== 1) {
    const incSteps = (incMult !== 1 ? ` × ${incMult.toFixed(2)} <span class="dc-bonus-tag">[incoming heal]</span>` : "") +
                     (cursedInc !== 1 ? ` × ${cursedInc.toFixed(2)} <span class="dc-bonus-tag">[target is Cursed]</span>` : "");
    formula += `<br><span class="dc-heal-inc-line">Received by target: ${outgoing.toFixed(1)}${incSteps} = <b>${received.toFixed(1)}</b></span>`;
  } else {
    formula += `<br><span class="dc-heal-inc-line">Received by target: <b>${outgoing.toFixed(1)}</b></span>`;
  }

  detail.innerHTML = `<div class="dc-calc">${formula}</div>`;
  detail.style.display = "block"; rowEl.classList.add("dc-row-open");
}

function getCritDmgMult() {
  const el = document.getElementById("crit-dmg-pct");
  const v = el ? parseFloat(el.textContent) : NaN;
  return isNaN(v) ? null : v;
}

function getCritChancePct() {
  const el = document.getElementById("crit-chance-pct");
  if (!el) return null;
  const v = parseFloat(el.textContent);
  return isNaN(v) ? null : Math.max(0, v);
}

// Returns overcrit tiers (0 = no overcrit, 1 = orange, 2 = red, ...)
// and the overflow chance for the next tier.
function getOvercritInfo() {
  const cc = getCritChancePct();
  if (cc === null || cc <= 100) return null;
  const tier     = Math.floor(cc / 100);     // guaranteed exponent level (1 = normal, 2 = orange...)
  const overflow = cc % 100;                  // % chance of going one tier higher
  return { tier, overflow, cc };
}

// Each crit tier past a normal crit adds +1 to the crit multiplier (Withered
// Grove rework: "Getting a higher tier of critical hit will increase the Crit
// Damage multiplier by 1"). At 2.25x, orange is 3.25x - not 2.25 x 2 = 4.50x.
// `trueFlat` is the move's True Flat total (per hit x hits): it is added
// to each tier's figure after the crit, never multiplied by it (§12).
function buildOvercritLines(finalDmg, critMult, ccOverride = null, trueFlat = 0) {
  if (critMult === null) return '';
  let info;
  if (ccOverride !== null) {
    if (ccOverride <= 100) return '';
    const cc = ccOverride;
    info = { cc, tier: Math.floor(cc / 100), overflow: cc % 100 };
  } else {
    info = getOvercritInfo();
    if (!info) return '';
  }
  let out = '';
  const tfNote = trueFlat ? ` <span class="dc-bonus-tag">[+${trueFlat} True Flat]</span>` : '';
  const orangeDmg = finalDmg * (critMult + 1);
  const orangeLabel = info.tier >= 2 ? 'guaranteed' : `${Math.round(info.overflow)}% chance`;
  out += `<br><span class="dc-overcrit-line dc-overcrit-orange">🟠 Orange crit [${orangeLabel}] (×${(critMult + 1).toFixed(2)})${tfNote}: <b>${(orangeDmg + trueFlat).toFixed(1)}</b></span>`;
  if (info.cc > 200) {
    const redDmg = finalDmg * (critMult + 2);
    const redLabel = info.tier >= 3 ? 'guaranteed' : `${Math.round(info.overflow)}% chance`;
    out += `<br><span class="dc-overcrit-line dc-overcrit-red">🔴 Red crit [${redLabel}] (×${(critMult + 2).toFixed(2)})${tfNote}: <b>${(redDmg + trueFlat).toFixed(1)}</b></span>`;
  }
  if (info.cc > 300) {
    const purpleDmg = finalDmg * (critMult + 3);
    const purpleLabel = info.tier >= 4 ? 'guaranteed' : `${Math.round(info.overflow)}% chance`;
    out += `<br><span class="dc-overcrit-line dc-overcrit-purple">🟣 Purple crit [${purpleLabel}] (×${(critMult + 3).toFixed(2)})${tfNote}: <b>${(purpleDmg + trueFlat).toFixed(1)}</b></span>`;
  }
  return out;
}

// Drauga race passive: Vampiric Crits — heal 10% of crit damage (2026-11-24 patch)
function draugaCritHealLine(critDmg) {
  if (racePicker.value !== "Drauga (6%)") return '';
  const heal = critDmg * 0.10;
  return `<br><span class="dc-drauga-heal-line">🩸 Vampiric Crits: ${critDmg.toFixed(1)} × 10% = <b>+${heal.toFixed(1)} HP</b></span>`;
}

// Mastery lifesteal heal lines shown below the final damage result.
// `finalDmg` is the hit before True Flat; `trueFlat` (per hit x hits) is
// damage dealt too, so it is added to the healed figure, uncritted.
function buildLifestealHealLines(finalDmg, m, critMult = null, trueFlat = 0) {
  let out = '';
  // The Compare tab reads the move's final figures from here.
  if (typeof window !== "undefined") window._dcLastHit = { dmg: finalDmg + trueFlat, crit: critMult !== null ? finalDmg * critMult + trueFlat : null };
  const sc = superPicker.value;
  function _lsLine(icon, label, pct, mainDmg, incHealMult = 1) {
    const dmg = mainDmg + trueFlat;
    const heal = dmg * pct;
    const incTag = incHealMult !== 1 ? ` <span class="dc-bonus-tag">[×${incHealMult.toFixed(2)} inc. heal → +${(heal * incHealMult).toFixed(1)} HP received]</span>` : '';
    let s = `${icon} ${label}: ${dmg.toFixed(1)} × ${pct * 100}% = <b>+${heal.toFixed(1)} HP</b>${incTag}`;
    if (critMult !== null) {
      const critHeal = (mainDmg * critMult + trueFlat) * pct;
      const critIncTag = incHealMult !== 1 ? ` → +${(critHeal * incHealMult).toFixed(1)} HP` : '';
      s += `  <span class="dc-bonus-tag">|</span>  crit: <b>+${critHeal.toFixed(1)} HP</b>${critIncTag}`;
    }
    return `<br><span class="dc-lifesteal-line">${s}</span>`;
  }
  if (sc === "Impaler (Ch)" && masteryState["rm1"])
    out += _lsLine('🩸', 'Siphoning <span class="dc-bonus-tag">[vs bleeding]</span>', 0.05, finalDmg);
  if (sc === "Monk (Or)" && masteryState["cm1"])
    out += _lsLine('🔥', 'Heated Recovery <span class="dc-bonus-tag">[vs burning]</span>', 0.05, finalDmg);
  if (sc === "Berserker (Ch)" && masteryState["lm1"] && m.moveType === "Physical")
    out += _lsLine('⚔️', 'The Big Sword', 0.075, finalDmg);
  if (sc === "Saint (Or)" && masteryState["cm1"])
    out += _lsLine('✨', 'All For One', 0.20, finalDmg, 1.40);
  // Heresy: what a hit grants (2026-11-24 patch): Light Force = the move's base
  // damage x (1 + Crit Tier), per hit, capped at 500 held. Corrupt Power = half
  // the Light Force (owner's tests, 2026-10-21). Here because every damage path
  // ends with this.
  if (typeof corruptionPicker !== "undefined" && corruptionPicker?.value === "Heresy") {
    const base = parseFloat(String(m && m.damage !== undefined ? m.damage : "")) || 0;
    const lf = base;
    let h = `🕊️ Heresy: <b>+${+lf.toFixed(2)} Light Force</b> a hit <span class="dc-bonus-tag">[base ${base} × (1 + 0)]</span> · <b>+${+(lf / 2).toFixed(2)} Corrupt Power</b>`;
    if (critMult !== null) {
      const lfc = base * 2;
      h += `  <span class="dc-bonus-tag">|</span>  crit: <b>+${+lfc.toFixed(2)} Light Force</b> <span class="dc-bonus-tag">[base × (1 + 1); × 3 at crit tier 2]</span> · <b>+${+(lfc / 2).toFixed(2)} Corrupt Power</b>`;
    }
    out += `<br><span class="dc-lifesteal-line">${h}</span>`;
  }
  return out;
}

// Expected lifesteal heal shown below the expected damage line for multi-hit moves
function buildLifestealExpectedLine(expectedDmg, m) {
  let out = '';
  const sc = superPicker.value;
  function _lsExp(icon, label, pct, dmg, incHealMult = 1) {
    const heal = dmg * pct;
    const incTag = incHealMult !== 1 ? ` → +${(heal * incHealMult).toFixed(1)} HP received` : '';
    return `<br><span class="dc-lifesteal-line">${icon} ${label} expected heal: <b>+${heal.toFixed(1)} HP</b>${incTag}</span>`;
  }
  if (sc === "Impaler (Ch)" && masteryState["rm1"])
    out += _lsExp('🩸', 'Siphoning', 0.05, expectedDmg);
  if (sc === "Monk (Or)" && masteryState["cm1"])
    out += _lsExp('🔥', 'Heated Recovery', 0.05, expectedDmg);
  if (sc === "Berserker (Ch)" && masteryState["lm1"] && m.moveType === "Physical")
    out += _lsExp('⚔️', 'Big Sword', 0.075, expectedDmg);
  if (sc === "Saint (Or)" && masteryState["cm1"])
    out += _lsExp('✨', 'All For One', 0.20, expectedDmg, 1.40);
  return out;
}

// Expected crit multiplier for one hit. Below 100% crit it is the usual blend,
// 1 + p x (critMult - 1). From 100% every hit crits, and the overflow past each
// hundred is the chance of the next tier, which adds +1: 150% crit at 2.25x is
// 2.25 + 0.5 = 2.75x, 200% is a guaranteed orange at 3.25x. The old blend kept
// scaling p past 1 and overstated every overcrit build. Mirrored by
// tools/ai/model.js expectedMultiplier.
function getExpectedCritMult(critMult, critChancePct) {
  const cc = Math.max(0, critChancePct);
  if (cc <= 100) return 1 + (cc / 100) * (critMult - 1);
  return critMult + (Math.floor(cc / 100) - 1) + (cc % 100) / 100;
}

// Expected total damage for a multi-hit move: every hit rolls its own crit, so
// the expectation is the total times the expected multiplier. Crit Fatigue no
// longer exists, so no hit is exempt.
function getExpectedMultiHitDmg(totalDmg, critMult, critChancePct) {
  return totalDmg * getExpectedCritMult(critMult, critChancePct);
}

// The same expectation for a move whose crits deal extra damage of their own
// (Empowered Pierce: +50% on a Critical Hit). Only the crit share is scaled; the
// non-crit share (1 - p) is untouched. Below 100% crit that is
// (1 - p) + p x critMult x bonus; from 100% every hit crits, so it is the whole
// expected multiplier x bonus. With no bonus it is getExpectedMultiHitDmg.
// Since §12 the bonus is +50 in the crit hit's Multi sum, so `moveCritDmgMult`
// is the ratio of the two sums (getOutsideDmgMult's critRatio), not x1.5.
function getExpectedMoveCritDmg(totalDmg, critMult, critChancePct, moveCritDmgMult = 1) {
  if (moveCritDmgMult === 1) return getExpectedMultiHitDmg(totalDmg, critMult, critChancePct);
  const noCrit = 1 - Math.min(100, Math.max(0, critChancePct)) / 100;
  return totalDmg * (noCrit + (getExpectedCritMult(critMult, critChancePct) - noCrit) * moveCritDmgMult);
}

// Element conversions. Wicked Crown goes first (Physical -> Dark), then Boreas
// turns the remaining Physical and Magic moves into Ice (the crown-first order
// is assumed). A summon's own attacks (isSummonAttack) keep their written type
// under Boreas; pass the move so they can be told apart. With no move (Stinger's
// parts) the move is yours.
function getEffectiveMoveType(moveType, m = null) {
  if (moveType === 'Physical' && hasGearEquipped('Wicked Crown')) return 'Dark';
  // Boreas (Frost Stacks): your Physical and Magic moves are Ice moves.
  if ((moveType === 'Physical' || moveType === 'Magic') &&
      racePicker.value === 'Boreas (1%)' && !isSummonAttack(m)) return 'Ice';
  return moveType;
}

// Shard of Blight: +25% on Dark damage, a term of the Multi sum.
function getShardOfBlightPct(effectiveMoveType) {
  return (effectiveMoveType === 'Dark' && hasGearEquipped('Shard of Blight')) ? 25 : 0;
}

// Returns true if the move's effect text describes applying a status effect to the target.
function moveAppliesStatusEffect(m) {
  const text = m.effect || '';
  return /\b(?:apply|applies|inflict|inflicts|applying)\b[^.]*?\b(?:bleed|blind|poison|vulnerable|hex|weakened|cursed|crippled|burn|cold|sundered|fractured|ghostflame|stun(?:ned)?|karma|overheat|plague|inferno)\b/i.test(text)
    || /\bguaranteed[^.]*?\b(?:poison|bleed|blind|vulnerable|hex|weakened|cursed|crippled|burn|cold)\b/i.test(text)
    || /\bchance to (?:apply|inflict)\b/i.test(text);
}

function toggleDmgDetail(rowEl, idx, forceOpen = false) {
  const detail = rowEl.nextElementSibling;
  if (!detail || !detail.classList.contains("dc-detail")) return;
  if (!forceOpen && detail.style.display !== "none") { detail.style.display = "none"; rowEl.classList.remove("dc-row-open"); return; }

  const m = masteryMove(dmgCalcMoveList[idx]);
  const scalings = parseScaling(m.scaling);

  // Withered Grove §12, per hit:
  //   main = (Base + Flat) x (1 + ΣMulti / 100) x Affinity x ΠTargetStatus x Crit
  //   hit  = main + TrueFlat
  // getOutsideDmgMult is the one Multi sum every path below reads (Stinger's
  // two parts ask getDmgMulti for their own types). Target statuses, the boss
  // resistance and crits stay multipliers; True Flat is added last.
  const _out = getOutsideDmgMult(m);
  const trueFlat = getTrueFlatDmg();
  // The True Flat step: "+ 15 [True Flat, 5 × 3 hits] = 60.3".
  const tfStep = (hits, before) => trueFlat
    ? ` + ${trueFlat * hits} <span class="dc-bonus-tag">[True Flat${hits > 1 ? `, ${trueFlat} × ${hits} hits` : ''}]</span> = <b>${(before + trueFlat * hits).toFixed(1)}</b>`
    : '';

  // Move-specific crit-only damage bonus (Empowered Pierce: "50% more damage when landing a
  // Critical Hit"). Since §12 it is +50 in the crit figures' Multi sum, so every crit figure is
  // the normal one times critRatio = (1 + (Σ + 50) / 100) / (1 + Σ / 100) - not x1.5. The
  // non-crit hit is unchanged.
  const moveCritDmgMult = _out.critRatio;
  // The "× 1.24 [crit: Multi ...]" step on an All crits line, and the yellow note
  // under the move crit bonus. Both are empty for a move without the bonus.
  const moveCritDmgStr  = moveCritDmgMult !== 1
    ? ` × ${moveCritDmgMult.toFixed(2)} <span class="dc-bonus-tag">[crit: Multi ${fmtSignedPct(_out.pct)}% → ${fmtSignedPct(_out.critPct)}%]</span>` : '';
  const moveCritDmgLine = critMult => (+m.critDmgBonus > 0 && critMult !== null)
    ? `<br><span class="dc-avg-line" style="color:#ffcc44">Crit damage bonus: +${m.critDmgBonus}% into Multi on a crit (this move only)</span>` : '';
  // "All crits: main × C [× crit bonus] [+ True Flat] = N" for a move of `hits` hits.
  // True Flat is added after the crit, never multiplied by it.
  const critLine = (main, critMult, hits) => {
    const tf = trueFlat * hits;
    const tfPart = tf ? ` + ${tf} <span class="dc-bonus-tag">[True Flat]</span>` : '';
    return `<br><span class="dc-crit-line">All crits: <b>${main.toFixed(1)}</b> × ${critMult.toFixed(2)}x${moveCritDmgStr}${tfPart} = <b>${(main * critMult * moveCritDmgMult + tf).toFixed(1)}</b></span>`;
  };
  // Frosted enchant AOE (on a crit vs a Cold enemy): 10 + Flat, through the DMG
  // BONUS toggles, team buffs and the Blasphemy Notch (not the move's own terms,
  // the enchant or the milestone - its inclusion before §12, kept; the Notch
  // only when N-Consume reaches the move), the statuses that used to ride those buffs
  // (Condemned, the Sinister Gaze reflections) and the resistance.
  const frostedAoeLine = (effType, resMult) => {
    const terms = getActiveDmgTerms(effType, dcEnergyAfter(m), m);
    const _notchAoe = notchPctFor(m);
    if (_notchAoe) terms.push({ label: "Blasphemy Notch", pct: _notchAoe });
    // Stealth Strike / Shadow Form / Shadow Master multiply (as in getDmgMulti).
    const X = { "Stealth Strike": 1, "Shadow Form": 1, "Shadow Master": 1 };
    const xterms = terms.filter(t => X[t.label]);
    const sumTerms = terms.filter(t => !X[t.label]);
    const multi = { terms: sumTerms, xterms, pct: sumDmgTerms(sumTerms) };
    const mult  = dmgMultiFactor(multi.pct) * xterms.reduce((f, t) => f * dmgMultiFactor(t.pct), 1);
    const { mult: gMult, label: gLabel } = getStatusMultiplier(effType, { skipBasic: true });
    const base  = 10 + getFlatDmgBonus();
    let v = base;
    let s = `<br><span class="dc-avg-line">Frosted AOE (on crit vs Cold): ${base}`;
    if (mult !== 1)    { v *= mult;    s += ` × ${mult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(multi)}</span>`; }
    if (gMult !== 1)   { v *= gMult;   s += ` × ${gMult.toFixed(2)} <span class="dc-bonus-tag">[${gLabel}]</span>`; }
    if (resMult !== 1) { v *= resMult; s += ` × ${resMult.toFixed(2)} <span class="dc-bonus-tag">[res]</span>`; }
    return s + ` = <b>${v.toFixed(1)}</b></span>`;
  };

  // Move-specific crit chance bonus (e.g. Dark Smite +25%, or +50% with Dark Smite Proficiency lm2)
  const moveCritBonus = (() => {
    if (!m.critBonus) return 0;
    if (m.name === "Dark Smite" && superPicker.value === "Darkwraith (Ch)" && masteryState["lm2"]) return 50;
    return m.critBonus;
  })();
  const getMoveCritChancePct = () => {
    const b = getCritChancePct();
    return b !== null ? b + moveCritBonus + getCorruptionCritBonus() : null;
  };

  // Parse base damage — handle "6x2" style
  let baseDmgNum = null;
  let hitCount = 1;
  if (m.damage !== undefined) {
    const dmgStr = String(m.damage);
    const multiHit = dmgStr.match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+)$/i);
    if (multiHit) { baseDmgNum = +multiHit[1]; hitCount = +multiHit[2]; }
    else if (/^\d+(\.\d+)?$/.test(dmgStr)) baseDmgNum = +dmgStr;
    else if (/^\d+(\.\d+)?(\+\d+(\.\d+)?)+$/.test(dmgStr)) {
      // "12+6+6": hits of different sizes, priced as that many average hits.
      const parts = dmgStr.split("+").map(Number);
      hitCount = parts.length;
      baseDmgNum = parts.reduce((a, b) => a + b, 0) / hitCount;
    }
    else if (/^\d+x\(Darkcores\)$/i.test(dmgStr)) {
      if (darkCoreCount === 0) {
        detail.innerHTML = `<div class="dc-calc-unavail">Fails with 0 Dark Cores.</div>`;
        detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
      }
      baseDmgNum = +dmgStr.split(/x/i)[0];
      hitCount = darkCoreCount;
    }
  }

  // Stinger (Ranger (Or) 4th Learn): two-part attack
  // Stab: Physical, ARC/65, base 5 | Arrows: Poison, ARC/65 + SPD/80, base 10 (2026-11-24)
  // Each part takes the Multi sum of its own type: the element-gated buffs, the
  // enchant, Blight, Blizzard and the 110 milestone of that type (STR for a
  // Physical stab, ARC for the Poison arrows). Neither part takes Flat (as
  // before); True Flat lands on both hits.
  if (m.name === "Stinger") {
    const _arcVal = getTotalStat('arc');
    const _spdVal = getTotalStat('spd');
    const _energyAfter = dcEnergyAfter(m);

    // Stab (Physical)
    const _stabEffType   = getEffectiveMoveType("Physical");
    const _stabRaw       = 5 * (1 + _arcVal / 65);
    const _stabMulti     = getDmgMulti(m, _stabEffType, _energyAfter);
    const _stabTotalMult = _stabMulti.mult;
    const _stabFinal     = _stabRaw * _stabTotalMult;

    // Arrows (Poison)
    const _arrEffType   = getEffectiveMoveType("Poison");
    const _arrRaw       = 10 * (1 + _arcVal / 65 + _spdVal / 80);
    const _arrMulti     = getDmgMulti(m, _arrEffType, _energyAfter);
    const _arrTotalMult = _arrMulti.mult;
    const _arrFinal     = _arrRaw * _arrTotalMult;

    let _stingFormula = `Stab (${_stabEffType}): 5(1 + ARC(${_arcVal})/65) = <b>${_stabRaw.toFixed(1)}</b>`;
    if (_stabTotalMult !== 1) _stingFormula += ` × ${_stabTotalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_stabMulti)}</span> = <b>${_stabFinal.toFixed(1)}</b>`;

    // Status / boss mults on stab
    const { mult: _stabSMult, label: _stabSLabel } = getStatusMultiplier(_stabEffType);
    if (_stabSMult !== 1) _stingFormula += ` × ${_stabSMult.toFixed(2)} <span class="dc-bonus-tag">[${_stabSLabel}]</span> = <b>${(_stabFinal * _stabSMult).toFixed(1)}</b>`;
    const _stabFinalS = _stabFinal * _stabSMult;
    const { mult: _stabBMult, label: _stabBLabel } = getBossResMult(_stabEffType);
    if (_stabBMult !== 1) _stingFormula += ` × ${_stabBMult.toFixed(2)} <span class="dc-bonus-tag">[${_stabBLabel}]</span> = <b>${(_stabFinalS * _stabBMult).toFixed(1)}</b>`;
    const _stabFinalB = _stabFinalS * _stabBMult;

    _stingFormula += `<br><span class="dc-avg-line">Arrows (Poison): 10(1 + ARC(${_arcVal})/65 + SPD(${_spdVal})/80) = <b>${_arrRaw.toFixed(1)}</b>`;
    if (_arrTotalMult !== 1) _stingFormula += ` × ${_arrTotalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_arrMulti)}</span> = <b>${_arrFinal.toFixed(1)}</b>`;
    const { mult: _arrSMult, label: _arrSLabel } = getStatusMultiplier(_arrEffType);
    if (_arrSMult !== 1) _stingFormula += ` × ${_arrSMult.toFixed(2)} <span class="dc-bonus-tag">[${_arrSLabel}]</span> = <b>${(_arrFinal * _arrSMult).toFixed(1)}</b>`;
    const _arrFinalS = _arrFinal * _arrSMult;
    const { mult: _arrBMult, label: _arrBLabel } = getBossResMult(_arrEffType);
    if (_arrBMult !== 1) _stingFormula += ` × ${_arrBMult.toFixed(2)} <span class="dc-bonus-tag">[${_arrBLabel}]</span> = <b>${(_arrFinalS * _arrBMult).toFixed(1)}</b>`;
    const _arrFinalB = _arrFinalS * _arrBMult;
    _stingFormula += `</span>`;

    const _stingTotal = _stabFinalB + _arrFinalB;
    _stingFormula += `<br><span class="dc-avg-line">Total: ${_stabFinalB.toFixed(1)} + ${_arrFinalB.toFixed(1)} = <b>${_stingTotal.toFixed(1)}</b>${tfStep(2, _stingTotal)}</span>`;

    const _stingCritMult = getCritDmgMultEffective();
    if (_stingCritMult !== null) {
      _stingFormula += critLine(_stingTotal, _stingCritMult, 2);
      _stingFormula += buildOvercritLines(_stingTotal, _stingCritMult, getMoveCritChancePct(), trueFlat * 2);
    }

    detail.innerHTML = `<div class="dc-calc">${_stingFormula}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  if (baseDmgNum === null) {
    detail.innerHTML = `<div class="dc-calc-unavail">No damage calculation available for this move.</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  // Expurgation (Apostate): +2 base per Resonance or Bloodied on you. Set here,
  // ahead of the no-scaling branch, because its scaling is not published yet.
  if (m.name === "Expurgation" && superPicker.value === "Apostate (Ch)") {
    baseDmgNum += 2 * apostateStacks;
  }
  // Base damage from the winter rows (Conisura's statuses, Retrograde's Anchors).
  baseDmgNum += counterBaseBonus(m);

  if (!scalings) {
    const effectiveMoveType = _out.effectiveMoveType;
    const totalMult         = _out.total;
    const typeTag           = effectiveMoveType !== m.moveType ? `<span class="dc-bonus-tag">[${m.moveType} → ${effectiveMoveType}]</span> ` : '';
    let formula; let currentDmg;
    // Flat damage lands on every hit here too, as it does in the Frosted proc
    // below. (Nothing gives Flat since the winter update.)
    const _flat0   = getFlatDmgBonus();
    const _hit0    = baseDmgNum + _flat0;
    const _hit0Str = _flat0 ? `(${baseDmgNum} + ${_flat0})` : `${baseDmgNum}`;
    // `!== 1`, not `> 1`: the Multi sum can go below zero, and hiding the step
    // would drop a factor under 1 from the number itself.
    if (totalMult !== 1) {
      const boosted = _hit0 * totalMult;
      currentDmg = hitCount > 1 ? boosted * hitCount : boosted;
      formula = `${typeTag}${_hit0Str} × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${boosted.toFixed(1)}</b>`;
      if (hitCount > 1) formula += ` × ${hitCount} hits = <b>${currentDmg.toFixed(1)}</b>`;
    } else {
      currentDmg = hitCount > 1 ? _hit0 * hitCount : _hit0;
      formula = hitCount > 1
        ? `${_hit0Str} × ${hitCount} hits = <b>${currentDmg}</b>`
        : (_flat0 ? `Base damage: ${baseDmgNum} + ${_flat0} <span class="dc-bonus-tag">[flat]</span> = <b>${_hit0}</b>`
                  : `Base damage: <b>${baseDmgNum}</b>`);
    }
    const { mult: sMult, label: sLabel } = getStatusMultiplier(effectiveMoveType);
    if (sMult !== 1) formula += ` × ${sMult.toFixed(2)} <span class="dc-bonus-tag">[${sLabel}]</span> = <b>${(currentDmg * sMult).toFixed(1)}</b>`;
    const _finalDmg0 = sMult !== 1 ? currentDmg * sMult : currentDmg;
    const { mult: bMult0, label: bLabel0 } = getBossResMult(effectiveMoveType);
    if (bMult0 !== 1) formula += ` × ${bMult0.toFixed(2)} <span class="dc-bonus-tag">[${bLabel0}]</span> = <b>${(_finalDmg0 * bMult0).toFixed(1)}</b>`;
    else if (selectedBoss) formula += ` <span class="dc-bonus-tag" style="color:#555">[neutral vs boss]</span>`;
    const _resFinalDmg0 = _finalDmg0 * bMult0;
    const _tf0 = trueFlat * hitCount;
    formula += tfStep(hitCount, _resFinalDmg0);
    const _critMult0 = getCritDmgMultEffective();
    if (hitCount > 1) {
      const _avgHit0 = _resFinalDmg0 / hitCount;
      formula += `<br><span class="dc-avg-line">Avg per hit: <b>${(_avgHit0 + trueFlat).toFixed(1)}</b>`;
      if (_critMult0 !== null) formula += ` &nbsp;|&nbsp; Crit avg: <b style="color:#ff4444">${(_avgHit0 * _critMult0 * moveCritDmgMult + trueFlat).toFixed(1)}</b>`;
      formula += `</span>`;
    }
    formula += buildLifestealHealLines(_resFinalDmg0, m, _critMult0 !== null ? _critMult0 * moveCritDmgMult : null, _tf0);
    if (moveCritBonus > 0 && _critMult0 !== null) formula += `<br><span class="dc-avg-line" style="color:#ffcc44">Move crit bonus: +${moveCritBonus}%</span>`;
    formula += moveCritDmgLine(_critMult0);
    if (_critMult0 !== null) { formula += critLine(_resFinalDmg0, _critMult0, hitCount); formula += draugaCritHealLine(_resFinalDmg0 * _critMult0 * moveCritDmgMult + _tf0); }
    formula += buildOvercritLines(_resFinalDmg0 * moveCritDmgMult, _critMult0, getMoveCritChancePct(), _tf0);
    if (hitCount > 1 && _critMult0 !== null) {
      const _cc0 = getMoveCritChancePct();
      if (_cc0 !== null) {
        const _exp0 = getExpectedMoveCritDmg(_resFinalDmg0, _critMult0, _cc0, moveCritDmgMult) + _tf0;
        formula += `<br><span class="dc-expected-line">Expected <span class="dc-expected-note">(${_cc0.toFixed(0)}% crit, binomial)</span>: <b style="color:#66ddaa">${_exp0.toFixed(1)}</b></span>`;
        formula += buildLifestealExpectedLine(_exp0, m);
      }
    }
    // DeathBeak's proc is the move's base x the crit x its coefficient x your
    // enchant, and none of the other Multi terms (its own text), as before.
    if (hasGearEquipped("DeathBeak Dagger") && _critMult0 !== null) {
      const _beakCoef0 = moveAppliesStatusEffect(m) ? 0.25 : 0.15;
      const _beakDmgPer0 = baseDmgNum * _critMult0 * _beakCoef0 * getEnchantMult();
      if (hitCount === 1) {
        const _critDmg0 = _resFinalDmg0 * _critMult0 * moveCritDmgMult + _tf0;
        formula += `<br><span class="dc-beak-line">Crit + Beak: ${_critDmg0.toFixed(1)} + ${_beakDmgPer0.toFixed(1)} = <b>${(_critDmg0 + _beakDmgPer0).toFixed(1)}</b></span>`;
      } else {
        const _cc0b = getMoveCritChancePct();
        if (_cc0b !== null) {
          const _exp0b = getExpectedMoveCritDmg(_resFinalDmg0, _critMult0, _cc0b, moveCritDmgMult) + _tf0;
          const _eCrits0 = hitCount * (Math.min(100, _cc0b) / 100);
          formula += `<br><span class="dc-beak-line">+ Beak (${_eCrits0.toFixed(1)} exp. crits × ${_beakDmgPer0.toFixed(1)}): <b>${(_exp0b + _eCrits0 * _beakDmgPer0).toFixed(1)}</b></span>`;
        }
      }
    }
    if (enchantPicker.value === 'Frosted' && enchantCondActive.frostedColdEnemy) formula += frostedAoeLine(effectiveMoveType, bMult0);
    detail.innerHTML = `<div class="dc-calc">${formula}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  // Full formula: BaseDMG(1 + stat1/scl1 + stat2/scl2 ...)
  // Flowing Dance Proficiency (Blade Dancer rm2): the Speed half becomes SPD/50, STR/75 stays
  // Parry Master (Blade Dancer rm1): upgrades Parry Counter to 12 base + STR/32
  // Arbiter's Mantle (Arbiter (N)): Strike → 10 base + ARC/150; Lookout gains ARC/50; Pronouncement base 25 if karma≥1
  // Holy Crash Proficiency (Paladin, Warrior-tree lm2): Holy Crash base 20
  let _activeScalings = scalings;
  if (m.name === "Flowing Dance" && masteryState["rm2"] && superPicker.value === "Blade Dancer (N)") {
    _activeScalings = scalings.map(s => s.stat === "spd" ? { ...s, scaling: 50 } : s);
  }
  if (m.name === "Parry Counter" && masteryState["rm1"] && superPicker.value === "Blade Dancer (N)") {
    baseDmgNum = 12;
    _activeScalings = [{ stat: "str", scaling: 32, label: "STR" }];
  }
  // Holy Crash Proficiency (Warrior-tree lm2; Paladin inherits the Warrior tree): base 18 -> 20.
  // Gated on the node's name: lm2 is a different node in other trees.
  if (m.name === "Holy Crash" && masteryState["lm2"] && getActiveMasteryData()?.nodes?.lm2?.name === "Holy Crash Proficiency") {
    baseDmgNum = 20;
  }
  // Carnage (2026-11-24): each energy consumed past 3 adds 0.2 to every hit's base.
  if (m.energyScaling && m.energyScaling.baseAdd && baseDmgNum !== null) {
    baseDmgNum = +(baseDmgNum + m.energyScaling.baseAdd * Math.max(0, energyCount - m.energyScaling.past)).toFixed(4);
  }
  // Head Splitter Proficiency (Berserker cm2): STR/75 instead of STR/90 (2026-11-24).
  if (m.name === "Head Splitter" && masteryState["cm2"] && superPicker.value === "Berserker (Ch)") {
    _activeScalings = [{ stat: "str", scaling: 75, label: "STR" }];
  }
  // Darkwraith: Barrage gains ARC/80 scaling (2026-11-24).
  if (m.name === "Barrage" && superPicker.value === "Darkwraith (Ch)") {
    _activeScalings = [...(_activeScalings || []), { stat: "arc", scaling: 80, label: "ARC" }];
  }
  if (m.name === "Strike" && superPicker.value === "Arbiter (N)") {
    baseDmgNum = 10;
    _activeScalings = [{ stat: "arc", scaling: 150, label: "ARC" }];
  }
  if (m.name === "Lookout" && superPicker.value === "Arbiter (N)") {
    _activeScalings = [...(_activeScalings || []), { stat: "arc", scaling: 50, label: "ARC" }];
  }
  if (m.name === "Pronouncement" && superPicker.value === "Arbiter (N)") {
    if (karmaStacks >= 1) baseDmgNum = 25;
    hitCount = 1 + Math.floor(karmaStacks / 10);
  }
  const statParts = _activeScalings.map(({ stat, scaling, label }) => {
    const val = getTotalStat(stat);
    return { label, val, scaling, contrib: val / scaling };
  });
  const totalContrib = statParts.reduce((sum, p) => sum + p.contrib, 0);
  const _flatDmg  = getFlatDmgBonus();
  const dmgPerHit = baseDmgNum * (1 + totalContrib) + _flatDmg;
  const totalDmg  = dmgPerHit * hitCount;

  // Parry Counter: no damage buffs, no crit — output raw formula and exit. It
  // takes Flat, so it takes True Flat too (True Flat is not a buff).
  if (m.name === "Parry Counter") {
    const _pcScalingStr = statParts.map(p => `${p.label}(${p.val})/${p.scaling}`).join(" + ");
    const _pcNote = `<span class="dc-bonus-tag" style="color:#777">[No dmg buffs · Cannot crit]</span>`;
    const _pcFlat = _flatDmg ? ` + ${_flatDmg}` : "";
    detail.innerHTML = `<div class="dc-calc">${baseDmgNum}(1 + ${_pcScalingStr})${_pcFlat} = <b>${dmgPerHit.toFixed(1)}</b>${tfStep(1, dmgPerHit)} ${_pcNote}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  const effectiveMoveType = _out.effectiveMoveType;
  const totalMult         = _out.total;
  const typeTag           = effectiveMoveType !== m.moveType ? `<span class="dc-bonus-tag">[${m.moveType} → ${effectiveMoveType}]</span> ` : '';
  const scalingStr        = statParts.map(p => `${p.label}(${p.val})/${p.scaling}`).join(" + ");
  const flatStr = _flatDmg ? ` + ${_flatDmg} <span class="dc-bonus-tag">[flat]</span>` : "";
  let formula = `${typeTag}${baseDmgNum}(1 + ${scalingStr})${flatStr} = <b>${dmgPerHit.toFixed(1)}</b>`;

  // Crucible (Citadel (Or) 1st Learn): 3-hit — hit 1 (10.5 base STR/65 since 2026-11-24), hits 2-3 (3.6 base STR/90 + forced Vulnerable)
  // All three hits share the Multi sum; the forced Vulnerable on hits 2-3 is a
  // target status. No Flat, as before; True Flat on each of the three hits.
  if (m.name === "Crucible" && superPicker.value === "Citadel (Or)") {
    const strVal  = getTotalStat('str');
    const h1Raw   = 10.5 * (1 + strVal / 65);
    const h23Raw  = 3.6 * (1 + strVal / 90);
    const _vuln   = getVulnerableMult();
    const h1      = h1Raw  * totalMult;
    const h23Vuln = h23Raw * totalMult * _vuln; // Vulnerable guaranteed from hit 1

    // Status mults — hits 2-3 already have Vulnerable baked in, so exclude it for their extra status calc
    const { mult: sMult, label: sLabel } = getStatusMultiplier(effectiveMoveType);
    const { mult: h23ExtraMult, label: h23ExtraLabel } =
      getStatusMultiplier(effectiveMoveType, { skipVulnerable: true });

    const h1Final   = h1      * sMult;
    const h23Final  = h23Vuln * h23ExtraMult;
    const { mult: bMult, label: bLabel } = getBossResMult(effectiveMoveType);
    const total     = (h1Final + h23Final * 2) * bMult;
    const _tfC      = trueFlat * 3;

    formula = `${typeTag}Hit 1: 10.5(1 + STR(${strVal})/65) = <b>${h1Raw.toFixed(1)}</b>`;
    if (totalMult !== 1) formula += ` × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${h1.toFixed(1)}</b>`;
    if (sMult !== 1) formula += ` × ${sMult.toFixed(2)} <span class="dc-bonus-tag">[${sLabel}]</span> = <b>${h1Final.toFixed(1)}</b>`;

    formula += `<br><span class="dc-avg-line">Hits 2–3: 3.6(1 + STR(${strVal})/90) = <b>${h23Raw.toFixed(1)}</b>`;
    if (totalMult !== 1) formula += ` × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${(h23Raw * totalMult).toFixed(1)}</b>`;
    formula += ` × ${_vuln.toFixed(2)} <span class="dc-bonus-tag">[Vuln from hit 1]</span> = <b>${h23Vuln.toFixed(1)}</b>`;
    if (h23ExtraMult !== 1) formula += ` × ${h23ExtraMult.toFixed(2)} <span class="dc-bonus-tag">[${h23ExtraLabel}]</span> = <b>${h23Final.toFixed(1)}</b>`;
    formula += ` each</span>`;

    formula += `<br><span class="dc-avg-line">Total: ${h1Final.toFixed(1)} + ${h23Final.toFixed(1)} × 2 = <b>${(h1Final + h23Final * 2).toFixed(1)}</b>`;
    if (bMult !== 1) formula += ` × ${bMult.toFixed(2)} <span class="dc-bonus-tag">[${bLabel}]</span> = <b>${total.toFixed(1)}</b>`;
    else if (selectedBoss) formula += ` <span class="dc-bonus-tag" style="color:#555">[neutral vs boss]</span>`;
    formula += tfStep(3, total);
    formula += `</span>`;

    const _critMult = getCritDmgMultEffective();
    formula += buildLifestealHealLines(total, m, _critMult, _tfC);
    if (moveCritBonus > 0 && _critMult !== null) formula += `<br><span class="dc-avg-line" style="color:#ffcc44">Move crit bonus: +${moveCritBonus}%</span>`;
    if (_critMult !== null) {
      formula += critLine(total, _critMult, 3);
      formula += draugaCritHealLine(total * _critMult + _tfC);
      formula += buildOvercritLines(total, _critMult, getMoveCritChancePct(), _tfC);
      const _cc = getMoveCritChancePct();
      if (_cc !== null) {
        const _exp = getExpectedMultiHitDmg(total, _critMult, _cc) + _tfC;
        formula += `<br><span class="dc-expected-line">Expected <span class="dc-expected-note">(${_cc.toFixed(0)}% crit, binomial)</span>: <b style="color:#66ddaa">${_exp.toFixed(1)}</b></span>`;
        formula += buildLifestealExpectedLine(_exp, m);
      }
    }
    detail.innerHTML = `<div class="dc-calc">${formula}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  // Discharge Proficiency (Lancer cm2): 4 hits [1.0, 0.38, 1/3, 1/3] of (Base + Flat) x Multi.
  // True Flat lands on each of the four hits, unscaled by the ratios.
  if (m.name === "Discharge" && masteryState["cm2"] && superPicker.value === "Lancer (N)") {
    const _dMults = [1.0, 0.38, 1/3, 1/3];
    const _dLabels = ["Full", "38%", "33%", "33%"];
    const _dBase = totalMult !== 1 ? dmgPerHit * totalMult : dmgPerHit;
    if (totalMult !== 1) formula += ` × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${_dBase.toFixed(1)}</b>`;
    const _dHitStrs = _dMults.map((r, i) => `${_dLabels[i]}: <b>${(_dBase * r).toFixed(1)}</b>`);
    const _dTotal = _dMults.reduce((s, r) => s + _dBase * r, 0);
    formula += `<br><span class="dc-avg-line">4 hits — ${_dHitStrs.join(' | ')} = <b>${_dTotal.toFixed(1)}</b></span>`;
    const { mult: _dsMult, label: _dsLabel } = getStatusMultiplier(effectiveMoveType);
    const _dCurDmg = _dsMult !== 1 ? _dTotal * _dsMult : _dTotal;
    if (_dsMult !== 1) formula += ` × ${_dsMult.toFixed(2)} <span class="dc-bonus-tag">[${_dsLabel}]</span> = <b>${_dCurDmg.toFixed(1)}</b>`;
    const { mult: _dbMult, label: _dbLabel } = getBossResMult(effectiveMoveType);
    if (_dbMult !== 1) formula += ` × ${_dbMult.toFixed(2)} <span class="dc-bonus-tag">[${_dbLabel}]</span> = <b>${(_dCurDmg * _dbMult).toFixed(1)}</b>`;
    else if (selectedBoss) formula += ` <span class="dc-bonus-tag" style="color:#555">[neutral vs boss]</span>`;
    const _dResFinal = _dCurDmg * _dbMult;
    const _dTf = trueFlat * _dMults.length;
    formula += tfStep(_dMults.length, _dResFinal);
    const _dCritMult = getCritDmgMultEffective();
    formula += buildLifestealHealLines(_dResFinal, m, _dCritMult !== null ? _dCritMult * moveCritDmgMult : null, _dTf);
    if (_dCritMult !== null) {
      if (moveCritBonus > 0) formula += `<br><span class="dc-avg-line" style="color:#ffcc44">Move crit bonus: +${moveCritBonus}%</span>`;
      formula += moveCritDmgLine(_dCritMult);
      formula += critLine(_dResFinal, _dCritMult, _dMults.length);
      formula += draugaCritHealLine(_dResFinal * _dCritMult * moveCritDmgMult + _dTf);
      formula += buildOvercritLines(_dResFinal * moveCritDmgMult, _dCritMult, getMoveCritChancePct(), _dTf);
      const _dCc = getMoveCritChancePct();
      if (_dCc !== null) {
        const _dExp = getExpectedMoveCritDmg(_dResFinal, _dCritMult, _dCc, moveCritDmgMult) + _dTf;
        formula += `<br><span class="dc-expected-line">Expected <span class="dc-expected-note">(${_dCc.toFixed(0)}% crit, binomial)</span>: <b style="color:#66ddaa">${_dExp.toFixed(1)}</b></span>`;
        formula += buildLifestealExpectedLine(_dExp, m);
      }
    }
    detail.innerHTML = `<div class="dc-calc">${formula}</div>`;
    detail.style.display = "block"; rowEl.classList.add("dc-row-open"); return;
  }

  // The Multi step. `!== 1`, not `> 1`: the sum can go below zero, and hiding
  // the step would drop a factor under 1 from the number itself.
  let currentDmg;
  if (totalMult !== 1) {
    const boosted = dmgPerHit * totalMult;
    formula += ` × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${boosted.toFixed(1)}</b>`;
    currentDmg = hitCount > 1 ? boosted * hitCount : boosted;
    if (hitCount > 1) formula += ` × ${hitCount} hits = <b>${currentDmg.toFixed(1)}</b>`;
  } else if (hitCount > 1) {
    currentDmg = totalDmg;
    formula += ` × ${hitCount} hits = <b>${totalDmg.toFixed(1)}</b>`;
  } else {
    currentDmg = dmgPerHit;
  }

  const { mult: sMult, label: sLabel } = getStatusMultiplier(effectiveMoveType);
  if (sMult !== 1) formula += ` × ${sMult.toFixed(2)} <span class="dc-bonus-tag">[${sLabel}]</span> = <b>${(currentDmg * sMult).toFixed(1)}</b>`;
  const _finalDmg = sMult !== 1 ? currentDmg * sMult : currentDmg;
  const { mult: bMult, label: bLabel } = getBossResMult(effectiveMoveType);
  if (bMult !== 1) formula += ` × ${bMult.toFixed(2)} <span class="dc-bonus-tag">[${bLabel}]</span> = <b>${(_finalDmg * bMult).toFixed(1)}</b>`;
  else if (selectedBoss) formula += ` <span class="dc-bonus-tag" style="color:#555">[neutral vs boss]</span>`;
  const _resFinalDmg = _finalDmg * bMult;
  const _tf = trueFlat * hitCount;
  formula += tfStep(hitCount, _resFinalDmg);

  // The move's own "+X% vs a burning target" (Blaze +25, Blaze Proficiency's
  // second +15, Blazing Barrage Proficiency +20) joins its Multi sum on a side
  // line: the figure above does not assume the target is Burning (as before).
  // Slash Barrage's +50 vs bleeding sits in the main sum, as it always applied.
  // Every step of the side line is printed, as on the main one: a status,
  // the resistance or True Flat folded into a bare "→ N" is a factor nobody
  // can see (§4).
  const _burnOut = getOutsideDmgMult(m, { vsBurning: true });
  if (_burnOut.pct !== _out.pct) {
    const _burnBase  = dmgPerHit * hitCount;
    const _burnMulti = _burnBase * _burnOut.total;
    const _burnMain  = _burnMulti * sMult * bMult;
    let _burnLine = `vs burning: ${_burnBase.toFixed(1)} × ${_burnOut.total.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_burnOut)}</span> = <b>${_burnMulti.toFixed(1)}</b>`;
    if (sMult !== 1) _burnLine += ` × ${sMult.toFixed(2)} <span class="dc-bonus-tag">[${sLabel}]</span> = <b>${(_burnMulti * sMult).toFixed(1)}</b>`;
    if (bMult !== 1) _burnLine += ` × ${bMult.toFixed(2)} <span class="dc-bonus-tag">[${bLabel}]</span> = <b>${_burnMain.toFixed(1)}</b>`;
    formula += `<br><span class="dc-avg-line">${_burnLine}${tfStep(hitCount, _burnMain)}</span>`;
  }

  // Rending Barrage (Impaler (Ch) 1st Learn): extra hit (13.5 base, STR/75+ARC/75, 7.5% lifesteal) if
  // enemy is bleeding. The same Multi sum, statuses and resistance; no Flat and no crit, as before.
  if (m.name === "Rending Barrage") {
    const _rbExtraRaw   = 13.5 * (1 + totalContrib);
    const _rbExtraMult  = _rbExtraRaw * totalMult;
    const { mult: _rbSMult, label: _rbSLabel } = getStatusMultiplier(effectiveMoveType);
    const { mult: _rbBMult, label: _rbBLabel } = getBossResMult(effectiveMoveType);
    const _rbExtraMain  = _rbExtraMult * _rbSMult * _rbBMult;
    const _rbExtraFinal = _rbExtraMain + trueFlat;
    const _rbLS         = _rbExtraFinal * 0.075;
    formula += `<br><span class="dc-avg-line">vs bleeding (extra hit): 13.5(1 + ${scalingStr}) = <b>${_rbExtraRaw.toFixed(1)}</b>`;
    if (totalMult !== 1) formula += ` × ${totalMult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_out)}</span> = <b>${_rbExtraMult.toFixed(1)}</b>`;
    if (_rbSMult !== 1) formula += ` × ${_rbSMult.toFixed(2)} <span class="dc-bonus-tag">[${_rbSLabel}]</span> = <b>${(_rbExtraMult * _rbSMult).toFixed(1)}</b>`;
    if (_rbBMult !== 1) formula += ` × ${_rbBMult.toFixed(2)} <span class="dc-bonus-tag">[${_rbBLabel}]</span> = <b>${_rbExtraMain.toFixed(1)}</b>`;
    formula += tfStep(1, _rbExtraMain);
    formula += ` + <b>${_rbLS.toFixed(1)}</b> HP LS <span class="dc-bonus-tag">[7.5%]</span></span>`;
  }

  const _critMult = getCritDmgMultEffective();
  if (hitCount > 1) {
    const _avgHit = _resFinalDmg / hitCount;
    formula += `<br><span class="dc-avg-line">Avg per hit: <b>${(_avgHit + trueFlat).toFixed(1)}</b>`;
    if (_critMult !== null) formula += ` &nbsp;|&nbsp; Crit avg: <b style="color:#ff4444">${(_avgHit * _critMult * moveCritDmgMult + trueFlat).toFixed(1)}</b>`;
    formula += `</span>`;
  }
  formula += buildLifestealHealLines(_resFinalDmg, m, _critMult !== null ? _critMult * moveCritDmgMult : null, _tf);
  if (moveCritBonus > 0 && _critMult !== null) formula += `<br><span class="dc-avg-line" style="color:#ffcc44">Move crit bonus: +${moveCritBonus}%</span>`;
  formula += moveCritDmgLine(_critMult);
  if (_critMult !== null) { formula += critLine(_resFinalDmg, _critMult, hitCount); formula += draugaCritHealLine(_resFinalDmg * _critMult * moveCritDmgMult + _tf); }
  // A crit-only bonus multiplies every overcrit tier too, so it rides the base.
  formula += buildOvercritLines(_resFinalDmg * moveCritDmgMult, _critMult, getMoveCritChancePct(), _tf);
  if (hitCount > 1 && _critMult !== null) {
    const _cc = getMoveCritChancePct();
    if (_cc !== null) {
      const _exp = getExpectedMoveCritDmg(_resFinalDmg, _critMult, _cc, moveCritDmgMult) + _tf;
      formula += `<br><span class="dc-expected-line">Expected <span class="dc-expected-note">(${_cc.toFixed(0)}% crit, binomial)</span>: <b style="color:#66ddaa">${_exp.toFixed(1)}</b></span>`;
      formula += buildLifestealExpectedLine(_exp, m);
    }
  }
  if (hasGearEquipped("DeathBeak Dagger") && _critMult !== null) {
    const _beakCoef = moveAppliesStatusEffect(m) ? 0.25 : 0.15;
    const _beakDmgPer = baseDmgNum * _critMult * _beakCoef * getEnchantMult();
    if (hitCount === 1) {
      const _critDmg = _resFinalDmg * _critMult * moveCritDmgMult + _tf;
      formula += `<br><span class="dc-beak-line">Crit + Beak: ${_critDmg.toFixed(1)} + ${_beakDmgPer.toFixed(1)} = <b>${(_critDmg + _beakDmgPer).toFixed(1)}</b></span>`;
    } else {
      const _ccB = getMoveCritChancePct();
      if (_ccB !== null) {
        const _expB = getExpectedMoveCritDmg(_resFinalDmg, _critMult, _ccB, moveCritDmgMult) + _tf;
        const _eCrits = hitCount * (Math.min(100, _ccB) / 100);
        formula += `<br><span class="dc-beak-line">+ Beak (${_eCrits.toFixed(1)} exp. crits × ${_beakDmgPer.toFixed(1)}): <b>${(_expB + _eCrits * _beakDmgPer).toFixed(1)}</b></span>`;
      }
    }
  }
  if (enchantPicker.value === 'Frosted' && enchantCondActive.frostedColdEnemy) formula += frostedAoeLine(effectiveMoveType, bMult);

  // Vastic Glaive bomb procs (shown when equipped and STR or ARC is highest stat)
  if (document.getElementById("weapon-main")?.value === "Vastic Glaive") {
    const _fvStr = getTotalStat("str");
    const _vasticLvlBonus2 = levelStatBonus(+lvlInput.value);
    const _getVB2 = stat => +(document.querySelector(`.stat-row[data-stat="${stat}"] .stat-val`)?.value || 0) + (raceBase[stat] ?? 0) + _vasticLvlBonus2;
    const _fiStr = _getVB2("str"), _fiArc = _getVB2("arc"), _fiEnd = _getVB2("end"), _fiSpd = _getVB2("spd"), _fiLck = _getVB2("lck");
    const _fvMax = Math.max(_fiStr, _fiArc, _fiEnd, _fiSpd, _fiLck);
    // STR and ARC place the same bomb since the winter update: 7 base, STR/75,
    // with your damage buffs (not the move's own bonuses), and either can kill.
    if (_fiStr === _fvMax || _fiArc === _fvMax) {
      const _isStr = _fiStr === _fvMax;
      const _bombMulti = getDmgMulti(null, effectiveMoveType, dcEnergyAfter(m));
      const _bomb  = vasticBombDmg() * _bombMulti.mult;
      const _total = _bomb * vasticProcCount;
      formula += `<br><span class="dc-avg-line" style="color:${_isStr ? "#f4a460" : "#9b7ae8"}">+ Vastic ${_isStr ? "STR" : "ARC"} Bomb: 7(1 + STR(${_fvStr})/75)`
               + (_bombMulti.mult !== 1 ? ` × ${_bombMulti.mult.toFixed(2)} <span class="dc-bonus-tag">${buildBonusTag(_bombMulti)}</span>` : "")
               + ` = <b>${_bomb.toFixed(1)}</b>${vasticProcCount > 1 ? ` × ${vasticProcCount} procs = <b>${_total.toFixed(1)}</b>` : ""} <span class="dc-bonus-tag">[can kill, cannot crit]</span></span>`;
    }
  }

  detail.innerHTML = `<div class="dc-calc">${formula}</div>`;
  detail.style.display = "block"; rowEl.classList.add("dc-row-open");
}

// § DMGCALC UI
// Collects damage bonus passives from all equipped moves, then renders the
// interactive toggle/slider panel in the Dmg Calculator tab.
let dmgBonusPassives = [];
const dmgBonusActive = {};

function parseDmgBonus(text) {
  if (!text) return null;
  // Exclude damage bonuses that apply only to DoT (poison/bleed/burn ticks, not hits)
  if (/\bfor\s+do[t]\b|\bdo[t]\s+(?:effects?|damage)\b|\bdamage\s+over\s+time\b/i.test(text)) return null;
  // Exclude per-energy bonuses (Corealloy, Lightning Crash) — handled separately by energy system
  if (/\bper\s+energy\b/i.test(text)) return null;
  if (/\bfor\s+each\s+energy\s+consumed\b/i.test(text)) return null;
  // Exclude damage reduction (defensive effect, not a dmg buff)
  if (/\bdamage\s+reduction\b/i.test(text)) return null;
  // Exclude "more damage to you" — enemy deals more to the player, not a player dmg buff
  if (/\bmore\s+damage\s+to\s+you\b/i.test(text)) return null;
  const patterns = [
    /(\d+(?:\.\d+)?)\s*%\s*damage\s+buff/i,
    /(\d+(?:\.\d+)?)\s*%\s*damage\s+bonus/i,
    /(\d+(?:\.\d+)?)\s*%\s*dmg\s+buff/i,
    /increases?\s+(?:(?:\w+)\s+)*?damage\s+by\s+(\d+(?:\.\d+)?)\s*%/i,
    /damage\s+increased?\s+by\s+(\d+(?:\.\d+)?)\s*%/i,
    /deal[s]?\s+(\d+(?:\.\d+)?)\s*%\s+more\s+damage/i,
    /(\d+(?:\.\d+)?)\s*%\s+more\s+damage/i,
    /(\d+(?:\.\d+)?)\s*%\s+(?:extra|additional)\s+damage/i,
    /grants?\s+(?:a\s+)?\+?(\d+(?:\.\d+)?)\s*%\s+damage/i,
    /give[s]?\s+(?:a\s+)?(\d+(?:\.\d+)?)\s*%\s+damage/i,
    /(\d+(?:\.\d+)?)\s*%\s+damage\s+(?:increase|boost)/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) {
      // find first numeric capture group
      for (let i = 1; i < m.length; i++) { if (m[i] !== undefined) return +m[i]; }
    }
  }
  // Multiplier format: "Deals 1.25x damage" → 25% bonus
  const mxPat = text.match(/deals?\s+(\d+(?:\.\d+)?)\s*[x×]\s*(?:more\s+)?damage/i);
  if (mxPat) return Math.round((+mxPat[1] - 1) * 100);
  return null;
}

// Masteries that ADD their bonus to the row they upgrade instead of replacing
// it (collectDmgBonusPassives' merge pass). §12 has one additive Multi bus for
// buffs on ordinary damage, so a buff and an upgrade that both apply are two
// terms of the sum: Shadow Master's +30 on top of Shadow Form's +20 is +50.
// An explicit list on purpose - never read from the game text. Shadow
// Master's text says it "stacks multiplicatively", and a /multiplicative/
// test on that wording once turned the pair into x1.56; stale wording must
// not flip a buff's class again.
const MASTERY_ADDS_TO_BASE = { "Shadow Master": true };

function collectDmgBonusPassives() {
  const raceName     = racePicker.value;
  const baseClass    = classPicker.value;
  const superClass   = superPicker.value;
  const subClass     = subPicker.value;
  const markName     = markPicker.value;
  const artifactName = artifactPicker.value;
  const weaponMain   = document.getElementById("weapon-main").value;
  const weaponOff    = document.getElementById("weapon-offhand").value;
  const covenantName = covenantPicker.value;
  const gearSlots    = ["gear-1","gear-2","gear-3","gear-4"].map(id => document.getElementById(id)?.value || "").filter(Boolean);
  const lostScrollName = lostScrollPicker.value;
  const scrollNames    = scrollPickers.map(pk => pk.value);

  const allData = [
    raceName       ? raceMoves[raceName]               : null,
    baseClass      ? classMoves[baseClass]             : null,
    superClass     ? classMoves[superClass]            : null,
    subClass       ? classMoves[subClass]              : null,
    markName       ? markMoves[markName]               : null,
    artifactName   ? artifactMoves[artifactName]       : null,
    // Weapons and gear at their Unique Tiers: a locked effect yields no row.
    equippedWeaponMoves(0),
    equippedWeaponMoves(1),
    covenantName   ? covenantMoves[covenantName]       : null,
    lostScrollName ? lostScrollMoves[lostScrollName]   : null,
    ...scrollNames.map(nm => (nm ? scrollMoves[nm] : null)),
    ...equippedGearMoveList().map(g => g.data),
  ].filter(Boolean);

  const rawEntries = [];
  const seen = new Set();

  function tryAdd(name, text, kind, extra) {
    const bonus = parseDmgBonus(text);
    const key = kind + ":" + name;
    if (bonus !== null && !seen.has(key)) {
      seen.add(key);
      rawEntries.push(Object.assign({ key, name, bonus, kind, desc: text }, extra || {}));
    }
  }

  // COUNTER_ROWS (§ COUNTER ROWS): the item brings its rows from the table, and
  // its text is not read for a percentage. False when the table has no entry.
  function addCounterRows(name, text, kind) {
    const list = COUNTER_ROWS[name];
    if (!list) return false;
    list.forEach(row => {
      const key = kind + ":" + row.name;
      if (row.skip || seen.has(key)) return;
      seen.add(key);
      rawEntries.push({ key, name: row.name, bonus: 0, kind, desc: text, row });
    });
    return true;
  }

  // Patterns that indicate a buff granted TO the user (not just attack damage)
  const buffGrantPatterns = [
    /grants?\s+(?:a\s+)?(?:you\s+)?(?:the\s+)?(?:user\s+)?\d+/i,
    /gives?\s+(?:a\s+)?\d+/i,
    /gain\s+(?:a\s+)?\d+/i,
    /you\s+gain\s+\d+/i,
    /\d+.*?damage\s+buff/i,
    /\d+.*?dmg\s+buff/i,
    /\d+.*?damage\s+bonus/i,
    /damage\s+buff.*?\d+/i,
  ];

  // Build/class/weapon/gear/mark passives & buff moves
  allData.forEach(d => {
    (d.innatePassives || []).forEach(p => {
      const text = p.description || p.effect || "";
      if (!addCounterRows(p.name, text, "passive")) tryAdd(p.name, text, "passive");
    });
    (d.learns || []).forEach(m => {
      if (addCounterRows(m.name, m.effect || "", m.type === "Passive" ? "passive" : "buff")) return;
      // Passives handled manually below (stacking logic, bypass parseDmgBonus)
      const _manualPassives = ["Bloodlust", "Aspect of Maladaptation", "Enhanced Bloodlust"];
      if (m.type === "Passive" && !_manualPassives.includes(m.name)) tryAdd(m.name, m.effect || "", "passive");
      if (m.type === "Active") {
        const text = m.effect || "";
        // Buff-category moves always checked for dmg bonus (they ARE the buff)
        // Other active moves only if they explicitly grant a damage buff to the user
        if (m.name !== "Rage Empower" && (m.category === "Buff" || buffGrantPatterns.some(pat => pat.test(text)))) { // Rage Empower only toggles Rage: its damage is the Bloodlust row's Rage switch
          tryAdd(m.name, text, "buff");
        }
      }
    });
  });

  // Active mastery move nodes (lm1/lm2/cm1/cm2/rm1/rm2 — type:"mastery" only)
  const classData = getActiveMasteryData();
  if (classData?.nodes) {
    masteryNodes
      .filter(n => n.type === "mastery" && masteryState[n.id])
      .forEach(n => {
        const override = classData.nodes[n.id] || {};
        const desc = override.desc || "";
        if (desc) {
          // If this mastery upgrades a specific buff/move, register under that name so it merges
          const name = override.upgrades || override.name || n.name;
          // Skip masteries that are move-specific modifiers handled inline in the formula builder
          const _moveSpecificMasteries = ["Blaze Proficiency", "Blazing Barrage Proficiency", "Holy Crash Proficiency"];
          // masteryName: the node's own name, which the merge pass needs once
          // the entry is registered under the name of the buff it upgrades.
          if (addCounterRows(name, desc, "mastery")) return;
          if (!_moveSpecificMasteries.includes(name)) tryAdd(name, desc, "mastery", { masteryName: override.name || n.name });
        }
      });
  }

  // Enchants are not in allData; only the ones the table prices bring a row.
  if (enchantPicker.value) addCounterRows(enchantPicker.value, enchantItems[enchantPicker.value]?.effect || "", "passive");

  // Ranked soul tree nodes
  Object.values(soulTreeData).flat().forEach(node => {
    const rank = soulTreeRanks[node.id] || 0;
    if (!rank) return;
    const val = +(rank * node.perRank).toFixed(node.decimals ?? 1);
    const desc = node.desc.replace("{v}", val);
    if (node.dmgBonus) {
      const key = "soultree:" + node.id;
      if (!seen.has(key)) {
        seen.add(key);
        rawEntries.push({ key, name: node.name, bonus: val, kind: "passive", desc });
      }
    } else {
      tryAdd(node.name, desc, "mastery");
    }
  });

  // Vydeer Crit Buildup — manually added (crit chance buff, not a direct dmg %)
  if (raceName === "Vydeer (1%)") {
    const cbKey = "passive:Crit Buildup";
    if (!seen.has(cbKey)) {
      seen.add(cbKey);
      rawEntries.push({ key: cbKey, name: "Crit Buildup", bonus: 0, kind: "passive", desc: "Every turn gain 1.5% extra Crit Chance, capped at 15% after 10 turns." });
    }
  }

  // Vydeer Soul Reversal — manually added (10% per Sense consumed; the text gives
  // no flat figure parseDmgBonus can read). The autododge half is not modelled,
  // nor is its proc-chance buff (2026-11-24).
  // Sense Stacks (2026-11-24): +7.5% damage per Sense held, priced by its counter.
  if (raceName === "Vydeer (1%)") {
    const ssKey = "passive:Sense Stacks";
    if (!seen.has(ssKey)) {
      seen.add(ssKey);
      rawEntries.push({ key: ssKey, name: "Sense Stacks", bonus: 7.5, kind: "passive", desc: "Each Sense stack you hold grants a 7.5% damage buff." });
    }
    const srKey = "buff:Soul Reversal";
    if (!seen.has(srKey)) {
      seen.add(srKey);
      rawEntries.push({ key: srKey, name: "Soul Reversal", bonus: 10, kind: "buff", desc: "Consumes all of your Sense: until your next turn all allies gain a Damage buff and Autododge chance of 10% per Sense consumed." });
    }
  }

  // Elemental Infuser's From Sky to Soul — manually added. Its text gives the buff
  // as "(10% / 20% / 30%)", which no parseDmgBonus pattern reads, and it is an
  // Active without the Buff category, so it never became a toggle. The game text
  // says the buff is bugged and does not scale, so it counts as a flat 10%.
  // Element-gated through DMG_AFFINITY_GATES (Magic, Fire, Ice, Hex).
  if (hasGearEquipped("Elemental Infuser")) {
    const fstsKey = "buff:From Sky to Soul";
    if (!seen.has(fstsKey)) {
      seen.add(fstsKey);
      rawEntries.push({ key: fstsKey, name: "From Sky to Soul", bonus: 10, kind: "buff", desc: "Elemental Infuser (3 energy, 10 turn cooldown): Magic, Fire, Ice and Hex abilities deal more damage for 3 turns, and you take 3 Vulnerable. Listed as 10% / 20% / 30% over the 3 turns and working since the 2026-11-24 patch; this row counts the first turn, 10%." });
    }
  }

  // Monk (Or): 20% more damage (x1.2) against a Burning enemy. The game states
  // this nowhere; it was confirmed from play. It had been folded into Blazing
  // Barrage's scaling, entered as STR/55 to match observed hits - the move is
  // STR/75. A toggle, because it only applies while the target is Burning.
  if (superPicker.value === "Monk (Or)") {
    const mbKey = "passive:Burning Target";
    if (!seen.has(mbKey)) {
      seen.add(mbKey);
      rawEntries.push({ key: mbKey, name: "Burning Target", bonus: 20, kind: "passive", desc: "Monk: deal 20% more damage (×1.2) to Burning enemies. Not stated anywhere in the game; confirmed from play." });
    }
  }

  // Boreas Frost Stacks — manually added (bypasses Damage Reduction exclusion in parseDmgBonus)
  if (raceName === "Boreas (1%)") {
    const fsKey = "passive:Frost Stacks";
    if (!seen.has(fsKey)) {
      seen.add(fsKey);
      rawEntries.push({ key: fsKey, name: "Frost Stacks", bonus: 7, kind: "passive", desc: "Each Ice move grants 1 stack (+7% dmg, +4% DR); Boreas turns your Physical and Magic moves into Ice. Max 5 stacks = +35% dmg, 20% DR." });
    }
  }

  // Fulgora Spatial Attunement — manually added: +15% only for moves of the
  // Star Core's element, which the row's own picker sets (DMG_AFFINITY_GATES
  // cannot hold a choice). Star Core Resonance's resistance ignore is not modelled.
  if (raceName === "Fulgora (1%)") {
    const saKey = "passive:Spatial Attunement";
    if (!seen.has(saKey)) {
      seen.add(saKey);
      rawEntries.push({ key: saKey, name: "Spatial Attunement", bonus: 15, kind: "passive", desc: "Moves of your Star Core's element deal 15% more damage. Pick the core's element below." });
    }
  }

  // Gold Rush (Veneri (6%)) — manually added (per-gold scaling, bypasses parseDmgBonus)
  if (raceName === "Veneri (6%)") {
    const grKey = "passive:Gold Rush";
    if (!seen.has(grKey)) {
      seen.add(grKey);
      rawEntries.push({ key: grKey, name: "Gold Rush", bonus: Math.min(20, (goldRushGold / 500) * 0.2), kind: "passive", desc: "Gain a damage buff the more gold you have; 0.2% dmg buff per 500 gold and caps at 20% at 50k gold." });
    }
  }

  // Witch Broom / Haunted Cloth — manually added. Their bonus is Crit Chance, not
  // damage, so the rows add 0 to the Multi sum; updatePecents adds the crit.
  if (hasGearEquipped("Witch Broom")) {
    const wbKey = "passive:Witch Broom";
    if (!seen.has(wbKey)) {
      seen.add(wbKey);
      rawEntries.push({ key: wbKey, name: "Witch Broom", bonus: 0, kind: "passive", desc: "After 3 consecutive turns of a Speed boost: Invisible, and your next attack gets +33% Crit Chance (expires after 1 turn)." });
    }
  }
  if (hasGearEquipped("Haunted Cloth")) {
    const hcKey = "passive:Haunted Cloth";
    if (!seen.has(hcKey)) {
      seen.add(hcKey);
      rawEntries.push({ key: hcKey, name: "Haunted Cloth", bonus: 0, kind: "passive", desc: "While you have Blinded on you: Crit Chance equal to the Blinded stacks on enemies divided by 2 (cap 25%)." });
    }
  }

  // Candy weapon passive — manually added (its bonus is 2x your HP regen %, cap 25%; the
  // text has no flat figure parseDmgBonus can read). One row for a Candy weapon and Thoreo.
  if ([weaponMain, weaponOff].some(n => n && (weaponMoves[n]?.learns || []).includes(candyWepPassive))) {
    const cdKey = "passive:Candy";
    if (!seen.has(cdKey)) {
      seen.add(cdKey);
      rawEntries.push({ key: cdKey, name: "Candy", bonus: Math.min(25, 2 * candyRegenPct), kind: "passive", desc: "Increases your HP regen by 1.5x. Gain a damage boost equal to your current HP regen % x2, capped at 25%." });
    }
  }

  // Spirit Awakening — manually added (bypasses Damage Reduction exclusion in parseDmgBonus)
  if (raceName === "Vastayan (9%)") {
    const saKey = "buff:Spirit Awakening";
    if (!seen.has(saKey)) {
      seen.add(saKey);
      rawEntries.push({ key: saKey, name: "Spirit Awakening", bonus: 15, kind: "buff", desc: "Grants the user a 15% buff to all stats for 4 turns. (50% summon damage buff in Summon Buffs section)" });
    }
  }

  // Looter (Rogue (N) rm1) — stat buff (LCK/SPD per kill), bypasses parseDmgBonus
  if ((superClass === "Rogue (N)" || baseClass === "Rogue (N)") && masteryState["rm1"]) {
    const ltKey = "passive:Looter";
    if (!seen.has(ltKey)) {
      seen.add(ltKey);
      rawEntries.push({ key: ltKey, name: "Looter", bonus: 0, kind: "mastery", desc: `+${(looterStacks * 15.75).toFixed(2)}% LCK and +${looterStacks * 20}% SPD per kill stack (permanent for battle).` });
    }
  }

  // Apostate (Ch) — Resonance / Bloodied on you, for Expurgation (+2 base per stack)
  if (superClass === "Apostate (Ch)") {
    const asKey = "passive:Resonance";
    if (!seen.has(asKey)) {
      seen.add(asKey);
      rawEntries.push({ key: asKey, name: "Resonance", bonus: 0, kind: "passive", desc: "Resonance or Bloodied stacks on you. Expurgation hits for +2 base damage per stack." });
    }
  }

  // Karma Stacks (Arbiter (N)) — counter for Pronouncement calc (base 25 if ≥1, +1 hit per 10 stacks)
  if (superClass === "Arbiter (N)") {
    const ksKey = "passive:Karma Stacks";
    if (!seen.has(ksKey)) {
      seen.add(ksKey);
      rawEntries.push({ key: ksKey, name: "Karma Stacks", bonus: 0, kind: "passive", desc: `${karmaStacks} stacks on target. Pronouncement: base 25 if ≥1 stack, +1 hit per 10 stacks.`, isKarmaStacks: true });
    }
  }

  // Bloodlust (Berserker (Ch)) — manually added: its worth comes from the stack counter and the Rage switch, not from text
  if (superClass === "Berserker (Ch)") {
    const blKey = "passive:Bloodlust";
    if (!seen.has(blKey)) {
      seen.add(blKey);
      rawEntries.push({ key: blKey, name: "Bloodlust", bonus: bloodlustPct(), kind: "passive", desc: "Status, gained when you attack or are attacked: +5% damage per stack, or +10% per stack while in Rage (Rage Empower toggles Rage). Lost every turn unless you are in Rage. Also heals you while below 50% HP (amount not stated). Stacks are added together." });
    }
  }

  // Enhanced Bloodlust (Drauga (6%)) — manually added: each kill grants +15% damage
  // and +15% Speed for the rest of the fight, stacking per kill (owner-stated).
  // The game text gave "12.5-15%" and nothing about stacking, so the parsed
  // entry was a fixed x1.15. Stacks add together, like Bloodlust's.
  if (raceName === "Drauga (6%)") {
    const eblKey = "passive:Enhanced Bloodlust";
    if (!seen.has(eblKey)) {
      seen.add(eblKey);
      rawEntries.push({ key: eblKey, name: "Enhanced Bloodlust", bonus: 15 * enhancedBloodlustStacks, kind: "passive", desc: "Each kill: +15% damage and +15% Speed for the rest of the fight. Stacks with multiple kills (added together), up to 4 kills." });
    }
  }

  // Energy Manipulator (Elementalist (Or) lm1) — bypasses "per energy" filter in parseDmgBonus
  if (superClass === "Elementalist (Or)" && masteryState["lm1"]) {
    const emKey = "mastery:Energy Manipulator";
    if (!seen.has(emKey)) {
      seen.add(emKey);
      rawEntries.push({ key: emKey, name: "Energy Manipulator", bonus: Math.min(22.5, 3.75 * energyCount), kind: "mastery", desc: "+3.75% dmg per energy you currently have (up to 22.5% at 6 energy)." });
    }
  }

  // Corealloy weapons — "Grants a 5% damage buff per Energy", which
  // parseDmgBonus deliberately drops as a per-energy bonus. Energy Manipulator
  // got an explicit entry when that filter went in; this one never did, so the
  // buff was excluded and then never re-added — invisible in the panel and
  // missing from every damage figure underneath it.
  //
  // The headline number is what you are HOLDING, because that is what the panel
  // can show without knowing which move you are about to use. Per move,
  // dmgRowPct() subtracts that move's cost, because the passive says the
  // buff is "calculated after Energy consumption of moves".
  const _corealloyNames = Object.keys((mainWeaponSeries || {}).Corealloy || {}).concat("Corealloy Bow");
  if (_corealloyNames.indexOf(weaponMain) !== -1 || _corealloyNames.indexOf(weaponOff) !== -1) {
    const caKey = "passive:Corealloy";
    if (!seen.has(caKey)) {
      seen.add(caKey);
      rawEntries.push({ key: caKey, name: "Corealloy", bonus: COREALLOY_PCT_PER_ENERGY * energyCount,
                        kind: "passive",
                        desc: "5% damage buff per Energy, counted after the move's cost is paid." });
    }
  }

  // Runic Shield — Holy-only stacking block buff, bypasses parseDmgBonus.
  //
  // Gated on the ACTIVE tree owning this node, not on the base class. `rm1`
  // is a POSITION in a mastery tree, not an identity: it is Runic Shield in
  // the Warrior tree, Parry Master in Blade Dancer's and Intense Rage in
  // Berserker's. Checking `baseClass === "Warrior"` handed the buff to all
  // three, so a Berserker who took Intense Rage was shown Runic Shield and
  // given 10% Holy damage it does not have. Paladin is the only Warrior
  // super with no tree of its own, so it inherits the Warrior tree and is
  // the only one this should reach - but naming Paladin here would break
  // again the day it gets its own tree. Ask the tree instead, exactly as
  // the Looter check above does.
  if (masteryState["rm1"] && getActiveMasteryData()?.nodes?.rm1?.name === "Runic Shield") {
    const rsKey = "mastery:Runic Shield";
    if (!seen.has(rsKey)) {
      seen.add(rsKey);
      rawEntries.push({ key: rsKey, name: "Runic Shield", bonus: 10, kind: "mastery", desc: "Blocking raises ATKP +.10 (10% dmg) for 1T. Stacks. Holy moves only." });
    }
  }

  // Rending Barrage Proficiency (Impaler lm2) — per-bleed-stack scaling, bypasses parseDmgBonus
  if (superClass === "Impaler (Ch)" && masteryState["lm2"]) {
    const rbKey = "mastery:Rending Barrage Proficiency";
    if (!seen.has(rbKey)) {
      seen.add(rbKey);
      rawEntries.push({ key: rbKey, name: "Rending Barrage Proficiency", bonus: 2.5, kind: "mastery", desc: "+2.5% dmg per combined bleed stack (yours + target), up to 25% at 10 stacks." });
    }
  }

  // Metrom's Grasp — show in dmg bonus when equipped (bypasses DoT filter)
  if (lostScrollName === "Metrom's Grasp") {
    const mgKey = "scroll-mg:Metrom's Grasp";
    if (!seen.has(mgKey)) {
      seen.add(mgKey);
      rawEntries.push({ key: mgKey, name: "Metrom's Grasp", bonus: 40, kind: "buff", desc: "Grants 40% more damage for DoT effects over 5 turns." });
    }
  }

  // Coagulated Finger Nail — manually added (stat buff per turn, handled via getTotalStat)
  if (gearSlots.includes("Coagulated Finger Nail")) {
    const cnKey = "passive:Coagulated Finger Nail";
    if (!seen.has(cnKey)) {
      seen.add(cnKey);
      rawEntries.push({ key: cnKey, name: "Coagulated Finger Nail", bonus: coagNailStacks * 1.5, kind: "passive", desc: `+${(coagNailStacks * 1.5).toFixed(1)} to all base stats per stack (max 10 stacks = +15).`, isCoagNail: true });
    }
  }

  // Aspect of Maladaptation — manually added (incoming-damage modifier; bypasses parseDmgBonus)
  if (gearSlots.includes("Aspect of Maladaptation")) {
    const amKey = "passive:Aspect of Maladaptation";
    if (!seen.has(amKey)) {
      seen.add(amKey);
      rawEntries.push({ key: amKey, name: "Aspect of Maladaptation", bonus: 30, kind: "passive", desc: "When damaged by an attack, take 25% less damage from the same element, but take 30% more damage from ALL other elements." });
    }
  }

  // Spiked Steel Ball — proc-based dmg bonus (parseDmgBonus misses the "additional 35% damage" word order)
  if (gearSlots.includes("Spiked Steel Ball")) {
    const ssbKey = "passive:Spiked Steel Ball";
    if (!seen.has(ssbKey)) {
      seen.add(ssbKey);
      // The row is the proc. It is its own hit for 35% of the attack's damage, added
      // onto the final value (owner, 2026-10-21, from clips): x1.35 of the hit, in
      // getStatusMultiplier, not a term of the Multi sum - so bonus 0 here.
      rawEntries.push({ key: ssbKey, name: "Spiked Steel Ball", bonus: 0, kind: "passive", desc: "On proc (dev claims ~30–40% chance), your attack applies 1 Vulnerable + 1 Weakened, and a separate hit deals 35% of the attack's damage on top of it (×1.35 of the hit, after every other multiplier). Turn it on for a hit that procs. Each hit of a multi-hit move rolls on its own.", isSsb: true });
    }
  }

  // Shards — passive-dmg and conditional with DR applied
  getShardBonusEntries().forEach(entry => {
    const { name, drMult, rawVal, bonusType } = entry;
    if (bonusType === 'energy-chance' || bonusType === 'lifesteal') return;
    if (rawVal === null) return;
    const key = `shard:${name}`;
    if (seen.has(key)) return;
    seen.add(key);
    const drTag = drMult < 1 ? ' (DR 25%)' : '';
    // For per-debuff types, store rawVal per debuff; actual total computed in getActiveDmgBonus
    rawEntries.push({ key, name: name + drTag, bonus: rawVal * drMult, kind: 'shard', bonusType, drMult, perDebuffVal: rawVal * drMult });
  });

  // --- Merge pass ---
  // Mastery entries that are "[X] Proficiency" get merged into the base "[X]" entry if it exists.
  // Any two entries sharing the same display-name get merged too.
  const merged = [];
  const nameIdx = new Map(); // displayName (lowercase) → index in merged

  rawEntries.forEach(e => {
    const baseName = (e.kind === "mastery" && e.name.endsWith(" Proficiency"))
      ? e.name.slice(0, -" Proficiency".length)
      : null;
    const lookupKey = (baseName ?? e.name).toLowerCase();
    const existingIdx = nameIdx.get(lookupKey);

    if (existingIdx !== undefined) {
      const ex = merged[existingIdx];
      if (!ex.kinds.includes(e.kind)) {
        if (e.kind === "mastery") {
          // Mastery upgrades the base entry — put it first so it's the "primary" version
          ex.kinds.unshift("mastery");
          ex.descs.unshift({ kind: "mastery", text: e.desc });
          // A mastery named in MASTERY_ADDS_TO_BASE ADDS its bonus to the row it
          // upgrades: both apply (reported from play), and §12 sums them into
          // the Multi bus - Shadow Form +20 and Shadow Master +30 are +50. The
          // two stay listed as separate terms. Every other upgrade replaces its
          // row by keeping the higher value; it never reduces.
          if (MASTERY_ADDS_TO_BASE[e.masteryName]) {
            ex.parts = (ex.parts || [{ label: ex.name, pct: ex.bonus }]).concat({ label: e.masteryName, pct: e.bonus });
            // The game text may still call it multiplicative; say what is counted.
            ex.descs.push({ kind: "mastery", text: `Counted here: ${e.masteryName}'s +${e.bonus}% and ${ex.name}'s +${ex.bonus}% each multiply the hit (×${(1 + ex.bonus / 100).toFixed(2)} × ${(1 + e.bonus / 100).toFixed(2)} = ×${((1 + ex.bonus / 100) * (1 + e.bonus / 100)).toFixed(2)}), outside the damage bonus sum (owner, 2026-10-31).` });
            ex.bonus = ex.bonus + e.bonus;
          } else {
            ex.bonus = Math.max(ex.bonus, e.bonus);
          }
        } else {
          ex.kinds.push(e.kind);
          ex.descs.push({ kind: e.kind, text: e.desc });
          ex.bonus = Math.max(ex.bonus, e.bonus);
        }
      }
    } else {
      const displayName = baseName ?? e.name;
      const idx = merged.length;
      nameIdx.set(displayName.toLowerCase(), idx);
      const entry = {
        key:   e.key,
        name:  displayName,
        bonus: e.bonus,
        kinds: [e.kind],
        descs: [{ kind: e.kind, text: e.desc }],
      };
      // Standalone mastery proficiency (no base entry to merge with)
      if (baseName !== null) entry.isProficiency = true;
      // Preserve shard-specific fields so getActiveDmgBonus can use them
      if (e.bonusType !== undefined) entry.bonusType = e.bonusType;
      if (e.perDebuffVal !== undefined) entry.perDebuffVal = e.perDebuffVal;
      if (e.drMult !== undefined) entry.drMult = e.drMult;
      if (e.row !== undefined) entry.row = e.row;
      merged.push(entry);
    }
  });

  // Nature's Wrath (Ranger (Or) lm1): doubles Verdant Archer's per-stack bonus (15% -> 30%).
  const _rangerActive = superClass === "Ranger (Or)" || baseClass === "Ranger (Or)";
  if (_rangerActive && masteryState["lm1"]) {
    const vaEntry = merged.find(e => e.name === "Verdant Archer");
    if (vaEntry) vaEntry.bonus = vaEntry.bonus * 2;
  }

  return merged;
}

// Corealloy grants this much damage per point of energy.
const COREALLOY_PCT_PER_ENERGY = 5;

// Energy left AFTER paying for a move — what Corealloy actually scales on.
// Costs are numbers except for one "3+X", which parseInt reads as 3; the X is a
// variable spend the calculator has no value for either way.
function dcEnergyAfter(m) {
  const cost = m && m.cost !== undefined ? (parseInt(m.cost, 10) || 0) : 0;
  return Math.max(0, energyCount - cost);
}

// § ADDITIVE DAMAGE (Withered Grove §12)
// The game's damage formula since Withered Grove (changelog §12, Part 2):
//
//   beforeDR    = (Base + Flat - Defense.Flat) * Multi * Affinity
//   finalDamage = beforeDR * DRMultiplier + TrueFlat * TrueDR * TrueMulti
//
// "Multi is the additive multiplier bus: every gear, enchant, race passive or
// buff that says '+X% damage' adds X directly into Multi instead of multiplying
// the running total, so five different +10% sources gives you Multi = 1.5, not
// 1.10^5." Status effects on the TARGET and crit damage stay multiplicative
// (owner). So per hit the calculator computes
//
//   main = (Base + Flat) x (1 + ΣMulti / 100) x Affinity x ΠTargetStatus x Crit
//   hit  = main + TrueFlat
//
// Every "+X%" is a TERM { label, pct } of that one sum. dmgRowPct prices one
// DMG BONUS row, getActiveDmgTerms collects every switch that is on, and
// getDmgMulti adds the per-move terms. getDmgMulti is the only place a hit's
// sum is totalled; every damage path reads it through getOutsideDmgMult.
// Target statuses are getStatusMultiplier, the resistance getBossResMult, the
// crit getCritDmgMultEffective, Flat getFlatDmgBonus and TrueFlat getTrueFlatDmg.
// Nothing the calculator models feeds TrueMulti or TrueDR, so both are 1.

// Passives that only apply to specific move types (the EFFECTIVE type).
const DMG_AFFINITY_GATES = {
  "Affinity Mastery":  ["Holy", "Magic"],
  "Affinity Boost":    ["Magic", "Hex"],
  "Magically Charged": ["Fire", "Magic"],
  "Cast Amplify":      ["Magic", "Holy", "Fire", "Nature", "Ice", "Dark"],
  "Elemental Master":  ["Fire", "Magic", "Nature", "Dark"],
  "Forest Charm":      ["Nature"],
  "From Sky to Soul":  ["Magic", "Fire", "Ice", "Hex"],
  "Element Mastery":   ["Magic", "Fire", "Nature", "Holy", "Dark", "Ice"],
};

// Metrom's Grasp's lost-scroll row. Its "+40% damage for DoT effects" is never
// added to a direct hit; while it is on, the enemy's -50% Defense doubles direct
// hits (getStatusMultiplier).
const MG_SCROLL_KEY = "scroll-mg:Metrom's Grasp";

// What one DMG BONUS row adds to the Multi sum, in percent, at its current
// stacks / counters. null when the row does not apply to this hit (an element
// gate, a shard condition that is off). Stacks inside one row are summed,
// never compounded (§12): Sands Of Time 20 a use, Crusher 7 a status up to 75,
// Oppression 5 an effect up to 25, Bulk Up 20 a stack.
// `energyAfter` is the energy remaining once the move being priced has been
// paid for. Left null by callers that are not pricing one specific move, in
// which case Corealloy falls back to what is currently held.
// `m` is the move being priced, for the rows that only reach some moves.
function dmgRowPct(p, moveType = null, energyAfter = null, m = null) {
  if (p.row) return counterRowPct(p.row, moveType, m);
  if (p.name === "Bloody Berserker")      return 100 - playerHpPct;
  if (p.name === "Absolute Radiance")     return ABS_RAD_BONUSES[absRadTurn - 1];
  if (p.name === "Bulk Up")               return 20 * bulkUpStacks;
  if (p.name === "Verdant Archer")        return p.bonus * verdantArcherStacks;
  if (p.name === "Poised Slayer")         return Math.min(POISED_SLAYER_CAP, p.bonus * poisedSlayerStacks);
  if (p.name === "Runic Shield")          return (!moveType || moveType === "Holy") ? 10 * runicShieldStacks : null;
  if (p.name === "Energy Manipulator")    return Math.min(22.5, 3.75 * energyCount);
  // Energy Manipulator is explicitly "based on your current energy, not the
  // energy you had before casting a move" (its mastery text). Corealloy is the
  // opposite - "calculated after Energy consumption" - so the two read the
  // pool at different moments and must not share a number.
  if (p.name === "Corealloy")             return COREALLOY_PCT_PER_ENERGY * (energyAfter != null ? energyAfter : energyCount);
  if (p.name === "Bloodlust")             return bloodlustPct();
  if (p.name === "Enhanced Bloodlust")    return 15 * enhancedBloodlustStacks;
  if (p.name === "Frost Stacks")          return 7 * boreasStacks;
  if (p.name === "Soul Reversal")         return 10 * vydeerSenseConsumed;
  if (p.name === "Sense Stacks")          return 7.5 * vydeerSenseHeld;
  if (p.name === "Immolation")            return 5 * immolationHeat;
  if (p.name === "Spatial Attunement")    return (!moveType || moveType === fulgoraCore) ? 15 : null;
  if (p.name === "Resonance")             return 0; // a counter for Expurgation, not a damage buff
  if (p.name === "Unending Flow")         return 5 * unendingFlowStacks;
  if (p.name === "Rending Barrage")       return 2.5 * rendingBarrageStacks;
  if (p.name === "Demonic Presence")      return 5 * demonicPresenceStacks;
  if (p.name === "Ramizcan Idol")         return 15 * ramiIdolStacks;
  if (p.name === "Vainglorious Locket")   return Math.max(0, 10 - 5 * (vaingLocketTurn - 1));
  // Not in the Multi sum: its proc is a separate hit, x1.35 (getStatusMultiplier).
  if (p.name === "Spiked Steel Ball")     return 0;
  if (p.name === "Gold Rush")             return Math.min(20, (goldRushGold / 500) * 0.2);
  if (p.name === "Candy")                 return Math.min(25, 2 * candyRegenPct);
  if (p.name === "Flaming Overdrive")     return flamingOverdriveStacks;
  if (p.name === "Spirit Awakening")      return 15; // 15% to all stats → ~15% dmg; the 50% summon buff is a separate switch
  if (p.name === "Sands Of Time")         return 20 * hourglassStacks;
  if (p.name === "Crusher")               return getCrusherPct();
  if (p.name === "Oppression")            return Math.min(25, 5 * oppressionCount);
  if (p.name === "Curse Consumption")     return 5 * curseConsumeCount;
  if (p.bonusType === 'per-debuff-target')    return p.perDebuffVal * shatteringDebuffCount;
  if (p.bonusType === 'per-debuff-self')      return p.perDebuffVal * reversingDebuffCount;
  if (p.bonusType === 'conditional-hp-above') return shardToggleActive.striking  ? p.bonus : null;
  if (p.bonusType === 'conditional-hp-below') return shardToggleActive.executing ? p.bonus : null;
  const _gate = DMG_AFFINITY_GATES[p.name];
  if (_gate && moveType && !_gate.includes(moveType)) return null;
  return p.bonus;
}

// Every switch that is on and adds to a hit's Multi sum whatever the move:
// the DMG BONUS rows, your own Overheat and the team buffs. Element gates read
// `moveType`, the EFFECTIVE type. A row that MASTERY_ADDS_TO_BASE merged
// (Shadow Form + Shadow Master) lists its parts; those two are multiplicative
// and getDmgMulti splits them out of the sum. The Blasphemy Notch is NOT
// here: N-Consume reaches your own attack, not a summon's, so it is per move
// (notchPctFor).
function getActiveDmgTerms(moveType = null, energyAfter = null, m = null) {
  const terms = [];
  dmgBonusPassives.filter(p => dmgBonusActive[p.key]).forEach(p => {
    if (p.key === MG_SCROLL_KEY) return; // damage over time only
    const pct = dmgRowPct(p, moveType, energyAfter, m);
    if (!pct) return;
    if (p.parts) p.parts.forEach(pt => terms.push({ label: pt.label, pct: pt.pct }));
    else terms.push({ label: p.name, pct });
  });
  // Overheat is a status on YOU: "+8% damage per stack", added like any buff.
  // A stack count is written "(3 stacks)", never "×3": the working's × steps
  // are real multipliers (statuses, crit), and "×3 +24" read as one of them.
  if (statusEffectsActive.overheat) terms.push({ label: `Overheat (${stacksLabel(overheatStacks)})`, pct: 8 * overheatStacks });
  TEAM_BUFFS.forEach(b => {
    if (!teamBuffsActive[b.key] || b.dotOnly) return;
    if (b.key === 'blizzard') return; // Ice only: per move, in getBlizzardPct()
    if ((b.key === 'castAmplify' || b.key === 'arcaneRitual') && moveType && !AMPLIFY_TYPES.includes(moveType)) return;
    if (b.key === 'surprisePkg' && moveType && !['Physical', 'Magic'].includes(moveType)) return;
    terms.push(b.key === 'castAmplify'
      ? { label: `Cast Amplify (${stacksLabel(castAmplifyStacks)})`, pct: b.pct * castAmplifyStacks }
      : { label: b.label, pct: b.pct });
  });
  return terms;
}

function stacksLabel(n) {
  return `${n} stack${n === 1 ? "" : "s"}`;
}

// The Blasphemy Notch term of move `m`'s sum. Since the rework (owner,
// 2026-10-17) N-Consume spends the Notches on "the next attack or support
// skill", whatever its NRG cost - the old rule gave it to 3+ energy moves only.
// Stacks (1 per 0-2 NRG move, 2 per 3+) only decide how fast Notches fill, so
// they are not part of a hit. A summon's attack (Self Destruct) is not yours.
function notchPctFor(m) {
  if (!m || isSummonAttack(m)) return 0;
  return getCorruptionDmgPct();
}

function sumDmgTerms(terms) {
  return terms.reduce((s, t) => s + t.pct, 0);
}

function getBlizzardPct(effectiveMoveType) {
  return (teamBuffsActive.blizzard && effectiveMoveType === 'Ice') ? 20 : 0;
}

// The weapon enchant's damage, a term of the Multi sum (§12 names enchants).
// Cursed: "+30% against Cursed enemies or +20% against Sundered enemies. Does
// not stack - only the highest buff applies" (its toggles are exclusive).
function getEnchantPct() {
  const ench = enchantPicker.value;
  if (ench === 'Cursed'  && enchantCondActive.cursed)         return { label: 'Cursed', pct: 30 };
  if (ench === 'Cursed'  && enchantCondActive.cursedSundered) return { label: 'Cursed vs Sundered', pct: 20 };
  if (ench === 'Inferno' && enchantCondActive.inferno)        return { label: 'Inferno', pct: 20 };
  if (ench === 'Ignition' && enchantCondActive.ignition)      return { label: 'Ignition', pct: 20 };
  if (ench === 'Midas'   && enchantCondActive.midasProc)      return { label: 'Midas proc', pct: 15 };
  if (ench === 'Reaper'  && enchantCondActive.reaperProc)     return { label: 'Reaper proc', pct: 25 * enchantReaperEnemyHp / 100 };
  // Ghoststeel: "+5% damage buff ... (cap of 5 stacks)". Its +12% resistance
  // bypass a stack is not counted: how it meets a boss's resistance is not stated.
  if (ench === 'Ghoststeel' && ghoststeelStacks > 0)          return { label: `Ghoststeel (${stacksLabel(ghoststeelStacks)})`, pct: 5 * ghoststeelStacks };
  return { label: '', pct: 0 };
}
// As a multiplier: DeathBeak's proc takes the enchant alone ("your enchant",
// none of the other terms of the sum).
function getEnchantMult() {
  return 1 + getEnchantPct().pct / 100;
}

// Blasphemy: Notches spent through N-Consume are worth "10% at 1 Notch,
// scaling to 30% at your cap".
function notchDmgPct() {
  const cap = Math.max(1, notchCap);
  const n   = Math.min(Math.max(1, notchSpent), cap);
  return cap <= 1 ? 30 : 10 + 20 * (n - 1) / (cap - 1);
}

// What being in form adds to the Multi sum: the Blasphemy Notch spend, on the
// attack N-Consume reaches (notchPctFor: any cost, not a summon). 0 when no form is
// picked, which is every build that has not asked for this.
// Tyranny's Condemned is on the TARGET ("takes more damage from everyone"), so
// it is a status multiplier in getStatusMultiplier, not a term here.
function getCorruptionDmgPct() {
  return (corruptionPicker?.value === "Blasphemy" && corruptionBuffsActive.notch) ? notchDmgPct() : 0;
}

// Heresy: Light Force gives Crit Chance on your next attack, about 30-40% of the
// Light Force (owner's tests, 2026-10-21; it used to convert 1:1), so it moves
// crit chance rather than damage — including across an overcrit tier, which is
// the whole reason a crit build cares about the form.
function getCorruptionCritBonus() {
  return (corruptionPicker?.value === "Heresy" && corruptionBuffsActive.lightForce)
    ? Math.max(0, lightForceCritPct()) : 0;
}

function toggleCorruptionBuff(key) {
  corruptionBuffsActive[key] = !corruptionBuffsActive[key];
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}
function changeNotchSpent(delta) {
  notchSpent = Math.min(notchCap, Math.max(1, notchSpent + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}
function changeNotchCap(delta) {
  notchCap = Math.min(12, Math.max(1, notchCap + delta));
  if (notchSpent > notchCap) notchSpent = notchCap;
  renderDmgBonusSection(); recalcOpenDetails();
}
function setCondemnedPct(v) {
  condemnedPct = Math.min(50, Math.max(10, Math.round((+v || 0) / 10) * 10));
  renderDmgBonusSection(); recalcOpenDetails();
}
function setLightForceAmt(v) {
  lightForceAmt = Math.min(500, Math.max(0, Math.round(+v || 0)));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}
function changeLightForceRatio(delta) {
  lightForceRatio = Math.min(40, Math.max(30, lightForceRatio + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleTeamBuff(key) {
  teamBuffsActive[key] = !teamBuffsActive[key];
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleStatBuff(key) {
  statBuffsActive[key] = !statBuffsActive[key];
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeRamiIdolStacks(delta) {
  ramiIdolStacks = Math.min(2, Math.max(1, ramiIdolStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeVaingLocketTurn(delta) {
  vaingLocketTurn = Math.min(3, Math.max(1, vaingLocketTurn + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

// Sinister Gaze (2026-11-24): +35% damage per debuff on you, up to 3 debuffs.
// It no longer shares your debuffs, so nothing reaches the target any more.
function changeSinisterGazeDebuffs(delta) {
  sinisterGazeDebuffs = Math.min(3, Math.max(0, sinisterGazeDebuffs + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function toggleOvercore() {
  overcoreActive = !overcoreActive;
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeUnendingFlowStacks(delta) {
  unendingFlowStacks = Math.min(10, Math.max(1, unendingFlowStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeRendingBarrageStacks(delta) {
  rendingBarrageStacks = Math.min(10, Math.max(1, rendingBarrageStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeDemonicPresenceStacks(delta) {
  demonicPresenceStacks = Math.min(5, Math.max(1, demonicPresenceStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function setGoldRushGold(val) {
  goldRushGold = Math.min(50000, Math.max(0, Math.round(+val / 500) * 500));
  renderDmgBonusSection(); recalcOpenDetails();
}

function setHauntedClothBlind(val) {
  hauntedClothBlind = Math.min(50, Math.max(0, Math.round(+val)));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function setCurseConsumeCount(val) {
  curseConsumeCount = Math.min(10, Math.max(1, Math.round(+val)));
  renderDmgBonusSection(); recalcOpenDetails();
}

function setCandyRegenPct(val) {
  candyRegenPct = Math.min(12.5, Math.max(0, Math.round(+val * 2) / 2));
  renderDmgBonusSection(); recalcOpenDetails();
}

let _dmgBonusFilter = "";
let _dcTooltip = null;

function ensureDcTooltip() {
  if (!_dcTooltip) {
    _dcTooltip = document.createElement("div");
    _dcTooltip.className = "dc-bonus-tooltip";
    _dcTooltip.style.display = "none";
    document.body.appendChild(_dcTooltip);
  }
  return _dcTooltip;
}

const KIND_COLORS = { passive: "#9b7ae8", buff: "#4ade80", mastery: "#fbbf24" };

function showDcTooltip(rowEl, p) {
  const descs = p.descs || [{ kind: p.kind || "passive", text: p.desc || "" }];
  if (!descs.some(d => d.text)) return;
  const tip = ensureDcTooltip();
  tip.innerHTML = descs.map((d, i) => {
    const col = KIND_COLORS[d.kind] || "#ccc";
    const label = d.kind.charAt(0).toUpperCase() + d.kind.slice(1);
    return (i > 0 ? `<div class="dc-tip-divider"></div>` : "")
      + `<div class="dc-tip-section">
           <span class="dc-tip-kind" style="color:${col}">${label}</span>
           <span class="dc-tip-body">${d.text.replace(/\n/g, "<br>")}</span>
         </div>`;
  }).join("");

  const rect = rowEl.getBoundingClientRect();
  const tipW = 290;
  let left = rect.right + 10;
  if (left + tipW > window.innerWidth - 8) left = rect.left - tipW - 10;
  tip.style.left = Math.max(8, left) + "px";
  tip.style.top  = rect.top + "px";
  tip.style.display = "block";
}

function hideDcTooltip() {
  if (_dcTooltip) _dcTooltip.style.display = "none";
}

// On mobile, mouseleave never fires so the tooltip gets stuck.
// Close it whenever the user taps/clicks anywhere outside it.
document.addEventListener('pointerdown', e => {
  if (!_dcTooltip || _dcTooltip.style.display === 'none') return;
  if (!_dcTooltip.contains(e.target)) hideDcTooltip();
}, { capture: true });

// Base maximum energy. Not in any data table, so it is stated here once: the
// game's own Energy Manipulator text ("+3.75% dmg per energy, up to 22.5% at 6
// energy") puts the normal ceiling at 6, since 22.5 / 3.75 = 6.
const DC_BASE_ENERGY = 6;

// What the energy stepper is actually allowed to reach. Overflow is "increases
// your maximum energy" - +1 at T1, +2 at T2, and it does not stack, so the
// ceiling is 8. It was hard-coded to 6 here, so equipping Overflow raised a
// number the damage calculator would not let you enter.
function dcMaxEnergy() {
  return DC_BASE_ENERGY + traitBonus(equippedTraitTotals(), 'overflow');
}

function changeEnergy(delta) {
  energyCount = Math.min(dcMaxEnergy(), Math.max(0, energyCount + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeDarkCores(delta) {
  darkCoreCount = Math.min(6, Math.max(0, darkCoreCount + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeAbsRadTurn(delta) {
  absRadTurn = Math.min(5, Math.max(1, absRadTurn + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeBulkUpStacks(delta) {
  bulkUpStacks = Math.max(1, bulkUpStacks + delta);
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeVerdantArcherStacks(delta) {
  verdantArcherStacks = Math.max(1, verdantArcherStacks + delta);
  renderDmgBonusSection(); recalcOpenDetails();
}

function changePoisedSlayerStacks(delta) {
  poisedSlayerStacks = Math.min(5, Math.max(1, poisedSlayerStacks + delta));
  // updatePecents too: each stack is +5% crit chance as well as +5% damage.
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeSwiftFighterStacks(delta) {
  swiftFighterStacks = Math.min(2, Math.max(1, swiftFighterStacks + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeRunicShieldStacks(delta) {
  runicShieldStacks = Math.max(1, runicShieldStacks + delta);
  renderDmgBonusSection(); recalcOpenDetails();
}

// Berserker Bloodlust after the 2026-09-16 rework: +5% damage per stack, or
// +10% per stack while in Rage (Rage Empower toggles Rage). Stacks are added
// together into one multiplier, which then multiplies with every other buff.
function bloodlustPct() {
  return (bloodlustRage ? 10 : 5) * bloodlustStacks;
}

function changeBloodlustStacks(delta) {
  bloodlustStacks = Math.min(11, Math.max(1, bloodlustStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function toggleBloodlustRage() {
  bloodlustRage = !bloodlustRage;
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeEnhancedBloodlustStacks(delta) {
  enhancedBloodlustStacks = Math.min(4, Math.max(1, enhancedBloodlustStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

// Vydeer: each Sense you hold is +7.5% damage (2026-11-24). No stated cap; 10 is a UI limit.
function changeVydeerSenseHeld(delta) {
  vydeerSenseHeld = Math.min(10, Math.max(1, vydeerSenseHeld + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

// Immolation after the 2026-11-24 rework: +5% damage per Heat, up to 5 Heat.
function changeImmolationHeat(delta) {
  immolationHeat = Math.min(5, Math.max(1, immolationHeat + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

// Fulgora: step the Star Core through FULGORA_CORES.
function changeFulgoraCore(delta) {
  const n = FULGORA_CORES.length;
  const i = FULGORA_CORES.indexOf(fulgoraCore);
  fulgoraCore = FULGORA_CORES[((i < 0 ? 0 : i) + delta + n) % n];
  renderDmgBonusSection(); recalcOpenDetails();
}

// Apostate: Resonance caps at 5 outside Paroxysm, Bloodied has no stated cap;
// 30 is a UI limit.
function changeApostateStacks(delta) {
  apostateStacks = Math.min(30, Math.max(0, apostateStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeLooterStacks(delta) {
  looterStacks = Math.max(1, looterStacks + delta);
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeBoreasStacks(delta) {
  boreasStacks = Math.min(5, Math.max(1, boreasStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeVydeerCritStacks(delta) {
  vydeerCritStacks = Math.min(10, Math.max(0, vydeerCritStacks + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

// Soul Reversal: the game gives no Sense cap; 10 (+100%) is a UI limit.
function changeVydeerSense(delta) {
  vydeerSenseConsumed = Math.min(10, Math.max(1, vydeerSenseConsumed + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeCastAmplifyStacks(delta) {
  const isCorvolus = racePicker.value === "Corvolus (3%)";
  const maxStacks = isCorvolus ? 5 : 4;
  castAmplifyStacks = Math.min(maxStacks, Math.max(1, castAmplifyStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeFlamingOverdriveStacks(delta) {
  flamingOverdriveStacks = Math.min(15, Math.max(0, flamingOverdriveStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

// The bomb both the STR and the ARC proc place, before damage buffs.
function vasticBombDmg() { return 7 * (1 + getTotalStat("str") / 75); }

function changeVasticProcCount(delta) {
  vasticProcCount = Math.max(1, vasticProcCount + delta);
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeVasticLckProcs(delta) {
  vasticLckProcs = Math.min(VASTIC_LCK_MAX, Math.max(1, (vasticLckProcs || 1) + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeHourglassStacks(delta) {
  hourglassStacks = Math.min(5, Math.max(1, hourglassStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeCoagNailStacks(delta) {
  coagNailStacks = Math.min(10, Math.max(1, coagNailStacks + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function changeSsbProcChance(delta) {
  ssbProcChance = Math.min(40, Math.max(30, ssbProcChance + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleStatusEffect(name) {
  statusEffectsActive[name] = !statusEffectsActive[name];
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeOverheatStacks(delta) {
  overheatStacks = Math.min(10, Math.max(1, overheatStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeCrusherStacks(delta) {
  crusherStacks = Math.min(CRUSHER_MAX_STACKS, Math.max(1, crusherStacks + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeOppressionCount(delta) {
  oppressionCount = Math.min(5, Math.max(1, oppressionCount + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeKarmaStacks(delta) {
  karmaStacks = Math.max(0, karmaStacks + delta);
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeShatteringDebuffs(delta) {
  shatteringDebuffCount = Math.min(15, Math.max(1, shatteringDebuffCount + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeReversingDebuffs(delta) {
  reversingDebuffCount = Math.min(10, Math.max(1, reversingDebuffCount + delta));
  renderDmgBonusSection(); recalcOpenDetails();
}

function changeCrystalStarStacks(delta) {
  crystalStarStacks = Math.max(0, crystalStarStacks + delta);
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleFrozenDiademCold() {
  frozenDiademColdActive = !frozenDiademColdActive;
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleFrozenDiademIce() {
  frozenDiademIceActive = !frozenDiademIceActive;
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleTearBloodCrystal() {
  tearBloodCrystalActive = !tearBloodCrystalActive;
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

function toggleStealthStrikeInvisible() {
  stealthStrikeInvisible = !stealthStrikeInvisible;
  renderDmgBonusSection(); recalcOpenDetails();
}

function toggleShardCondition(key) {
  shardToggleActive[key] = !shardToggleActive[key];
  renderDmgBonusSection(); recalcOpenDetails();
}

// Cursed: "+30% against Cursed enemies or +20% against Sundered enemies. Does not
// stack - only the highest buff applies." So its two toggles are exclusive:
// turning one on turns the other off.
const ENCHANT_COND_EXCLUSIVE = { cursed: 'cursedSundered', cursedSundered: 'cursed' };
function toggleEnchantCond(key) {
  const turningOn = !enchantCondActive[key];
  enchantCondActive[key] = turningOn;
  if (turningOn && ENCHANT_COND_EXCLUSIVE[key]) enchantCondActive[ENCHANT_COND_EXCLUSIVE[key]] = false;
  renderDmgBonusSection(); recalcOpenDetails();
}

function setEnchantReaperHp(val) {
  enchantReaperEnemyHp = +val;
  renderDmgBonusSection(); recalcOpenDetails();
}
function setIvoryStacks(val) {
  ivoryNrgStacks = Math.max(0, +val);
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}
function setGhoststeelStacks(val) {
  ghoststeelStacks = Math.max(0, Math.min(5, +val || 0));
  renderDmgBonusSection(); recalcOpenDetails();
}
function setHauntedStacks(val) {
  hauntedStacks = Math.max(0, Math.min(5, +val || 0));
  renderDmgBonusSection(); recalcOpenDetails();
}
function setMidasLckStacks(val) {
  midasLckStacks = Math.max(0, Math.min(4, +val || 0));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}
// The heal workings read the healing stats, so those move before the repaint.
function changeLifesongStacks(delta) {
  lifesongStacks = Math.min(3, Math.max(0, lifesongStacks + delta));
  renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
}

// Which statuses raise the damage of a move of THIS type. `moveType` must be
// the EFFECTIVE type - the one the move actually deals damage as - not the type
// it is written as. Wicked Crown turns Physical moves into Dark ones, and
// Fractured is Physical/Magic only, so asking with the written type applied a
// 35% buff to Dark damage that should not have had it.
//
// `skipVulnerable` is for multi-hit moves whose later hits already have
// Vulnerable baked in. It exists so that path can ASK for the rule instead of
// re-implementing it: the hand-rolled copy that used to live in the hit-2-3
// branch had drifted, applying Fractured to Physical but not to Magic.
// These three used to live inside toggleDmgDetail(), which meant no other part
// of the calculator could reach them — the reason Self Destruct grew its own
// hard-coded number instead of running the same maths. They close over nothing
// but module-level state, so nesting them bought nothing.

// Overcore (Darkwraith rm1): at max darkcores, crits are upgraded to the next
// tier. Since the Withered Grove rework a tier adds +1 to the multiplier, so
// 2x becomes 3x - it used to be read as squaring it (2x -> 4x).
function getCritDmgMultEffective() {
  const base = getCritDmgMult();
  if (base === null) return null;
  return overcoreActive ? base + 1 : base;
}

// Energy bonus for energy-scaling moves. A move whose energy raises its BASE
// damage instead (Carnage since 2026-11-24: +0.2 base a hit per energy past 3)
// carries `baseAdd` and no `perEnergy`; it is priced in the base, not here.
function getEnergyBonusPct(move) {
  if (!move.energyScaling || !move.energyScaling.perEnergy || energyCount <= 0) return 0;
  const extra = Math.max(0, energyCount - move.energyScaling.past);
  return extra * move.energyScaling.perEnergy;
}

// A Multi percentage for display: 12.25 -> "12.25", 20 -> "20", 7.5 -> "7.5".
function fmtDmgPct(v) {
  return String(Math.round(Math.abs(v) * 100) / 100);
}
function fmtSignedPct(v) {
  return (v < 0 ? "−" : "+") + fmtDmgPct(v);
}

// How many terms the bracketed tag lists before it folds the smallest into
// "+N more". The total it prints is always the true sum.
const DMG_TAG_MAX_TERMS = 8;

// The bracketed tag after a move's "× N": the Multi sum and every term in it,
// largest first - "[+272%: Stealth Strike +100, Cursed +30, STR 110 Physical
// +20, …]". Nothing may sit in the total without a label here: an unnamed
// enchant factor is how a reported line hid a x1.30. It stays inside the
// brackets: tools/ai/verify.js reads a ")" followed by " = N" as the per-hit
// figure. (verify.js gates its comparison on getDmgMulti's `pct` being 0.)
function buildBonusTag(multi) {
  const terms = (multi.terms || []).slice().sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
  const shown = terms.length > DMG_TAG_MAX_TERMS ? terms.slice(0, DMG_TAG_MAX_TERMS - 1) : terms;
  const rest  = terms.slice(shown.length);
  const parts = shown.map(t => `${t.label} ${fmtSignedPct(t.pct)}`);
  if (rest.length) parts.push(`${rest.length} more ${fmtSignedPct(sumDmgTerms(rest))}`);
  const xs = (multi.xterms || []).map(t => `× ${t.label} ${(1 + t.pct / 100).toFixed(2)}`);
  return `[${fmtSignedPct(multi.pct)}%${parts.length ? ": " + parts.join(", ") : ""}${xs.length ? "; " + xs.join(", ") : ""}]`;
}

// § STAT MILESTONE DAMAGE
// STR 110 gives Physical moves +20% damage and ARC 110 gives magic moves - every
// other type - +20% (owner, 2026-09-17; before the 2026-09-16 patch they cut
// cooldowns, split the same way). The patch notes called them "melee" and
// "ranged"; the owner's reading from play is by type. The type is the move's
// EFFECTIVE one, so a Physical move Wicked Crown makes Dark, or Boreas makes
// Ice, takes the ARC perk. Stats are read with getTotalStat, the buffed totals
// the calculator scales with, because in-fight stat buffs count toward
// milestones. tools/ai/knowledge.js milestoneDmgStat is the same rule.
const MILESTONE_DMG_PCT = 20;
function getMilestoneDmgStat(moveType) {
  return /^physical$/i.test(String(moveType || "").trim()) ? "str" : "arc";
}
// A summon's attack, not yours: every summon slot, including Heaven's
// Authority's "Sheea (...)" rows and Self Destruct (which carries its summon's
// slot). isSummonMove also matches Arbiter's "Base Move" slot (Strike, Daze),
// and those are the player's own moves. Shared by the milestone perk, the
// element conversions and Spirit Awakening, so they cannot disagree about
// what a summon is.
function isSummonAttack(m) {
  if (!m) return false;
  return isSummonMove(m) && !/^Base Move$/i.test(String(m.slot || "").trim());
}
// The perk as a Multi term: 20 or 0. `moveType` lets a two-part move (Stinger)
// price each part by its own type.
function getMilestoneDmgPct(m, moveType) {
  if (!m || isSummonAttack(m)) return 0;
  const stat = getMilestoneDmgStat(moveType || getEffectiveMoveType(m.moveType, m));
  return getTotalStat(stat) >= STAT_MILESTONE_TIERS[2] ? MILESTONE_DMG_PCT : 0;
}
function milestoneDmgLabel(m, moveType) {
  const stat = getMilestoneDmgStat(moveType || getEffectiveMoveType(m.moveType, m));
  return stat === "str" ? "STR 110 Physical" : "ARC 110 magic";
}

// A move's own "+X% damage" joins that move's Multi sum instead of multiplying
// the total after it (§12), each on exactly the condition it had before:
// - Blaze Proficiency (Elementalist lm2): +15 always; its "+30% vs burning"
//   is the other +15, priced with the burning figures;
// - Blaze +25 vs burning, Blazing Barrage Proficiency (Monk lm2) +20 vs
//   burning: only on the side line that prices a burning target
//   (opts.vsBurning); the main figure does not assume Burning;
// - Slash Barrage +50 vs bleeding (x1.5 since 2026-11-24): always, as it
//   always applied (the figure assumes a bleeding target, and the label says so).
// - Burst Combo +35 vs Vulnerable (2026-11-24): while Vulnerable is ticked.
// - Sinister Gaze +35 per debuff on you, up to 3 (2026-11-24).
function getMoveInnateTerms(m, opts) {
  const terms = [];
  const vsBurning = !!(opts && opts.vsBurning);
  const sc = superPicker.value;
  if (m.name === "Blaze") {
    if (masteryState["lm2"] && sc === "Elementalist (Or)") terms.push({ label: "Blaze Prof.", pct: vsBurning ? 30 : 15 });
    if (vsBurning) terms.push({ label: "Blaze vs burning", pct: 25 });
  }
  if (vsBurning && m.name === "Blazing Barrage" && masteryState["lm2"] && sc === "Monk (Or)") {
    terms.push({ label: "BB Prof. vs burning", pct: 20 });
  }
  if (m.name === "Slash Barrage") terms.push({ label: "Slash Barrage vs bleeding", pct: 50 });
  if (m.name === "Burst Combo" && statusEffectsActive.vulnerable) terms.push({ label: "Burst Combo vs Vulnerable", pct: 35 });
  if (m.name === "Sinister Gaze" && sinisterGazeDebuffs > 0) {
    terms.push({ label: `Sinister Gaze (${sinisterGazeDebuffs} debuff${sinisterGazeDebuffs === 1 ? "" : "s"} on you)`, pct: 35 * Math.min(3, sinisterGazeDebuffs) });
  }
  return terms;
}

// THE Multi sum of one hit (§12): { pct, terms: [{ label, pct }], mult }.
// `effType` is the effective type the hit deals (a two-part move passes each
// part's own); `energyAfter` the energy left once the move is paid for;
// `isCrit` adds the move's crit-only terms (Empowered Pierce: +50 on a
// Critical Hit). `mult` = 1 + pct / 100, clamped at 0: One For All-style
// negatives can pull it under 1, never below nothing.
function getDmgMulti(m, effType, energyAfter, isCrit = false, opts = null) {
  const terms = getActiveDmgTerms(effType, energyAfter, m);
  const add = (label, pct) => { if (pct) terms.push({ label, pct }); };
  if (m) {
    // Energy-scaling moves (Carnage, Lightning Crash): the per-energy % is a term.
    add(`energy ${energyCount}E`, getEnergyBonusPct(m));
    // Darkbeast's Dark Cores: +5% a core, +50% more at 6. That summon's kit only.
    if (m.slot === "Darkbeast" && darkCoreCount > 0) {
      add(`Dark Cores (${darkCoreCount})`, 5 * darkCoreCount + (darkCoreCount >= 6 ? 50 : 0));
    }
    // Spirit Awakening: "+50% damage buff to summons" - a summon's attack only.
    // Labelled apart from the DMG BONUS row's +15 (its stat half), which a
    // summon's attack can carry beside it.
    if (summonBuffsActive.spiritAwakening && isSummonAttack(m)) add("Spirit Awakening (summon buff)", 50);
    // Blasphemy's Notch: N-Consume puts it on your next attack, any NRG cost.
    add("Blasphemy Notch", notchPctFor(m));
    add(milestoneDmgLabel(m, effType), getMilestoneDmgPct(m, effType));
    getMoveInnateTerms(m, opts).forEach(t => add(t.label, t.pct));
    // Stealth Strike: "Increases damage dealt by 100% if invisible while
    // attacking" - x2 on this move, split out of the sum below.
    if (m.name === "Stealth Strike" && stealthStrikeInvisible) add("Stealth Strike", 100);
    if (isCrit && +m.critDmgBonus) add(`${m.name} on a crit`, +m.critDmgBonus);
  }
  add("Shard of Blight", getShardOfBlightPct(effType));
  add("Blizzard", getBlizzardPct(effType));
  const _ench = getEnchantPct();
  add(_ench.label, _ench.pct);
  // Multiplicative buffs (owner, 2026-10-31): Stealth Strike from Invisible,
  // Shadow Form and Shadow Master each multiply the hit - x2, x1.20, x1.30 -
  // rather than joining the sum. Written out here and in the Frosted AOE line
  // (the tests load this function on its own, so no shared constant).
  const X = { "Stealth Strike": 1, "Shadow Form": 1, "Shadow Master": 1 };
  const xterms = terms.filter(t => X[t.label]);
  const sumTerms = terms.filter(t => !X[t.label]);
  const pct = sumDmgTerms(sumTerms);
  const xmult = xterms.reduce((f, t) => f * dmgMultiFactor(t.pct), 1);
  return { pct, terms: sumTerms, xterms, mult: dmgMultiFactor(pct) * xmult };
}

// The Multi factor of a sum: 1 + pct / 100, clamped at 0. The only place it is
// written, so no path can total a sum its own way.
function dmgMultiFactor(pct) {
  return Math.max(0, 1 + pct / 100);
}

// A move's Multi sum as the damage paths read it: the move's effective type and
// the energy it leaves, plus the crit-only sum when the move has one. `total`
// is the factor on (Base + Flat); `critRatio` = crit sum / normal sum carries a
// crit-only term onto every crit figure (crit, overcrit tiers, the crit share
// of the expectation). `opts.vsBurning` prices a burning target.
//
// Extracted so Self Destruct gets the same sum as every other move. It used to
// apply none of them - it printed its base number and stopped - and re-listing
// the chain at a second call site is exactly how the Fractured rule drifted.
function getOutsideDmgMult(m, opts = null) {
  const effectiveMoveType = getEffectiveMoveType(m.moveType, m);
  const energyAfter = dcEnergyAfter(m);
  const multi = getDmgMulti(m, effectiveMoveType, energyAfter, false, opts);
  const crit  = +m.critDmgBonus ? getDmgMulti(m, effectiveMoveType, energyAfter, true, opts) : multi;
  return {
    effectiveMoveType, pct: multi.pct, terms: multi.terms, xterms: multi.xterms || [], total: multi.mult,
    critPct: crit.pct, critTotal: crit.mult,
    critRatio: multi.mult > 0 ? crit.mult / multi.mult : 1,
  };
}

// Self Destruct's own damage, before anything outside it applies. Fitted from
// in-game measurements against the summon's remaining HP; named here rather
// than inlined into two slider handlers so the curve has one home.
function selfDestructBase(hpPct) {
  return -110.59717 * (hpPct / 100) + 220.07394;
}

// Redraw one Self Destruct box. Reads the slider, runs the base through the
// same sum every other move gets, and shows the working. The summon's blast
// takes no Flat, so no True Flat either.
function renderSelfDestruct(slider) {
  const box = slider.closest(".sd-box");
  if (!box) return;
  const pct = Math.max(0, Math.min(100, +slider.value || 0));
  const pctEl = box.querySelector(".sd-hp-pct");
  if (pctEl) pctEl.textContent = pct + "%";

  // Self Destruct is Physical and costs 2. `slot` matters: a Darkbeast's blast
  // takes the Dark Core bonus like the rest of that summon's kit.
  const m = { name: "Self Destruct", moveType: "Physical", cost: 2,
              slot: box.dataset.slot || "" };

  const base = selfDestructBase(pct);
  const out  = getOutsideDmgMult(m);
  const afterBonus = base * out.total;

  const { mult: sMult, label: sLabel } = getStatusMultiplier(out.effectiveMoveType);
  const afterStatus = afterBonus * sMult;
  const { mult: bMult, label: bLabel } = getBossResMult(out.effectiveMoveType);
  const afterRes = afterStatus * bMult;
  const critMult = getCritDmgMultEffective();

  const typeTag = out.effectiveMoveType !== m.moveType
    ? `<span class="dc-bonus-tag">[Physical &rarr; ${out.effectiveMoveType}]</span> ` : "";
  let html = `${typeTag}<b>${base.toFixed(1)}</b>`;
  if (out.total !== 1) {
    html += ` &times; ${out.total.toFixed(2)} <span class="dc-bonus-tag">` +
            `${buildBonusTag(out)}</span> = <b>${afterBonus.toFixed(1)}</b>`;
  }
  if (sMult !== 1) {
    html += `<br>&times; ${sMult.toFixed(2)} <span class="dc-bonus-tag">[${sLabel}]</span>` +
            ` = <b>${afterStatus.toFixed(1)}</b>`;
  }
  if (bMult !== 1) {
    html += `<br>&times; ${bMult.toFixed(2)} <span class="dc-bonus-tag">[${bLabel}]</span>` +
            ` = <b>${afterRes.toFixed(1)}</b>`;
  }
  if (critMult !== null) {
    html += `<br><span class="dc-crit-line">All crits: <b>${afterRes.toFixed(1)}</b> &times; ` +
            `${critMult.toFixed(2)}x = <b>${(afterRes * critMult).toFixed(1)}</b></span>`;
    // Past 100 crit chance: the orange / red / purple tiers, as on every move,
    // with Heresy's Light Force crit chance added the same way.
    const cc = getCritChancePct();
    html += buildOvercritLines(afterRes, critMult, cc !== null ? cc + getCorruptionCritBonus() : null);
  }
  const dmgEl = box.querySelector(".sd-dmg");
  if (dmgEl) dmgEl.innerHTML = html;
}

// Refresh every Self Destruct box on the page.
function refreshSelfDestructBoxes() {
  document.querySelectorAll(".sd-box input[type=range]").forEach(renderSelfDestruct);
}

// The target's statuses: damage-TAKEN amplifiers on the enemy, which stay
// multiplicative under §12 (owner) - with each other and with the Multi sum.
// Vulnerable (x1.25 with Brawler's Crusher), Hexed, Fractured (Physical/Magic)
// and Tyranny's Condemned. (Sinister Gaze stopped sharing your debuffs in the
// 2026-11-24 patch, so its two reflections are gone.)
// `skipBasic` leaves out Vulnerable, Hexed and Fractured: the Frosted AOE only
// ever took the statuses that used to ride the buff product.
function getStatusMultiplier(moveType, opts) {
  const skipVulnerable = !!(opts && opts.skipVulnerable);
  const skipBasic = !!(opts && opts.skipBasic);
  let mult = 1;
  const labels = [];
  if (!skipBasic && !skipVulnerable && statusEffectsActive.vulnerable) {
    const v = getVulnerableMult(); mult *= v; labels.push(`Vuln ×${v.toFixed(2)}`);
  }
  if (!skipBasic && statusEffectsActive.hexed) { mult *= 2.00; labels.push("Hexed ×2"); }
  if (!skipBasic && statusEffectsActive.fractured && (moveType === "Physical" || moveType === "Magic")) {
    mult *= 1.35; labels.push("Frac ×1.35");
  }
  // Poisoned: the target takes 5% more damage (owner, 2026-10-19). A debuff
  // on the enemy, so x1.05, not a +5% term of the sum.
  if (!skipBasic && statusEffectsActive.poisoned) { mult *= 1.05; labels.push("Poisoned ×1.05"); }
  // Metrom's Grasp: the enemies' Defense -50%, so a direct hit deals x2
  // (owner, 2026-10-19). From your own lost scroll (its row on) or an ally's
  // (the MG team buff). It is on every opponent, so the Frosted AOE takes it too.
  if (teamBuffsActive.mg || dmgBonusPassives.some(p => p.key === MG_SCROLL_KEY && dmgBonusActive[p.key])) {
    mult *= 2; labels.push("MG Def −50% ×2");
  }
  // Tyranny: Condemned grants bonus true damage (2026-11-24): 10%, +10% per 75
  // Corrupt Power, max 50%. Extra on top of the hit, so it scales the hit.
  if (corruptionPicker?.value === "Tyranny" && corruptionBuffsActive.condemned) {
    const c = 1 + condemnedPct / 100; mult *= c; labels.push(`Condemned +${condemnedPct}% true ×${c.toFixed(2)}`);
  }
  // Wraith: Haunted makes the target "take 3% more damage" a stack (cap 5). A
  // status on the target, so it multiplies like Condemned.
  if (enchantPicker?.value === 'Wraith' && hauntedStacks > 0) {
    const h = 1 + 0.03 * Math.min(5, hauntedStacks); mult *= h; labels.push(`Haunted ×${h.toFixed(2)}`);
  }
  // Spiked Steel Ball: its proc is a separate hit for 35% of the attack's damage,
  // added onto the final value (owner, 2026-10-21) - x1.35 of the hit, outside
  // the Multi sum. Not a status, but it scales the whole hit the same way. The
  // attack only: the Frosted AOE (skipBasic) does not take it.
  if (!skipBasic && dmgBonusPassives.some(p => p.name === "Spiked Steel Ball" && dmgBonusActive[p.key])) {
    mult *= 1.35; labels.push("SSB proc ×1.35 (separate hit)");
  }
  // Winter rows on the target (Crystalline Spike's Crystals, True Poison) and
  // procs dealt as their own hit (Lucky Horns' true damage).
  dmgBonusPassives.forEach(p => {
    if (!p.row || !dmgBonusActive[p.key]) return;
    const target = counterField(p.row, "target"), proc = skipBasic ? 0 : counterField(p.row, "proc");
    if (target) { mult *= 1 + target / 100; labels.push(`${p.name} ×${(1 + target / 100).toFixed(2)}`); }
    if (proc)   { mult *= 1 + proc / 100;   labels.push(`${p.name} ×${(1 + proc / 100).toFixed(2)} (separate hit)`); }
  });
  return { mult, label: labels.join(", ") };
}

function getBossResMult(moveType) {
  if (!selectedBoss) return { mult: 1, label: "" };
  const boss = BOSS_DATA[selectedBoss];
  if (!boss) return { mult: 1, label: "" };
  let mult = boss.res[moveType] ?? 1;
  if (exposeActive && mult > 1) mult = 2 * mult - 1;
  const resPct = Math.round((1 - mult) * 100);
  const exposeTag = (exposeActive && (boss.res[moveType] ?? 1) > 1) ? " [Exposed]" : "";
  return { mult, label: `${resPct}% res${exposeTag}` };
}

function setPlayerHp(val) {
  playerHpPct = +val;
  const valEl = document.getElementById("dc-player-hp-val");
  if (valEl) valEl.textContent = val + "%";
  // Update the Bloody Berserker bonus display live
  const bersEl = document.querySelector(".dc-bonus-row[data-bloody-bers] .dc-bonus-pct");
  if (bersEl) bersEl.textContent = `+${100 - playerHpPct}%`;
  const eyeEl = document.getElementById("dc-deadeye-crit");
  if (eyeEl) eyeEl.textContent = `+${+deadeyeCritPct().toFixed(1)}%`;
  updatePecents(); recalcOpenDetails();
}


function renderDmgBonusSection() {
  // loadBuildState drives the pickers with synthetic 'change' events and each
  // handler re-renders this panel; it renders everything once itself at the end.
  if (window._albLoadingBuild) return;
  const container = document.getElementById("dmg-bonus-section");
  if (!container) return;

  const raceName = racePicker.value;
  const _readoutBefore = counterReadoutKey();
  dmgBonusPassives = collectDmgBonusPassives();
  // A row that came or went with a gear or class change moves crit and healing.
  if (counterReadoutKey() !== _readoutBefore) updatePecents();

  const hasCrystalStar = ["gear-1","gear-2","gear-3","gear-4"].some(id => document.getElementById(id)?.value === "Crystalized Star");

  // Energy counter — always shown.
  //
  // Clamped on RENDER as well as on click: taking Overflow off while the
  // counter is sitting at 8 would otherwise leave a value the build can no
  // longer reach, quietly feeding two phantom energy into every damage figure
  // below until the next click.
  const _dcEnergyMax = dcMaxEnergy();
  if (energyCount > _dcEnergyMax) energyCount = _dcEnergyMax;
  const _dcEnergyTitle = _dcEnergyMax > DC_BASE_ENERGY
    ? `Max ${_dcEnergyMax} — ${DC_BASE_ENERGY} base +${_dcEnergyMax - DC_BASE_ENERGY} from Overflow`
    : `Max ${_dcEnergyMax}`;
  let html = `<div class="dc-energy-section" title="${_dcEnergyTitle}">
    <span class="dc-energy-label">Energy</span>
    <div class="dc-energy-counter">
      <button class="dc-energy-btn" onclick="changeEnergy(-1)"${energyCount <= 0 ? ' disabled' : ''}>−</button>
      <span class="dc-energy-val" id="dc-energy-val">${energyCount}</span>
      <button class="dc-energy-btn" onclick="changeEnergy(1)"${energyCount >= _dcEnergyMax ? ' disabled' : ''}>+</button>
    </div>
  </div>
  <div class="dc-rage-slider-row" style="margin-bottom:6px">
    <span class="dc-rage-slider-label">Your HP: <span id="dc-player-hp-val">${playerHpPct}%</span></span>
    <input type="range" class="dc-rage-slider" min="1" max="100" value="${playerHpPct}" oninput="setPlayerHp(this.value)">
  </div>`;

  if (superPicker.value === "Darkwraith (Ch)") {
    html += `<div class="dc-energy-section">
      <span class="dc-energy-label">Dark Cores <span style="color:#aaa;font-size:11px">(max 6)</span></span>
      <div class="dc-energy-counter">
        <button class="dc-energy-btn" onclick="changeDarkCores(-1)">−</button>
        <span class="dc-energy-val">${darkCoreCount}</span>
        <button class="dc-energy-btn" onclick="changeDarkCores(1)">+</button>
      </div>
    </div>`;
  }

  if (hasCrystalStar) {
    html += `<div class="dc-energy-section">
      <span class="dc-energy-label">Crystal Star LCK stacks <span style="color:#aaa;font-size:11px">(+3 LCK each, no cap)</span></span>
      <div class="dc-energy-counter">
        <button class="dc-energy-btn" onclick="changeCrystalStarStacks(-1)">−</button>
        <span class="dc-energy-val">${crystalStarStacks}</span>
        <button class="dc-energy-btn" onclick="changeCrystalStarStacks(1)">+</button>
      </div>
    </div>`;
  } else if (crystalStarStacks > 0) {
    crystalStarStacks = 0;
  }

  const hasFrozenDiadem = ["gear-1","gear-2","gear-3","gear-4"].some(id => document.getElementById(id)?.value === "Frozen Diadem");
  if (hasFrozenDiadem) {
    html += `<div class="dc-energy-section">
      <span class="dc-energy-label">Target has Cold <span style="color:#aaa;font-size:11px">(+5% crit)</span></span>
      <div class="dc-bonus-check dc-toggle-btn${frozenDiademColdActive ? " dc-bonus-on" : ""}" onclick="toggleFrozenDiademCold()" style="cursor:pointer;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid #555;border-radius:3px;">${frozenDiademColdActive ? "✓" : ""}</div>
    </div>
    <div class="dc-energy-section">
      <span class="dc-energy-label">Applied Cold <span style="color:#aaa;font-size:11px">(+10% crit, 2 turns)</span></span>
      <div class="dc-bonus-check dc-toggle-btn${frozenDiademIceActive ? " dc-bonus-on" : ""}" onclick="toggleFrozenDiademIce()" style="cursor:pointer;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid #555;border-radius:3px;">${frozenDiademIceActive ? "✓" : ""}</div>
    </div>`;
  } else {
    if (frozenDiademColdActive) { frozenDiademColdActive = false; updatePecents(); }
    if (frozenDiademIceActive)  { frozenDiademIceActive  = false; updatePecents(); }
  }

  // Stealth Strike from Invisible: x2 on that move only, outside the sum (owner,
  // 2026-10-31). Shown while the build has the move; cleared when it does not.
  if (dmgCalcMoveList.some(m => m.name === "Stealth Strike")) {
    html += `<div class="dc-energy-section" data-stealth-strike title="Stealth Strike: &quot;Increases damage dealt by 100% if invisible while attacking.&quot; Doubles Stealth Strike's damage (×2), multiplied with the damage bonus sum rather than added to it. Invisibility's own +20% (and Shadow Master's +30%) comes from the Shadow Form row, with its +20% crit chance; those multiply too.">
      <span class="dc-energy-label">Stealth Strike from Invisible <span style="color:#aaa;font-size:11px">×2 (Stealth Strike)</span></span>
      <div class="dc-bonus-check dc-toggle-btn${stealthStrikeInvisible ? " dc-bonus-on" : ""}" onclick="toggleStealthStrikeInvisible()" style="cursor:pointer;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid #555;border-radius:3px;">${stealthStrikeInvisible ? "✓" : ""}</div>
    </div>`;
  } else if (stealthStrikeInvisible) {
    stealthStrikeInvisible = false;
  }

  const hasTearBloodCrystal = ["gear-1","gear-2","gear-3","gear-4"].some(id => document.getElementById(id)?.value === "Tear Blood Crystal");
  if (hasTearBloodCrystal) {
    html += `<div class="dc-energy-section">
      <span class="dc-energy-label">Applied Bleed <span style="color:#aaa;font-size:11px">(+5% crit, +5% def, 5 turns)</span></span>
      <div class="dc-bonus-check dc-toggle-btn${tearBloodCrystalActive ? " dc-bonus-on" : ""}" onclick="toggleTearBloodCrystal()" style="cursor:pointer;width:20px;height:20px;display:flex;align-items:center;justify-content:center;border:1px solid #555;border-radius:3px;">${tearBloodCrystalActive ? "✓" : ""}</div>
    </div>`;
  } else {
    if (tearBloodCrystalActive) { tearBloodCrystalActive = false; updatePecents(); }
  }

  if (dmgBonusPassives.length) {
  // Init toggle state for any new passives
  dmgBonusPassives.forEach(p => { if (!(p.key in dmgBonusActive)) dmgBonusActive[p.key] = false; });

  html += `<h3 class="dc-bonus-title">Dmg Bonus</h3>
    <div class="dc-bonus-note" style="font-size:11px;color:#8b8b8b;margin:0 0 6px 2px">Damage bonuses add into one sum (Withered Grove): +10% and +20% make +30%. Target statuses and crits still multiply.</div>
    <input type="text" id="dmg-bonus-search" class="dc-bonus-search" placeholder="Search..." value="${_dmgBonusFilter.replace(/"/g, "&quot;")}">
    <div class="dc-bonus-list">`;

  function kindBadge(k) {
    if (k === "buff")    return `<span class="dc-bonus-kind dc-bonus-kind-buff">Buff</span>`;
    if (k === "mastery") return `<span class="dc-bonus-kind dc-bonus-kind-mastery">Mastery</span>`;
    if (k === "shard")   return `<span class="dc-bonus-kind dc-bonus-kind-passive">Shard</span>`;
    return `<span class="dc-bonus-kind dc-bonus-kind-passive">Passive</span>`;
  }

  const _nonShardPassives = dmgBonusPassives.filter(p => !p.kinds?.includes('shard'));
  const _shardPassives    = dmgBonusPassives.filter(p =>  p.kinds?.includes('shard'));

  function renderBonusEntry(p, fullIdx) {
    if (_dmgBonusFilter && !p.name.toLowerCase().includes(_dmgBonusFilter)) return;
    // Metrom's Grasp (lost scroll) is "+40% damage for DoT effects": listed, but
    // never added to a direct hit.
    const isMetrom = p.key === MG_SCROLL_KEY;
    // MG passive locked when team buff MG is active
    if (isMetrom && teamBuffsActive.mg) {
      const badges = (p.kinds || [p.kind]).map(kindBadge).join("");
      html += `<div class="dc-bonus-row" style="opacity:0.4;cursor:not-allowed" data-mg-locked title="Locked — team buff MG is active">
        <div class="dc-bonus-check"></div>
        <span class="dc-bonus-name">${p.name} <span style="font-size:11px">(team buff active)</span></span>
        <span class="dc-bonus-badges">${badges}</span>
        <span class="dc-bonus-pct">+40% <span style="color:#888;font-size:11px">DoT only</span></span>
      </div>`;
      return;
    }
    const on = dmgBonusActive[p.key];
    const badges = (p.kinds || [p.kind]).map(kindBadge).join("");
    const isBloodyBers   = p.name === "Bloody Berserker";
    const isAbsRad       = p.name === "Absolute Radiance";
    const isBulkUp           = p.name === "Bulk Up";
    const isHourglass        = p.name === "Sands Of Time";
    const isOppression       = p.name === "Oppression";
    const isBoreas           = p.name === "Frost Stacks";
    const isVydeerCritBuildup = p.name === "Crit Buildup";
    const isSoulReversal      = p.name === "Soul Reversal";
    const isSenseStacks       = p.name === "Sense Stacks";
    const isImmolation        = p.name === "Immolation";
    const isSpatialAttune     = p.name === "Spatial Attunement";
    const isApostateStacks    = p.name === "Resonance";
    const isCrusher         = p.name === "Crusher";
    const isFlamingOverdrive  = p.name === "Flaming Overdrive";
    const isRamiIdol          = p.name === "Ramizcan Idol";
    const isVaingLocket       = p.name === "Vainglorious Locket";
    const isStellianCore      = p.name === "Stellian Core";
    const isCoagNail          = p.name === "Coagulated Finger Nail";
    const isSsb               = p.name === "Spiked Steel Ball";
    const isUnendingFlow      = p.name === "Unending Flow";
    const isRendingBarrage    = p.name === "Rending Barrage";
    const isDemonicPresence   = p.name === "Demonic Presence";
    const isVerdantArcher     = p.name === "Verdant Archer";
    const isPoisedSlayer      = p.name === "Poised Slayer";
    const isRunicShield       = p.name === "Runic Shield";
    const isBloodlust         = p.name === "Bloodlust";
    const isEnhancedBloodlust = p.name === "Enhanced Bloodlust";
    const isEnergyManipulator = p.name === "Energy Manipulator";
    const isLooter            = p.name === "Looter";
    const isKarmaStacks       = p.name === "Karma Stacks";
    const isGoldRush          = p.name === "Gold Rush";
    const isCandy             = p.name === "Candy";
    const isCurseConsume      = p.name === "Curse Consumption";
    // Shadow Form (and Shadow Master, merged into its row) multiply the hit.
    const isShadowFormRow     = p.name === "Shadow Form";
    const _sfFactor = isShadowFormRow
      ? (p.parts || [{ pct: p.bonus }]).reduce((f, pt) => f * (1 + pt.pct / 100), 1) : 1;
    const isWitchBroom        = p.name === "Witch Broom";
    const isHauntedCloth      = p.name === "Haunted Cloth";
    // What the row adds to a hit's Multi sum, read from the same dmgRowPct the
    // damage paths use, so the panel and the workings cannot disagree. Every
    // one of these is a percentage added to the sum (§12), so it prints as
    // "+X%", not "×1.X". A shard whose condition is off still shows its value.
    const _rowPct = (p.bonusType === 'conditional-hp-above' || p.bonusType === 'conditional-hp-below')
      ? p.bonus : (dmgRowPct(p) || 0);
    const _pctStr = v => `${fmtSignedPct(v)}%`;
    const _note   = s => ` <span style="color:#888;font-size:11px">${s}</span>`;
    const displayBonusStr = p.row              ? counterRowLabel(p.row)
                         : isLooter           ? `+${(looterStacks * 15.75).toFixed(2)}% LCK · +${looterStacks * 20}% SPD`
                         : isCoagNail         ? `+${(coagNailStacks * 1.5).toFixed(1)} stats`
                         : isKarmaStacks      ? `${karmaStacks} stacks`
                         : isApostateStacks   ? `${apostateStacks} stacks`
                         : isSpatialAttune    ? `${_pctStr(_rowPct)}${_note('[' + fulgoraCore + ']')}`
                         : isVydeerCritBuildup ? `+${(vydeerCritStacks * 1.5).toFixed(1)}% Crit`
                         : isShadowFormRow    ? `×${_sfFactor.toFixed(2)}${_note('multiplies')}`
                         : isWitchBroom       ? `+33% Crit`
                         : isHauntedCloth     ? `+${+Math.min(25, hauntedClothBlind / 2).toFixed(1)}% Crit`
                         : isMetrom           ? `×2 hits · +40%${_note('DoT')}`
                         : isBloodlust        ? `${_pctStr(_rowPct)}${bloodlustRage ? ' <span style="color:#e08060;font-size:11px">[Rage]</span>' : ''}`
                         : isEnhancedBloodlust ? `${_pctStr(_rowPct)} · +${15 * enhancedBloodlustStacks}% SPD`
                         : isRunicShield      ? `${_pctStr(_rowPct)}${_note('[Holy]')}`
                         : isCrusher          ? `${_pctStr(_rowPct)}${7 * crusherStacks > CRUSHER_CAP_PCT ? _note('(cap)') : ''}`
                         : isSsb              ? `×1.35${_note('separate hit')}`
                         : _pctStr(_rowPct);
    const profTag = p.isProficiency ? ` <span style="color:#888;font-size:11px">(Prof.)</span>` : '';
    html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-bidx="${fullIdx}"${isBloodyBers ? ' data-bloody-bers' : ''}>
      <div class="dc-bonus-check">${on ? "✓" : ""}</div>
      <span class="dc-bonus-name">${p.name}${profTag}</span>
      <span class="dc-bonus-badges">${badges}</span>
      <span class="dc-bonus-pct">${displayBonusStr}</span>
    </div>`;
    if (isMetrom) {
      html += `<div class="dc-rage-slider-row" style="font-size:11px;color:#aaa;padding:2px 0 4px 24px;">The enemy's Defense -50% doubles direct hits (×2, with the target's statuses). The +40% is for damage over time only.</div>`;
    }
    if (isStellianCore) {
      const _scHpOk = playerHpPct >= 95;
      html += `<div class="dc-rage-slider-row" style="font-size:11px;color:#aaa;padding:2px 0 4px 24px;">Also grants <span style="color:${_scHpOk ? '#e0c97a' : '#666'}">+15% Crit chance</span> ${_scHpOk ? '(active — HP ≥ 95%)' : `(inactive — HP ${playerHpPct}% < 95%)`}</div>`;
    }
    if (p.name === "Deadeye") {
      html += `<div class="dc-rage-slider-row" style="font-size:11px;color:#aaa;padding:2px 0 4px 24px;"><span>Also grants <span id="dc-deadeye-crit" style="color:#e0c97a">+${+deadeyeCritPct().toFixed(1)}%</span> Crit chance at your HP (always counted; full at 100% HP, nothing at 50%). Move the HP slider above to change it.</span></div>`;
    }
    if (isCoagNail) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Turns / Stacks <span style="color:#aaa;font-size:11px">(max 10 = +15 stats)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeCoagNailStacks(-1)">−</button>
          <span class="dc-energy-val">${coagNailStacks}</span>
          <button class="dc-energy-btn" onclick="changeCoagNailStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isSsb) {
      const _p = ssbProcChance / 100;
      // Per-hit proc stats for a sample 2- and 3-hit move (P(≥1 proc) = 1-(1-p)^n)
      const _atLeast = n => (1 - Math.pow(1 - _p, n)) * 100;
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Proc chance <span style="color:#aaa;font-size:11px">(dev claims ~30–40%)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeSsbProcChance(-5)">−</button>
          <span class="dc-energy-val">${ssbProcChance}%</span>
          <button class="dc-energy-btn" onclick="changeSsbProcChance(5)">+</button>
        </div>
      </div>
      <div class="dc-rage-slider-row" style="font-size:11px;color:#aaa;padding:2px 0 4px 24px;line-height:1.5">
        On: the hit procs, and a separate hit deals <span style="color:#e0c97a">35% of the attack's damage</span> on top (×1.35 of the hit, after every other multiplier, crits included). The chance above is for reference only.<br>
        Each hit rolls on its own.<br>
        Chance of ≥1 proc: 2-hit <span style="color:#e0c97a">${_atLeast(2).toFixed(0)}%</span> · 3-hit <span style="color:#e0c97a">${_atLeast(3).toFixed(0)}%</span> · expected procs on N hits = N × ${(_p).toFixed(2)}.
      </div>`;
    }
    if (isBloodyBers) {
      html += `<div class="dc-rage-slider-row"><span class="dc-rage-slider-hint" style="color:#aaa">Current HP: ${playerHpPct}% (from HP slider above)</span></div>`;
    }
    if (isAbsRad) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Turn</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeAbsRadTurn(-1)">−</button>
          <span class="dc-energy-val">${absRadTurn}</span>
          <button class="dc-energy-btn" onclick="changeAbsRadTurn(1)">+</button>
        </div>
      </div>`;
    }
    if (isBulkUp) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeBulkUpStacks(-1)">−</button>
          <span class="dc-energy-val">${bulkUpStacks}</span>
          <button class="dc-energy-btn" onclick="changeBulkUpStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isVerdantArcher) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks <span style="color:#aaa;font-size:11px">(no cap)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeVerdantArcherStacks(-1)">−</button>
          <span class="dc-energy-val">${verdantArcherStacks}</span>
          <button class="dc-energy-btn" onclick="changeVerdantArcherStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isPoisedSlayer) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Block/dodge stacks <span style="color:#aaa;font-size:11px">(+5% damage and +5% crit each)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changePoisedSlayerStacks(-1)">−</button>
          <span class="dc-energy-val">${poisedSlayerStacks}</span>
          <button class="dc-energy-btn" onclick="changePoisedSlayerStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isLooter) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Kill Stacks</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeLooterStacks(-1)">−</button>
          <span class="dc-energy-val">${looterStacks}</span>
          <button class="dc-energy-btn" onclick="changeLooterStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isEnergyManipulator) {
      html += `<div class="dc-rage-slider-row"><span class="dc-rage-slider-hint" style="color:#aaa">Energy: ${energyCount} (from energy counter above) → ${(3.75 * Math.min(6, energyCount)).toFixed(2)}%</span></div>`;
    }
    if (isBloodlust) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks <span style="color:#aaa;font-size:11px">(+${bloodlustRage ? 10 : 5}% each, max 20 · heals you below 50% HP)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeBloodlustStacks(-1)">−</button>
          <span class="dc-energy-val">${bloodlustStacks}</span>
          <button class="dc-energy-btn" onclick="changeBloodlustStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isBloodlust) {
      html += `<div class="dc-bonus-row${bloodlustRage ? " dc-bonus-on" : ""}" data-bloodlust-rage style="margin:2px 0 6px 0" title="Rage Empower toggles Rage. In Rage you keep your Bloodlust between turns and each stack is worth +10% damage instead of +5%. Rage also raises your aggro and lowers your Defense, which this calculator does not model.">
        <div class="dc-bonus-check">${bloodlustRage ? "✓" : ""}</div>
        <span class="dc-bonus-name">In Rage (Rage Empower)</span>
        <span class="dc-bonus-pct">${bloodlustRage ? "+10%" : "+5%"} per stack</span>
      </div>`;
    }
    if (isEnhancedBloodlust) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Kills (max 10)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeEnhancedBloodlustStacks(-1)">−</button>
          <span class="dc-energy-val">${enhancedBloodlustStacks}</span>
          <button class="dc-energy-btn" onclick="changeEnhancedBloodlustStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isKarmaStacks) {
      const _kHits = 1 + Math.floor(karmaStacks / 10);
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Karma stacks on target <span style="color:#aaa;font-size:11px">(Pronouncement: ${karmaStacks >= 1 ? 'base 25' : 'base 5'}, ${_kHits} hit${_kHits !== 1 ? 's' : ''})</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeKarmaStacks(-1)">−</button>
          <span class="dc-energy-val">${karmaStacks}</span>
          <button class="dc-energy-btn" onclick="changeKarmaStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isRunicShield) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Block Stacks <span style="color:#aaa;font-size:11px">(Holy only)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeRunicShieldStacks(-1)">−</button>
          <span class="dc-energy-val">${runicShieldStacks}</span>
          <button class="dc-energy-btn" onclick="changeRunicShieldStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isBoreas) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Frost Stacks (max 5)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeBoreasStacks(-1)">−</button>
          <span class="dc-energy-val">${boreasStacks}</span>
          <button class="dc-energy-btn" onclick="changeBoreasStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isVydeerCritBuildup) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Turns elapsed (max 10 = +15% Crit)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeVydeerCritStacks(-1)">−</button>
          <span class="dc-energy-val">${vydeerCritStacks}</span>
          <button class="dc-energy-btn" onclick="changeVydeerCritStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isSenseStacks) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Sense held (+7.5% each)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeVydeerSenseHeld(-1)">−</button>
          <span class="dc-energy-val">${vydeerSenseHeld}</span>
          <button class="dc-energy-btn" onclick="changeVydeerSenseHeld(1)">+</button>
        </div>
      </div>`;
    }
    if (isSpatialAttune) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Star Core element</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeFulgoraCore(-1)">‹</button>
          <span class="dc-energy-val">${fulgoraCore}</span>
          <button class="dc-energy-btn" onclick="changeFulgoraCore(1)">›</button>
        </div>
      </div>`;
    }
    if (isApostateStacks) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Resonance / Bloodied on you <span style="color:#aaa;font-size:11px">(Expurgation: base ${5 + 2 * apostateStacks})</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeApostateStacks(-1)">−</button>
          <span class="dc-energy-val">${apostateStacks}</span>
          <button class="dc-energy-btn" onclick="changeApostateStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isImmolation) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Heat (+5% each, max 5)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeImmolationHeat(-1)">−</button>
          <span class="dc-energy-val">${immolationHeat}</span>
          <button class="dc-energy-btn" onclick="changeImmolationHeat(1)">+</button>
        </div>
      </div>`;
    }
    if (isSoulReversal) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Sense consumed (+10% each)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeVydeerSense(-1)">−</button>
          <span class="dc-energy-val">${vydeerSenseConsumed}</span>
          <button class="dc-energy-btn" onclick="changeVydeerSense(1)">+</button>
        </div>
      </div>`;
    }
    if (isFlamingOverdrive) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Burn Stacks on Enemy (max 15)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeFlamingOverdriveStacks(-1)">−</button>
          <span class="dc-energy-val">${flamingOverdriveStacks}</span>
          <button class="dc-energy-btn" onclick="changeFlamingOverdriveStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isHourglass) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeHourglassStacks(-1)">−</button>
          <span class="dc-energy-val">${hourglassStacks}</span>
          <button class="dc-energy-btn" onclick="changeHourglassStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isCrusher) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Statuses applied <span style="color:#aaa;font-size:11px">(+7% each, cap +75%)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeCrusherStacks(-1)">−</button>
          <span class="dc-energy-val">${crusherStacks}</span>
          <button class="dc-energy-btn" onclick="changeCrusherStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isRamiIdol) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Blocks/Parries (max 2)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeRamiIdolStacks(-1)">−</button>
          <span class="dc-energy-val">${ramiIdolStacks}</span>
          <button class="dc-energy-btn" onclick="changeRamiIdolStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isVaingLocket) {
      const _vaingBonus = Math.max(0, 10 - 5 * (vaingLocketTurn - 1));
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Turn <span style="color:#aaa;font-size:11px">(+${_vaingBonus}% dmg)</span></span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeVaingLocketTurn(-1)">−</button>
          <span class="dc-energy-val">${vaingLocketTurn}</span>
          <button class="dc-energy-btn" onclick="changeVaingLocketTurn(1)">+</button>
        </div>
      </div>`;
    }
    if (isUnendingFlow) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Consecutive Hits (max 10)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeUnendingFlowStacks(-1)">−</button>
          <span class="dc-energy-val">${unendingFlowStacks}</span>
          <button class="dc-energy-btn" onclick="changeUnendingFlowStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isRendingBarrage) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Combined Bleed Stacks (max 10)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeRendingBarrageStacks(-1)">−</button>
          <span class="dc-energy-val">${rendingBarrageStacks}</span>
          <button class="dc-energy-btn" onclick="changeRendingBarrageStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isDemonicPresence) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks (max 5)</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeDemonicPresenceStacks(-1)">−</button>
          <span class="dc-energy-val">${demonicPresenceStacks}</span>
          <button class="dc-energy-btn" onclick="changeDemonicPresenceStacks(1)">+</button>
        </div>
      </div>`;
    }
    if (isGoldRush) {
      const _grBonus = Math.min(20, (goldRushGold / 500) * 0.2);
      const _grCapped = goldRushGold >= 50000;
      html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
        <span class="dc-rage-slider-label">Gold: <b>${goldRushGold.toLocaleString()}</b> → <span style="color:${_grCapped ? '#e0c97a' : '#ccc'}">${_grBonus.toFixed(2)}% dmg${_grCapped ? ' (cap)' : ''}</span></span>
        <input type="range" class="dc-rage-slider" min="0" max="50000" step="500" value="${goldRushGold}" oninput="setGoldRushGold(this.value)">
      </div>`;
    }
    if (isHauntedCloth) {
      const _hcCrit = Math.min(25, hauntedClothBlind / 2);
      const _hcCapped = _hcCrit >= 25;
      html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
        <span class="dc-rage-slider-label">Blinded on enemies: <b>${hauntedClothBlind}</b> → <span style="color:${_hcCapped ? '#e0c97a' : '#ccc'}">+${+_hcCrit.toFixed(1)}% crit${_hcCapped ? ' (cap)' : ''}</span></span>
        <input type="range" class="dc-rage-slider" min="0" max="50" step="1" value="${hauntedClothBlind}" oninput="setHauntedClothBlind(this.value)">
      </div>`;
    }
    if (isCandy) {
      const _cdBonus = Math.min(25, 2 * candyRegenPct);
      const _cdCapped = _cdBonus >= 25;
      html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
        <span class="dc-rage-slider-label">HP regen: <b>${candyRegenPct}%</b> → <span style="color:${_cdCapped ? '#e0c97a' : '#ccc'}">${_cdBonus}% dmg${_cdCapped ? ' (cap)' : ''}</span></span>
        <input type="range" class="dc-rage-slider" min="0" max="12.5" step="0.5" value="${candyRegenPct}" oninput="setCandyRegenPct(this.value)">
      </div>`;
    }
    if (isCurseConsume) {
      html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
        <span class="dc-rage-slider-label">Statuses consumed: <b>${curseConsumeCount}</b> → <span style="color:#ccc">+${5 * curseConsumeCount}% dmg</span></span>
        <input type="range" class="dc-rage-slider" min="1" max="10" step="1" value="${curseConsumeCount}" oninput="setCurseConsumeCount(this.value)">
      </div>`;
    }
    if (isOppression) {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Effects</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeOppressionCount(-1)">−</button>
          <span class="dc-energy-val">${oppressionCount}</span>
          <button class="dc-energy-btn" onclick="changeOppressionCount(1)">+</button>
        </div>
      </div>`;
    }
    if (p.bonusType === 'per-debuff-target') {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Debuffs on target</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeShatteringDebuffs(-1)">−</button>
          <span class="dc-energy-val">${shatteringDebuffCount}</span>
          <button class="dc-energy-btn" onclick="changeShatteringDebuffs(1)">+</button>
        </div>
      </div>`;
    }
    if (p.bonusType === 'per-debuff-self') {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Debuffs on self</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeReversingDebuffs(-1)">−</button>
          <span class="dc-energy-val">${reversingDebuffCount}</span>
          <button class="dc-energy-btn" onclick="changeReversingDebuffs(1)">+</button>
        </div>
      </div>`;
    }
    if (p.row && p.row.max) {
      const _btn = dir => `<button class="dc-energy-btn" data-counter-row="${fullIdx}" onclick="changeCounterRow(this, ${dir})">${dir < 0 ? "−" : "+"}</button>`;
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">${p.row.count} <span style="color:#aaa;font-size:11px">(max ${p.row.max})</span></span>
        <div class="dc-energy-counter">
          ${_btn(-1)}
          <span class="dc-energy-val">${counterValue(p.row)}</span>
          ${_btn(1)}
        </div>
      </div>`;
    }
    if (p.bonusType === 'conditional-hp-above') {
      const active = shardToggleActive.striking;
      html += `<div class="dc-bonus-row${active ? " dc-bonus-on" : ""}" data-shard-toggle="striking" style="margin:2px 0 6px 0" title="Toggle: enemy above 80% HP">
        <div class="dc-bonus-check">${active ? "✓" : ""}</div>
        <span class="dc-bonus-name">Enemy &gt; 80% HP</span>
        <span class="dc-bonus-pct">${active ? "ON" : "OFF"}</span>
      </div>`;
    }
    if (p.bonusType === 'conditional-hp-below') {
      const active = shardToggleActive.executing;
      html += `<div class="dc-bonus-row${active ? " dc-bonus-on" : ""}" data-shard-toggle="executing" style="margin:2px 0 6px 0" title="Toggle: enemy below 25% HP">
        <div class="dc-bonus-check">${active ? "✓" : ""}</div>
        <span class="dc-bonus-name">Enemy &lt; 25% HP</span>
        <span class="dc-bonus-pct">${active ? "ON" : "OFF"}</span>
      </div>`;
    }
  }

  _nonShardPassives.forEach((p, i) => renderBonusEntry(p, dmgBonusPassives.indexOf(p)));
  html += `</div>`;

  if (_shardPassives.length) {
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Shards</h3><div class="dc-bonus-list">`;
    _shardPassives.forEach(p => renderBonusEntry(p, dmgBonusPassives.indexOf(p)));
    html += `</div>`;
  }
  } // end if (dmgBonusPassives.length)

  // --- Status Effects (always shown) ---
  const hasYarthul = hasGearEquipped("Yar'thul's Wrath") || hasGearEquipped("Phoenix's Fury");
  if (!hasYarthul && statusEffectsActive.overheat) { statusEffectsActive.overheat = false; }
  // The target's statuses multiply the hit (§12 keeps them multiplicative);
  // Overheat is a status on YOU, so its damage is a "+X%" term of the sum.
  const _vulnMult = getVulnerableMult();
  const statusDefs = [
    { key: "vulnerable", label: "Vulnerable",  tag: `×${_vulnMult.toFixed(2)}${_vulnMult !== 1.20 ? " (Crusher)" : ""}`, desc: _vulnMult !== 1.20 ? "Afflicted unit takes 20% more damage - 25% from you, with Crusher." : "Afflicted unit takes 20% more damage." },
    { key: "hexed",      label: "Hexed",        tag: "×2.00",            desc: "Incoming attack(s) deal double damage, removing one stack per hit." },
    { key: "sundered",   label: "Sundered",     tag: "ignores resist",   desc: "Afflicted unit's incoming attacks ignore resistances." },
    { key: "fractured",  label: "Fractured",    tag: "×1.35 Phys/Magic", desc: "Afflicted unit takes 35%+ Physical/Magic damage." },
    { key: "poisoned",   label: "Poisoned",     tag: "×1.05",            desc: "Afflicted unit takes 5% more damage (a debuff on the target, so it multiplies). Poison loses 5% of its stacks a turn (was 20%)." },
    ...(hasYarthul ? [{ key: "overheat", label: "Overheat", tag: `+${8 * overheatStacks}% dmg, +${overheatStacks * 7.5}% spd`, desc: "Increases damage by 8% and speed by 7.5% per stack. Capped at 10 stacks. A status on you: its damage is added to the damage bonus sum, 8% a stack." }] : []),
  ];
  html += `<h3 class="dc-bonus-title" style="margin-top:12px">Status Effects</h3><div class="dc-bonus-list">`;
  statusDefs.forEach(s => {
    const on = statusEffectsActive[s.key];
    html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-skey="${s.key}" title="${s.desc}">
      <div class="dc-bonus-check">${on ? "✓" : ""}</div>
      <span class="dc-bonus-name">${s.label}</span>
      <span class="dc-bonus-pct">${s.tag}</span>
    </div>`;
    if (s.key === "overheat") {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">Stacks</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeOverheatStacks(-1)">−</button>
          <span class="dc-energy-val">${overheatStacks}</span>
          <button class="dc-energy-btn" onclick="changeOverheatStacks(1)">+</button>
        </div>
      </div>`;
    }
  });
  html += `</div>`;


  // --- Enchant (shown only when a damage-boosting enchant is equipped) ---
  const _enchantName = enchantPicker.value;
  const _enchantDefs = {
    'Cursed':  [{ key: 'cursed',           label: 'Enemy is Cursed',  desc: '+30% damage against Cursed enemies. Does not stack with Sundered - only the higher buff applies.' },
                { key: 'cursedSundered',   label: 'Enemy is Sundered', desc: '+20% damage against Sundered enemies. Does not stack with Cursed - only the higher buff applies.' }],
    'Inferno': [{ key: 'inferno',          label: 'Enemy is Burning', desc: '+20% damage when Burn is applied (includes the attack that inflicts Burning).' }],
    'Ignition': [{ key: 'ignition',        label: 'Enemy has Burning or Ghostflame', desc: '+20% damage against enemies with Burning or Ghostflame.' }],
    'Midas':   [{ key: 'midasProc',        label: 'Midas Proc',       desc: '16.6% chance — +15% extra damage. Each proc also adds a +5% LCK stack for 2T (up to 4, set below).' }],
    'Reaper':  [{ key: 'reaperProc',       label: 'Reaper Proc',      desc: 'On proc: up to +25% damage based on enemy current HP.' }],
    'Frosted': [{ key: 'frostedColdEnemy', label: 'Enemy has Cold',   desc: 'On crit vs Cold enemy: AOE explosion with 10 base dmg (pseudo-scales with damage modifiers).' }],
  };
  const _enchTogs = _enchantDefs[_enchantName];
  if (_enchTogs) {
    // Reset inactive enchant conditions when enchant changes
    ['cursed','cursedSundered','inferno','midasProc','reaperProc','frostedColdEnemy','ignition'].forEach(k => {
      if (!_enchantDefs[_enchantName].find(t => t.key === k)) enchantCondActive[k] = false;
    });
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Enchant</h3><div class="dc-bonus-list">`;
    _enchTogs.forEach(tog => {
      const on = enchantCondActive[tog.key];
      // What the enchant adds to the damage bonus sum (getEnchantPct).
      const pctVal = tog.key === 'reaperProc' ? `+${fmtDmgPct(25 * enchantReaperEnemyHp / 100)}%`
        : tog.key === 'cursed' ? '+30%' : tog.key === 'cursedSundered' ? '+20%' : (tog.key === 'inferno' || tog.key === 'ignition') ? '+20%'
        : tog.key === 'midasProc' ? '+15%' : 'AOE';
      html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-ench-key="${tog.key}" title="${tog.desc}">
        <div class="dc-bonus-check">${on ? "✓" : ""}</div>
        <span class="dc-bonus-name">${tog.label}</span>
        <span class="dc-bonus-pct">${pctVal}</span>
      </div>`;
      if (tog.key === 'reaperProc') {
        html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
          <span class="dc-energy-label">Enemy HP%: <span>${enchantReaperEnemyHp}</span></span>
          <input type="range" class="dc-rage-slider" min="0" max="100" value="${enchantReaperEnemyHp}" oninput="setEnchantReaperHp(this.value)">
          <span class="dc-rage-slider-hint">0% → 25% bonus</span>
        </div>`;
      }
    });
    // Midas LCK stacks: separate from the proc toggle, so stacks can be set
    // without assuming this hit procs. Luck row and crit chance follow them.
    if (_enchantName === 'Midas') {
      html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
        <span class="dc-energy-label">LCK Stacks: <span>${midasLckStacks}</span></span>
        <input type="range" class="dc-rage-slider" min="0" max="4" value="${midasLckStacks}" oninput="setMidasLckStacks(this.value)">
        <span class="dc-rage-slider-hint">+${midasLckStacks * 5}% LCK (×${midasLckMult().toFixed(2)})</span>
      </div>`;
    }
    html += `</div>`;
  }

  // --- Ghoststeel steal stacks / Wraith's Haunted on the target ---
  if (_enchantName === 'Ghoststeel' || _enchantName === 'Wraith') {
    const _gs = _enchantName === 'Ghoststeel';
    const _n = _gs ? ghoststeelStacks : hauntedStacks;
    const _title = _gs
      ? 'Each successful steal: +5% damage (up to 5 stacks). Its +12% resistance bypass a stack is not counted.'
      : 'Haunted: the target takes 3% more damage a stack (up to 5) and deals 1% less. 1 stack a hit, 2 if the attack is above 15 base damage.';
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Enchant</h3><div class="dc-bonus-list">
      <div class="dc-energy-section" style="margin:4px 0 6px 0" title="${_title}">
        <span class="dc-energy-label">${_gs ? 'Steal stacks' : 'Haunted stacks on target'}: <span>${_n}</span></span>
        <input type="range" class="dc-rage-slider" min="0" max="5" value="${_n}" oninput="${_gs ? 'setGhoststeelStacks' : 'setHauntedStacks'}(this.value)">
        <span class="dc-rage-slider-hint">${_gs ? `+${5 * _n}% damage` : `target takes ×${(1 + 0.03 * _n).toFixed(2)} damage`}</span>
      </div>
    </div>`;
  }

  // --- Ivory Enchant NRG Stacks ---
  if (_enchantName === 'Ivory') {
    // Through the shared multiplier too, so the number on this row cannot drift
    // from the one the stats panel and getTotalStat are using.
    const _ivoryMult = ivoryStatMult().toFixed(2);
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Enchant</h3><div class="dc-bonus-list">`;
    html += `<div class="dc-bonus-row${ivoryNrgStacks > 0 ? ' dc-bonus-on' : ''}" title="Each NRG gained gives +3% to all stats for 3 turns. No hard cap — realistically reaches 12–16 stacks.">
      <div class="dc-bonus-check">${ivoryNrgStacks > 0 ? '✓' : ''}</div>
      <span class="dc-bonus-name">NRG Stacks (${ivoryNrgStacks})</span>
      <span class="dc-bonus-pct">×${_ivoryMult} all stats</span>
    </div>
    <div class="dc-energy-section" style="margin:4px 0 6px 0">
      <span class="dc-energy-label">Stacks: <span>${ivoryNrgStacks}</span></span>
      <input type="range" class="dc-rage-slider" min="0" max="16" value="${ivoryNrgStacks}" oninput="setIvoryStacks(this.value)">
      <span class="dc-rage-slider-hint">+${ivoryNrgStacks * IVORY_STAT_PCT}% to all stats</span>
    </div>`;
    html += `</div>`;
  }

  // --- Lifesong Enchant stacks (the healing stats and every heal working follow them) ---
  if (_enchantName === 'Lifesong') {
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Enchant</h3><div class="dc-bonus-list">`;
    html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
      <span class="dc-energy-label">Lifesong stacks <span style="color:#aaa;font-size:11px">(+20% incoming and outgoing healing each, max 3)</span></span>
      <div class="dc-energy-counter">
        <button class="dc-energy-btn" onclick="changeLifesongStacks(-1)">−</button>
        <span class="dc-energy-val">${lifesongStacks}</span>
        <button class="dc-energy-btn" onclick="changeLifesongStacks(1)">+</button>
      </div>
    </div>`;
    html += `</div>`;
  }

  // --- Vastic Procs (shown when Vastic Glaive equipped & anything but END is highest) ---
  const _hasVasticGlaive = document.getElementById("weapon-main")?.value === "Vastic Glaive";
  if (!_hasVasticGlaive && vasticLckProcActive) { vasticLckProcActive = false; }
  if (!_hasVasticGlaive && vasticSpdProcActive) { vasticSpdProcActive = false; updatePecents(); }
  if (_hasVasticGlaive) {
    const _vStr = getTotalStat("str");
    // Which buff activates is determined by: invested points + race base + level bonus only
    const _vasticLvl = Math.min(Max_Lvl, Math.max(Min_Lvl, +lvlInput.value || Min_Lvl));
    const _vasticLvlBonus = levelStatBonus(_vasticLvl);
    const _getVasticBase = stat => {
      const inv = +(document.querySelector(`.stat-row[data-stat="${stat}"] .stat-val`)?.value || 0);
      return inv + (raceBase[stat] ?? 0) + _vasticLvlBonus;
    };
    const _iStr = _getVasticBase("str");
    const _iArc = _getVasticBase("arc");
    const _iEnd = _getVasticBase("end");
    const _iSpd = _getVasticBase("spd");
    const _iLck = _getVasticBase("lck");
    const _vMax = Math.max(_iStr, _iArc, _iEnd, _iSpd, _iLck);
    const _strMajor = _iStr === _vMax;
    const _arcMajor = _iArc === _vMax;

    const _lckMajor = _iLck === _vMax;
    // Reset LCK proc toggle if LCK is no longer the highest stat
    if (!_lckMajor && vasticLckProcActive) { vasticLckProcActive = false; }
    if (!_lckMajor) vasticLckProcs = 1;
    const _spdMajor = _iSpd === _vMax;
    if (!_spdMajor && vasticSpdProcActive) { vasticSpdProcActive = false; updatePecents(); }

    if (_strMajor || _arcMajor || _lckMajor || _spdMajor) {
      const _bombStr = vasticBombDmg().toFixed(1);
      // Reset proc count if no longer showing bomb procs
      if (!_strMajor && !_arcMajor && vasticProcCount > 1) vasticProcCount = 1;
      html += `<h3 class="dc-bonus-title" style="margin-top:12px">Vastic Procs</h3>
      <div class="dc-bonus-list">`;

      if (_strMajor) {
        html += `<div class="dc-bonus-row dc-vastic-active" style="cursor:default">
          <span class="dc-bonus-name" style="color:#f4a460">STR Bomb</span>
          <span class="dc-bonus-pct" style="color:#f4a460"><b>${_bombStr}</b></span>
        </div>
        <div class="dc-vastic-formula">7 × (1 + STR (${_vStr}) / 75), then your damage buffs</div>`;
      }
      if (_arcMajor) {
        html += `<div class="dc-bonus-row dc-vastic-active" style="cursor:default">
          <span class="dc-bonus-name" style="color:#9b7ae8">ARC Bomb</span>
          <span class="dc-bonus-pct" style="color:#9b7ae8"><b>${_bombStr}</b></span>
        </div>
        <div class="dc-vastic-formula">7 × (1 + STR (${_vStr}) / 75), then your damage buffs</div>`;
      }
      if ((_strMajor || _arcMajor) && vasticProcCount !== undefined) {
        html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
          <span class="dc-energy-label">Bomb Procs <span style="color:#aaa;font-size:11px">(multi-hit attacks)</span></span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeVasticProcCount(-1)">−</button>
            <span class="dc-energy-val">${vasticProcCount}</span>
            <button class="dc-energy-btn" onclick="changeVasticProcCount(1)">+</button>
          </div>
        </div>`;
      }
      if (_lckMajor) {
        const _lckN = Math.max(1, vasticLckProcs || 1);
        html += `<div class="dc-bonus-row${vasticLckProcActive ? " dc-bonus-on" : ""}" data-vastic-lck style="cursor:pointer" title="Each LCK proc grants 30% crit chance for 4 turns, up to 3 at once">
          <div class="dc-bonus-check">${vasticLckProcActive ? "✓" : ""}</div>
          <span class="dc-bonus-name" style="color:#ffd700">LCK Proc${_lckN > 1 ? ` ×${_lckN}` : ""}</span>
          <span class="dc-bonus-pct" style="color:#ffd700">+${VASTIC_LCK_CRIT * _lckN}% Crit</span>
        </div>
        <div class="dc-energy-section" style="margin:4px 0 6px 0">
          <span class="dc-energy-label">LCK Procs <span style="color:#aaa;font-size:11px">(4 turns each, up to 3)</span></span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeVasticLckProcs(-1)">−</button>
            <span class="dc-energy-val">${_lckN}</span>
            <button class="dc-energy-btn" onclick="changeVasticLckProcs(1)">+</button>
          </div>
        </div>
        <div class="dc-vastic-formula">Each proc adds 30% crit chance for 4 turns: ${_lckN} × 30% = +${VASTIC_LCK_CRIT * _lckN}%</div>`;
      }
      if (_spdMajor) {
        html += `<div class="dc-bonus-row${vasticSpdProcActive ? " dc-bonus-on" : ""}" data-vastic-spd style="cursor:pointer" title="+25 to every stat except Speed for 3 turns">
          <div class="dc-bonus-check">${vasticSpdProcActive ? "✓" : ""}</div>
          <span class="dc-bonus-name" style="color:#7dd3fc">SPD Proc</span>
          <span class="dc-bonus-pct" style="color:#7dd3fc">+${VASTIC_SPD_FLAT} STR / ARC / END / LCK</span>
        </div>`;
      }

      html += `</div>`;
    }
  }

  // --- Stat Buffs (shown only when relevant moves/masteries are in the build) ---
  {
    const _superClass = document.getElementById("super-picker")?.value || "";
    const _hasEmpPierce = dmgCalcMoveList.some(m => m.name === "Empowered Pierce");
    const _hasEmpPierceProf = _hasEmpPierce && masteryState["rm2"] && _superClass === "Lancer (N)";
    const _hasFlourish = dmgCalcMoveList.some(m => m.name === "Flourish");
    const _hasFlourishProf = _hasFlourish && masteryState["lm2"] && _superClass === "Ranger (Or)";
    _flourishSpdAmt = _hasFlourishProf ? 48 : 25;
    const _hasFocusStep = racePicker.value === "Stultus (20%)" && (+lvlInput.value || 0) >= 10;
    const _focusStepAmt = Math.max(1, +lvlInput.value || 1) * 2;
    const _hasFireSutra = _superClass === "Monk (Or)";
    const _hasSwiftFighter = classPicker.value === "Slayer";
    const _hasLightspeed = _superClass === "Ranger (Or)" && !!masteryState["cm1"];
    const _hasOverload = _superClass === "Lancer (N)" && !!masteryState["cm1"];
    // Auto-reset if no longer available
    if (!_hasEmpPierceProf && statBuffsActive.empPierceSpd) statBuffsActive.empPierceSpd = false;
    if (!_hasFlourish && statBuffsActive.flourishSpd) statBuffsActive.flourishSpd = false;
    if (!_hasFocusStep && statBuffsActive.focusStepSpd) statBuffsActive.focusStepSpd = false;
    if (!_hasFireSutra && statBuffsActive.fireSutraStr) statBuffsActive.fireSutraStr = false;
    if (!_hasSwiftFighter && statBuffsActive.swiftFighterSpd) statBuffsActive.swiftFighterSpd = false;
    if (!_hasLightspeed && statBuffsActive.lightspeedSpd) statBuffsActive.lightspeedSpd = false;
    if (!_hasOverload && statBuffsActive.overloadStr) statBuffsActive.overloadStr = false;
    const _statBuffDefs = [
      _hasEmpPierceProf && { key: 'empPierceSpd', label: "Emp. Pierce Prof. SPD", val: "+25% SPD", desc: "+25% SPD buff for 2 turns (Empowering Pierce Proficiency)" },
      _hasFlourish      && { key: 'flourishSpd',  label: `Flourish SPD${_hasFlourishProf ? " (Prof.)" : ""}`, val: `+${_flourishSpdAmt} flat SPD`, desc: `+${_flourishSpdAmt} flat SPD while in Flourish stance` },
      _hasFocusStep     && { key: 'focusStepSpd', label: "Focus Step SPD", val: `+${_focusStepAmt} flat SPD`, desc: `+LVL×2 flat SPD (${_focusStepAmt} at current level) for 4 turns` },
      _hasFireSutra     && { key: 'fireSutraStr', label: "Fire Sutra STR",  val: "+25% STR", desc: "Fire Sutra: grants a 25% Strength buff for 4 turns." },
      _hasSwiftFighter  && { key: 'swiftFighterSpd', label: `Swift Fighter SPD (${swiftFighterStacks} dodge${swiftFighterStacks > 1 ? "s" : ""})`, val: `+${Math.min(30, 20 * swiftFighterStacks)}% SPD`, desc: "Swift Fighter: each successful dodge grants a 20% Speed buff for 2 turns, capped at 30%." },
      _hasLightspeed    && { key: 'lightspeedSpd', label: "Lightspeed SPD", val: `+${Math.round(getTotalStat("arc") * 0.10)} flat SPD`, desc: "Lightspeed: every Verdant Archer proc also grants Speed equal to 10% of your Arcane for 3 turns." },
      _hasOverload      && { key: 'overloadStr', label: "Overload STR", val: "+5% STR", desc: "Overload: Poised Slayer also grants you a 5% Strength buff." },
    ].filter(Boolean);
    const _hasPermuth = markPicker.value === 'Venia';
    if (_statBuffDefs.length || _hasPermuth) {
      html += `<h3 class="dc-bonus-title" style="margin-top:12px">Stat Buffs</h3><div class="dc-bonus-list">`;
      _statBuffDefs.forEach(b => {
        const on = statBuffsActive[b.key];
        html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-stat-buff-key="${b.key}" title="${b.desc}">
          <div class="dc-bonus-check">${on ? "✓" : ""}</div>
          <span class="dc-bonus-name">${b.label}</span>
          <span class="dc-bonus-pct">${b.val}</span>
        </div>`;
      });
      // Kept outside the row div, so a click on the counter does not also toggle the row.
      if (_hasSwiftFighter) {
        html += `<div class="dc-energy-section" style="margin:4px 0 6px 0">
          <span class="dc-energy-label">Swift Fighter dodges <span style="color:#aaa;font-size:11px">(20% each, capped at 30%)</span></span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeSwiftFighterStacks(-1)">−</button>
            <span class="dc-energy-val">${swiftFighterStacks}</span>
            <button class="dc-energy-btn" onclick="changeSwiftFighterStacks(1)">+</button>
          </div>
        </div>`;
      }
      if (_hasPermuth) {
        const _pStats = [['str','STR'],['arc','ARC'],['end','END'],['spd','SPD'],['lck','LCK']];
        [['500 gold: a random stat', _pStats, '+40%'],
         ['2,000 gold: a stat you pick', _pStats.map(([k, l]) => [k + ':30', l]), '+30%'],
         ['1,250 gold: every stat', [['all', 'ALL']], '+15%']].forEach(([tip, chips, val]) => {
          html += `<div class="dc-permuth-wrap" title="${tip}, for 3 turns"><span class="dc-bonus-name" style="flex:0;white-space:nowrap">Permuth</span><div class="dc-permuth-chips">`;
          chips.forEach(([k, label]) => {
            html += `<button class="dc-permuth-chip${permuthStat === k ? ' dc-permuth-active' : ''}" data-permuth-stat="${k}">${label}</button>`;
          });
          html += `</div><span class="dc-bonus-pct" style="color:#c9b8ff">${val}</span></div>`;
        });
      }
      html += `</div>`;
    }
  }

  // --- Beastmaster: Expose (shown when Beastmaster is subclass) ---
  {
    const _isBeastmaster = subPicker.value === "Beastmaster";
    if (!_isBeastmaster && exposeActive) exposeActive = false;
    if (_isBeastmaster) {
      html += `<h3 class="dc-bonus-title" style="margin-top:12px">Beastmaster</h3><div class="dc-bonus-list">`;
      html += `<div class="dc-bonus-row${exposeActive ? " dc-bonus-on" : ""}" data-expose title="Expose: doubles all enemy weaknesses (×2 on damage multipliers above 1.0). Requires a boss/mob target.">
        <div class="dc-bonus-check">${exposeActive ? "✓" : ""}</div>
        <span class="dc-bonus-name">Expose</span>
        <span class="dc-bonus-pct">×2 weakness</span>
      </div>`;
      html += `</div>`;
    }
  }

  // --- Team Buffs (always shown) ---
  // Each is a "+X%" term of the damage bonus sum (§12); MG is DoT only.
  const _mgPassiveActive = !!dmgBonusActive[MG_SCROLL_KEY];
  // If MG passive is active, ensure team buff MG stays off (and vice versa)
  if (_mgPassiveActive && teamBuffsActive.mg) { teamBuffsActive.mg = false; }
  const _teamPctStr = b => b.dotOnly ? `×2 hits · +${b.pct}% <span style="color:#888;font-size:11px">DoT</span>`
    : b.key === 'castAmplify' ? `+${b.pct * castAmplifyStacks}%`
    : b.key === 'blizzard' ? `+${b.pct}% <span style="color:#888;font-size:11px">Ice</span>`
    : `+${b.pct}%`;
  html += `<h3 class="dc-bonus-title" style="margin-top:12px">Team Buffs</h3><div class="dc-bonus-list">`;
  TEAM_BUFFS.forEach(b => {
    const blockedByPassive = b.key === 'mg' && _mgPassiveActive;
    if (blockedByPassive) {
      html += `<div class="dc-bonus-row" style="opacity:0.4;cursor:not-allowed" title="Locked — your scroll is already active">
        <div class="dc-bonus-check"></div>
        <span class="dc-bonus-name">${b.label} <span style="font-size:11px">(scroll active)</span></span>
        <span class="dc-bonus-pct">${_teamPctStr(b)}</span>
      </div>`;
      return;
    }
    const on = teamBuffsActive[b.key];
    html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-team-key="${b.key}" title="${b.desc}">
      <div class="dc-bonus-check">${on ? "✓" : ""}</div>
      <span class="dc-bonus-name">${b.label}</span>
      <span class="dc-bonus-pct">${_teamPctStr(b)}</span>
    </div>`;
    if (b.key === 'castAmplify' && on) {
      const _isCorvolus = raceName === "Corvolus (3%)";
      const _maxCA = _isCorvolus ? 5 : 4;
      html += `<div class="dc-energy-section" style="margin:2px 0 6px 0">
        <span class="dc-energy-label">Stacks (max ${_maxCA}${_isCorvolus ? ", +1 Corvolus" : ""})</span>
        <div class="dc-energy-counter">
          <button class="dc-energy-btn" onclick="changeCastAmplifyStacks(-1)">−</button>
          <span class="dc-energy-val">${castAmplifyStacks}</span>
          <button class="dc-energy-btn" onclick="changeCastAmplifyStacks(1)">+</button>
        </div>
      </div>`;
    }
  });
  html += `</div>`;

  // --- Corruption Form (only once a form is picked) ---
  // Deliberately after Team Buffs: it is the same kind of thing, a multiplier
  // you turn on for a turn, and it belongs next to them rather than hidden.
  const _corrForm = corruptionPicker?.value;
  if (_corrForm) {
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Corruption — ${_corrForm}</h3><div class="dc-bonus-list">`;

    if (_corrForm === "Blasphemy") {
      const _on = corruptionBuffsActive.notch;
      const _pct = notchDmgPct();
      html += `<div class="dc-bonus-row${_on ? " dc-bonus-on" : ""}" data-corr-key="notch" title="N-Consume spends your Notches on your next attack, whatever its NRG cost, for bonus damage on that attack — 10% at 1 Notch, scaling to 30% at your cap. Every move stores stacks for them: 1 for a 0-2 NRG move, 2 for a 3+ NRG move.">
        <div class="dc-bonus-check">${_on ? "✓" : ""}</div>
        <span class="dc-bonus-name">N-Consume (next attack)</span>
        <span class="dc-bonus-pct">+${fmtDmgPct(_pct)}%</span>
      </div>`;
      if (_on) {
        html += `<div class="dc-energy-section" style="margin:2px 0 2px 0">
          <span class="dc-energy-label">Notch spent</span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeNotchSpent(-1)">−</button>
            <span class="dc-energy-val">${notchSpent}</span>
            <button class="dc-energy-btn" onclick="changeNotchSpent(1)">+</button>
          </div>
        </div>
        <div class="dc-energy-section" style="margin:2px 0 6px 0">
          <span class="dc-energy-label">Cap (max energy)</span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeNotchCap(-1)">−</button>
            <span class="dc-energy-val">${notchCap}</span>
            <button class="dc-energy-btn" onclick="changeNotchCap(1)">+</button>
          </div>
        </div>
        <div class="dc-bonus-note" style="font-size:11px;color:#8b8b8b;margin:0 0 6px 2px">
          ${notchSpent} of ${notchCap} Notch → +${_pct.toFixed(1)}% damage on your next attack, any NRG cost. Stacks for them come from every move: 1 for 0-2 NRG, 2 for 3+ NRG.
        </div>`;
      }
    }

    if (_corrForm === "Tyranny") {
      const _on = corruptionBuffsActive.condemned;
      html += `<div class="dc-bonus-row${_on ? " dc-bonus-on" : ""}" data-corr-key="condemned" title="A move costing 2+ NRG spends 1 Mandate to apply Condemned: 10% bonus true damage, +10% per 75 Corrupt Power on you, up to 50%.">
        <div class="dc-bonus-check">${_on ? "✓" : ""}</div>
        <span class="dc-bonus-name">Condemned</span>
        <span class="dc-bonus-pct">×${(1 + condemnedPct / 100).toFixed(2)}</span>
      </div>`;
      if (_on) {
        html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
          <span class="dc-rage-slider-label">Condemned: <b>+${condemnedPct}%</b> true damage <span style="color:#8b8b8b">(${(condemnedPct - 10) / 10 * 75}+ Corrupt Power)</span></span>
          <input type="range" class="dc-rage-slider" min="10" max="50" step="10" value="${condemnedPct}" oninput="setCondemnedPct(this.value)">
        </div>
        <div class="dc-bonus-note" style="font-size:11px;color:#8b8b8b;margin:0 0 6px 2px">
          10% bonus true damage, plus 10% for every 75 Corrupt Power on you, up to 50%. A second Condemn on the same enemy is half as effective.
        </div>`;
      }
    }

    if (_corrForm === "Heresy") {
      const _on = corruptionBuffsActive.lightForce;
      const _lfCrit = +lightForceCritPct().toFixed(1);
      html += `<div class="dc-bonus-row${_on ? " dc-bonus-on" : ""}" data-corr-key="lightForce" title="Dark Wing: Light Force gives Crit Chance on your next attack, about 30–40% of the Light Force.">
        <div class="dc-bonus-check">${_on ? "✓" : ""}</div>
        <span class="dc-bonus-name">Light Force → Crit</span>
        <span class="dc-bonus-pct">+${_lfCrit}%</span>
      </div>`;
      if (_on) {
        html += `<div class="dc-rage-slider-row" style="margin:4px 0 2px 0">
          <span class="dc-rage-slider-label">Light Force: <b>${lightForceAmt}</b> → <b>+${_lfCrit}%</b> crit rate</span>
          <input type="range" class="dc-rage-slider" min="0" max="500" step="1" value="${lightForceAmt}" oninput="setLightForceAmt(this.value)">
        </div>
        <div class="dc-energy-section" style="margin:4px 0 6px 0">
          <span class="dc-energy-label">Crit per Light Force <span style="color:#aaa;font-size:11px">(owner's tests: 30–40%)</span></span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeLightForceRatio(-5)">−</button>
            <span class="dc-energy-val">${lightForceRatio}%</span>
            <button class="dc-energy-btn" onclick="changeLightForceRatio(5)">+</button>
          </div>
        </div>
        <div class="dc-bonus-note" style="font-size:11px;color:#8b8b8b;margin:0 0 6px 2px">
          Not 1:1 any more: about 30–40% of your Light Force (the exact share is not known). Each hit grants Light Force equal to the move's base damage × (1 + Crit Tier), capped at 500 — each move's workings show it. Crossing 100 crit chance is a whole overcrit tier.
        </div>`;
      }
    }

    html += `</div>`;
  }

  // --- Summon Buffs (Vastayan only) ---
  if (raceName === "Vastayan (9%)") {
    html += `<h3 class="dc-bonus-title" style="margin-top:12px">Summon Buffs</h3><div class="dc-bonus-list">`;
    const _summonBufDefs = [
      { key: 'spiritAwakening', label: "Spirit Awakening", pct: 50, desc: "Vastayan racial active: +50% damage buff to summons for 4 turns. Added to a summon's attacks only - never to your own moves." },
    ];
    _summonBufDefs.forEach(b => {
      const on = summonBuffsActive[b.key];
      html += `<div class="dc-bonus-row${on ? " dc-bonus-on" : ""}" data-summon-key="${b.key}" title="${b.desc}">
        <div class="dc-bonus-check">${on ? "✓" : ""}</div>
        <span class="dc-bonus-name">${b.label}</span>
        <span class="dc-bonus-pct">+${b.pct}% <span style="color:#888;font-size:11px">summons</span></span>
      </div>`;
    });
    html += `</div>`;
  }

  // --- Sinister Gaze (Amorus racial — shown when Bulk Up is active) ---
  {
    const _isDarkwraith = superPicker.value === "Darkwraith (Ch)";
    const _overcoreUnlocked = _isDarkwraith && masteryState["rm1"] && darkCoreCount >= 6;
    if (!_overcoreUnlocked && overcoreActive) overcoreActive = false;
    if (_overcoreUnlocked) {
      const baseCrit = getCritDmgMult();
      const squaredCrit = baseCrit !== null ? (baseCrit + 1).toFixed(2) : "?";
      html += `<h3 class="dc-bonus-title" style="margin-top:12px">Overcore</h3><div class="dc-bonus-list">
        <div class="dc-bonus-row${overcoreActive ? " dc-bonus-on" : ""}" data-overcore title="Overcore (rm1): at max Darkcores, crits are upgraded to the next tier (+1 crit multiplier).">
          <div class="dc-bonus-check">${overcoreActive ? "✓" : ""}</div>
          <span class="dc-bonus-name">Next crit tier (max cores)</span>
          <span class="dc-bonus-pct">${baseCrit !== null ? `×${squaredCrit}` : "—"}</span>
        </div>
      </div>`;
    }
  }

  // --- Sinister Gaze (Amorus racial): +35% per debuff on you, up to 3 ---
  {
    const _isAmorus = racePicker.value === "Amorus (Ob)";
    if (!_isAmorus && sinisterGazeDebuffs) sinisterGazeDebuffs = 0;
    if (_isAmorus) {
      html += `<h3 class="dc-bonus-title" style="margin-top:12px">Sinister Gaze</h3><div class="dc-bonus-list">
        <div class="dc-energy-section" style="margin:4px 0 6px 0" title="Each debuff on you gives Sinister Gaze +35% damage, up to 3 debuffs (+105%). Sinister Gaze only.">
          <span class="dc-energy-label">Debuffs on you (+35% each, max 3)</span>
          <div class="dc-energy-counter">
            <button class="dc-energy-btn" onclick="changeSinisterGazeDebuffs(-1)">−</button>
            <span class="dc-energy-val">${sinisterGazeDebuffs}</span>
            <button class="dc-energy-btn" onclick="changeSinisterGazeDebuffs(1)">+</button>
          </div>
        </div>
      </div>`;
    }
  }

  const _searchWasFocused = document.activeElement?.id === "dmg-bonus-search";
  const _searchCaret = _searchWasFocused ? document.activeElement.selectionStart : null;
  container.innerHTML = html;

  // --- Boss Target (separate column) ---
  const bossContainer = document.getElementById("dmg-boss-section");
  if (bossContainer) {
    const bossEntryHtml = ([name, boss]) => {
      const active = selectedBoss === name;
      const corruptedHp = boss.hpVariants?.['Corrupted'];
      const displayHp = (active && bossCorrupted && corruptedHp) ? corruptedHp : boss.hp;
      let h = `<div class="dc-boss-btn${active ? ' dc-boss-selected' : ''}" data-boss-name="${name.replace(/"/g, '&quot;')}">
        <span class="dc-boss-btn-name">${name}</span>
        <span class="dc-boss-btn-hp">${displayHp} HP${corruptedHp ? ` <span style="color:#666">/ ${corruptedHp} corrupted</span>` : ''}</span>
      </div>`;
      if (active) {
        if (corruptedHp) {
          h += `<div class="dc-boss-corrupt-row">
            <span class="dc-boss-corrupt-label">Corrupted</span>
            <div class="dc-boss-corrupt-toggle${bossCorrupted ? ' dc-boss-corrupt-on' : ''}" data-boss-corrupt>
              <span class="dc-boss-corrupt-knob"></span>
            </div>
          </div>`;
        }
        h += `<div class="dc-boss-res">`;
        Object.entries(boss.res).forEach(([type, pct]) => {
          const col = MOVE_TYPE_COLORS[type] || '#aaa';
          const pctNum = Math.round(pct * 100);
          const tag = pctNum > 100 ? `<span style="color:#88ff88">+${pctNum - 100}%</span>` : pctNum < 100 ? `<span style="color:#ff8888">-${100 - pctNum}%</span>` : `<span style="color:#aaa">—</span>`;
          h += `<span class="dc-boss-res-row"><span style="color:${col}">${type}</span> ${tag}</span>`;
        });
        h += `</div>`;
      }
      return h;
    };

    const allEntries = Object.entries(BOSS_DATA);
    const groups = [
      { key: 'bosses', label: 'Bosses', entries: allEntries.filter(([n]) => DC_BOSS_NAMES.has(n)) },
      { key: 'mobs',   label: 'Mobs',   entries: allEntries.filter(([n]) => !DC_BOSS_NAMES.has(n) && !DC_WITHERED_GROVE.has(n)) },
      { key: 'wgrove', label: 'Withered Grove', entries: allEntries.filter(([n]) => DC_WITHERED_GROVE.has(n)) },
    ];
    let bossHtml = `<h3 class="dc-bonus-title">Boss Target</h3>`;
    groups.forEach(g => {
      const open = dcTargetGroupOpen === g.key;
      bossHtml += `<div class="dc-target-group-btn${open ? ' dc-tg-open' : ''}" data-target-group="${g.key}">
        ${g.label}<span class="dc-tg-count">${g.entries.length}</span><span class="dc-tg-arrow">▾</span>
      </div>`;
      if (open) bossHtml += `<div class="dc-boss-list">${g.entries.map(bossEntryHtml).join('')}</div>`;
    });
    bossContainer.innerHTML = bossHtml;

    bossContainer.querySelectorAll('[data-target-group]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.targetGroup;
        dcTargetGroupOpen = dcTargetGroupOpen === key ? null : key;
        renderDmgBonusSection();
      });
    });
  }
  if (_searchWasFocused) {
    const _searchEl = document.getElementById("dmg-bonus-search");
    if (_searchEl) { _searchEl.focus(); if (_searchCaret !== null) _searchEl.setSelectionRange(_searchCaret, _searchCaret); }
  }

  document.getElementById("dmg-bonus-search")?.addEventListener("input", e => {
    _dmgBonusFilter = e.target.value.toLowerCase();
    renderDmgBonusSection();
  });

  (bossContainer || container).querySelectorAll(".dc-boss-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.bossName;
      if (selectedBoss !== name) bossCorrupted = false;
      selectedBoss = selectedBoss === name ? null : name;
      renderDmgBonusSection();
      recalcOpenDetails();
    });
  });

  (bossContainer || container).querySelector("[data-boss-corrupt]")?.addEventListener("click", e => {
    e.stopPropagation();
    bossCorrupted = !bossCorrupted;
    renderDmgBonusSection();
  });

  container.querySelectorAll(".dc-bonus-row").forEach(row => {
    if (row.dataset.skey) {
      row.addEventListener("click", () => toggleStatusEffect(row.dataset.skey));
      return;
    }
    if (row.dataset.shardToggle) {
      row.addEventListener("click", () => toggleShardCondition(row.dataset.shardToggle));
      return;
    }
    if ('vasticLck' in row.dataset) {
      row.addEventListener("click", () => {
        vasticLckProcActive = !vasticLckProcActive;
        renderDmgBonusSection();
        updatePecents(); recalcOpenDetails();
      });
      return;
    }
    if ('vasticSpd' in row.dataset) {
      row.addEventListener("click", () => {
        vasticSpdProcActive = !vasticSpdProcActive;
        updatePecents(); renderDmgBonusSection(); recalcOpenDetails();
      });
      return;
    }
    if (row.dataset.enchKey) {
      row.addEventListener("click", () => toggleEnchantCond(row.dataset.enchKey));
      return;
    }
    if (row.dataset.statBuffKey) {
      row.addEventListener("click", () => toggleStatBuff(row.dataset.statBuffKey));
      return;
    }
    if ('expose' in row.dataset) {
      row.addEventListener("click", () => {
        exposeActive = !exposeActive;
        renderDmgBonusSection(); recalcOpenDetails();
      });
      return;
    }
    if ('overcore' in row.dataset) {
      row.addEventListener("click", () => toggleOvercore());
      return;
    }
    if (row.dataset.teamKey) {
      row.addEventListener("click", () => toggleTeamBuff(row.dataset.teamKey));
      return;
    }
    if (row.dataset.corrKey) {
      row.addEventListener("click", () => toggleCorruptionBuff(row.dataset.corrKey));
      return;
    }
    if ('bloodlustRage' in row.dataset) {
      row.addEventListener("click", () => toggleBloodlustRage());
      return;
    }
    if (row.dataset.summonKey) {
      row.addEventListener("click", () => {
        summonBuffsActive[row.dataset.summonKey] = !summonBuffsActive[row.dataset.summonKey];
        renderDmgBonusSection(); recalcOpenDetails();
      });
      return;
    }
    const p = dmgBonusPassives[+row.dataset.bidx];
    if (!p) return;
    row.addEventListener("click", () => {
      if ('mgLocked' in row.dataset) return; // locked by team buff MG
      dmgBonusActive[p.key] = !dmgBonusActive[p.key];
      renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
    });
    row.addEventListener("mouseenter", () => showDcTooltip(row, p));
    row.addEventListener("mouseleave", hideDcTooltip);
  });
  container.querySelectorAll('[data-permuth-stat]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const s = btn.dataset.permuthStat;
      permuthStat = (permuthStat === s) ? '' : s;
      renderDmgBonusSection(); updatePecents(); recalcOpenDetails();
    });
  });
}

// --- Dmg Calc move list---
const MOVE_TYPE_COLORS = {
  "Physical": "#f4a460",
  "Magic":    "#9b7ae8",
  "Holy":     "#ffd700",
  "Dark":     "#c084fc",
  "Fire":     "#ff6b35",
  "Ice":      "#7dd3fc",
  "Nature":   "#4ade80",
  "Poison":   "#a3e635",
  "Hex":      "#f472b6",
  "N/A":      "#888888",
};

function renderDmgCalc() {
  // loadBuildState drives the pickers with synthetic 'change' events and each
  // handler re-renders this panel; it renders everything once itself at the end.
  if (window._albLoadingBuild) return;
  const container = document.getElementById("dmg-calc-moves");
  if (!container) return;

  const raceName     = racePicker.value;
  const baseClass    = classPicker.value;
  const superClass   = superPicker.value;
  const subClass     = subPicker.value;
  const markName     = markPicker.value;
  const artifactName = artifactPicker.value;
  const weaponMain   = document.getElementById("weapon-main").value;
  const weaponOff    = document.getElementById("weapon-offhand").value;
  const covenantName = covenantPicker.value;
  const gearSlots    = ["gear-1","gear-2","gear-3","gear-4"].map(id => document.getElementById(id)?.value || "").filter(Boolean);

  const raceData       = raceName     ? raceMoves[raceName]          : null;
  const baseData       = baseClass    ? classMoves[baseClass]        : null;
  const superData      = superClass   ? classMoves[superClass]       : null;
  const subData        = subClass     ? classMoves[subClass]         : null;
  const markData       = markName     ? markMoves[markName]          : null;
  const artifactData   = artifactName ? artifactMoves[artifactName]  : null;
  const weaponMainData = equippedWeaponMoves(0);   // at its Unique Tier
  const weaponOffData  = equippedWeaponMoves(1);
  const covenantData   = covenantName ? covenantMoves[covenantName]  : null;
  const lostScrollName = lostScrollPicker.value;
  const lostScrollData = lostScrollName ? lostScrollMoves[lostScrollName] : null;
  const scrollNames    = scrollPickers.map(pk => pk.value);
  const scrollDataList = scrollNames.map(nm => (nm ? scrollMoves[nm] : null));
  const gearDataList   = equippedGearMoveList();

  const allData = [raceData, baseData, superData, subData, markData, artifactData, weaponMainData, weaponOffData, covenantData, lostScrollData, ...scrollDataList, ...gearDataList.map(g => g.data)].filter(Boolean);
  const _sheeaClassMap = [
    { key: "Saint (Or)",        label: "Sheea (Saint)" },
    { key: "Paladin (Or)",      label: "Sheea (Paladin)" },
    { key: "Elementalist (Or)", label: "Sheea (Elementalist)" },
  ];
  const _sheeaExtraMoves = artifactName === "Heaven's Authority"
    ? _sheeaClassMap.flatMap(({ key, label }) => {
        const d = classMoves[key];
        const classMoveList = d ? (d.learns || []).filter(m => m.type === "Active" && !isSummonMove(m)).map(m => ({ ...m, slot: label })) : [];
        const skywardBolt = {
          slot: label, level: 1, type: "Active", name: "Skyward Bolt",
          quote: "Condense your light into a bolt of shocking energy, has a chance to blind.",
          cost: 2, cooldown: 6, moveType: "Holy", category: "Attack", damage: 10, scaling: "STR/ARC",
          effect: "Shoots a bolt to a target, deals damage and has a chance to apply 2 blind.",
          image: "https://trello.com/1/cards/67c264d96e98da9ed20197c1/attachments/69761167850a7e2c6c96117b/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174933.png"
        };
        return [skywardBolt, ...classMoveList];
      })
    : [];
  const allMoves = [
    ...allData.flatMap(d => (d.learns || []).filter(m =>
      m.type === "Active" &&
      !isSummonMove(m) &&
      m.category !== "Summon" &&
      m.category !== "Buff" &&
      m.damage !== undefined &&
      /^\d/.test(String(m.damage))
    )).map(masteryMove),
    ..._sheeaExtraMoves.filter(m => m.damage !== undefined && /^\d/.test(String(m.damage)))
  ];

  const healMoves = allData.flatMap(d => (d.learns || []).filter(isHealMove));

  const allSummonMoves = allData.flatMap(d => (d.learns || []).filter(isSummonMove));
  const hasIH = gearSlots.includes("Imperial Headband");

  if (!allMoves.length && !healMoves.length && !allSummonMoves.length) {
    container.innerHTML = `<p class="moves-placeholder">Make a selection to view moves.</p>`;
    // No moves any more: the panel must not keep switches (Stealth Strike from
    // Invisible) for a move list the build no longer has.
    dmgCalcMoveList = [];
    renderDmgBonusSection();
    return;
  }

  dmgCalcMoveList = allMoves;
  let html = `<div class="dmg-calc-move-list">`;
  allMoves.forEach((m, i) => {
    const effectiveMoveType = getEffectiveMoveType(m.moveType, m);
    const color = MOVE_TYPE_COLORS[effectiveMoveType] || "#cccccc";
    const canCalc = m.damage !== undefined && /^\d/.test(String(m.damage));
    const dmgStr  = m.damage   !== undefined ? `<span class="dc-stat">Dmg: <b>${m.damage}</b></span>` : "";
    const sclStr  = m.scaling  ? `<span class="dc-stat">Scl: ${m.scaling}</span>` : "";
    const costStr = m.cost     !== undefined ? `<span class="dc-stat">Cost: ${m.cost}</span>` : "";
    const cdStr   = m.cooldown !== undefined ? `<span class="dc-stat">CD: ${m.cooldown}</span>` : "";
    const eneStr  = m.energyScaling ? `<span class="dc-stat dc-energy-badge">${m.energyScaling.perEnergy ? `+${m.energyScaling.perEnergy}%` : `+${m.energyScaling.baseAdd} base`}/E (past ${m.energyScaling.past})</span>` : "";
    const summonLabel = m.category === "Summon"
      ? `<span class="dc-stat" style="color:#888">[Summon]</span>`
      : isSummonMove(m) ? `<span class="dc-stat" style="color:#888">[${m.slot}]</span>` : "";
    html += `<div class="dc-row${canCalc ? " dc-row-clickable" : ""}" style="border-left:3px solid ${color}" ${canCalc ? `data-idx="${i}" onclick="toggleDmgDetail(this,${i})"` : ""}>
      <span class="dc-name" style="color:${color}">${m.name}</span>
      <span class="dc-type" style="color:${color}">[${effectiveMoveType || "—"}]</span>${summonLabel}
      <span class="dc-stats">${dmgStr}${sclStr}${costStr}${cdStr}${eneStr}</span>
      ${canCalc ? `<span class="dc-hint">click to calculate</span>` : ""}
    </div>
    <div class="dc-detail" style="display:none"></div>`;
  });

  healCalcMoveList = healMoves;
  if (healMoves.length) {
    html += `<h3 class="dc-support-title">Support</h3>`;
    html += renderHealCursedToggles();
    healMoves.forEach((m, hi) => {
      const effectiveMoveType = getEffectiveMoveType(m.moveType, m);
      const color    = MOVE_TYPE_COLORS[effectiveMoveType] || "#cccccc";
      const healAmt  = m.healingPctHpByTier ? Object.values(m.healingPctHpByTier).join("/") + "% max HP" : m.healing;
      const healStr  = `<span class="dc-stat dc-heal-val">Heal: <b>${healAmt}</b></span>`;
      const sclStr   = m.scaling  ? `<span class="dc-stat">Scl: ${m.scaling}</span>` : "";
      const costStr  = m.cost     !== undefined ? `<span class="dc-stat">Cost: ${m.cost}</span>` : "";
      const cdStr    = m.cooldown !== undefined ? `<span class="dc-stat">CD: ${m.cooldown}</span>` : "";
      html += `<div class="dc-row dc-row-clickable" style="border-left:3px solid ${color}" data-hidx="${hi}" onclick="toggleHealDetail(this,${hi})">
        <span class="dc-name" style="color:${color}">${m.name}</span>
        <span class="dc-type" style="color:${color}">[${effectiveMoveType || "—"}]</span>
        <span class="dc-stats">${healStr}${sclStr}${costStr}${cdStr}</span>
        <span class="dc-hint">click to calculate</span>
      </div>
      <div class="dc-detail" style="display:none"></div>`;
    });
  }

  // Summons section — grouped by slot, with per-summon Self Destruct HP slider if IH is equipped
  if (allSummonMoves.length) {
    const summonGroups = {};
    allSummonMoves.forEach(m => {
      if (!summonGroups[m.slot]) summonGroups[m.slot] = [];
      summonGroups[m.slot].push(m);
    });
    html += `<h3 class="dc-support-title">Summons</h3>`;
    Object.entries(summonGroups).forEach(([slotName, moves]) => {
      html += `<div style="margin-bottom:14px">`;
      html += `<div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#6688aa;padding:4px 0 4px 6px;border-left:3px solid #336688;margin-bottom:4px">${slotName}</div>`;
      moves.forEach(m => {
        const effectiveMoveType = getEffectiveMoveType(m.moveType, m);
        const color = MOVE_TYPE_COLORS[effectiveMoveType] || "#cccccc";
        const canCalc = m.damage !== undefined && /^\d/.test(String(m.damage));
        const dmgStr  = m.damage   !== undefined ? `<span class="dc-stat">Dmg: <b>${m.damage}</b></span>` : "";
        const sclStr  = m.scaling  ? `<span class="dc-stat">Scl: ${m.scaling}</span>` : "";
        const costStr = m.cost     !== undefined ? `<span class="dc-stat">Cost: ${m.cost}</span>` : "";
        const cdStr   = m.cooldown !== undefined ? `<span class="dc-stat">CD: ${m.cooldown}</span>` : "";
        if (canCalc) {
          const sidx = dmgCalcMoveList.length;
          dmgCalcMoveList.push(m);
          html += `<div class="dc-row dc-row-clickable" style="border-left:3px solid ${color}" data-idx="${sidx}" onclick="toggleDmgDetail(this,${sidx})">
            <span class="dc-name" style="color:${color}">${m.name}</span>
            <span class="dc-type" style="color:${color}">[${effectiveMoveType || "—"}]</span>
            <span class="dc-stats">${dmgStr}${sclStr}${costStr}${cdStr}</span>
            <span class="dc-hint">click to calculate</span>
          </div>
          <div class="dc-detail" style="display:none"></div>`;
        } else {
          html += `<div class="dc-row" style="border-left:3px solid ${color}">
            <span class="dc-name" style="color:${color}">${m.name}</span>
            <span class="dc-type" style="color:${color}">[${effectiveMoveType || "—"}]</span>
            <span class="dc-stats">${sclStr}${costStr}${cdStr}</span>
          </div>`;
        }
      });
      // Only a real summon can Self Destruct: Arbiter's "Base Move" group is the
      // player's own Strike and Daze, which isSummonMove also lists here.
      if (hasIH && moves.some(isSummonAttack)) {
        html += `<div class="sd-box" data-slot="${slotName}" style="margin-top:8px;padding:10px 12px;background:#0e0e16;border:1px solid #2a2a3a;border-radius:6px;display:flex;flex-direction:column;gap:8px">
          <div style="font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#555">Self Destruct</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:11px;color:#666;width:72px;flex-shrink:0">${slotName} HP</span>
            <input type="range" min="0" max="100" value="90" style="flex:1;accent-color:#cc4444;cursor:pointer"
              oninput="renderSelfDestruct(this)">
            <span class="sd-hp-pct" style="font-size:12px;font-weight:600;color:#aaa;width:34px;text-align:right;flex-shrink:0">90%</span>
          </div>
          <div style="display:flex;align-items:flex-start;gap:8px">
            <span style="font-size:11px;color:#666;width:72px;flex-shrink:0;padding-top:2px">Damage</span>
            <span class="sd-dmg" style="font-size:13px;font-weight:700;color:#cc4444;line-height:1.6"></span>
          </div>
        </div>`;
      }
      html += `</div>`;
    });
  }

  html += `</div>`;
  container.innerHTML = html;
  renderDmgBonusSection();
  // The boxes carry no server-rendered number any more - they are drawn from
  // the live build, so they have to be drawn once the markup is in the page.
  refreshSelfDestructBoxes();
}

racePicker.addEventListener("change", renderMoves);
classPicker.addEventListener("change", renderMoves);
classPicker.addEventListener("change", clearRestrictedScrolls);
// Race too: leaving Pumpulp takes Wind Reflect back from a class that cannot use it.
racePicker.addEventListener("change", clearRestrictedScrolls);
classPicker.addEventListener("change", () => { resetMastery(); renderMastery(); renderMasteryInfoSection(); });
superPicker.addEventListener("change", () => {
  const selected = superPicker.value;
  updateGold(prevSuperSelection, selected);
  prevSuperSelection = selected;
  resetSubPicker();
  renderMoves();
  resetMastery(); renderMastery(); renderMasteryInfoSection();
});

subPicker.addEventListener("change", () => {
  const selected = subPicker.value;
  updateGold(prevSubSelection, selected);
  prevSubSelection = selected;
  renderMoves();
});

// § SOUL TREE
// Two mutually exclusive progression paths. Selecting a node on one path
// locks the other path. Each node has up to 5 ranks with escalating costs.
// Bonuses from soulTreeBonuses are applied inside updatePecents() and getTotalStat().
// Node structure: { id, name, desc, perRank, maxRank, costs[], bonus?, dmgBonus? }
const ROMAN = ["—", "I", "II", "III", "IV", "V"];

const soulTreeData = {
  "Path of Destruction": [
    { id: "denature",      name: "Denature",                 desc: "DoT Damage +{v}%",                                               perRank: 2,   maxRank: 5, costs: [25,50,75,100,125] },
    { id: "crit_point",   name: "Critical Point",            desc: "Base crit damage +{v}%",                                         perRank: 2,   maxRank: 5, costs: [50,100,150,200,250],  bonus: {"crit-dmg": 0.02} },
    { id: "strike_first", name: "Strike First, No Mercy",    desc: "First attack +{v}% damage (expires after 2 turns)",              perRank: 5,   maxRank: 5, costs: [100,200,300,400,500],                                       dmgBonus: true },
    { id: "lil_crit",     name: "Lil Bit of Crit",           desc: "Base crit chance +{v}%",                                         perRank: 1,   maxRank: 5, costs: [50,100,150,200,250],  bonus: {"crit-chance": 1} },
    { id: "com_focus",    name: "Combat Focus",               desc: "After meditating, +{v}% damage for 2 turns",                    perRank: 2,   maxRank: 5, costs: [50,100,150,200,250],                                       dmgBonus: true }
  ],
  "Path of Empowerment": [
    { id: "end_vessel",   name: "Enduring Vessel",            desc: "Base HP +{v}",                                                   perRank: 2,   maxRank: 5, costs: [20,40,60,80,100],    hpFlat: 2 },
    { id: "calm_mind",    name: "Calm Mind",                  desc: "Meditate damage vulnerability -{v}%",                            perRank: 5,   maxRank: 3, costs: [50,100,150] },
    { id: "bat_renewal",  name: "Battle Renewal",             desc: "Post-combat healing +{v}%",                                      perRank: 2.5, maxRank: 4, costs: [20,40,60,80] },
    { id: "mending",      name: "Mending",                    desc: "+{v} HP regen per turn (does not scale with outgoing)",          perRank: 0.5, maxRank: 5, costs: [20,40,60,80,100] }
  ]
};

const soulTreeRanks = {};
Object.values(soulTreeData).flat().forEach(n => { soulTreeRanks[n.id] = 0; });

function recalcSoulTreeBonuses() {
  soulTreeBonuses["crit-dmg"]    = 0;
  soulTreeBonuses["crit-chance"] = 0;
  soulTreeBonuses.endFlat        = 0;
  Object.values(soulTreeData).flat().forEach(node => {
    const rank = soulTreeRanks[node.id];
    if (!rank) return;
    if (node.bonus) Object.entries(node.bonus).forEach(([k, v]) => { soulTreeBonuses[k] = (soulTreeBonuses[k] || 0) + rank * v; });
    if (node.hpFlat) soulTreeBonuses.endFlat += rank * node.hpFlat;
  });
}

function maxSoulTree() {
  Object.values(soulTreeData).flat().forEach(node => {
    soulTreeRanks[node.id] = node.maxRank;
  });
  recalcSoulTreeBonuses();
  renderSoulTree();
  updatePecents();
  renderDmgBonusSection();
}

function resetSoulTree() {
  Object.values(soulTreeData).flat().forEach(node => {
    soulTreeRanks[node.id] = 0;
  });
  recalcSoulTreeBonuses();
  renderSoulTree();
  updatePecents();
  renderDmgBonusSection();
}

function renderSoulTree() {
  const container = document.getElementById("soul-tree-content");
  let html = `<div class="soul-tree-actions">
    <button class="soul-tree-btn soul-tree-btn-max" onclick="maxSoulTree()">Max All</button>
    <button class="soul-tree-btn soul-tree-btn-reset" onclick="resetSoulTree()">Reset All</button>
  </div>`;
  html += `<div class="soul-tree-columns">`;

  for (const [pathName, nodes] of Object.entries(soulTreeData)) {
    html += `<div class="soul-tree-path"><h3 class="soul-path-title">${pathName}</h3>`;
    for (const node of nodes) {
      const rank = soulTreeRanks[node.id];
      const val  = +(rank * node.perRank).toFixed(node.decimals ?? 1);
      const desc = node.desc.replace("{v}", val);
      const nextCost = rank < node.maxRank ? node.costs[rank] : null;
      html += `
        <div class="soul-node ${rank > 0 ? "soul-node-active" : ""}">
          <div class="soul-node-top">
            <span class="soul-node-name">${node.name}</span>
            <div class="soul-rank-ctrl">
              <button class="soul-btn" onclick="changeRank('${node.id}',-1)">−</button>
              <span class="soul-rank-val">${ROMAN[rank]} / ${ROMAN[node.maxRank]}</span>
              <button class="soul-btn" onclick="changeRank('${node.id}',1)">+</button>
            </div>
          </div>
          <div class="soul-node-desc">${desc}</div>
          <div class="soul-node-footer">
            ${nextCost ? `<span class="soul-next-cost">Next: ${nextCost}</span>` : rank === node.maxRank ? `<span class="soul-maxed">MAXED</span>` : ""}
          </div>
        </div>`;
    }
    html += `</div>`;
  }

  html += `</div>`;
  container.innerHTML = html;
}

function changeRank(nodeId, delta) {
  const node = Object.values(soulTreeData).flat().find(n => n.id === nodeId);
  if (!node) return;
  soulTreeRanks[nodeId] = Math.max(0, Math.min(node.maxRank, soulTreeRanks[nodeId] + delta));
  recalcSoulTreeBonuses();
  renderSoulTree();
  updatePecents();
  renderDmgBonusSection();
}

renderSoulTree();

// § MASTERY TREE
// 35-point mastery system with three branches per class (red / green / blue).
// Breakthrough gates at node 5 cost 3 Echo Shards each.
// Spent points are tracked globally; investing above MASTERY_TOTAL_POINTS is blocked.
// getMasteryStatBonuses() computes the cumulative stat bonuses for use in updatePecents().
const MASTERY_TOTAL_POINTS = 35;

// Class-specific branch names and node descriptions, keyed by base class name.
const masteryClassData = {
  // Paladin's tree. 2026-11-24 patch: left is Strength, middle Endurance and
  // right Speed (it was Speed / Strength / Endurance).
  "Warrior": {
    branches: { red: "Strength", green: "Endurance", blue: "Speed" },
    branchStats: { shared: "lck", red: "str", green: "end", blue: "spd" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Holy Shield",               desc: "Guarding for someone will now grant an additional 15% TDR.\nTDR = True Damage Resistance (defense)." },
      lm2: { name: "Holy Crash Proficiency",    desc: "Taunt is now guaranteed on all targets hit — both main and adjacent. Holy Crash base damage is increased to 20 (18 without this node). Also gives all allies Shield HP based on the damage it deals." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "High Endurance",            desc: "Removes the dodge window penalty when you have a shield equipped.\nNote: Still has old effect — while below 30% HP, gain 30% DR (bypasses DR ignorance)." },
      cm2: { name: "Pure Resonation Proficiency", desc: "Grants you regen equal to 2.5% of your max HP and all allies regen equal to 0.5% of their max HP. Everyone in the party also gains 1 Resist." },
      r1:  { name: "Speed Node" }, r2:  { name: "Speed Node" },
      r3:  { name: "Speed Node" }, r4:  { name: "Speed Node" },
      r5:  { name: "Speed Node" }, r6:  { name: "Speed Node" },
      r7:  { name: "Speed Node" }, r8:  { name: "Speed Node" },
      r9:  { name: "Speed Node" },
      rm1: { name: "Runic Shield",              desc: "Blocking attacks will raise your ATKP +.10 for (1T). This can stack.\nNote: +.10 ATKP = 10% dmg buff. Only affects Holy type moves. Dodging does not trigger this." },
      rm2: { name: "Sacred Call Proficiency",   desc: "You take 25% less damage from the damage Sacred Call redirects to you." },
    }
  },
  "Blade Dancer (N)": {
    branches: { red: "Strength", green: "Endurance", blue: "Speed" },
    branchStats: { shared: "lck", red: "str", green: "end", blue: "spd" },
    branchMultipliers: { red: 1.15 },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Unending Flow",              desc: "Deal increasing damage for every consecutive hit you deal; if you don't deal damage for a turn then it resets.\nGain a 5% damage buff before attacking per attack you use. This caps at 50% after 10 turns.\nCan occasionally randomly reset (bugged)." },
      lm2: { name: "Impaling Strike Proficiency", desc: "Bleeds for longer, now applies 2 vulnerable as well.\nNow applies 3 bleeding and 2 vulnerable. The vulnerable is applied before you deal damage, meaning you receive the vulnerable bonus if the enemy doesn't have the status." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Deep Focus",                 desc: "Increased proc chance for enchantments passively.\nThis increases their chance by approximately 25%." },
      cm2: { name: "Simple Domain Proficiency",  desc: "Simple Domain's Taunt now lasts 5 turns instead of 2. Cooldown reduced from 6 turns to 4 turns." },
      r1:  { name: "Speed Node" }, r2:  { name: "Speed Node" },
      r3:  { name: "Speed Node" }, r4:  { name: "Speed Node" },
      r5:  { name: "Speed Node" }, r6:  { name: "Speed Node" },
      r7:  { name: "Speed Node" }, r8:  { name: "Speed Node" },
      r9:  { name: "Speed Node" },
      rm1: { name: "Parry Master",               desc: "Parry is now guaranteed at base, so this mastery no longer changes the proc chance. Mastery damage increased to 12 base damage on parry." },
      rm2: { name: "Flowing Dance Proficiency",  desc: "Increased speed scaling, now deals bonus damage and turns a tinge of red against bleeding targets.\nChanges the SPD scaling to SPD/50 (STR/75 stays). The bleeding buff does not work." },
    }
  },
  "Berserker (Ch)": {
    branches: { red: "Speed", green: "Strength", blue: "Endurance" },
    branchStats: { shared: "lck", red: "spd", green: "str", blue: "end" },
    branchMultipliers: { green: 1.15 },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "The Big Sword",             desc: "Increased strike damage from 20% to 40% and get lifesteal on strikes.\nThe lifesteal is 7.5%. You are required to have a greatsword to get the damage buff, the lifesteal is always active on strikes." },
      lm2: { name: "Carnage Proficiency",        desc: "Now applies 2 weakened at the end, deals 20% more damage if the target is weakened and gives a 15% dmg buff for 2 turns if you are below 40%.\nThis applies 2 weakened on the first hit, if the opponent is weakened you gain no extra damage.\nIf you are under 40% you will gain a 15% damage buff before carnage deals damage, however this only lasts 1 turn after carnage is used." },
      c1:  { name: "Strength Node" }, c2a: { name: "Strength Node" },
      c2b: { name: "Strength Node" }, c3a: { name: "Strength Node" },
      c4:  { name: "Strength Node" }, c5a: { name: "Strength Node" },
      c5b: { name: "Strength Node" },
      cm1: { name: "Berserkin Time",             desc: "Increased bloodlust's dmg increase per stack from 10% to 15% and makes it give a damage resistance and regen buff per stack.\nEvery stack of bloodlust now grants 5% DR, this stacks additively up to 16 times totaling 80% DR.\nYou additionally get +1 regen per bloodlust stack, capping at +10 passive regen at 10 stacks.\nYour bloodlust damage now diminishes after 5+ stacks and remains this way indefinitely for the fight. This heal can be affected by outgoing healing and Blessing of Life from Way of Life." },
      cm2: { name: "Head Splitter Proficiency",  desc: "Head Splitter's scaling becomes STR/75. Now deals adjacent damage and deals 30% extra damage to low health targets. Adjacent enemies now take damage. Grants 1 Bloodlust stack on use.\nThis attack becomes fully AoE, dealing full damage to all other enemies and applying 2 vulnerable to all enemies.\nOther enemies hit can be crit or have factors such as inferno triggered on them.\nThis grants you a permanent Bloodlust stack." },
      r1:  { name: "Endurance Node" }, r2:  { name: "Endurance Node" },
      r3:  { name: "Endurance Node" }, r4:  { name: "Endurance Node" },
      r5:  { name: "Endurance Node" }, r6:  { name: "Endurance Node" },
      r7:  { name: "Endurance Node" }, r8:  { name: "Endurance Node" },
      r9:  { name: "Endurance Node" },
      rm1: { name: "Intense Rage",               desc: "Increased the damage buff at low hp from 40% to 60% and now it also gives an energy gain buff.\nThe low HP buff comes from reaching 30% hp. The energy gain buff is granted when you attack while below 30% but is lost if you attack while above 30% hp." },
      rm2: { name: "Rage Empower Proficiency",   desc: "Buffed dmg buff lasts 1 turn longer. Now gives an energy buff as well.\nThe ingame description is outdated — this move now grants an extra 10% damage multiplicative with the base rage empower buff and Death Defy. The Death Defy effect can only activate once per fight.\nIMPORTANT: Currently this move makes the health consumption damage buff worse than base Rage Empower (~10% instead of the intended 65%).\nDeath Defy: If you ever take fatal damage, instead survive at low hp. This lasts until Rage Empower ends — if triggered on turn 1, it can still trigger on turn 2. After used, future casts of Rage Empower will not grant Death Defy for the duration of the fight." },
    }
  },
  "Elementalist (Or)": {
    branches: { red: "Speed", green: "Arcane", blue: "Endurance" },
    branchStats: { shared: "lck", red: "spd", green: "arc", blue: "end" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Energy Manipulator",         desc: "Add +.0375 / 3.75% to your ATKP per energy you have, up to .225 / 22.5% ATKP at 6 energy.\nThis buff is based on your current energy, not the energy you had before casting a move." },
      lm2: { name: "Blaze Proficiency",           desc: "Guarantees Burning (6T), additionally applying Vulnerable (3T) and also doubles the ATKP bonus if you attack a burning enemy.\nThis move now always deals 15% extra damage. It gains an additional 15% damage buff against burning opponents, totaling 30%.\nYour move becomes fully AoE (all opponents), and has a new animation with blue fires." },
      c1:  { name: "Arcane Node" }, c2a: { name: "Arcane Node" },
      c2b: { name: "Arcane Node" }, c3a: { name: "Arcane Node" },
      c4:  { name: "Arcane Node" }, c5a: { name: "Arcane Node" },
      c5b: { name: "Arcane Node" },
      cm1: { name: "Elemental Defense",           desc: "When hit by an Arcane, Nature or Fire attack, you have a 50% chance to gain +1 NRG. This can only happen once per attack.\nActually triggers on Holy, Fire, Magic or Nature type attacks. This can happen more than once per attack." },
      cm2: { name: "Lightning Crash Proficiency", desc: "Your lightning turns purple, guaranteed stuns and becomes more violent and damaging if the target is burning.\nGrants a 35% damage increase against burning opponents." },
      r1:  { name: "Endurance Node" }, r2:  { name: "Endurance Node" },
      r3:  { name: "Endurance Node" }, r4:  { name: "Endurance Node" },
      r5:  { name: "Endurance Node" }, r6:  { name: "Endurance Node" },
      r7:  { name: "Endurance Node" }, r8:  { name: "Endurance Node" },
      r9:  { name: "Endurance Node" },
      rm1: { name: "Element Mastery",             desc: "When you use an Arcane, Nature or Fire attack, raise your ATKP by .15 before attacking.\nActually grants a 15% damage buff to all magic, fire, nature, holy, dark and ice type attacks." },
      rm2: { name: "Gale Uplift Proficiency",     desc: "Dodging an attack while Gale Uplift is active grants you 1 NRG. You can only gain 2 NRG max from dodging per round.\nThis only grants energy on the autododge." },
    }
  },
  "Hexer (N)": {
    branches: { red: "Speed", green: "Arcane", blue: "Luck" },
    branchStats: { shared: "end", red: "spd", green: "arc", blue: "lck" },
    nodes: {
      s1:  { name: "Endurance Node" }, s2:  { name: "Endurance Node" },
      s3:  { name: "Endurance Node" }, s4:  { name: "Endurance Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Strategist",                  desc: "Gain 5% DR per negative effect status applied to you at all times.\nThe defense buff is per unique status effect and can stack." },
      lm2: { name: "Abyss Anchor Proficiency",    desc: "Abyss Anchor is now AoE.\nApplies 5 vulnerable and 4 weakened on cast onto the target." },
      c1:  { name: "Arcane Node" }, c2a: { name: "Arcane Node" },
      c2b: { name: "Arcane Node" }, c3a: { name: "Arcane Node" },
      c4:  { name: "Arcane Node" }, c5a: { name: "Arcane Node" },
      c5b: { name: "Arcane Node" },
      cm1: { name: "Status Master",               desc: "Grants you 10X% chance to gain energy on the start of your turn, X is equal to how many statuses you have on yourself currently." },
      cm2: { name: "Dark Glare Proficiency",      desc: "Decreases Dark Glare energy cost by 1." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "Delayed Hex",                 desc: "When an ally/summon dies, the attacker that did it gets 2 hexed.\nThe effects won't apply to other teammates' summons, only applies hex to the person who kills the summon." },
      rm2: { name: "Inverse Abyss Proficiency",   desc: "When proc'd the caster gains +1 energy and the enemy team is given bonus debuffs.\nApplies 3 statuses with 3 stacks on proc onto whoever attempts to debuff the player, can apply any player-based status excluding hex, stun and heavy stun. It won't bypass boss immunities to statuses." },
    }
  },
  "Necromancer (Ch)": {
    branches: { red: "Speed", green: "Arcane", blue: "Endurance" },
    branchStats: { shared: "lck", red: "spd", green: "arc", blue: "end" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Death Edge", desc: "Use up 2 Umbral Spheres to call another skeleton while Call Skeleton is on cooldown, which restarts the cooldown. Up to twice." },
      lm2: { name: "Call Skeleton Proficiency", desc: "Use up an Umbral Sphere to make your next Call Skeleton raise a Dark Skeleton: +30% damage, but 90% of the health and -2.5% regen. 7 turn cooldown." },
      c1:  { name: "Arcane Node" }, c2a: { name: "Arcane Node" },
      c2b: { name: "Arcane Node" }, c3a: { name: "Arcane Node" },
      c4:  { name: "Arcane Node" }, c5a: { name: "Arcane Node" },
      c5b: { name: "Arcane Node" },
      cm1: { name: "Life Absorption", desc: "Your summons gain 10% lifesteal that heals themselves. 10% of that healing is given back to you." },
      cm2: { name: "Darklight Drain Proficiency", desc: "Darklight Drain gives your active summons +10% damage, up to 25%. It also enrages them for 2 turns: the bonus and its cap become 1.4 times as high (14%, up to 35%) and they take 10% more damage." },
      r1:  { name: "Endurance Node" }, r2:  { name: "Endurance Node" },
      r3:  { name: "Endurance Node" }, r4:  { name: "Endurance Node" },
      r5:  { name: "Endurance Node" }, r6:  { name: "Endurance Node" },
      r7:  { name: "Endurance Node" }, r8:  { name: "Endurance Node" },
      r9:  { name: "Endurance Node" },
      rm1: { name: "Final Goodbye", desc: "Darklight Drain can target yourself. It deals 25% of its damage to you, and heals as if it had dealt 150%." },
      rm2: { name: "Raise Dead Proficiency", desc: "Raise Dead cooldown reduced to 12 turns and it no longer makes you Cursed. The ally takes no damage for 2 turns, and Umbral Spheres count for 25% more." },
    }
  },
  "Ranger (Or)": {
    branches: { red: "Arcane", green: "Speed", blue: "Luck" },
    branchStats: { shared: "end", red: "arc", green: "spd", blue: "lck" },
    branchMultipliers: { red: 1.15 },
    nodes: {
      s1:  { name: "Endurance Node" }, s2:  { name: "Endurance Node" },
      s3:  { name: "Endurance Node" }, s4:  { name: "Endurance Node" },
      l1:  { name: "Arcane Node" }, l2:  { name: "Arcane Node" },
      l3:  { name: "Arcane Node" }, l4:  { name: "Arcane Node" },
      l5:  { name: "Arcane Node" }, l6:  { name: "Arcane Node" },
      l7:  { name: "Arcane Node" }, l8:  { name: "Arcane Node" },
      l9:  { name: "Arcane Node" },
      lm1: { name: "Nature's Wrath",              desc: "Verdant Archer's damage buff is increased.\nDoubles the damage buffs from Verdant Archer from 15% to 30% per stack. The stacks have no cap.\nThe buff now lasts 1 more turn." },
      lm2: { name: "Flourish Proficiency",        desc: "Increase aggro buff to 100% and increases speed buff.\nAggro buff is currently bugged. Speed is increased by a flat 48 while using Flourish instead of the previous 25." },
      c1:  { name: "Speed Node" }, c2a: { name: "Speed Node" },
      c2b: { name: "Speed Node" }, c3a: { name: "Speed Node" },
      c4:  { name: "Speed Node" }, c5a: { name: "Speed Node" },
      c5b: { name: "Speed Node" },
      cm1: { name: "Lightspeed",                  desc: "Verdant Archer now also grants a Speed buff equal to 10% of your Arcane stat for 3 turns.\nIt triggers on every Verdant Archer proc (a critical hit or a dodge). It no longer grants a stacking autododge chance." },
      cm2: { name: "Stinger Proficiency",         desc: "Initial stab now applies Sundered.\nThe vulnerable/poison is replaced with sundered. The sunder is applied on the opening stab of the attack." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "Enrichment Proficiency",      desc: "Now additionally heals the target with the heal scaling on ARC and SPD.\nInitial heal only scales off ARC; target will now heal an extra 15% of their total HP per turn." },
      rm2: { name: "Perennial Canopy Proficiency", desc: "Increases its duration to 6 turns." },
    }
  },
  "Rogue (N)": {
    branches: { red: "Strength", green: "Speed", blue: "Luck" },
    branchStats: { shared: "end", red: "str", green: "spd", blue: "lck" },
    nodes: {
      s1:  { name: "Endurance Node" }, s2:  { name: "Endurance Node" },
      s3:  { name: "Endurance Node" }, s4:  { name: "Endurance Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Trapper",                     desc: "You can now place poison traps on allies. Poison trap now inflicts half the poison to the entire enemy team, normal amount to the person it proc'd on." },
      lm2: { name: "Poison Trap Proficiency",     desc: "The final proc of poison trap now creates a more violent burst of poison, dealing more damage and applying 2 weakened and 2 vulnerable." },
      c1:  { name: "Speed Node" }, c2a: { name: "Speed Node" },
      c2b: { name: "Speed Node" }, c3a: { name: "Speed Node" },
      c4:  { name: "Speed Node" }, c5a: { name: "Speed Node" },
      c5b: { name: "Speed Node" },
      cm1: { name: "Vital Strike",                desc: "Attacks against bleeding enemies deal 20% more damage." },
      cm2: { name: "Dagger Spread Proficiency",   desc: "Your daggers are now poison tipped and inflict 2 poisoned. Enemies killed by Dagger Spread create a burst of poison, dealing small damage to the entire enemy team." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "Looter",                      desc: "Killing an enemy now gives you stacking luck and speed buffs for the rest of the battle." },
      rm2: { name: "Slash Barrage Proficiency",   desc: "If the target is poisoned, it deals extra damage and inflicts 2 sundered." },
    }
  },
  "Assassin (Ch)": {
    branches: { red: "Luck", green: "Endurance", blue: "Strength" },
    branchStats: { shared: "spd", red: "lck", green: "end", blue: "str" },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Luck Node" }, l2:  { name: "Luck Node" },
      l3:  { name: "Luck Node" }, l4:  { name: "Luck Node" },
      l5:  { name: "Luck Node" }, l6:  { name: "Luck Node" },
      l7:  { name: "Luck Node" }, l8:  { name: "Luck Node" },
      l9:  { name: "Luck Node" },
      lm1: { name: "Shadow Master",               desc: "All attacks dealt while invisible now deal 30% more damage. (Doesn't stack with Stealth Strike's buff)\nActually works with Stealth Strike's buff despite the description. Also stacks multiplicatively with Shadow Form's innate damage buff.", upgrades: "Shadow Form" },
      lm2: { name: "Shadow Form Proficiency",     desc: "Now makes your next attack apply 2 sundered and 3 poison.\nThese statuses are applied before the damage is dealt." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Toxic Vitality",              desc: "Auto dodging an attack now causes you to fire off a poison dagger at your attacker, dealing a small amount of damage and inflicting 3 poisoned." },
      cm2: { name: "Poison Fan Proficiency",      desc: "If the target is already poisoned, it deals 15% more damage and applies 10 poison." },
      r1:  { name: "Strength Node" }, r2:  { name: "Strength Node" },
      r3:  { name: "Strength Node" }, r4:  { name: "Strength Node" },
      r5:  { name: "Strength Node" }, r6:  { name: "Strength Node" },
      r7:  { name: "Strength Node" }, r8:  { name: "Strength Node" },
      r9:  { name: "Strength Node" },
      rm1: { name: "Risk Taker",                  desc: "Increases the chance to auto dodge with shadow while below 40% max health." },
      rm2: { name: "Stealth Strike Proficiency",  desc: "Stealth Strike takes away half of the target's Poison for a buff (its size is not known yet). The Poison taken away is capped at 30 stacks." },
    }
  },
  "Monk (Or)": {
    branches: { red: "Speed", green: "Strength", blue: "Endurance" },
    branchStats: { shared: "lck", red: "spd", green: "str", blue: "end" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Holy Protection",             desc: "Blocking melee attacks while over 90% HP creates a pulse of light that deals 5 damage (scales with STR) to the attacker." },
      lm2: { name: "Blazing Barrage Proficiency", desc: "The attack now deals 20% increased damage and applies 2 blinded if the target is burning." },
      c1:  { name: "Strength Node" }, c2a: { name: "Strength Node" },
      c2b: { name: "Strength Node" }, c3a: { name: "Strength Node" },
      c4:  { name: "Strength Node" }, c5a: { name: "Strength Node" },
      c5b: { name: "Strength Node" },
      cm1: { name: "Heated Recovery",             desc: "Attacks against burning enemies have 5% lifesteal." },
      cm2: { name: "Flame Drop Proficiency",      desc: "Base damage increased by 25%. Gains another 4% per absorbed burn stack, up to 40% (max 10 stacks)." },
      r1:  { name: "Endurance Node" }, r2:  { name: "Endurance Node" },
      r3:  { name: "Endurance Node" }, r4:  { name: "Endurance Node" },
      r5:  { name: "Endurance Node" }, r6:  { name: "Endurance Node" },
      r7:  { name: "Endurance Node" }, r8:  { name: "Endurance Node" },
      r9:  { name: "Endurance Node" },
      rm1: { name: "Holy Mantra Proficiency",     desc: "If the 1 resist from Holy Mantra is proc'd while the defense buff is active, it creates a pulse of healing on the target that recovers 15% HP." },
      rm2: { name: "Fire Sutra Proficiency",      desc: "Targets buffed with Fire Sutra now have immunity to the effects of burning, ghostflame, and inferno, and increased chance to proc burning." },
    }
  },
  "Brawler (N)": {
    branches: { red: "Speed", green: "Strength", blue: "Luck" },
    branchStats: { shared: "end", red: "spd", green: "str", blue: "lck" },
    branchMultipliers: { green: 1.15 },
    nodes: {
      s1:  { name: "Endurance Node" }, s2:  { name: "Endurance Node" },
      s3:  { name: "Endurance Node" }, s4:  { name: "Endurance Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Oppression",                  desc: "Passively deal 5% more damage per status effect on the target.\nFor each unique status effect on the opponent, increase your damage by 5%. Caps at 5 unique statuses, totaling a 25% damage buff." },
      lm2: { name: "Burst Combo Proficiency",     desc: "Now inflicts 2 sundered if the target is vulnerable.\nThe 2 turns of Sunder are applied even on dodge (?)." },
      c1:  { name: "Strength Node" }, c2a: { name: "Strength Node" },
      c2b: { name: "Strength Node" }, c3a: { name: "Strength Node" },
      c4:  { name: "Strength Node" }, c5a: { name: "Strength Node" },
      c5b: { name: "Strength Node" },
      cm1: { name: "Impact Variance",             desc: "The Crusher passive now also applies to weakened, blinded and/or hexed enemies.\nCrusher's bonus damage towards Vulnerable enemies now applies to these statuses as well. Does not stack with the base Crusher Vulnerable damage bonus." },
      cm2: { name: "Crushing Strike Proficiency", desc: "If the target has vulnerable or weakened, the blow is more devastating, dealing 20% more damage and applying 2 bleeding and 2 blinded.\nIf blocked, still applies 2 turns of Bleeding and Blinded." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "Adrenaline",                  desc: "While below 50% HP, gain 10% DR.\nThis DR is removed if you are above 50% MaxHP. This buff is non-visual, similar to Bruiser." },
      rm2: { name: "Party Table Proficiency",     desc: "Now hits all enemies (Full AoE).\nDeals full damage to every target. Damage to the extra targets can critically strike and trigger special effects such as Inferno's burn application." },
    }
  },
  "Darkwraith (Ch)": {
    branches: { red: "Luck", green: "Endurance", blue: "Arcane" },
    branchStats: { shared: "spd", red: "lck", green: "end", blue: "arc" },
    branchMultipliers: { green: 1.15 },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Luck Node" }, l2:  { name: "Luck Node" },
      l3:  { name: "Luck Node" }, l4:  { name: "Luck Node" },
      l5:  { name: "Luck Node" }, l6:  { name: "Luck Node" },
      l7:  { name: "Luck Node" }, l8:  { name: "Luck Node" },
      l9:  { name: "Luck Node" },
      lm1: { name: "Dark Generation",             desc: "While below 75% HP, gain 2 orbs when you would normally get 1." },
      lm2: { name: "Dark Smite Proficiency",      desc: "Increases bonus crit chance to +50%, gives an extra orb if the enemy is stunned, hexed or cursed.\nThe 50% crit chance increase adds to the base 25%, leading to a 75% total crit chance increase with Dark Smite. Applies 1 cursed stack per hit, totaling 4 cursed stacks." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Cursed Fists",                desc: "Your strikes now have +20% increased crit chance and apply 1 cursed. All Darkwraith and Darkbeast skills do 10% more damage.\nThe strikes mentioned refer to Gilded Strike and Strike. Other moves may also be included but are mostly unknown." },
      cm2: { name: "Darkcore Eruption Proficiency", desc: "At max stacks it now inflicts 2 hexed and recovers 10% HP to the user.\nMax stacks refers to having 6 darkcores." },
      r1:  { name: "Arcane Node" }, r2:  { name: "Arcane Node" },
      r3:  { name: "Arcane Node" }, r4:  { name: "Arcane Node" },
      r5:  { name: "Arcane Node" }, r6:  { name: "Arcane Node" },
      r7:  { name: "Arcane Node" }, r8:  { name: "Arcane Node" },
      r9:  { name: "Arcane Node" },
      rm1: { name: "Overcore",                    desc: "Whenever you land a critical hit at max Darkcores (6), empower your Darkbeast's next attack.\nAt max Darkcores, critical hits are upgraded to the next tier (visible by the crit colour) — each tier adds +1 to crit damage (e.g. 2x crit → 3x).\nYour Darkbeast's next move is enhanced:\nPounce: Applies 2 bleed, base damage → 8.\nVoid Bite: Lifesteal → 40%, base damage → 14.\nShade Roar: Applies 2 sunder, base damage → 12." },
      rm2: { name: "Call Darkbeast Proficiency",  desc: "Your Darkbeast's Void Bite now inflicts 2 weakened and 2 vulnerable and gets a damage buff and energy gain buff at 5+ orbs.\nThe statuses are always applied regardless of darkcores consumed. Energy gain and damage buff are suspected to be bugged." },
    }
  },
  "Saint (Or)": {
    branches: { red: "Endurance", green: "Arcane", blue: "Speed" },
    branchStats: { shared: "lck", red: "end", green: "arc", blue: "spd" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Endurance Node" }, l2:  { name: "Endurance Node" },
      l3:  { name: "Endurance Node" }, l4:  { name: "Endurance Node" },
      l5:  { name: "Endurance Node" }, l6:  { name: "Endurance Node" },
      l7:  { name: "Endurance Node" }, l8:  { name: "Endurance Node" },
      l9:  { name: "Endurance Node" },
      lm1: { name: "Piercing Grace",              desc: "Cursed only negates 75% of your healing instead of 100%.\nA larger heal value results in less heal received — different healing moves vary in how much % is negated." },
      lm2: { name: "Holy Grace Proficiency",      desc: "Now grants a 25% buff to regen for 3 turns." },
      c1:  { name: "Arcane Node" }, c2a: { name: "Arcane Node" },
      c2b: { name: "Arcane Node" }, c3a: { name: "Arcane Node" },
      c4:  { name: "Arcane Node" }, c5a: { name: "Arcane Node" },
      c5b: { name: "Arcane Node" },
      cm1: { name: "All For One",                 desc: "Increases HP Regen (doubled), increases incoming healing by 40%, gain 20% lifesteal on attacks." },
      cm2: { name: "Light Burst Proficiency",     desc: "Damage increased by 30%, now inflicts 2 weakened and 2 vulnerable and gives you 2% regeneration for 2 turns.\nRegen increases by 0.75×(base regen)×(enemies hit), stacking on top of base regen. Persists through encounters but resets on reset/leave." },
      r1:  { name: "Speed Node" }, r2:  { name: "Speed Node" },
      r3:  { name: "Speed Node" }, r4:  { name: "Speed Node" },
      r5:  { name: "Speed Node" }, r6:  { name: "Speed Node" },
      r7:  { name: "Speed Node" }, r8:  { name: "Speed Node" },
      r9:  { name: "Speed Node" },
      rm1: { name: "One For All",                 desc: "Reduced damage by 30%, increased outgoing healing by 50%, increased regen buff on Graceful Returns.\nOutgoing healing increase is multiplicative and affects all outgoing healing. Graceful Returns regen boost is doubled from 7.5% to 15%." },
      rm2: { name: "Cleansing Prayer Proficiency", desc: "Now gives 1 resist and a 5% DR buff for 2 turns." },
    }
  },
  "Lancer (N)": {
    branches: { red: "Speed", green: "Endurance", blue: "Strength" },
    branchStats: { shared: "lck", red: "spd", green: "end", blue: "str" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Speed Node" }, l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" }, l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" }, l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" }, l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Jolting Dodges",              desc: "Now fires a shockwave when dodging ranged attacks." },
      lm2: { name: "Rallying Shout Proficiency",  desc: "Apply 4T Taunt to all enemies and give all allies Shield HP equal to 5% of your max HP." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Overload",                    desc: "Poised Slayer also grants you a 5% Strength Buff." },
      cm2: { name: "Discharge Proficiency",       desc: "Fires 4 smaller lightning projectiles that can hit the same target. First hit at full damage, second at 38%, subsequent hits at 1/3 damage.\nAlso applies 2 Weakened per hit." },
      r1:  { name: "Strength Node" }, r2:  { name: "Strength Node" },
      r3:  { name: "Strength Node" }, r4:  { name: "Strength Node" },
      r5:  { name: "Strength Node" }, r6:  { name: "Strength Node" },
      r7:  { name: "Strength Node" }, r8:  { name: "Strength Node" },
      r9:  { name: "Strength Node" },
      rm1: { name: "Cell Charge",                 desc: "Blocking/Dodging now charges the 50% damage boost. Blocking gives more charge, requiring 10 blocks or 20 dodges.\nMeditating/Blocking/Dodging builds stacks. Use Discharge and Empowered Pierce to consume stacks for up to 50% more damage. 3 Meditates to max stacks." },
      rm2: { name: "Empowering Pierce Proficiency", desc: "Landing the attack now buffs you with a 25% speed buff and 10% DR for 2 turns." },
    }
  },
  "Impaler (Ch)": {
    branches: { red: "Strength", green: "Arcane", blue: "Endurance" },
    branchStats: { shared: "spd", red: "str", green: "arc", blue: "end" },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Blood Mastery",               desc: "Increases the cap of Bloody Berserker's buff to 20 stacks.\nCaps at 5 statuses for a total 25% damage bonus. (Currently does nothing due to passive revert.)" },
      lm2: { name: "Rending Barrage Proficiency", desc: "Increases your ATKP based on combined Bleeding stacks on both you and your target: +0.025 / 2.5% per stack, up to +0.25 / 25% at 10 stacks." },
      c1:  { name: "Arcane Node" }, c2a: { name: "Arcane Node" },
      c2b: { name: "Arcane Node" }, c3a: { name: "Arcane Node" },
      c4:  { name: "Arcane Node" }, c5a: { name: "Arcane Node" },
      c5b: { name: "Arcane Node" },
      cm1: { name: "Lasting Life",                desc: "Increases Deranged Fighter's incoming healing buff to 2.5%." },
      cm2: { name: "Bloody Burst Proficiency",    desc: "Fires 3 shards instead of 2.\nReduces self-damage from 8.25% to 5.5% HP, increases self-applied bleed from 2 to 3 turns, and increases shard damage by 50%. The extra hit does not work." },
      r1:  { name: "Endurance Node" }, r2:  { name: "Endurance Node" },
      r3:  { name: "Endurance Node" }, r4:  { name: "Endurance Node" },
      r5:  { name: "Endurance Node" }, r6:  { name: "Endurance Node" },
      r7:  { name: "Endurance Node" }, r8:  { name: "Endurance Node" },
      r9:  { name: "Endurance Node" },
      rm1: { name: "Siphoning",                   desc: "Attacks against bleeding enemies have 5% lifesteal." },
      rm2: { name: "Blood Eruption Proficiency",  desc: "Increases Blood Eruption's scaling to STR/65 + ARC/65. Additionally increases your ATKP by 0.2 / 20% for 3 turns. All enemies that attack you will also have their ATKP increased by 0.2 / 20% for 3 turns.\nYou gain a 20% damage buff while also taking 20% more damage." },
    }
  },
  "Lionheart (N)": {
    branches: { red: "Strength", green: "Endurance", blue: "Speed" },
    branchStats: { shared: "lck", red: "str", green: "end", blue: "spd" },
    nodes: {
      s1:  { name: "Luck Node" }, s2:  { name: "Luck Node" },
      s3:  { name: "Luck Node" }, s4:  { name: "Luck Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Prideful Heart",              desc: "Torrefy will now allow you to select an ally to take an additional 20% of the damage they would have taken until your next turn. This stacks with Torrefy's base mechanics." },
      lm2: { name: "Daybreak Proficiency",        desc: "Gain 10 temporary Courage stacks which last for 3 turns. These can go over the Courage cap." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Courageous Heart",            desc: "You now permanently have 5 Courage stacks for the entire fight. These are still affected by Courage scaling." },
      cm2: { name: "Benumb Proficiency",          desc: "If an ally would receive a status effect while this move is active, redirect it towards you instead (once per ally for the duration). Every unique status effect on you as this move ends grants 2% of MaxHP as Regeneration for 4 turns. This regen does not scale." },
      r1:  { name: "Speed Node" }, r2:  { name: "Speed Node" },
      r3:  { name: "Speed Node" }, r4:  { name: "Speed Node" },
      r5:  { name: "Speed Node" }, r6:  { name: "Speed Node" },
      r7:  { name: "Speed Node" }, r8:  { name: "Speed Node" },
      r9:  { name: "Speed Node" },
      rm1: { name: "Puristic Heart",              desc: "Activating Torrefy will decrease the effectiveness of your defense buffs by 50% and convert a portion of that defense into a MaxHP regen buff. Lasts 3 turns and stacks multiplicatively with itself." },
      rm2: { name: "Cauterisation Proficiency",   desc: "Sets the duration of all stored damage from Vulcanised Vigor back to 3 turns when this move ends. Gaining DR while this move is active will now heal you for 3% of MaxHP immediately instead of being nullified. This heal does not scale." },
    }
  },
  "Citadel (Or)": {
    branches: { red: "Strength", green: "Endurance", blue: "Luck" },
    branchStats: { shared: "spd", red: "str", green: "end", blue: "lck" },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Strength Node" }, l2:  { name: "Strength Node" },
      l3:  { name: "Strength Node" }, l4:  { name: "Strength Node" },
      l5:  { name: "Strength Node" }, l6:  { name: "Strength Node" },
      l7:  { name: "Strength Node" }, l8:  { name: "Strength Node" },
      l9:  { name: "Strength Node" },
      lm1: { name: "Grand Guard",               desc: "Having 40% or more DR grants you a holy blessing, giving 10% more damage and converting any future resisted damage into more damage buffs at half the rate of Sonority. This effect disappears if you go under 40% DR." },
      lm2: { name: "Crucible Proficiency",       desc: "Before attacking, grant yourself a singular damage buff that is equal to your current defense buffs combined, lasting for 2 turns. This includes the defense buff from Crucible." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Luminescent Oath",           desc: "Any effects which negate your DR are half as effective as they are usually. Guarding now grants you a 75% DR buff instead of a 50% DR buff." },
      cm2: { name: "Blinding Vow Proficiency",   desc: "When the caster takes damage, the affected unit now gains a defence buff equal to the damage buff gained. Defense gained through Sonority will now fully ignore defense negation." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "Sacrare",                    desc: "If you are guarding while above 80% HP, absorb 25% of the damage all of your non-summon allies take. Going under 80% HP while guarding will remove the damage absorption effect." },
      rm2: { name: "Sanctified Protection Proficiency", desc: "While this move is active, store all your damage as holy energy. When the duration of this move ends, let out a healing burst, restoring the health of all linked allies and yourself by the value of 50% of the damage you had taken throughout the duration. This healing scales on incoming and outgoing." },
    }
  },
  "Arbiter (N)": {
    branches: { red: "Arcane", green: "Endurance", blue: "Luck" },
    branchStats: { shared: "spd", red: "arc", green: "end", blue: "lck" },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Arcane Node" }, l2:  { name: "Arcane Node" },
      l3:  { name: "Arcane Node" }, l4:  { name: "Arcane Node" },
      l5:  { name: "Arcane Node" }, l6:  { name: "Arcane Node" },
      l7:  { name: "Arcane Node" }, l8:  { name: "Arcane Node" },
      l9:  { name: "Arcane Node" },
      lm1: { name: "Weight of Sin",               desc: "When you trigger Karma, inflict Pressure stacks equal to half of the stacks consumed by Karma's activation." },
      lm2: { name: "Litigate Proficiency",        desc: "Will now force trigger Karma if there is any on the opponent regardless of base damage. When triggering Karma with this move, do not consume stacks. Instead, apply 1 weakened and 1 vulnerable for every stack of Karma that would have been consumed." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Tetradeath",                  desc: "Every 4 negative status effects you inflict onto an enemy will additionally curse them, inflicting 1 Karma." },
      cm2: { name: "Injunction Proficiency",      desc: "Now has a base damage of 5. If this move applies over 4 negative status effects, it does not consume Karma." },
      r1:  { name: "Luck Node" }, r2:  { name: "Luck Node" },
      r3:  { name: "Luck Node" }, r4:  { name: "Luck Node" },
      r5:  { name: "Luck Node" }, r6:  { name: "Luck Node" },
      r7:  { name: "Luck Node" }, r8:  { name: "Luck Node" },
      r9:  { name: "Luck Node" },
      rm1: { name: "The Bell Tolls",              desc: "When you activate Karma, it lasts an additional 2 turns." },
      rm2: { name: "Pronouncement Proficiency",   desc: "Decrease this move's CD by 1 for every 5 stacks of Karma on the target." },
    }
  },
  // Apostate (Ch), 2026-12-03: Speed start, Luck left, Endurance middle, Strength right.
  // From a player's report and the in-game cards (2026-12-25).
  "Peacekeeper (Or)": {
    branches: { red: "Speed", green: "Luck", blue: "Arcane" },
    branchStats: { shared: "end", red: "spd", green: "lck", blue: "arc" },
    branchMultipliers: { blue: 1.15 },
    nodes: {
      s1:  { name: "Endurance Node" },
      s2:  { name: "Endurance Node" },
      s3:  { name: "Endurance Node" },
      s4:  { name: "Endurance Node" },
      l1:  { name: "Speed Node" },
      l2:  { name: "Speed Node" },
      l3:  { name: "Speed Node" },
      l4:  { name: "Speed Node" },
      l5:  { name: "Speed Node" },
      l6:  { name: "Speed Node" },
      l7:  { name: "Speed Node" },
      l8:  { name: "Speed Node" },
      l9:  { name: "Speed Node" },
      lm1: { name: "Seekers+++", desc: "Your Holy Seeker cap goes up to 8. Attacks have a 50% chance per NRG they cost to give an extra Seeker." },
      lm2: { name: "Holy-Blitz Proficiency", desc: "Each hit of Holy-Blitz gives 1 Holy Seeker. Its base damage per arrow goes up to 3." },
      c1:  { name: "Luck Node" },
      c2a: { name: "Luck Node" },
      c2b: { name: "Luck Node" },
      c3a: { name: "Luck Node" },
      c4:  { name: "Luck Node" },
      c5a: { name: "Luck Node" },
      c5b: { name: "Luck Node" },
      cm1: { name: "Resourceful Seekers", desc: "When you fire Seekers, you have a 33.3% chance per Seeker fired to get one back." },
      cm2: { name: "Sun Sigil Proficiency", desc: "If Sun Sigil is detonated while you have 4 or more Holy Seekers, a new Sigil is placed on the target right away. It can go off from your next turn." },
      r1:  { name: "Arcane Node" },
      r2:  { name: "Arcane Node" },
      r3:  { name: "Arcane Node" },
      r4:  { name: "Arcane Node" },
      r5:  { name: "Arcane Node" },
      r6:  { name: "Arcane Node" },
      r7:  { name: "Arcane Node" },
      r8:  { name: "Arcane Node" },
      r9:  { name: "Arcane Node" },
      rm1: { name: "P-Seekers", desc: "The base proc coefficient of Holy Seekers goes from 0.5 to 0.75." },
      rm2: { name: "Heaven Piercer Proficiency", desc: "Heaven Piercer no longer fires on use. Charge it up to 3 times: +10% damage and +1 bounce per charge. The first charge comes from casting it, the next two from Meditating. It fires at max charge, or early if you recast it." },
    }
  },
  "Apostate (Ch)": {
    branches: { red: "Luck", green: "Endurance", blue: "Strength" },
    branchStats: { shared: "spd", red: "lck", green: "end", blue: "str" },
    nodes: {
      s1:  { name: "Speed Node" }, s2:  { name: "Speed Node" },
      s3:  { name: "Speed Node" }, s4:  { name: "Speed Node" },
      l1:  { name: "Luck Node" }, l2:  { name: "Luck Node" },
      l3:  { name: "Luck Node" }, l4:  { name: "Luck Node" },
      l5:  { name: "Luck Node" }, l6:  { name: "Luck Node" },
      l7:  { name: "Luck Node" }, l8:  { name: "Luck Node" },
      l9:  { name: "Luck Node" },
      lm1: { name: "Bloodless Body",              desc: "Whenever you cast an attack, lose 5% of your max HP and give your team and yourself 2% of your max HP as regen for their next turn. This self-damage is not lethal and can trigger Imminence." },
      lm2: { name: "Tri-Reverberation Proficiency", desc: "The first hit now also grants you 1 Resonance. When you swap forms, lower this move's cooldown by 1." },
      c1:  { name: "Endurance Node" }, c2a: { name: "Endurance Node" },
      c2b: { name: "Endurance Node" }, c3a: { name: "Endurance Node" },
      c4:  { name: "Endurance Node" }, c5a: { name: "Endurance Node" },
      c5b: { name: "Endurance Node" },
      cm1: { name: "Occultism",                   desc: "Every 2nd consecutive turn you attack, gain 1 Resonance." },
      cm2: { name: "Expurgation Proficiency",     desc: "After use, grants you and all allies 1 Resonance. In Paroxysm it is 1 Bloodied instead." },
      r1:  { name: "Strength Node" }, r2:  { name: "Strength Node" },
      r3:  { name: "Strength Node" }, r4:  { name: "Strength Node" },
      r5:  { name: "Strength Node" }, r6:  { name: "Strength Node" },
      r7:  { name: "Strength Node" }, r8:  { name: "Strength Node" },
      r9:  { name: "Strength Node" },
      rm1: { name: "Restless Soul",               desc: "Resonance you gain while in Paroxysm becomes Bloodied. At most 3 Bloodied per Paroxysm can come from this passive." },
      rm2: { name: "Onslaught Proficiency",       desc: "Lowers Onslaught's cost by 1 NRG. For the next 3 turns after using it, you do not lose Bloodied or Resonance." },
    }
  }
};

function getActiveMasteryData() {
  const sup = document.getElementById("super-picker")?.value;
  if (sup && masteryClassData[sup]) return masteryClassData[sup];
  const cls = document.getElementById("class-picker")?.value;
  return cls ? masteryClassData[cls] ?? null : null;
}

function getMasteryStatBonuses() {
  const classData = getActiveMasteryData();
  if (!classData?.branchStats) return {};
  const bonuses = {};
  const multipliers = classData.branchMultipliers ?? {};
  masteryNodes.forEach(n => {
    if (!masteryState[n.id] || n.type === "breakthrough" || n.type === "mastery") return;
    const stat = classData.branchStats[n.branch];
    const mult = multipliers[n.branch] ?? 1;
    if (stat) bonuses[stat] = (bonuses[stat] || 0) + mult;
  });
  return bonuses;
}

const masteryNodeMap = {};

const masteryNodes = [
  // Shared trunk
  { id: "s1",  name: "Node",         type: "node",         branch: "shared", parent: null   },
  { id: "s2",  name: "Node",         type: "node",         branch: "shared", parent: "s1"   },
  { id: "s3",  name: "Node",         type: "node",         branch: "shared", parent: "s2"   },
  { id: "s4",  name: "Node",         type: "node",         branch: "shared", parent: "s3"   },
  // Red (left) branch:
  //   node → [node | node] → [node | node] → breakthrough → [◆Mastery LEFT | node RIGHT] → 2 nodes → breakthrough → node → ◆Mastery
  { id: "l1",   name: "Node",         type: "node",         branch: "red",   parent: "s4"    },
  { id: "l2",   name: "Node",         type: "node",         branch: "red",   parent: "l1"    },
  { id: "l3",   name: "Node",         type: "node",         branch: "red",   parent: "l2"    },
  { id: "l4",   name: "Node",         type: "node",         branch: "red",   parent: "l2"    },
  { id: "l5",   name: "Node",         type: "node",         branch: "red",   parent: ["l3", "l4"]  },
  { id: "lbt1", name: "Breakthrough", type: "breakthrough", branch: "red",   parent: "l5",   shardCost: 1 },
  { id: "l6",   name: "Node",         type: "node",         branch: "red",   parent: "lbt1"  }, // main path node; Mastery links left
  { id: "lm1",  name: "Mastery",      type: "mastery",      branch: "red",   parent: "l6"    }, // side Mastery to the LEFT of l6
  { id: "l7",   name: "Node",         type: "node",         branch: "red",   parent: "l6"    }, // 1st node below l6
  { id: "l8",   name: "Node",         type: "node",         branch: "red",   parent: "l7"    }, // 2nd node below l6
  { id: "lbt2", name: "Breakthrough", type: "breakthrough", branch: "red",   parent: "l8",   shardCost: 1 },
  { id: "l9",   name: "Node",         type: "node",         branch: "red",   parent: "lbt2"  },
  { id: "lm2",  name: "Mastery",      type: "mastery",      branch: "red",   parent: "l9"    },
  // Green (center) branch
  { id: "c1",  name: "Node",         type: "node",         branch: "green",  parent: "s4"   },
  { id: "c2a", name: "Node",         type: "node",         branch: "green",  parent: "c1"   },
  { id: "c2b", name: "Node",         type: "node",         branch: "green",  parent: "c1"   },
  { id: "c3a", name: "Node",         type: "node",         branch: "green",  parent: ["c2a", "c2b"]  },
  { id: "cb1", name: "Breakthrough", type: "breakthrough", branch: "green",  parent: "c3a", shardCost: 1 },
  { id: "cm1", name: "Mastery",      type: "mastery",      branch: "green",  parent: "cb1"  },
  { id: "c4",  name: "Node",         type: "node",         branch: "green",  parent: "cm1"  },
  { id: "c5a", name: "Node",         type: "node",         branch: "green",  parent: "c4"   },
  { id: "c5b", name: "Node",         type: "node",         branch: "green",  parent: "c4"   },
  { id: "cb2", name: "Breakthrough", type: "breakthrough", branch: "green",  parent: ["c5a", "c5b"], shardCost: 1 },
  { id: "cm2", name: "Mastery",      type: "mastery",      branch: "green",  parent: "cb2"  },
  // Blue (right) branch — mirrored structure, Mastery is to the RIGHT of the node
  //   node → [node | node] → [node | node] → breakthrough → [node LEFT | ◆Mastery RIGHT] → 2 nodes → breakthrough → node → ◆Mastery
  { id: "r1",   name: "Node",         type: "node",         branch: "blue",  parent: "s4"    },
  { id: "r2",   name: "Node",         type: "node",         branch: "blue",  parent: "r1"    },
  { id: "r3",   name: "Node",         type: "node",         branch: "blue",  parent: "r2"    },
  { id: "r4",   name: "Node",         type: "node",         branch: "blue",  parent: "r2"    },
  { id: "r5",   name: "Node",         type: "node",         branch: "blue",  parent: ["r3", "r4"] },
  { id: "rbt1", name: "Breakthrough", type: "breakthrough", branch: "blue",  parent: "r5",   shardCost: 1 },
  { id: "r6",   name: "Node",         type: "node",         branch: "blue",  parent: "rbt1"  }, // main path node; Mastery links right
  { id: "rm1",  name: "Mastery",      type: "mastery",      branch: "blue",  parent: "r6"    }, // side Mastery to the RIGHT of r6
  { id: "r7",   name: "Node",         type: "node",         branch: "blue",  parent: "r6"    },
  { id: "r8",   name: "Node",         type: "node",         branch: "blue",  parent: "r7"    },
  { id: "rbt2", name: "Breakthrough", type: "breakthrough", branch: "blue",  parent: "r8",   shardCost: 1 },
  { id: "r9",   name: "Node",         type: "node",         branch: "blue",  parent: "rbt2"  },
  { id: "rm2",  name: "Mastery",      type: "mastery",      branch: "blue",  parent: "r9"    },
];

masteryNodes.forEach(n => masteryNodeMap[n.id] = n);

const masteryState = {};
masteryNodes.forEach(n => masteryState[n.id] = false);

// Row groupings for rendering. Each inner array = one horizontal row.
// For mixed [mastery, node] rows, mastery is a side branch; the node is the main path.
const masteryBranchRows = {
  red: [
    ["l1"],            // node 1 — root of red branch
    ["l2"],      // fork: l2 (left), l3 (right) — both children of l1
    ["l3", "l4"],      // l4=child of l2 (main path left), l5=child of l3 (dead end right)
    ["l5"],
    ["lbt1"],          // breakthrough 1 — child of l4
    ["lm1", "l6"],     // ◆Mastery (left side branch) | node (right, main path)
    ["l7"],            // node below l6
    ["l8"],            // node below l7
    ["lbt2"],          // breakthrough 2
    ["l9"],            // node after bt2
    ["lm2"],           // ◆Mastery 2
  ],
  green: [
    ["c1"],
    ["c2a", "c2b"],
    ["c3a"],
    ["cb1"],
    ["cm1"],
    ["c4"],
    ["c5a", "c5b"],
    ["cb2"],
    ["cm2"],
  ],
  blue: [
    ["r1"],            // node 1 — root of blue branch
    ["r2"],      // fork: r2 (left), r3 (right) — both children of r1
    ["r3", "r4"],      // r4=child of r2 (main path left), r5=child of r3 (dead end right)
    ["r5"],
    ["rbt1"],          // breakthrough 1 — child of r4
    ["r6", "rm1"],     // node (left, main path) | ◆Mastery (right side branch)
    ["r7"],            // node below r6
    ["r8"],            // node below r7
    ["rbt2"],          // breakthrough 2
    ["r9"],            // node after bt2
    ["rm2"],           // ◆Mastery 2
  ],
};

function masteryPointsSpent() {
  return masteryNodes
    .filter(n => masteryState[n.id] && n.type !== "breakthrough")
    .reduce((sum, n) => sum + (n.type === "mastery" ? 5 : 1), 0);
}

function masteryShardsSpent() {
  return masteryNodes.filter(n => masteryState[n.id] && n.type === "breakthrough").length;
}

function hasMasteryActiveChild(id) {
  return masteryNodes.some(n => [].concat(n.parent ?? []).includes(id) && masteryState[n.id]);
}

function renderMasteryInfoSection() {
  // loadBuildState drives the pickers with synthetic 'change' events and each
  // handler re-renders this panel; it renders everything once itself at the end.
  if (window._albLoadingBuild) return;
  renderEvolutionSection();
  const section = document.getElementById("mastery-info-section");
  const content = document.getElementById("mastery-info-content");
  if (!section || !content) return;

  const classData = getActiveMasteryData();
  const active = masteryNodes.filter(n => n.type === "mastery" && masteryState[n.id]);

  if (!active.length) {
    section.style.display = "none";
    return;
  }

  section.style.display = "";
  content.innerHTML = active.map(n => {
    const override = classData?.nodes?.[n.id] || {};
    const name = override.name || n.name;
    const desc = override.desc || "";
    return `<div class="mastery-passive-card">
      <div class="mastery-passive-name">${name}</div>
      ${desc ? `<div class="mastery-passive-desc">${desc.replace(/\n/g, "<br>")}</div>` : ""}
    </div>`;
  }).join("");
}

// The chosen super's evolutions (js/data-evolutions.js), and Thaumaturge's
// masteries, whose tree layout is not known. Reference text only.
function renderEvolutionSection() {
  const section = document.getElementById("evolution-info-section");
  const content = document.getElementById("evolution-info-content");
  if (!section || !content) return;
  const sup = superPicker?.value || "";
  const evos = window.CLASS_EVOLUTIONS?.[sup] || [];
  // Only a super with no tree to pick them from needs its masteries listed here.
  const masteries = masteryClassData[sup] ? [] : window.CLASS_MASTERY_NOTES?.[sup] || [];
  if (!evos.length && !masteries.length) { section.style.display = "none"; return; }
  const cards = list => list.map(e => `<div class="mastery-passive-card">
      <div class="mastery-passive-name">${e.name}</div>
      <div class="mastery-passive-desc">${e.desc.replace(/\n/g, "<br>")}</div>
    </div>`).join("");
  section.style.display = "";
  content.innerHTML =
    (masteries.length ? `<p class="evo-note">Masteries: the game's notes don't say where these sit on the tree, so they can't be picked here yet.</p>${cards(masteries)}` : "")
    + (evos.length ? `<p class="evo-note">Evolutions: for reading only. They change nothing in the stats or the damage numbers.</p>${cards(evos)}` : "");
}

let _masteryModalTarget = null;

function openMasteryModal(id) {
  const node = masteryNodeMap[id];
  if (!node) return;
  const classData = getActiveMasteryData();
  if (!classData) return;

  const override = classData?.nodes?.[id] || {};
  const displayName = override.name || node.name;
  const desc = override.desc || "";
  const active = masteryState[id];
  const parentOk = !node.parent || [].concat(node.parent).every(p => masteryState[p]);
  const locked = !parentOk;
  const childLocked = active && hasMasteryActiveChild(id);

  if (childLocked) return; // can't deactivate while children are active

  const costLabel = node.type === "mastery" ? "5 pts"
                  : node.type === "breakthrough" ? "1 echo shard"
                  : "1 pt";

  _masteryModalTarget = id;

  document.getElementById("mastery-modal-name").textContent = displayName;
  document.getElementById("mastery-modal-cost").textContent = active ? "Active" : costLabel;
  document.getElementById("mastery-modal-desc").textContent = desc || "No description.";

  const confirmBtn = document.getElementById("mastery-modal-confirm");
  if (active) {
    confirmBtn.textContent = "Deactivate";
    confirmBtn.classList.add("deactivate");
  } else {
    confirmBtn.textContent = "Confirm";
    confirmBtn.classList.remove("deactivate");
  }

  document.getElementById("mastery-modal").style.display = "flex";
}

function confirmMasteryNode() {
  const id = _masteryModalTarget;
  _masteryModalTarget = null;
  document.getElementById("mastery-modal").style.display = "none";

  if (id === null || !masteryNodeMap[id] || !getActiveMasteryData()) return;

  // If deactivating, just toggle normally
  if (masteryState[id]) {
    toggleMasteryNode(id);
    return;
  }

  // Collect all inactive ancestors in top-down order, skipping mastery-type nodes
  const toActivate = [];
  const visited = new Set();
  function collectAncestors(nodeId) {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    const n = masteryNodeMap[nodeId];
    if (!n) return;
    [].concat(n.parent ?? []).forEach(p => collectAncestors(p));
    if (!masteryState[nodeId]) toActivate.push(nodeId);
  }
  [].concat(masteryNodeMap[id].parent ?? []).forEach(p => collectAncestors(p));
  toActivate.push(id); // always include the target itself

  // Check we have enough mastery points for all non-breakthrough nodes
  const extraCost = toActivate
    .filter(nid => masteryNodeMap[nid].type !== "breakthrough")
    .reduce((sum, nid) => sum + (masteryNodeMap[nid].type === "mastery" ? 5 : 1), 0);
  if (masteryPointsSpent() + extraCost > MASTERY_TOTAL_POINTS) return;

  // Activate ancestors (non-mastery) then the target
  toActivate.forEach(nid => { masteryState[nid] = true; });

  updateMasteryDisplay();
  renderMasteryInfoSection();
  updatePecents();
  renderDmgBonusSection();
}

function closeMasteryModal(event) {
  if (event.target === document.getElementById("mastery-modal")) {
    document.getElementById("mastery-modal").style.display = "none";
    _masteryModalTarget = null;
  }
}

function toggleMasteryNode(id) {
  const node = masteryNodeMap[id];
  if (!node) return;
  if (!getActiveMasteryData()) return;

  if (masteryState[id]) {
    // Deactivate only if no active children depend on it
    if (hasMasteryActiveChild(id)) return;
    masteryState[id] = false;
  } else {
    // Collect all inactive non-mastery ancestors in top-down order
    const toActivate = [];
    const _visited = new Set();
    function _collectAncestors(nodeId) {
      if (_visited.has(nodeId)) return;
      _visited.add(nodeId);
      const n = masteryNodeMap[nodeId];
      if (!n) return;
      [].concat(n.parent ?? []).forEach(p => _collectAncestors(p));
      if (!masteryState[nodeId]) toActivate.push(nodeId);
    }
    [].concat(node.parent ?? []).forEach(p => _collectAncestors(p));
    toActivate.push(id);

    // Check point budget for everything being activated
    const cost = toActivate
      .filter(nid => masteryNodeMap[nid].type !== "breakthrough")
      .reduce((sum, nid) => sum + (masteryNodeMap[nid].type === "mastery" ? 5 : 1), 0);
    if (masteryPointsSpent() + cost > MASTERY_TOTAL_POINTS) return;

    toActivate.forEach(nid => { masteryState[nid] = true; });
  }

  updateMasteryDisplay();
  renderMasteryInfoSection();
  // Twice on purpose: the first pass clears stat-buff switches whose node is
  // gone (Lightspeed, Overload) before the stat pass reads them; the second
  // redraws rows, like Overcore's, that read the fresh readouts.
  renderDmgBonusSection();
  updatePecents();
  renderDmgBonusSection();
  recalcOpenDetails();
}

function resetMastery() {
  masteryNodes.forEach(n => masteryState[n.id] = false);
  updateMasteryDisplay();
  renderMasteryInfoSection();
  renderDmgBonusSection();   // clear switches whose node is gone, as toggleMasteryNode does
  updatePecents();
  renderDmgBonusSection();
  recalcOpenDetails();
}

function masteryNodeHtml(id) {
  const node = masteryNodeMap[id];
  const classData = getActiveMasteryData();
  const override = classData?.nodes?.[id] || {};
  const displayName = override.name || node.name;
  const desc = override.desc || "";

  const active = masteryState[id];
  const parentOk = !node.parent || [].concat(node.parent).every(p => masteryState[p]);
  const locked = !parentOk;
  const childLocked = active && hasMasteryActiveChild(id);

  const costLabel = node.type === "mastery" ? "5 pts"
                  : node.type === "breakthrough" ? "1 echo shard"
                  : "1 pt";

  const stat = classData?.branchStats?.[node.branch] || 'lck';
  let cls = `mn-node mn-${node.branch} mn-type-${node.type} mn-stat-${stat}`;
  if (active) cls += " mn-active";
  if (locked) cls += " mn-locked";
  if (childLocked) cls += " mn-child-locked";

  const cursor = childLocked ? "not-allowed" : "pointer";
  const tooltip = desc ? `${displayName} — ${costLabel}\n\n${desc}` : `${displayName} — ${costLabel}`;
  const clickFn = node.type === "mastery" ? `openMasteryModal('${id}')` : `toggleMasteryNode('${id}')`;
  const tipAttr = `data-tip="${tooltip.replace(/"/g, '&quot;')}"`;
  return `<div class="${cls}" id="mn-${id}" onclick="${clickFn}" ${tipAttr} style="cursor:${cursor}"></div>`;
}

function masteryBranchHtml(branch) {
  const rows = masteryBranchRows[branch];
  const classData = getActiveMasteryData();
  const branchLabel = classData?.branches?.[branch] || "";
  let html = `<div class="mastery-branch mastery-branch-${branch}">`;
  if (branchLabel) html += `<div class="mastery-branch-label">${branchLabel}</div>`;
  rows.forEach((rowIds, i) => {
    let rowClass = "mastery-row";
    if (i === 0) rowClass += " mastery-row-first";

    // Mixed mastery+node row: add class so connector line aligns with main-path node
    if (rowIds.length === 2) {
      const first = masteryNodeMap[rowIds[0]];
      const second = masteryNodeMap[rowIds[1]];
      if (first && second) {
        if (first.type === "mastery" && second.type !== "mastery") {
          rowClass += " mastery-side-left";  // mastery on left → connector tracks right node
        } else if (second.type === "mastery" && first.type !== "mastery") {
          rowClass += " mastery-side-right"; // mastery on right → connector tracks left node
        }
      }
    }

    html += `<div class="${rowClass}">`;
    rowIds.forEach(id => {
      html += `<div class="mn-wrap">${masteryNodeHtml(id)}</div>`;
    });
    html += `</div>`;
  });
  html += `</div>`;
  return html;
}

function scaleMasteryTree() {
  const container = document.getElementById("mastery-tree-container");
  if (!container) return;
  const scaler = container.querySelector(".mastery-scaler");
  if (!scaler) return;

  // Clear transform to measure natural (unscaled) dimensions
  scaler.style.transform = '';
  scaler.style.marginBottom = '';

  const availH = container.clientHeight;
  const availW = container.clientWidth;
  const r = scaler.getBoundingClientRect();
  const naturalH = r.height;
  const naturalW = r.width;

  if (availH <= 0 || naturalH <= 0) return;

  // Fit to both axes; cap at 0.92 so it never looks oversized on large screens
  const scale = Math.min(0.92, availH / naturalH, availW / naturalW);
  scaler.style.transform = `scale(${scale})`;
  scaler.style.transformOrigin = 'top center';
  // Collapse the excess layout space so the container height isn't padded out
  scaler.style.marginBottom = `${naturalH * (scale - 1)}px`;
}

function renderMastery() {
  // loadBuildState drives the pickers with synthetic 'change' events and each
  // handler re-renders this panel; it renders everything once itself at the end.
  if (window._albLoadingBuild) return;
  const container = document.getElementById("mastery-tree-container");
  if (!container) return;

  if (!getActiveMasteryData()) {
    container.innerHTML = `<div class="mastery-locked-msg">Select a class to unlock mastery</div>`;
    return;
  }

  let html = `<div class="mastery-scaler">`;
  html += `<div class="mastery-trunk">`;
  ["s1","s2","s3","s4"].forEach(id => {
    html += `<div class="mastery-row"><div class="mn-wrap">${masteryNodeHtml(id)}</div></div>`;
  });
  html += `</div>`;

  html += `<div class="mastery-branches">`;
  html += masteryBranchHtml("red");
  html += masteryBranchHtml("green");
  html += masteryBranchHtml("blue");
  html += `</div>`;
  html += `</div>`;

  container.innerHTML = html;
  updateMasteryDisplay();
  requestAnimationFrame(() => requestAnimationFrame(() => { scaleMasteryTree(); drawMasteryLines(); }));
}

// Re-scale whenever the mastery panel changes size (banner shown/hidden, window resize)
{
  const _masteryPanel = document.getElementById("mastery");
  if (_masteryPanel && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => {
      const container = document.getElementById("mastery-tree-container");
      if (!container || !container.querySelector(".mastery-trunk")) return;
      scaleMasteryTree();
      drawMasteryLines();
    }).observe(_masteryPanel);
  }
}

function updateMasteryDisplay() {
  masteryNodes.forEach(n => {
    const el = document.getElementById(`mn-${n.id}`);
    if (!el) return;
    const active = masteryState[n.id];
    const parentOk = !n.parent || [].concat(n.parent).every(p => masteryState[p]);
    const locked = !parentOk;
    const childLocked = active && hasMasteryActiveChild(n.id);

    const classData2 = getActiveMasteryData();
    const stat2 = classData2?.branchStats?.[n.branch] || 'lck';
    el.className = `mn-node mn-${n.branch} mn-type-${n.type} mn-stat-${stat2}`;
    if (active) el.className += " mn-active";
    if (locked) el.className += " mn-locked";
    if (childLocked) el.className += " mn-child-locked";
    el.style.cursor = childLocked ? "not-allowed" : "pointer";
  });

  const ptsEl = document.getElementById("mastery-pts-used");
  const shardsEl = document.getElementById("mastery-shards-used");
  if (ptsEl) ptsEl.textContent = masteryPointsSpent();
  if (shardsEl) shardsEl.textContent = masteryShardsSpent();

  // Color pts red if over budget
  if (ptsEl) ptsEl.style.color = masteryPointsSpent() >= MASTERY_TOTAL_POINTS ? "#ff5555" : "white";
}

// --- Mastery node instant tooltip ---
(function () {
  const tip = document.getElementById("mastery-tip");
  if (!tip) return;
  const OFFSET = 12;
  document.getElementById("mastery")?.addEventListener("mouseover", e => {
    const node = e.target.closest("[data-tip]");
    if (!node) { tip.style.display = "none"; return; }
    tip.textContent = node.dataset.tip;
    tip.style.display = "block";
  });
  document.getElementById("mastery")?.addEventListener("mouseout", e => {
    const node = e.target.closest("[data-tip]");
    if (node && node.contains(e.relatedTarget)) return;
    tip.style.display = "none";
  });
  document.addEventListener("mousemove", e => {
    if (tip.style.display === "none") return;
    let x = e.clientX + OFFSET;
    let y = e.clientY + OFFSET;
    if (x + 240 > window.innerWidth)  x = e.clientX - 240 - OFFSET;
    if (y + tip.offsetHeight + 8 > window.innerHeight) y = e.clientY - tip.offsetHeight - OFFSET;
    tip.style.left = x + "px";
    tip.style.top  = y + "px";
  });
})();

function getLineColor(branch) {
  return branch === "red"    ? "#553333"
       : branch === "green"  ? "#335533"
       : branch === "blue"   ? "#334488"
       : "#444444";
}

function drawSvgLine(svg, x1, y1, x2, y2, color) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", Math.round(x1));
  line.setAttribute("y1", Math.round(y1));
  line.setAttribute("x2", Math.round(x2));
  line.setAttribute("y2", Math.round(y2));
  line.setAttribute("stroke", color);
  line.setAttribute("stroke-width", "2");
  line.setAttribute("stroke-linecap", "round");
  svg.appendChild(line);
}

function drawMasteryLines() {
  const container = document.getElementById("mastery-tree-container");
  if (!container) return;

  container.querySelectorAll(".mastery-lines-svg").forEach(e => e.remove());

  const cRect = container.getBoundingClientRect();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("mastery-lines-svg");
  svg.setAttribute("width", cRect.width);
  svg.setAttribute("height", cRect.height);

  // Separate same-row (side-mastery) connections from vertical connections
  const verticalChildren = {}; // parentId → [childId]
  const sameRowPairs = [];     // [{parentId, childId}]

  masteryNodes.forEach(n => {
    if (!n.parent) return;
    const parents = [].concat(n.parent);
    const cEl = document.getElementById(`mn-${n.id}`);
    if (!cEl) return;
    const cR = cEl.getBoundingClientRect();
    const cCY = cR.top + cR.height / 2;

    parents.forEach(pid => {
      const pEl = document.getElementById(`mn-${pid}`);
      if (!pEl) return;
      const pR = pEl.getBoundingClientRect();
      const pCY = pR.top + pR.height / 2;

      if (Math.abs(pCY - cCY) < 15) {
        sameRowPairs.push({ parentId: pid, childId: n.id, branch: n.branch });
      } else {
        if (!verticalChildren[pid]) verticalChildren[pid] = [];
        if (!verticalChildren[pid].includes(n.id)) verticalChildren[pid].push(n.id);
      }
    });
  });

  // Draw vertical / elbow connectors
  Object.entries(verticalChildren).forEach(([parentId, childIds]) => {
    const pEl = document.getElementById(`mn-${parentId}`);
    if (!pEl) return;
    const pR = pEl.getBoundingClientRect();
    const px = pR.left + pR.width / 2 - cRect.left;
    const py = pR.bottom - cRect.top;
    const color = getLineColor(masteryNodeMap[parentId]?.branch);

    const children = childIds.map(id => {
      const el = document.getElementById(`mn-${id}`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2 - cRect.left, y: r.top - cRect.top };
    }).filter(Boolean);

    if (children.length === 1) {
      drawSvgLine(svg, px, py, children[0].x, children[0].y, color);
    } else {
      const minX = Math.min(...children.map(c => c.x));
      const maxX = Math.max(...children.map(c => c.x));
      const minY = Math.min(...children.map(c => c.y));
      const midY = py + (minY - py) / 2;
      drawSvgLine(svg, px, py, px, midY, color);
      drawSvgLine(svg, minX, midY, maxX, midY, color);
      children.forEach(c => drawSvgLine(svg, c.x, midY, c.x, c.y, color));
    }
  });

  // Draw horizontal same-row connections (side mastery nodes)
  sameRowPairs.forEach(({ parentId, childId, branch }) => {
    const pEl = document.getElementById(`mn-${parentId}`);
    const cEl = document.getElementById(`mn-${childId}`);
    if (!pEl || !cEl) return;
    const pR = pEl.getBoundingClientRect();
    const cR = cEl.getBoundingClientRect();
    const y  = (pR.top + pR.bottom) / 2 - cRect.top;
    const x1 = pR.left + pR.width / 2 - cRect.left;
    const x2 = cR.left + cR.width / 2 - cRect.left;
    drawSvgLine(svg, x1, y, x2, y, getLineColor(branch));
  });

  container.insertBefore(svg, container.firstChild);
}

// § TAB SWITCHING
// Controls which builder panel is visible. Each tab button maps to a panel ID.
// Panels are shown/hidden via inline display style to avoid CSS specificity conflicts.
const tabs      = document.querySelectorAll("#page-builder .tabbar .tab");
const panelIds  = ["stats", "mastery", "Moves", "sould-tree", "dmg-calc", "summary", "saved-builds", "compare", "race-recs"];

function _switchBuilderTab(target) {
  if (!target) return;

  // Hide every panel by inline style — no CSS class fighting
  panelIds.forEach(id => {
    const p = document.getElementById(id);
    if (p) p.style.display = "none";
  });

  // Show only the target
  const targetPanel = document.getElementById(target);
  if (targetPanel) targetPanel.style.display = "flex";

  // Reset content scroll so the new panel is visible from the top-left
  const content = document.querySelector("#page-builder .content");
  if (content) { content.scrollLeft = 0; content.scrollTop = 0; }

  // Tab button highlight
  tabs.forEach(t => t.classList.remove("active"));
  const clickedTab = [...tabs].find(t => t.dataset.tab === target);
  if (clickedTab) clickedTab.classList.add("active");

  // Contenteditable toggle
  const summaryTA = document.getElementById('summary-textarea');
  if (summaryTA) summaryTA.contentEditable = target === 'summary' ? 'true' : 'false';

  if (target === "mastery") renderMastery();
  if (target === "dmg-calc") renderDmgCalc();
  if (target === "saved-builds") renderSavedBuilds();
  if (target === "compare") renderComparePanel();
}

tabs.forEach(tab => {
  const target = tab.dataset.tab;
  if (!target) return;

  tab.addEventListener("touchend", e => {
    e.preventDefault();
    _switchBuilderTab(target);
  }, { passive: false });

  tab.addEventListener("click", () => _switchBuilderTab(target));
});

// Init: hide all panels, show only the active one
_switchBuilderTab("stats");

// § BUILD SHARE
// Generates and parses shareable build URLs.
// Three formats are supported (detected by prefix):
//   "bz_..." — bit-packed binary, deflate-compressed, base64url-encoded (current default)
//   "b_..."  — plain base64url JSON (legacy, kept for backward compatibility)
//   JSONBlob cloud URL — fallback for very long builds that exceeded URL limits
// setPickerDisplay() syncs both the hidden <select> value and the custom dropdown label.

function setPickerDisplay(picker, name) {
  picker.value = name;
  const wrap = picker.previousElementSibling;
  if (wrap && wrap.classList.contains('wpick-wrap')) {
    const display = wrap.querySelector('.wpick-display');
    if (display) display.textContent = name || '— None —';
  }
}

// § BUILD ENCODING
// Compact lookup tables built once at startup.
// Each list maps an item name to a numeric index for bit-packing.
// _i(list, val) → index (-1 if not found), _v(list, idx) → name.
function _buildLists() {
  const flatList = obj => Object.keys(obj);
  const flatWeapons = series => Object.values(series).flatMap(w => Object.keys(w));
  const flatGears   = series => Object.values(series).flat();
  return {
    race:  flatList(races),
    cls:   flatList(classes),
    sub:   subClasses,
    mark:  flatList(markItems),
    cov:   flatList(covenantItems),
    ench:  flatList(enchantItems),
    art:   flatList(artifactItems),
    shard: flatList(shardItems),
    gear:  flatGears(gearSeries),
    wm:    flatWeapons(mainWeaponSeries),
    wo:    flatWeapons(offhandSeries),
    arm:   flatList(armourItems),
    ls:    flatList(lostScrollItems),
    sc:    flatList(scrollItems),
    // Trait ids are packed at a FIXED width (see GEAR_TRAIT_ID_BITS), not one
    // derived from this list's length, because the list is expected to keep
    // growing. Append new traits to gearTraits — never reorder or remove, or
    // every share link already in the wild resolves to the wrong trait.
    trait: flatList(gearTraits),
    corr:  flatList(corruptionForms),
  };
}

// Fixed-width fields for the gear-instance block appended to every packed build.
const GEAR_TRAIT_ID_BITS   = 8;   // 255 traits of headroom
const GEAR_TRAIT_TIER_BITS = 3;   // tiers 1-4
const GEAR_TIER_BITS       = 3;   // tiers 0-6
const GEAR_SHAPE_BITS      = 2;   // up to 4 shapes per tier (T6 has 3)
const GEAR_STATPICK_BITS   = 3;   // 0 = unset, 1-5 = the five stats
const _L = _buildLists();

// Field widths of a share link.
//
// Format 2 (winter update, 2026-12-23) writes every list at a fixed, roomy
// width. Format 1 derived each width from the list's length, so growing a list
// past a power of two broke every link; that update would have done it to
// classes, marks, corruption forms and gears at once. Links written before it are read
// with the widths their lists had then: never change SHARE_BITS_V1.
//
// A format 2 link starts with SHARE_V2_MARK where format 1 has "level - 1": 63
// would be level 64, which no build can have. Changing SHARE_BITS breaks every
// format 2 link; if a list outgrows its field, add a format 3 the same way.
const SHARE_BITS_V1 = { race: 5, cls: 3, sub: 3, mark: 2, cov: 3, ench: 5, art: 4, shard: 4, gear: 7, wm: 7, wo: 4, arm: 5, ls: 3, sc: 4, corr: 2, permuth: 3 };
const SHARE_BITS    = { race: 8, cls: 5, sub: 5, mark: 5, cov: 5, ench: 7, art: 6, shard: 6, gear: 10, wm: 9, wo: 6, arm: 8, ls: 7, sc: 7, corr: 4, permuth: 4 };
const SHARE_V2_MARK = 63;

function _i(list, val) { return val ? list.indexOf(val) : -1; }
function _v(list, idx) { return (idx >= 0 && idx < list.length) ? list[idx] : ''; }

function getBuildState() {
  const stats = {};
  ['str','arc','end','spd','lck'].forEach(s => {
    stats[s] = +document.querySelector(`.stat-row[data-stat="${s}"] .stat-val`).value || 0;
  });
  const shards  = [...document.querySelectorAll('.shard-picker')].map(p => p.value);
  const gears   = [...document.querySelectorAll('.gear-picker')].map(p => p.value);
  const mastery = masteryNodes.filter(n => masteryState[n.id]).map(n => n.id);
  const soul    = {};
  Object.entries(soulTreeRanks).forEach(([id, rank]) => { if (rank > 0) soul[id] = rank; });
  return {
    v:    1,
    lvl:  +lvlInput.value || 1,
    race: racePicker.value,
    cls:  classPicker.value,
    sup:  superPicker.value,
    sub:  subPicker.value,
    ...stats,
    mark: markPicker.value,
    pStat: permuthStat,
    cov:  covenantPicker.value,
    covR: +(document.getElementById('covenant-rank').value) || 1,
    ench: enchantPicker.value,
    art:  artifactPicker.value,
    sh:   shards,
    g:    gears,
    // Per-slot tier / stat allocation / traits, index-aligned with `g`.
    // Artifact tier / stat picks / traits, same shape as a gear instance.
    ai:   {
            tier:   artifactInstance.tier,
            shape:  artifactInstance.shape,
            stats:  artifactInstance.stats.slice(),
            traits: artifactInstance.traits.map(t => (t ? { id: t.id, tier: t.tier } : null)),
          },
    gi:   gearInstances.map(inst => ({
            tier:   inst.tier,
            shape:  inst.shape,
            stats:  inst.stats.slice(),
            traits: inst.traits.map(t => (t ? { id: t.id, tier: t.tier } : null)),
            ut:     inst.ut ?? null,
          })),
    wm:   mainWeaponPicker.value,
    wo:   offhandWeaponPicker.value,
    // Weapon tier / stat picks, index-aligned with [wm, wo]. No traits — weapons
    // don't roll them. Named `wti` rather than `wi` because _packState uses a
    // local helper of that name.
    wti:  weaponInstances.map(inst => ({
            tier:  inst.tier,
            shape: inst.shape,
            stats: inst.stats.slice(),
            ut:    inst.ut ?? null,   // Unique Tier (Timelocked)
          })),
    arm:  armourPicker.value,
    ls:   lostScrollPicker.value,
    sc1:  scroll1Picker.value,
    sc2:  scroll2Picker.value,
    sc3:  scroll3Picker.value,
    sc4:  scroll4Picker.value,
    corr: (corruptionPicker?.value || ''),
    msty: mastery,
    soul,
    summ:  (document.getElementById('summary-textarea')?.innerHTML || ''),
    summc: (document.getElementById('summary-color-picker')?.value || '#dddddd'),
    name:  (document.getElementById('build-name-input')?.value.trim() || '')
  };
}

// Binary bit-packing encoder.
// Writes values of arbitrary bit-widths into a packed byte buffer,
// then exports the buffer as a URL-safe base64 string (no padding).
class _BitWriter {
  constructor() { this._buf = []; this._cur = 0; this._bits = 0; }
  write(val, width) {
    for (let i = width - 1; i >= 0; i--) {
      this._cur = (this._cur << 1) | ((val >>> i) & 1);
      if (++this._bits === 8) { this._buf.push(this._cur); this._cur = 0; this._bits = 0; }
    }
  }
  toB64url() {
    const buf = [...this._buf];
    if (this._bits > 0) buf.push(this._cur << (8 - this._bits));
    return btoa(String.fromCharCode(...buf)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  }
}

// Binary bit-packing decoder — mirror of _BitWriter.
// Reads values of arbitrary bit-widths from a URL-safe base64 string.
class _BitReader {
  constructor(b64url) {
    const b64 = b64url.replace(/-/g,'+').replace(/_/g,'/');
    const pad = b64.length % 4 ? '===='.slice(b64.length % 4) : '';
    const bin = atob(b64 + pad);
    this._bytes = Array.from(bin, c => c.charCodeAt(0));
    this._pos = 0; this._cur = 0; this._bits = 0;
  }
  read(width) {
    let val = 0;
    for (let i = 0; i < width; i++) {
      if (!this._bits) { this._cur = this._bytes[this._pos++] || 0; this._bits = 8; }
      val = (val << 1) | ((this._cur >> --this._bits) & 1);
    }
    return val >>> 0;
  }
}

// Position-dependent Caesar cipher over the base64url alphabet.
// Each character is rotated by a different offset so repeated input values
// produce visually distinct output strings (e.g. an empty build won't look like "AAAAAAA").
// _unscrambleBlob() is the exact inverse — apply to reverse.
const _B64U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function _scrambleBlob(s) {
  return s.split('').map((c, i) => {
    const idx = _B64U.indexOf(c);
    return idx < 0 ? c : _B64U[(idx + 13 + i * 7) % 64];
  }).join('');
}
function _unscrambleBlob(s) {
  return s.split('').map((c, i) => {
    const idx = _B64U.indexOf(c);
    return idx < 0 ? c : _B64U[((idx - 13 - i * 7) % 64 + 640) % 64];
  }).join('');
}
// UTF-8-safe base64url encode/decode.
// Kept for backward compatibility with the old "b_~" share URL format.
function _b64uEncode(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}
function _b64uDecode(str) {
  const b64 = str.replace(/-/g,'+').replace(/_/g,'/');
  const pad = b64.length % 4 ? '===='.slice(b64.length % 4) : '';
  return decodeURIComponent(escape(atob(b64 + pad)));
}
// Raw byte helpers used by the "bz_" deflate-compressed share format.
function _b64uToBytes(b64url) {
  const b64 = b64url.replace(/-/g,'+').replace(/_/g,'/');
  const pad = b64.length % 4 ? '===='.slice(b64.length % 4) : '';
  const bin = atob(b64 + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function _bytesToB64u(bytes) {
  let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}
// Compresses a string with deflate-raw and returns ":<base64url>" (shorter for long strings).
// Falls back to plain _b64uEncode if CompressionStream is unavailable or the compressed
// output is longer than the uncompressed version.
// The leading ":" is not a valid base64url character, so it unambiguously flags compression.
async function _compressB64u(str) {
  if (typeof CompressionStream === 'undefined') return _b64uEncode(str);
  try {
    const input = new TextEncoder().encode(str);
    const cs = new CompressionStream('deflate-raw');
    const w = cs.writable.getWriter(); w.write(input); w.close();
    const reader = cs.readable.getReader();
    const chunks = [];
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); }
    let len = 0; for (const c of chunks) len += c.length;
    const buf = new Uint8Array(len); let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.length; }
    let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
    const cmp = ':' + btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
    const raw = _b64uEncode(str);
    return cmp.length < raw.length ? cmp : raw;
  } catch (e) { return _b64uEncode(str); }
}
async function _decompressB64u(s) {
  if (!s.startsWith(':')) return _b64uDecode(s);
  if (typeof DecompressionStream === 'undefined') return '';
  try {
    const b64 = s.slice(1).replace(/-/g,'+').replace(/_/g,'/');
    const pad = b64.length % 4 ? '===='.slice(b64.length % 4) : '';
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ds = new DecompressionStream('deflate-raw');
    const w = ds.writable.getWriter(); w.write(bytes); w.close();
    const reader = ds.readable.getReader();
    const chunks = [];
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); }
    let len = 0; for (const c of chunks) len += c.length;
    const buf = new Uint8Array(len); let off = 0;
    for (const c of chunks) { buf.set(c, off); off += c.length; }
    return new TextDecoder().decode(buf);
  } catch (e) { return ''; }
}

// Pack build data into binary build (base64url), no name included
function _packState(state) {
  const bw = new _BitWriter();
  const supList = classes[state.cls] || [];
  const wi = (key, val) => {
    const idx = val ? _L[key].indexOf(val) : -1;
    bw.write(idx < 0 ? 0 : idx + 1, SHARE_BITS[key]);
  };
  bw.write(SHARE_V2_MARK, 6);
  bw.write(state.lvl - 1, 6);
  wi('race', state.race);
  wi('cls',  state.cls);
  const supIdx = supList.indexOf(state.sup);
  bw.write(supIdx < 0 ? 0 : supIdx + 1, 4);
  wi('sub',  state.sub);
  ['str','arc','end','spd','lck'].forEach(s => bw.write(state[s] || 0, 8));
  wi('mark', state.mark);
  wi('cov',  state.cov);
  bw.write((state.covR || 1) - 1, 5);
  wi('ench', state.ench);
  wi('art',  state.art);
  (state.sh || []).forEach(s => wi('shard', s));
  (state.g  || []).forEach(g => wi('gear',  g));
  wi('wm',  state.wm);
  wi('wo',  state.wo);
  wi('arm', state.arm);
  const mstySet = new Set(state.msty);
  masteryNodes.forEach(nd => bw.write(mstySet.has(nd.id) ? 1 : 0, 1));
  Object.keys(soulTreeRanks).forEach(id => bw.write(state.soul[id] || 0, 3));
  // Scrolls appended at end so old links still decode correctly (trailing zeros = empty)
  wi('ls',  state.ls  || '');
  wi('sc',  state.sc1 || '');
  wi('sc',  state.sc2 || '');
  // Gear tiers / allocations / traits, likewise appended so pre-tier links keep
  // decoding: their missing trailing bits read back as zeros, i.e. tier 0 and no
  // traits, which is exactly what those builds meant.
  // All TRAIT_SLOTS are written, the locked one included — reserving it now
  // costs ~5 bytes and means unlocking it later invalidates no existing link.
  (state.gi || []).slice(0, _gearSlotIds.length).forEach(inst => {
    const tier = Math.min(MAX_GEAR_TIER, Math.max(0, inst?.tier | 0));
    bw.write(tier, GEAR_TIER_BITS);
    bw.write(Math.min(3, Math.max(0, inst?.shape | 0)), GEAR_SHAPE_BITS);
    // Stat picks as 1-based indices into GEAR_ALLOC_STATS; 0 means unset.
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = GEAR_ALLOC_STATS.indexOf(inst?.stats?.[i]);
      bw.write(idx < 0 ? 0 : idx + 1, GEAR_STATPICK_BITS);
    }
    for (let i = 0; i < TRAIT_SLOTS; i++) {
      const t   = inst?.traits?.[i];
      const idx = t ? _L.trait.indexOf(t.id) : -1;
      bw.write(idx < 0 ? 0 : idx + 1, GEAR_TRAIT_ID_BITS);
      bw.write(idx < 0 ? 0 : Math.min(MAX_TRAIT_TIER, Math.max(1, t.tier | 0)), GEAR_TRAIT_TIER_BITS);
    }
  });
  // Corruption form, appended after the gear block for the same reason.
  wi('corr', state.corr || '');
  // Artifact instance last. Same field layout as a gear instance but only
  // SPEC_ARTIFACT.slots trait slots.
  {
    const a = state.ai || {};
    bw.write(Math.min(MAX_GEAR_TIER, Math.max(0, a.tier | 0)), GEAR_TIER_BITS);
    bw.write(Math.min(3, Math.max(0, a.shape | 0)), GEAR_SHAPE_BITS);
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = GEAR_ALLOC_STATS.indexOf(a.stats && a.stats[i]);
      bw.write(idx < 0 ? 0 : idx + 1, GEAR_STATPICK_BITS);
    }
    for (let i = 0; i < SPEC_ARTIFACT.slots; i++) {
      const t   = a.traits && a.traits[i];
      const idx = t ? _L.trait.indexOf(t.id) : -1;
      bw.write(idx < 0 ? 0 : idx + 1, GEAR_TRAIT_ID_BITS);
      bw.write(idx < 0 ? 0 : Math.min(MAX_TRAIT_TIER, Math.max(1, t.tier | 0)), GEAR_TRAIT_TIER_BITS);
    }
  }
  // Weapon instances last — 17 bits each, no trait fields. Appended rather than
  // slotted in beside wm/wo so every link written before weapons had tiers still
  // decodes: the reader yields zeros past the end, i.e. T0 with nothing picked.
  // Each tier is clamped to its own weapon's ceiling (T6 fits the 3 tier bits).
  (state.wti || []).slice(0, _weaponSlotIds.length).forEach((inst, slot) => {
    const cap = weaponMaxTier(slot === 0 ? state.wm : state.wo);
    bw.write(Math.min(cap, Math.max(0, inst?.tier | 0)), GEAR_TIER_BITS);
    bw.write(Math.min(3, Math.max(0, inst?.shape | 0)), GEAR_SHAPE_BITS);
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = GEAR_ALLOC_STATS.indexOf(inst?.stats?.[i]);
      bw.write(idx < 0 ? 0 : idx + 1, GEAR_STATPICK_BITS);
    }
  });
  // Permuth's choice (PERMUTH_CODES). Appended after the weapons; 0 = none.
  bw.write(Math.max(0, PERMUTH_CODES.indexOf(state.pStat || '')), SHARE_BITS.permuth);
  // Scroll slots 3 and 4, appended LAST. They cannot go beside sc1/sc2: the
  // gear block is written after those, so inserting there would shift every
  // later field and break every share link already in the wild.
  wi('sc', state.sc3 || '');
  wi('sc', state.sc4 || '');
  // Unique Tiers (§ UNIQUE TIERS), appended after everything else: the four gear
  // slots, then the two weapons. 0 = unset (fully upgraded), so older links,
  // which run out of bytes here, read every item at its max.
  const _ut = inst => (inst && Number.isInteger(inst.ut) ? Math.min(6, Math.max(0, inst.ut)) + 1 : 0);
  _gearSlotIds.forEach((_, i) => bw.write(_ut((state.gi || [])[i]), UNIQUE_TIER_BITS));
  _weaponSlotIds.forEach((_, i) => bw.write(_ut((state.wti || [])[i]), UNIQUE_TIER_BITS));
  return bw.toB64url();
}

// Unpack binary build back into state fields (no name — caller supplies it)
function _unpackState(blob, name) {
  const br = new _BitReader(blob);
  const first   = br.read(6);
  const v2      = first === SHARE_V2_MARK;
  const bits    = v2 ? SHARE_BITS : SHARE_BITS_V1;
  const ri      = key => { const v = br.read(bits[key]); return v === 0 ? '' : (_L[key][v - 1] || ''); };
  const lvl     = (v2 ? br.read(6) : first) + 1;
  const race    = ri('race');
  const cls     = ri('cls');
  const supList = classes[cls] || [];
  const supIdx  = br.read(4) - 1;
  const sup     = supIdx < 0 ? '' : (supList[supIdx] || '');
  const sub     = ri('sub');
  const [str, arc, end, spd, lck] = [0,0,0,0,0].map(() => br.read(8));
  const mark    = ri('mark');
  const cov     = ri('cov');
  const covR    = br.read(5) + 1;
  const ench    = ri('ench');
  const art     = ri('art');
  const sh      = [...document.querySelectorAll('.shard-picker')].map(() => ri('shard'));
  const g       = [...document.querySelectorAll('.gear-picker')].map(()  => ri('gear'));
  const wm      = ri('wm');
  const wo      = ri('wo');
  const arm     = ri('arm');
  const msty    = masteryNodes.filter(nd => br.read(1) === 1).map(nd => nd.id);
  const soul    = {};
  Object.keys(soulTreeRanks).forEach(id => { const r = br.read(3); if (r > 0) soul[id] = r; });
  const ls  = ri('ls');
  const sc1 = ri('sc');
  const sc2 = ri('sc');
  // Pre-tier links simply run out of bytes here; _BitReader yields zeros past
  // the end, which decode to tier 0 with no traits.
  const gi = _gearSlotIds.map(() => {
    const tier  = br.read(GEAR_TIER_BITS);
    const shape = br.read(GEAR_SHAPE_BITS);
    const stats = [];
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = br.read(GEAR_STATPICK_BITS);
      stats.push(idx > 0 ? (GEAR_ALLOC_STATS[idx - 1] || '') : '');
    }
    const traits = [];
    for (let i = 0; i < TRAIT_SLOTS; i++) {
      const idx  = br.read(GEAR_TRAIT_ID_BITS);
      const tTier = br.read(GEAR_TRAIT_TIER_BITS);
      const id   = idx > 0 ? (_L.trait[idx - 1] || '') : '';
      traits.push(id ? { id, tier: tTier } : null);
    }
    return { tier, shape, stats, traits };
  });
  const corr = ri('corr');
  const ai = (() => {
    const tier  = br.read(GEAR_TIER_BITS);
    const shape = br.read(GEAR_SHAPE_BITS);
    const stats = [];
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = br.read(GEAR_STATPICK_BITS);
      stats.push(idx > 0 ? (GEAR_ALLOC_STATS[idx - 1] || '') : '');
    }
    const traits = [];
    for (let i = 0; i < SPEC_ARTIFACT.slots; i++) {
      const idx   = br.read(GEAR_TRAIT_ID_BITS);
      const tTier = br.read(GEAR_TRAIT_TIER_BITS);
      const id    = idx > 0 ? (_L.trait[idx - 1] || '') : '';
      traits.push(id ? { id, tier: tTier } : null);
    }
    return { tier, shape, stats, traits };
  })();
  const wti = _weaponSlotIds.map(() => {
    const tier  = br.read(GEAR_TIER_BITS);
    const shape = br.read(GEAR_SHAPE_BITS);
    const stats = [];
    for (let i = 0; i < MAX_SHAPE_LEN; i++) {
      const idx = br.read(GEAR_STATPICK_BITS);
      stats.push(idx > 0 ? (GEAR_ALLOC_STATS[idx - 1] || '') : '');
    }
    return { tier, shape, stats };
  });
  const pStat = PERMUTH_CODES[br.read(bits.permuth)] || '';
  // Links made before slots 3 and 4 existed simply run out of bytes here, and
  // _BitReader yields zeros past the end, which ri() decodes as empty.
  const sc3 = ri('sc');
  const sc4 = ri('sc');
  // Unique Tiers, last in the stream (see _packState); 0 = unset.
  const _rut = () => { const v = br.read(UNIQUE_TIER_BITS); return v > 0 ? v - 1 : null; };
  gi.forEach(inst => { inst.ut = _rut(); });
  wti.forEach(inst => { inst.ut = _rut(); });
  return { v: 1, lvl, race, cls, sup, sub, str, arc, end, spd, lck,
           mark, cov, covR, ench, art, sh, g, gi, ai, wm, wo, wti, arm, ls, sc1, sc2, sc3, sc4, corr, msty, soul, pStat, name };
}

const _CLOUD = 'https://jsonblob.com/api/jsonBlob';

// Save build to Supabase — returns short share URL or null on failure
async function encodeState(state) {
  if (typeof window._saveSharedBuild !== 'function') return null;
  const blob       = _packState(state);
  const payloadObj = { d: blob, n: state.name || 'Untitled', summ: state.summ || '', summc: state.summc || '#dddddd' };
  const base       = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/');
  try {
    const id = await window._saveSharedBuild(payloadObj);
    return id ? base + '?id=' + id : null;
  } catch (e) { return null; }
}

// Load payload by ID — handles b_ (direct-encoded), localStorage, then JSONBlob
async function _loadById(id) {
  // bz_ = deflate-raw compressed binary: [uint16 summLen][uint8 nameLen][uint8 r,g,b][summ][name][build]
  if (id.startsWith('bz_')) {
    if (typeof DecompressionStream === 'undefined') return null;
    try {
      const compressed = _b64uToBytes(id.slice(3));
      const ds = new DecompressionStream('deflate-raw');
      const w = ds.writable.getWriter(); w.write(compressed); w.close();
      const reader = ds.readable.getReader();
      const chunks = []; for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); }
      let len = 0; for (const c of chunks) len += c.length;
      const buf = new Uint8Array(len); let bOff = 0;
      for (const c of chunks) { buf.set(c, bOff); bOff += c.length; }
      let p = 0;
      const summLen = buf[p] | (buf[p+1] << 8); p += 2;
      const nameLen = buf[p++];
      const r = buf[p++], g = buf[p++], b = buf[p++];
      const dec = new TextDecoder();
      const summ  = summLen ? dec.decode(buf.slice(p, p + summLen)) : ''; p += summLen;
      const n     = nameLen ? dec.decode(buf.slice(p, p + nameLen)) : 'Untitled'; p += nameLen;
      const summc = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
      const d     = _bytesToB64u(buf.slice(p));
      return { d, n, summ, summc };
    } catch (e) { return null; }
  }
  // b_ prefix = build state encoded directly in the id param (scrambled)
  // New format: b_<blob>~<b64summ>~<colorHex>~<b64name>  (extra parts optional)
  // Old format: b_<blob>  (no ~)
  if (id.startsWith('b_')) {
    const tIdx = id.indexOf('~');
    if (tIdx === -1) return { d: _unscrambleBlob(id.slice(2)), n: 'Untitled' };
    const parts = id.slice(2).split('~');
    const d = _unscrambleBlob(parts[0]);
    let summ = '', summc = '#dddddd', n = 'Untitled';
    if (parts.length >= 4) {
      try { summ  = parts[1] ? await _decompressB64u(parts[1]) : ''; } catch (e) {}
      summc = parts[2] ? '#' + parts[2] : '#dddddd';
      try { n     = parts[3] ? _b64uDecode(parts[3]) : 'Untitled'; } catch (e) {}
    }
    return { d, n, summ, summc };
  }
  const cached = localStorage.getItem('alb:' + id);
  if (cached) {
    try { return JSON.parse(cached); } catch (e) {
      // old format was raw blob string
      return { d: cached, n: 'Untitled' };
    }
  }
  // Try Supabase (short 6-char IDs)
  if (typeof window._loadSharedBuild === 'function') {
    try {
      const data = await window._loadSharedBuild(id);
      if (data) {
        localStorage.setItem('alb:' + id, JSON.stringify(data));
        return data;
      }
    } catch (e) {}
  }
  // Fall back to JSONBlob
  try {
    const res = await fetch(_CLOUD + '/' + id);
    if (!res.ok) throw new Error();
    const json = await res.json();
    localStorage.setItem('alb:' + id, JSON.stringify(json));
    return json;
  } catch (e) { return null; }
}

function loadBuildState(state) {
  if (!state || state.v !== 1) return;

  // Suppress the render cascade the synthetic 'change' events below would
  // otherwise cause - the "Final renders" block at the end draws each panel
  // once. try/finally rather than a plain assignment because a throw in here
  // leaving the flag set would suppress every later render too, which is a
  // worse failure than the throw. The body is deliberately not re-indented,
  // to keep the diff readable.
  window._albLoadingBuild = true;
  try {

  // Reset spent so stale values don't cause negative clamping when stats are re-loaded
  spent = 0;

  // Level
  lvlInput.value = state.lvl || 1;
  lvlInput.dispatchEvent(new Event('change'));

  // Race
  racePicker.value = state.race || '';
  racePicker.dispatchEvent(new Event('change'));

  // Stats — dispatch change so `spent` is updated correctly
  ['str','arc','end','spd','lck'].forEach(s => {
    const input = document.querySelector(`.stat-row[data-stat="${s}"] .stat-val`);
    if (!input) return;
    input.dataset.prev = 0;
    input.value = state[s] || 0;
    input.dispatchEvent(new Event('change'));
  });

  // Class (populates super options, resets mastery)
  classPicker.value = state.cls || '';
  classPicker.dispatchEvent(new Event('change'));

  // Super
  superPicker.value = state.sup || '';
  superPicker.dispatchEvent(new Event('change'));

  // Sub
  subPicker.value = state.sub || '';
  subPicker.dispatchEvent(new Event('change'));

  // Mark
  setPickerDisplay(markPicker, state.mark || '');
  permuthStat = (state.mark === 'Venia' && PERMUTH_CODES.includes(state.pStat)) ? state.pStat : '';
  markPicker.dispatchEvent(new Event('change'));

  // Covenant
  covenantPicker.value = state.cov || '';
  const covRankEl = document.getElementById('covenant-rank');
  if (covRankEl) covRankEl.value = state.covR || 1;
  covenantPicker.dispatchEvent(new Event('change'));

  // Enchant
  setPickerDisplay(enchantPicker, state.ench || '');
  updateEnchantDesc();

  // Artifact
  setPickerDisplay(artifactPicker, state.art || '');
  // Clamped with the artifact config, so a crafted payload cannot put a
  // gear-only trait onto an artifact or use a third slot it does not have.
  artifactInstance  = clampGearInstance(state.ai, SPEC_ARTIFACT);
  _artifactLastName = artifactPicker.value || '';
  renderArtifactTierBox();
  renderArtifactDesc();

  // Shards
  const shards = state.sh || [];
  document.querySelectorAll('.shard-picker').forEach((p, i) => setPickerDisplay(p, shards[i] || ''));

  // Gears — pickers first, then the tier/trait instances, since a slot's
  // allocation only counts once something is actually equipped in it.
  // clampGearInstance() runs inside setGearInstances(): this data can come from
  // a stranger's share link or the account-sync row, so none of it is trusted.
  const gears = (state.g || []).map(n => GEAR_RENAMES[n] || n);
  document.querySelectorAll('.gear-picker').forEach((p, i) => setPickerDisplay(p, gears[i] || ''));
  setGearInstances(state.gi);

  // Weapons — pickers first, then the tier instances, for the same reason as
  // gear: a tier roll only counts once a weapon is actually equipped.
  setPickerDisplay(mainWeaponPicker, state.wm || '');
  setPickerDisplay(offhandWeaponPicker, state.wo || '');
  setWeaponInstances(state.wti);

  // Armour
  setPickerDisplay(armourPicker, state.arm || '');
  updateArmourGold(prevArmourSelection, state.arm || '');
  prevArmourSelection = state.arm || '';

  // Scrolls
  setPickerDisplay(lostScrollPicker, state.ls  || '');
  setPickerDisplay(scroll1Picker,    state.sc1 || '');
  setPickerDisplay(scroll2Picker,    state.sc2 || '');
  setPickerDisplay(scroll3Picker,    state.sc3 || '');
  setPickerDisplay(scroll4Picker,    state.sc4 || '');

  // Corruption form — unknown names fall back to none rather than being shown
  // as a form that doesn't exist.
  if (corruptionPicker) {
    const corr = corruptionForms[state.corr] ? state.corr : '';
    setPickerDisplay(corruptionPicker, corr);
    renderCorruptionDesc();
  }

  // Mastery (set after class/super dispatch so resets don't clobber)
  masteryNodes.forEach(n => { masteryState[n.id] = false; });
  (state.msty || []).forEach(id => { if (Object.prototype.hasOwnProperty.call(masteryState, id)) masteryState[id] = true; });

  // Soul tree
  Object.keys(soulTreeRanks).forEach(id => { soulTreeRanks[id] = 0; });
  Object.entries(state.soul || {}).forEach(([id, rank]) => {
    if (Object.prototype.hasOwnProperty.call(soulTreeRanks, id)) soulTreeRanks[id] = rank;
  });
  recalcSoulTreeBonuses();

  // Build name
  const buildNameInput = document.getElementById('build-name-input');
  if (buildNameInput && state.name && state.name !== 'Untitled') buildNameInput.value = state.name;

  // Summary
  const summaryTA = document.getElementById('summary-textarea');
  const summaryCP = document.getElementById('summary-color-picker');
  // state.summ can come from a shared link / DB row (other users' content) — sanitize
  // before injecting. Falls back to plain text if the sanitizer isn't available.
  if (summaryTA) {
    if (typeof window._sanitizeSummHtml === 'function') {
      summaryTA.innerHTML = window._sanitizeSummHtml(state.summ || '');
    } else {
      summaryTA.textContent = String(state.summ || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
    }
  }
  if (summaryCP) summaryCP.value = state.summc || '#dddddd';

  // Reset dmg-calc state so loaded builds start clean
  energyCount = 0;
  playerHpPct = 100;
  absRadTurn = 1;
  bulkUpStacks = 1;
  verdantArcherStacks = 1;
  poisedSlayerStacks = 1;
  swiftFighterStacks = 1;
  runicShieldStacks = 1;
  bloodlustStacks = 1;
  bloodlustRage = false;
  enhancedBloodlustStacks = 1;
  looterStacks = 1;
  hourglassStacks = 1;
  boreasStacks = 1;
  vydeerCritStacks = 0;
  vydeerSenseConsumed = 1;
  unendingFlowStacks = 1;
  rendingBarrageStacks = 1;
  demonicPresenceStacks = 1;
  ramiIdolStacks = 1;
  vaingLocketTurn = 1;
  sinisterGazeDebuffs = 0;
  vydeerSenseHeld = 1;
  immolationHeat = 1;
  fulgoraCore = "Physical";
  apostateStacks = 0;
  overcoreActive = false;
  overheatStacks = 1;
  crusherStacks = 1;
  oppressionCount = 1;
  curseConsumeCount = 1;
  shatteringDebuffCount = 1;
  reversingDebuffCount = 1;
  karmaStacks = 0;
  crystalStarStacks = 0;
  frozenDiademColdActive = false;
  frozenDiademIceActive = false;
  tearBloodCrystalActive = false;
  flamingOverdriveStacks = 0;
  selectedBoss = null;
  bossCorrupted = false;
  Object.keys(statusEffectsActive).forEach(k => { statusEffectsActive[k] = false; });
  Object.keys(healCursedActive).forEach(k => { healCursedActive[k] = false; });
  // Stat buffs too: Overload's also reaches the Luck row's crit chance, so a
  // leftover switch would inflate the next build loaded into the same page.
  Object.keys(statBuffsActive).forEach(k => { statBuffsActive[k] = false; });
  Object.keys(teamBuffsActive).forEach(k => { teamBuffsActive[k] = false; });
  Object.keys(corruptionBuffsActive).forEach(k => { corruptionBuffsActive[k] = false; });
  notchSpent = 5; notchCap = 5; condemnedPct = 10; lightForceAmt = 0; lightForceRatio = 35;
  Object.keys(counterState).forEach(k => { delete counterState[k]; });
  vasticSpdProcActive = false;
  utorStars = 1;
  utorWithEnergy = false;
  stealthStrikeInvisible = false;
  // Two hidden counters: neither is in a saved build, so a leftover count would
  // carry into the next build loaded into the same page.
  castAmplifyStacks = 1;
  darkCoreCount = 0;
  Object.keys(summonBuffsActive).forEach(k => { summonBuffsActive[k] = false; });
  Object.keys(enchantCondActive).forEach(k => { enchantCondActive[k] = false; });
  enchantReaperEnemyHp = 100;
  ivoryNrgStacks = 0;
  midasLckStacks = 0;
  lifesongStacks = 0;
  ghoststeelStacks = 0;
  hauntedStacks = 0;
  coagNailStacks = 1;
  ssbProcChance = 35;
  Object.keys(dmgBonusActive).forEach(k => { dmgBonusActive[k] = false; });
  Object.keys(shardToggleActive).forEach(k => { shardToggleActive[k] = false; });

  } finally { window._albLoadingBuild = false; }

  // Final renders
  updatePoints();
  updatePecents();
  renderMoves();
  renderGearInfo();
  renderSoulTree();
  renderMastery();
  renderMasteryInfoSection();
  // The calculator only offers the SELECTED corruption form buffs, and nothing
  // else rebuilds that panel on load, so a shared Blasphemy build was opening
  // with whatever panel the previous build had left behind.
  renderDmgBonusSection();
}

// Share button
const shareBuildBtn   = document.getElementById('share-build-btn');
const buildNameInput  = document.getElementById('build-name-input');

const resetBuildBtn = document.getElementById('reset-build-btn');
if (resetBuildBtn) {
  resetBuildBtn.addEventListener('click', () => {
    if (!confirm('Reset build? This will clear everything.')) return;
    try { localStorage.removeItem(_AUTO_SAVE_KEY); } catch (e) {}
    loadBuildState({ v: 1, lvl: 1, race: '', cls: '', sup: '', sub: '',
      str: 0, arc: 0, end: 0, spd: 0, lck: 0,
      mark: '', cov: '', covR: 1, ench: '', art: '',
      sh: [], g: [], wm: '', wo: '', arm: '', ls: '', sc1: '', sc2: '', sc3: '', sc4: '',
      msty: [], soul: {}, summ: '', summc: '#dddddd' });
    if (buildNameInput) buildNameInput.value = '';
  });
}

if (shareBuildBtn) {
  shareBuildBtn.addEventListener('click', async () => {
    const state = getBuildState();
    state.name = (buildNameInput ? buildNameInput.value.trim() : '') || 'Untitled';
    shareBuildBtn.textContent = 'Saving...';
    shareBuildBtn.disabled = true;
    const url = await encodeState(state);
    shareBuildBtn.disabled = false;
    if (!url) {
      shareBuildBtn.textContent = 'Error!';
      setTimeout(() => { shareBuildBtn.textContent = 'Share'; }, 2000);
      return;
    }
    navigator.clipboard.writeText(url).then(() => {
      shareBuildBtn.textContent = 'Copied!';
      setTimeout(() => { shareBuildBtn.textContent = 'Share'; }, 2000);
    }).catch(() => {
      prompt('Copy this link:', url);
      shareBuildBtn.textContent = 'Share';
    });
  });
}

// === SUMMARY COLOR PICKER ===
(function () {
  const picker = document.getElementById('summary-color-picker');
  const editor = document.getElementById('summary-textarea');
  if (!picker || !editor) return;
  let savedRange = null;

  function saveSelection() {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed &&
        editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
    // else keep last savedRange so keyboard/drag scenarios still work
  }

  function applyColor() {
    // Prefer a live non-collapsed selection inside the editor
    const sel = window.getSelection();
    let rangeToUse = null;
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed &&
        editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      rangeToUse = sel.getRangeAt(0);
    } else if (savedRange) {
      sel.removeAllRanges();
      sel.addRange(savedRange);
      rangeToUse = savedRange;
    }
    if (!rangeToUse) return;
    document.execCommand('foreColor', false, picker.value);
    savedRange = sel.rangeCount > 0 ? sel.getRangeAt(0).cloneRange() : null;
  }

  // Save selection whenever it might be about to be lost
  editor.addEventListener('mouseup', saveSelection);
  editor.addEventListener('keyup', saveSelection);
  picker.addEventListener('mousedown', saveSelection);
  picker.addEventListener('focus', saveSelection);

  // Apply on both input (dragging color wheel) and change (committing)
  picker.addEventListener('input', applyColor);
  picker.addEventListener('change', applyColor);

  // Persist changes
  editor.addEventListener('input', autoSave);
  picker.addEventListener('change', autoSave);
})();


// § COMPARE
// The Compare tab: the current build (A) against a share link, build code or
// saved build (B). The damage engine reads the page itself (pickers, toggles,
// the crit% cell), so a second build cannot be priced on the side: each build is
// loaded into the page, read, and A put back. loadBuildState resets every Dmg
// Calc setting, so those are saved first and restored after - keep
// _cmpCombatSave in step with loadBuildState's reset block. Both builds are read
// at those reset (default) settings, which keeps the match fair. Autosave waits
// 600 ms and saves whatever is loaded then, which is A again by that time.
// Move damage is what buildLifestealHealLines records (every damage path ends
// with it): the hit and the crit as the Dmg Calc shows them.

function _cmpCombatSave() {
  return {
    v: { energyCount, playerHpPct, absRadTurn, bulkUpStacks, verdantArcherStacks, poisedSlayerStacks, swiftFighterStacks, runicShieldStacks, bloodlustStacks, bloodlustRage, enhancedBloodlustStacks, looterStacks, hourglassStacks, boreasStacks, vydeerCritStacks, vydeerSenseConsumed, unendingFlowStacks, rendingBarrageStacks, demonicPresenceStacks, ramiIdolStacks, vaingLocketTurn, sinisterGazeDebuffs, vydeerSenseHeld, immolationHeat, fulgoraCore, apostateStacks, overcoreActive, overheatStacks, crusherStacks, oppressionCount, shatteringDebuffCount, reversingDebuffCount, karmaStacks, crystalStarStacks, frozenDiademColdActive, frozenDiademIceActive, tearBloodCrystalActive, flamingOverdriveStacks, selectedBoss, bossCorrupted, notchSpent, notchCap, condemnedPct, lightForceAmt, lightForceRatio, stealthStrikeInvisible, vasticSpdProcActive, utorStars, utorWithEnergy, castAmplifyStacks, darkCoreCount, enchantReaperEnemyHp, ivoryNrgStacks, midasLckStacks, lifesongStacks, ghoststeelStacks, hauntedStacks, coagNailStacks, ssbProcChance, vasticLckProcActive, vasticProcCount, vasticLckProcs, goldRushGold, candyRegenPct, hauntedClothBlind, curseConsumeCount },
    counters: Object.assign({}, counterState),
    o: { statusEffectsActive: Object.assign({}, statusEffectsActive),
         healCursedActive: Object.assign({}, healCursedActive),
         statBuffsActive: Object.assign({}, statBuffsActive),
         teamBuffsActive: Object.assign({}, teamBuffsActive),
         corruptionBuffsActive: Object.assign({}, corruptionBuffsActive),
         summonBuffsActive: Object.assign({}, summonBuffsActive),
         enchantCondActive: Object.assign({}, enchantCondActive),
         dmgBonusActive: Object.assign({}, dmgBonusActive),
         shardToggleActive: Object.assign({}, shardToggleActive) },
  };
}

function _cmpRestoreObj(dst, src) {
  Object.keys(dst).forEach(k => { if (!Object.prototype.hasOwnProperty.call(src, k)) dst[k] = false; });
  Object.assign(dst, src);
}

function _cmpCombatRestore(s) {
  energyCount = s.v.energyCount;
  playerHpPct = s.v.playerHpPct;
  absRadTurn = s.v.absRadTurn;
  bulkUpStacks = s.v.bulkUpStacks;
  verdantArcherStacks = s.v.verdantArcherStacks;
  poisedSlayerStacks = s.v.poisedSlayerStacks;
  swiftFighterStacks = s.v.swiftFighterStacks;
  runicShieldStacks = s.v.runicShieldStacks;
  bloodlustStacks = s.v.bloodlustStacks;
  bloodlustRage = s.v.bloodlustRage;
  enhancedBloodlustStacks = s.v.enhancedBloodlustStacks;
  looterStacks = s.v.looterStacks;
  hourglassStacks = s.v.hourglassStacks;
  boreasStacks = s.v.boreasStacks;
  vydeerCritStacks = s.v.vydeerCritStacks;
  vydeerSenseConsumed = s.v.vydeerSenseConsumed;
  unendingFlowStacks = s.v.unendingFlowStacks;
  rendingBarrageStacks = s.v.rendingBarrageStacks;
  demonicPresenceStacks = s.v.demonicPresenceStacks;
  ramiIdolStacks = s.v.ramiIdolStacks;
  vaingLocketTurn = s.v.vaingLocketTurn;
  sinisterGazeDebuffs = s.v.sinisterGazeDebuffs ?? 0;
  vydeerSenseHeld = s.v.vydeerSenseHeld ?? 1;
  immolationHeat = s.v.immolationHeat ?? 1;
  fulgoraCore = s.v.fulgoraCore ?? "Physical";
  apostateStacks = s.v.apostateStacks ?? 0;
  overcoreActive = s.v.overcoreActive;
  overheatStacks = s.v.overheatStacks;
  crusherStacks = s.v.crusherStacks;
  oppressionCount = s.v.oppressionCount;
  shatteringDebuffCount = s.v.shatteringDebuffCount;
  reversingDebuffCount = s.v.reversingDebuffCount;
  karmaStacks = s.v.karmaStacks;
  crystalStarStacks = s.v.crystalStarStacks;
  frozenDiademColdActive = s.v.frozenDiademColdActive;
  frozenDiademIceActive = s.v.frozenDiademIceActive;
  tearBloodCrystalActive = s.v.tearBloodCrystalActive;
  flamingOverdriveStacks = s.v.flamingOverdriveStacks;
  selectedBoss = s.v.selectedBoss;
  bossCorrupted = s.v.bossCorrupted;
  notchSpent = s.v.notchSpent;
  notchCap = s.v.notchCap;
  condemnedPct = s.v.condemnedPct;
  lightForceAmt = s.v.lightForceAmt;
  lightForceRatio = s.v.lightForceRatio;
  vasticSpdProcActive = s.v.vasticSpdProcActive;
  utorStars = s.v.utorStars;
  utorWithEnergy = s.v.utorWithEnergy;
  Object.keys(counterState).forEach(k => { delete counterState[k]; });
  Object.assign(counterState, s.counters);
  stealthStrikeInvisible = s.v.stealthStrikeInvisible;
  castAmplifyStacks = s.v.castAmplifyStacks;
  darkCoreCount = s.v.darkCoreCount;
  enchantReaperEnemyHp = s.v.enchantReaperEnemyHp;
  ivoryNrgStacks = s.v.ivoryNrgStacks;
  midasLckStacks = s.v.midasLckStacks;
  lifesongStacks = s.v.lifesongStacks;
  ghoststeelStacks = s.v.ghoststeelStacks;
  hauntedStacks = s.v.hauntedStacks;
  coagNailStacks = s.v.coagNailStacks;
  ssbProcChance = s.v.ssbProcChance;
  vasticLckProcActive = s.v.vasticLckProcActive;
  vasticProcCount = s.v.vasticProcCount;
  vasticLckProcs = s.v.vasticLckProcs;
  goldRushGold = s.v.goldRushGold;
  candyRegenPct = s.v.candyRegenPct;
  hauntedClothBlind = s.v.hauntedClothBlind;
  curseConsumeCount = s.v.curseConsumeCount;
  _cmpRestoreObj(statusEffectsActive, s.o.statusEffectsActive);
  _cmpRestoreObj(healCursedActive, s.o.healCursedActive);
  _cmpRestoreObj(statBuffsActive, s.o.statBuffsActive);
  _cmpRestoreObj(teamBuffsActive, s.o.teamBuffsActive);
  _cmpRestoreObj(corruptionBuffsActive, s.o.corruptionBuffsActive);
  _cmpRestoreObj(summonBuffsActive, s.o.summonBuffsActive);
  _cmpRestoreObj(enchantCondActive, s.o.enchantCondActive);
  _cmpRestoreObj(dmgBonusActive, s.o.dmgBonusActive);
  _cmpRestoreObj(shardToggleActive, s.o.shardToggleActive);
}

function _cmpEsc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Stats, the derived percentages and every damage move of the build loaded now.
function _cmpSnapshot() {
  updatePecents();
  const stats = {};
  _pctCache.statRows.forEach(r => { stats[r.stat] = +(r.totalEl?.textContent || 0) || 0; });
  const pct = {};
  _pctCache.items.forEach(it => {
    const lbl = it.el.querySelector('.percent-label')?.textContent || it.stat;
    pct[it.stat] = { label: lbl, text: (it.valEl?.textContent || '').trim() };
  });
  renderDmgCalc();
  const moves = [];
  document.querySelectorAll('#dmg-calc-moves .dc-row-clickable[data-idx]').forEach(row => {
    const idx = +row.dataset.idx;
    const m = dmgCalcMoveList[idx];
    if (!m) return;
    window._dcLastHit = null;
    try { toggleDmgDetail(row, idx, true); } catch (e) { window._dcLastHit = null; }
    const h = window._dcLastHit;
    moves.push({ name: m.name, hit: h ? h.dmg : null, crit: h ? h.crit : null });
  });
  return { stats, pct, moves, state: getBuildState() };
}

// A share link (?id=…, or an old #… link) or a bare build code.
async function _cmpReadBuild(text) {
  let id = text, hash = '';
  try {
    const u = new URL(text);
    id = u.searchParams.get('id') || '';
    hash = u.hash.length > 1 ? u.hash.slice(1) : '';
  } catch (e) { /* not a URL: a bare code */ }
  try {
    if (id) {
      const payload = await _loadById(id);
      if (!payload || !payload.d) return null;
      const st = _unpackState(payload.d, payload.n || 'Untitled');
      return st ? { state: st, name: (payload.n && payload.n !== 'Untitled') ? payload.n : '' } : null;
    }
    if (hash) {
      if (hash.includes('/')) {
        const parts = hash.split('/');
        const st = parts.length === 2 ? _unpackState(parts[1], decodeURIComponent(parts[0])) : null;
        return st ? { state: st, name: decodeURIComponent(parts[0]) } : null;
      }
      const st = JSON.parse(atob(hash));
      return (st && st.v === 1) ? { state: st, name: st.name || '' } : null;
    }
  } catch (e) { return null; }
  return null;
}

function renderComparePanel() {
  const sel = document.getElementById('cmp-saved');
  if (!sel) return;
  const keep = sel.value;
  const builds = typeof _getSavedBuilds === 'function' ? _getSavedBuilds() : [];
  sel.innerHTML = '<option value="">— or pick a saved build —</option>' +
    builds.map((b, i) => '<option value="' + i + '">' + _cmpEsc(b.name || 'Untitled') + '</option>').join('');
  if (keep !== '' && +keep < builds.length) sel.value = keep;
}

let _cmpLastB = null;   // the B of the last comparison, for "Load B into the builder"

async function runCompare() {
  const statusEl = document.getElementById('cmp-status');
  const resEl    = document.getElementById('cmp-results');
  const say = (t, bad) => { if (statusEl) { statusEl.textContent = t; statusEl.classList.toggle('cmp-bad', !!bad); } };
  const link = (document.getElementById('cmp-link')?.value || '').trim();
  const sel  = document.getElementById('cmp-saved')?.value || '';
  let b = null;
  if (link) {
    say('Reading the build…');
    b = await _cmpReadBuild(link);
    if (!b) { say('Could not read that link or code. Paste the whole share link or build code.', true); return; }
  } else if (sel !== '') {
    const sb = (typeof _getSavedBuilds === 'function' ? _getSavedBuilds() : [])[+sel];
    if (sb && sb.state && sb.state.v === 1) b = { state: sb.state, name: sb.name || '' };
    if (!b) { say('That saved build could not be read.', true); return; }
  } else { say('Paste a share link or build code, or pick a saved build, first.', true); return; }

  const nameInput = document.getElementById('build-name-input');
  const keepName  = nameInput ? nameInput.value : '';
  const stateA    = getBuildState();
  const combat    = _cmpCombatSave();
  let snapA = null, snapB = null, failed = false;
  try {
    loadBuildState(JSON.parse(JSON.stringify(stateA))); snapA = _cmpSnapshot();
    loadBuildState(JSON.parse(JSON.stringify(b.state))); snapB = _cmpSnapshot();
  } catch (e) {
    failed = true;
    console.error('[compare]', e);
  } finally {
    loadBuildState(stateA);
    if (nameInput) nameInput.value = keepName;
    _cmpCombatRestore(combat);
    updatePecents();
    renderDmgBonusSection();
    renderDmgCalc();
  }
  if (failed || !snapA || !snapB) { say('Something went wrong working that build out.', true); return; }
  _cmpLastB = b;
  say('');
  if (resEl) resEl.innerHTML = _cmpRenderResults(snapA, snapB, keepName || 'Your build', b.name || 'Build B');
}

function _cmpNum(t) { const v = parseFloat(String(t).replace(/[^0-9.+-]/g, '')); return isNaN(v) ? null : v; }
function _cmpDelta(a, b, digits) {
  if (a == null || b == null) return '';
  const d = b - a;
  if (Math.abs(d) < Math.pow(10, -(digits || 0)) / 2) return '<span class="cmp-eq">=</span>';
  return '<span class="' + (d > 0 ? 'cmp-up' : 'cmp-down') + '">' + (d > 0 ? '+' : '') + d.toFixed(digits || 0) + '</span>';
}
function _cmpPctDelta(a, b) {
  if (a == null || b == null || !a) return '';
  const p = (b - a) / a * 100;
  if (Math.abs(p) < 0.05) return '<span class="cmp-eq">=</span>';
  return '<span class="' + (p > 0 ? 'cmp-up' : 'cmp-down') + '">' + (p > 0 ? '+' : '') + p.toFixed(1) + '%</span>';
}

function _cmpRenderResults(A, B, nameA, nameB) {
  const sa = A.state, sb = B.state;
  const gear = (st, i) => (st.g || [])[i] || '';
  const ident = [
    ['Level', st => st.lvl], ['Race', st => st.race], ['Class', st => st.cls], ['Super class', st => st.sup],
    ['Sub class', st => st.sub], ['Weapon', st => st.wm], ['Off-hand', st => st.wo], ['Armour', st => st.arm],
    ['Gear 1', st => gear(st, 0)], ['Gear 2', st => gear(st, 1)], ['Gear 3', st => gear(st, 2)], ['Gear 4', st => gear(st, 3)],
    ['Artifact', st => st.art], ['Enchant', st => st.ench], ['Mark', st => st.mark],
    ['Covenant', st => st.cov ? st.cov + ' (rank ' + (st.covR || 1) + ')' : ''], ['Lost scroll', st => st.ls],
    ['Scrolls', st => [st.sc1, st.sc2, st.sc3, st.sc4].filter(Boolean).join(', ')], ['Corruption', st => st.corr],
  ];
  const cell = v => (v === '' || v == null) ? '<span class="cmp-none">—</span>' : _cmpEsc(v);
  let h = '<div class="cmp-actions"><button type="button" class="cmp-load-b" onclick="loadCompareB()">Load B into the builder</button></div>';

  h += '<h3 class="cmp-title">Build</h3><div class="cmp-table-wrap"><table class="cmp-table"><thead><tr><th></th><th>A · ' + _cmpEsc(nameA) + '</th><th>B · ' + _cmpEsc(nameB) + '</th></tr></thead><tbody>';
  ident.forEach(([label, get]) => {
    const va = get(sa), vb = get(sb);
    if ((va === '' || va == null) && (vb === '' || vb == null)) return;
    h += '<tr' + (String(va || '') !== String(vb || '') ? ' class="cmp-diff"' : '') + '><td>' + label + '</td><td>' + cell(va) + '</td><td>' + cell(vb) + '</td></tr>';
  });
  h += '</tbody></table></div>';

  h += '<h3 class="cmp-title">Stats</h3><div class="cmp-table-wrap"><table class="cmp-table"><thead><tr><th></th><th>A</th><th>B</th><th>B − A</th></tr></thead><tbody>';
  ['str', 'arc', 'end', 'spd', 'lck'].forEach(k => {
    h += '<tr><td>' + k.toUpperCase() + '</td><td>' + A.stats[k] + '</td><td>' + B.stats[k] + '</td><td>' + _cmpDelta(A.stats[k], B.stats[k], 0) + '</td></tr>';
  });
  Object.keys(A.pct).forEach(k => {
    const pa = A.pct[k], pb = B.pct[k] || { text: '' };
    const na = _cmpNum(pa.text), nb = _cmpNum(pb.text);
    const digits = /x$/.test(pa.text) ? 2 : 1;
    h += '<tr><td>' + _cmpEsc(pa.label) + '</td><td>' + _cmpEsc(pa.text) + '</td><td>' + _cmpEsc(pb.text) + '</td><td>' + _cmpDelta(na, nb, digits) + '</td></tr>';
  });
  h += '</tbody></table></div>';

  const fmt = v => v == null ? '<span class="cmp-none">—</span>' : v.toFixed(1);
  const byName = list => { const o = {}; list.forEach(m => { if (!(m.name in o)) o[m.name] = m; }); return o; };
  const ma = byName(A.moves), mb = byName(B.moves);
  const shared = A.moves.filter(m => mb[m.name] && ma[m.name] === m);
  const onlyA  = A.moves.filter(m => !mb[m.name] && ma[m.name] === m);
  const onlyB  = B.moves.filter(m => !ma[m.name] && mb[m.name] === m);
  h += '<h3 class="cmp-title">Damage <span class="cmp-sub">default settings: no buffs, statuses or target</span></h3>';
  if (shared.length) {
    h += '<div class="cmp-table-wrap"><table class="cmp-table"><thead><tr><th>Move</th><th>A hit</th><th>B hit</th><th>Δ</th><th>A crit</th><th>B crit</th><th>Δ</th></tr></thead><tbody>';
    shared.forEach(m => {
      const b = mb[m.name];
      h += '<tr><td>' + _cmpEsc(m.name) + '</td><td>' + fmt(m.hit) + '</td><td>' + fmt(b.hit) + '</td><td>' + _cmpPctDelta(m.hit, b.hit) +
           '</td><td>' + fmt(m.crit) + '</td><td>' + fmt(b.crit) + '</td><td>' + _cmpPctDelta(m.crit, b.crit) + '</td></tr>';
    });
    h += '</tbody></table></div>';
  } else {
    h += '<div class="cmp-note">The two builds share no damage moves.</div>';
  }
  const own = (list, who) => list.length
    ? '<div class="cmp-table-wrap"><table class="cmp-table"><thead><tr><th>Only in ' + who + '</th><th>Hit</th><th>Crit</th></tr></thead><tbody>' +
      list.map(m => '<tr><td>' + _cmpEsc(m.name) + '</td><td>' + fmt(m.hit) + '</td><td>' + fmt(m.crit) + '</td></tr>').join('') + '</tbody></table></div>'
    : '';
  h += own(onlyA, 'A') + own(onlyB, 'B');
  return h;
}

function loadCompareB() {
  if (!_cmpLastB) return;
  if (!confirm('Replace your current build with B? Save it first if you want to keep it.')) return;
  loadBuildState(JSON.parse(JSON.stringify(_cmpLastB.state)));
  const nameInput = document.getElementById('build-name-input');
  if (nameInput && _cmpLastB.name) nameInput.value = _cmpLastB.name;
  autoSave();
  _switchBuilderTab('stats');
}

(function () {
  const run  = document.getElementById('cmp-run');
  const link = document.getElementById('cmp-link');
  const sel  = document.getElementById('cmp-saved');
  if (run)  run.addEventListener('click', () => { runCompare(); });
  if (link) {
    link.addEventListener('keydown', e => { if (e.key === 'Enter') runCompare(); });
    link.addEventListener('input', () => { if (sel && link.value.trim()) sel.value = ''; });
  }
  if (sel) sel.addEventListener('change', () => { if (link && sel.value !== '') link.value = ''; });
})();

// === AUTO-SAVE ===
// _AUTO_SAVE_KEY and _autoSaveTimer declared at top of file (see below autoSave fn is hoisted)
function autoSave() {
  clearTimeout(_autoSaveTimer);
  _autoSaveTimer = setTimeout(() => {
    try { localStorage.setItem(_AUTO_SAVE_KEY, JSON.stringify(getBuildState())); } catch (e) {}
  }, 600);
}

// Load build on page start
// Expose for builds page — resolves a build code to { n, summ, summc }
window._builderParseBuildCode = async function(code) { return _loadById(code); };

// Expose for builds page — cheap synchronous peek at a packed build blob,
// returns just the identity fields (no DOM mutation, no state load)
window._builderPeekBlob = function (blob) {
  try {
    const st = _unpackState(blob, '');
    return { lvl: st.lvl, race: st.race, cls: st.cls, sup: st.sup, sub: st.sub };
  } catch (e) { return null; }
};

(async function () {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (id) {
    const payload = await _loadById(id);
    if (payload) {
      const nameInput = document.getElementById('build-name-input');
      const resolvedN = (payload.n && payload.n !== 'Untitled') ? payload.n : (params.get('n') || 'Untitled');
      if (nameInput && resolvedN !== 'Untitled') nameInput.value = resolvedN;
      const state = _unpackState(payload.d, resolvedN);
      if (state) {
        state.summ  = payload.summ  != null ? payload.summ  : (params.get('sm')  || '');
        state.summc = payload.summc != null ? payload.summc : (params.get('sc') || '#dddddd');
        loadBuildState(state);
        setTimeout(() => { if (typeof switchPage === 'function') switchPage('builder'); }, 0);
      }
    }
    return;
  }

  // Legacy hash-based links
  const hash = window.location.hash.slice(1);
  const hashPages = ['home', 'builder', 'qte', 'leaderboards'];
  if (hash && !hashPages.includes(hash)) {
    try {
      if (hash.includes('/')) {
        const parts = hash.split('/');
        if (parts.length === 2) {
          const state = _unpackState(parts[1], decodeURIComponent(parts[0]));
          if (state) { loadBuildState(state); setTimeout(() => { if (typeof switchPage === 'function') switchPage('builder'); }, 0); }
        }
        return;
      }
      const state = JSON.parse(atob(hash));
      if (state && state.v === 1) { loadBuildState(state); setTimeout(() => { if (typeof switchPage === 'function') switchPage('builder'); }, 0); return; }
    } catch (e) {}
  }

  // Auto-restore last session from localStorage
  try {
    const saved = localStorage.getItem(_AUTO_SAVE_KEY);
    if (saved) {
      const state = JSON.parse(saved);
      if (state && state.v === 1) loadBuildState(state);
    }
  } catch (e) {}
})();

