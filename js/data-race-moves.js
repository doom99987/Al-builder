// § RACE MOVES DB
// Move and passive definitions for every race, keyed by race name.
// Same structure as classMoves: { innatePassives: [...], learns: [...] }
// Innate passives are always active regardless of level.
// Ob = Obscure races (listed at the bottom of this block).
const raceMoves = {

  // ── COMMON RACES ──────────────────────────────────────────────────────────
  "Estella (24%)": {
    innatePassives: [
      {
        level: 1,
        name: "Enduring Fighter",
        description: "While below 40% of your max hp, gain a permanent 10% defense buff. Also provides a 50% healing buff for two turns after being triggered. The healing buff persists permanently while below the proc threshold, and lasts 2 turns or until attacked, while above the proc threshold."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 10,
        type: "Active",
        name: "Tense Up",
        quote: "Tense your muscles, increasing defense for a short time.",
        cost: 2,
        cooldown: 6,
        moveType: "Physical",
        category: "Buff",
        duration: 4,
        effect: "Grants the user a 30% true defense buff for the next 4 turns.",
        image: "https://trello.com/1/cards/67c264b06ec09ceaff1ce916/attachments/697602f609c7b376ad3782a4/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125164743.png"
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Passive",
        name: "Hyper Rage",
        quote: "Improves your innate rage.",
        effect: "Enhances the abilities of Enduring Fighter, now triggering at 50% of your total hp and giving a 25% damage buff on top of the previous 10% defense buff. The damage and defense buff will remain for the rest of the fight."
      }
    ]
  },
  "Stultus (20%)": {
    innatePassives: [
      {
        level: 1,
        name: "Innate Ability",
        description: "Speed is converted into extra critical chance, the critical chance from this passive is capped at 100%. (10 speed equals 1 extra cc)"
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 10,
        type: "Active",
        name: "Focus Step",
        quote: "Focus your energy into your legs, increasing your speed stat and giving you a chance to dodge attacks for a short time. When it ends, take recoil damage.",
        cost: 1,
        cooldown: 7,
        moveType: "Physical",
        category: "Buff",
        duration: 4,
        effect: "Grants the user a LVL*2 flat speed buff and the ability to automatically dodge a move, including moves which typically cannot be dodged. Lasts 4 turns.",
        image: "https://trello.com/1/cards/67c264b7d57cf0a404949999/attachments/6976034d090464c2c3031457/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125164920.png"
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Passive",
        name: "Vanishing Drive",
        quote: "???",
        effect: "Grants the player access to Vanishing Drive, an item which on use grants the player a burst of uncontrollable speed. Cannot be used in combat."
      }
    ]
  },
  "Nisse (20%)": {
    innatePassives: [
      {
        level: 1,
        name: "Energy Surge",
        description: "You have a chance to gain extra energy on your turn."
      },
      {
        level: 1,
        name: "Potion Duplication",
        description: "Creating a potion has a chance to create the same potion again."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 15,
        type: "Active",
        name: "Circuit Charge",
        quote: "Stress your magic circuits to their limit, granting you energy at the cost of health.",
        cost: 0,
        cooldown: 5,
        moveType: "Physical",
        category: "Buff",
        effect: "Grants the user 3 energy while also applying 2 vulnerable onto themselves.",
        image: "https://trello.com/1/cards/67c264b4927cff75dcd27282/attachments/697603e369a320da99275479/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125165153.png"
      },
      {
        slot: "2nd Learn",
        level: 30,
        type: "Passive",
        name: "Magically Charged",
        quote: "Become more proficient with magic and fire..",
        effect: "Increases fire and magical damage by 15%."
      }
    ]
  },
  "Vastayan (9%)": {
    innatePassives: [
      {
        level: 1,
        name: "Tail",
        description: "You have a tail, pressing P allows you to latch and unlatch this tail, this can be used at anytime."
      },
      {
        level: 1,
        name: "High Jump",
        description: "You jump higher than other races."
      },
      {
        level: 1,
        name: "Affinity Boost",
        description: "Your Magic and Hex affinity skills get a 10% damage buff."
      }
    ],
    learns: [
      {
        slot: "Sylph",
        level: 5,
        type: "Active",
        name: "Call Sylph",
        quote: "Call upon a Lesser Sylph to assist you in battle.",
        cost: 2,
        cooldown: 7,
        moveType: "Magic",
        category: "Summon",
        scaling: "STR/8 + ARC/8",
        effect: "Summon Lesser Sylph when used, the Lesser Sylph has 35 base HP.\n\nSylph Moves:\n• Wind Bolt — Cost: 0 | CD: 0 | Type: Nature | Dmg: 5 | Scaling: STR/100 + ARC/100 — Hits the opponent with a bolt of wind.\n• Gale Pulse — Cost: 2 | CD: 6 | Type: Nature | Dmg: 10 | Scaling: STR/100 + ARC/100 — Hits all opponents with a pulse of gale.\n• Nature's Embrace — Cost: 2 | CD: 4 | Type: Nature — Heals itself and all allies for 40% of their max HP.",
        image: "https://trello.com/1/cards/67c264ba2e47733e7791287b/attachments/69760690c0c37b7beb634ec6/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125170212.png"
      },
      {
        slot: "2nd Learn",
        level: 20,
        type: "Passive",
        name: "Spirit Caller",
        quote: "Your summons are tankier. Lesser sylph now has hp regen.",
        effect: "Your summons have 20% more hp (50% more for Skeleton) and your sylph now regens by 5% of their MaxHP per turn."
      },
      {
        slot: "3rd Learn",
        level: 40,
        type: "Active",
        name: "Spirit Awakening",
        quote: "Merge with a spirit of your own to empower yourself, granting you a temporary modifier, and empowering your spirits. At the risk of hurting yourself after the duration.",
        cost: 4,
        cooldown: 18,
        moveType: "Magic",
        category: "Buff",
        duration: 4,
        effect: "Grants the user a 15% buff to all stats and a 50% damage buff to their summons for 4 turns. On the 4th turn, the user takes 27.5% HP damage. Endurance buffs convert to Damage Reduction. Self-Damage can be affected by Hex.",
        image: "https://trello.com/1/cards/67c264ba2e47733e7791287b/attachments/69760691fec445184249c03e/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125170310.png"
      },
      {
        slot: "Sylph",
        level: 1,
        type: "Active",
        name: "Wind Bolt",
        quote: "",
        cost: 0,
        cooldown: 0,
        moveType: "Nature",
        category: "Attack",
        damage: 5,
        scaling: "STR/100 + ARC/100",
        effect: "Hits the opponent with a bolt of wind.",
        image: "https://trello.com/1/cards/67c264ba2e47733e7791287b/attachments/69760b00d969f5a24f658347/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172138.png"
      },
      {
        slot: "Sylph",
        level: 1,
        type: "Active",
        name: "Gale Pulse",
        quote: "",
        cost: 2,
        cooldown: 6,
        moveType: "Nature",
        category: "Attack",
        damage: 10,
        scaling: "STR/100 + ARC/100",
        effect: "Hits all of the opponents with a pulse of gale.",
        image: "https://trello.com/1/cards/67c264ba2e47733e7791287b/attachments/69760b0247b347bc21e64860/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172206.png"
      },
      {
        slot: "Sylph",
        level: 1,
        type: "Active",
        name: "Nature's Embrace",
        quote: "",
        cost: 2,
        cooldown: 4,
        moveType: "Nature",
        category: "Utility",
        effect: "Heals the Sylph and all allies for 40% of their max HP."
      }
    ]
  },
  "Veneri (6%)": {
    innatePassives: [
      {
        level: 1,
        name: "Gold Rush",
        description: "Gain a damage buff the more gold you have; 0.2% dmg buff per 500 gold and caps at 20% at 50k gold."
      },
      {
        level: 1,
        name: "Enchant Affinity",
        description: "You have a higher chance of proccing enchants than other races."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Burst Trap",
        quote: "Throw down a rigged trap, exploding on the first melee attacker.",
        cost: 2,
        cooldown: 6,
        moveType: "Fire",
        category: "Attack",
        damage: 10,
        scaling: "SPD/LCK",
        effect: "Places a trap under the user or an ally; it triggers whenever an enemy uses a melee attack on that target. It disappears after 3 turns or after triggering twice. Its hits can trigger effects (proc coefficient 3).",
        image: "https://trello.com/1/cards/67c264bd0c479136d4ba5738/attachments/69760ea422e960cdae5d3198/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125173743.png"
      },
      {
        slot: "2nd Learn",
        level: 15,
        type: "Passive",
        name: "Potion Quaffer",
        quote: "Reduce toxicity from potions drank in battle.",
        effect: "You can use one extra Low Tier potion per fight."
      },
      {
        slot: "3rd Learn",
        level: 40,
        type: "Active",
        name: "Oppulence Cutter",
        quote: "Forge an attack with the blessing of Lodyssa using the fortune she granted. Consumes Gold to deal damage and then boost the user.",
        cost: 0,
        cooldown: 10,
        moveType: "Magic",
        category: "Attack/Buff",
        duration: "?",
        damage: 10,
        scaling: "STR/75 + ARC/75",
        effect: "Consume 1000 gold to create a blade, hitting the opponent and increasing your highest invested stat by (?). If you do not have enough gold the attack will fail (have at least 5k).",
        image: "https://trello.com/1/cards/67c264bd0c479136d4ba5738/attachments/697605a20b08108fd0430116/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125165903.png"
      }
    ]
  },
  "Ophimar (6%)": {
    innatePassives: [
      {
        level: 1,
        name: "Ecdysis",
        description: "When afflicted with Poison, Bleed, or Burn, decay these statuses by 2 instead of 1."
      },
      {
        level: 1,
        name: "Sharp Scales",
        description: "Start the battle off with 4 turns of Thorns."
      },
      {
        level: 1,
        name: "Deadly Venom",
        description: "Poison deals 1.1 true damage per stack instead of 1. Does not increase further with more than one Ophimar in the party."
      }
    ],
    learns: [
      {
        slot: "Level 5",
        level: 5,
        type: "Active",
        name: "Blacktongue",
        quote: "Coat your attacks in venom for 3 turns.",
        cost: 0,
        cooldown: 10,
        moveType: "Poison",
        category: "Utility",
        duration: 3,
        effect: "Grants you a 3-turn buff: every hit applies 1 Poison, and has a chance to deal a bonus hit with 5 base damage. The chance is 10 + 30 × (1 − 0.7^x)%, where x is the number of unique status effects on your target (10% at none, about 19% at 1, 25% at 2, 30% at 3, up to 40%)."
      },
      {
        slot: "Level 20",
        level: 20,
        type: "Passive",
        name: "Advanced Ecdysis",
        quote: "Ecdysis now also applies to Vulnerable, Weakened, and Cripple.",
        effect: "Ecdysis now also applies to Vulnerable, Weakened, and Cripple."
      },
      {
        slot: "Level 40",
        level: 40,
        type: "Passive",
        name: "New Skin, New Me",
        quote: "When you meditate, decay all statuses affected by Ecdysis by 2.",
        effect: "When you meditate, decay all statuses affected by Ecdysis by 2."
      }
    ]
  },
  "Drauga (6%)": {
    innatePassives: [
      {
        level: 1,
        name: "Vampiric Crits",
        description: "Crits will heal you for 10% of the attack's damage."
      },
      {
        level: 1,
        name: "Bloodlust",
        description: "Gain a speed buff whenever you kill enemies for the rest of the fight."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 10,
        type: "Active",
        name: "Illusion Cage",
        quote: "Create an illusion over yourself, causing the first enemy to attack you to be trapped in a cage of illusions.",
        cost: 2,
        cooldown: 8,
        moveType: "Magic",
        category: "Debuff",
        duration: "?",
        effect: "Place a trap onto a teammate, including yourself. When an enemy uses an attack targeting that player they will not attack and be given 2 stun. Not all attacks that target players will trigger this move, mainly ultimate attacks from bosses.",
        image: "https://trello.com/1/cards/67c264bffc295942b39c2329/attachments/69760750c86ad8b06caad7e0/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125170614.png"
      },
      {
        slot: "2nd Learn",
        level: 25,
        type: "Passive",
        name: "Enhanced Bloodlust",
        quote: "Gain more benefits from the blood of your enemies.",
        effect: "Each kill grants a 15% damage buff and a 15% speed buff for the rest of the fight. Stacks with multiple kills, up to 4 kills."
      },
      {
        slot: "3rd Learn",
        level: 35,
        type: "Active",
        name: "Blood Shards",
        quote: "Slash the air, creating a rift of blood that fires a barrage of shards at your enemy, healing you for a percentage of damage dealt. If the target is vulnerable, apply 3 bleeding.",
        cost: 3,
        cooldown: 9,
        moveType: "Magic",
        category: "Attack",
        damage: "1.2 x 6",
        scaling: "STR/80 + ARC/80",
        effect: "Send out a 6 hit attack of shards of blood, healing you for the damage they deal. If the enemy is vulnerable the last shard will apply 3 bleed onto the opponent.",
        image: "https://trello.com/1/cards/67c264bffc295942b39c2329/attachments/6976074f492874b8ee2e0210/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125170552.png"
      }
    ]
  },
  "Corvolus (3%)": {
    innatePassives: [
      {
        level: 1,
        name: "Energy Chance",
        description: "Chance to get +1 extra energy on your turn. Can stack with other energy gain enhancing passives."
      },
      {
        level: 1,
        name: "Essence Buff",
        description: "You have a 1.15x essence gain buff."
      },
      {
        level: 1,
        name: "Affinity Mastery",
        description: "Your Holy and Magic affinity skills get a 30% damage buff."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 1,
        type: "Active",
        name: "Cast Amplify",
        quote: "Amplify a target, causing their MAGIC, HOLY, FIRE, NATURE, ICE or DARK attacks to be empowered with more damage and a shorter cooldown.",
        cost: 1,
        cooldown: 9,
        moveType: "Magic",
        category: "Buff",
        duration: 4,
        effect: "Target an ally or yourself, giving a 20% damage buff to their magic, holy, fire, nature, ice and dark moves and decrease their cooldown by 1 for 3 turns.",
        image: "https://trello.com/1/cards/67c264c527229fb91db97a31/attachments/69760857a9c999175c48d491/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125171019.png"
      },
      {
        slot: "2nd Learn",
        level: 40,
        type: "Active",
        name: "Arcane Ritual",
        quote: "Manifest a runic array over the battlefield, causing you and your allies' magical affinity attacks to have a chance of being empowered, also boosts the recovery of allies.",
        cost: 3,
        cooldown: 14,
        moveType: "Magic",
        category: "Buff",
        duration: 5,
        effect: "Chance to give a ~40% damage buff to magic, holy, fire, nature, ice and dark moves and also increase regen. (Regen is most likely bugged right now after being tested).",
        image: "https://trello.com/1/cards/67c264c527229fb91db97a31/attachments/697608584a2a95b61d4915c0/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125171042.png"
      }
    ]
  },
  "Daminos (3%)": {
    innatePassives: [
      {
        level: 1,
        name: "4 Lives",
        description: "You have 4 lives compared to the usual 3. If played on the \"Mortal\" trial, this passive is replaced by a chance to get 1 bonus energy on your turn."
      },
      {
        level: 1,
        name: "Outgoing Healing",
        description: "You gain 20% more outgoing healing."
      },
      {
        level: 1,
        name: "The Horn",
        description: "If you are hit while at 25% HP or lower, you trigger the Horn and gain a passive heal of 2% of your max HP. This regeneration continues until you are hit again while above 25% HP."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 1,
        type: "Active",
        name: "Restructure",
        quote: "Triggers rapid cell regeneration on target.",
        cost: 1,
        cooldown: 9,
        moveType: "Nature",
        category: "Buff",
        duration: 3,
        effect: "Grants passive regeneration of 5 + 5% of max HP for 3 turns.",
        image: "https://trello.com/1/cards/67c264c735060c8f4da3827d/attachments/697604f0feb713d79e6bb65a/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125165606.png"
      },
      {
        slot: "2nd Learn",
        level: 40,
        type: "Active",
        name: "Mulligan Realm",
        quote: "Place down a roaring realm of pure draconic energy, granting you and allies increased regen and a chance to survive fatal blows.",
        cost: 3,
        cooldown: 10,
        moveType: "Nature",
        category: "Buff",
        duration: 4,
        effect: "Grants all allies heal up (~21% Outgoing), chance to gain mulligan upon fatal blow. (Mulligan is presumably bugged.)",
        image: "https://trello.com/1/cards/67c264c735060c8f4da3827d/attachments/697604ee0dda4ba0444da2c4/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125165524.png"
      }
    ]
  },
  "Dullahan (1%)": {
    innatePassives: [
      {
        level: 1,
        name: "4 Lives",
        description: "You have 4 lives compared to the usual 3. If played on the \"Mortal\" trial, this passive is replaced by a chance to get 1 bonus energy on your turn."
      },
      {
        level: 1,
        name: "Essence Gain",
        description: "Dullahans get more essence from defeating enemies."
      },
      {
        level: 1,
        name: "Bonus Stat Points",
        description: "Every 10 levels, Dullahans get 4 more stat points to allocate. This makes Dullahans have 16 more stat points than any other race at level 40, and 20 more at level 50."
      },
      {
        level: 1,
        name: "Fire Resistance",
        description: "Dullahans have an innate 20% fire resistance."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 1,
        type: "Active",
        name: "Ghostflame",
        quote: "Fire off a piece of your flame, igniting ghostflame on your enemy.",
        cost: 1,
        cooldown: 6,
        moveType: "Fire",
        category: "Attack",
        damage: 8,
        scaling: "STR/80 + ARC/80",
        effect: "Applies 3 ghostflame upon hit. Proc coefficient 3.",
        image: "https://trello.com/1/cards/67c264cf33024a462dad5164/attachments/697609209c82b34b34f24e62/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125171410.png"
      },
      {
        slot: "2nd Learn",
        level: 30,
        type: "Active",
        name: "Lifeless Skull",
        quote: "Fire out a blazing skull dealing high damage, igniting ghostflame.",
        cost: 2,
        cooldown: 5,
        moveType: "Fire",
        category: "Attack",
        damage: 14,
        scaling: "STR/80 + ARC/80",
        effect: "Always applies 3 ghostflame.",
        image: "https://trello.com/1/cards/67c264cf33024a462dad5164/attachments/6976097131e3c40624596cdb/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125171536.png"
      }
    ]
  },
  "Vydeer (1%)": {
    innatePassives: [
      {
        level: 1,
        name: "Dodge Energy",
        description: "Chance to get +1 extra energy when dodging skills."
      },
      {
        level: 1,
        name: "Blind Immunity",
        description: "You cannot be blinded."
      },
      {
        level: 1,
        name: "Crit Buildup",
        description: "Every turn gain 1.5% extra Critical Chance, capped at 15% extra Critical Chance after 10 turns."
      },
      {
        level: 1,
        name: "Sense (Exclusive Status)",
        description: "Gain 1 Sense when you dodge, at most once per turn. If you would be hit while above 4 Sense, you lose 4 Sense and autododge that attack, even if you guarded or blocked it. When you autododge the attack you still receive the statuses."
      },
      {
        level: 1,
        name: "Sense Stacks",
        description: "Each Sense stack you hold grants a 7.5% damage buff."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 1,
        type: "Active",
        name: "Sense Expansion",
        quote: "Heighten your senses, gaining extra Sense from dodging for 3 turns.",
        cost: 1,
        cooldown: 3,
        moveType: "Physical",
        category: "Buff",
        duration: 3,
        effect: "For 3 turns, whenever dodging grants you Sense, gain 1 additional Sense. Activating it also gives you a 40% aggro buff for 1 turn.",
        image: "https://trello.com/1/cards/68c4e8377457fe90caa1db35/attachments/69760bab3d9b18365e6e1df7/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172442.png"
      },
      {
        slot: "2nd Learn",
        level: 20,
        type: "Active",
        name: "Mind's Eye",
        quote: "Reflect any incoming damage for a turn, if no damage is reflected receive repercussions.",
        cost: 2,
        cooldown: 7,
        moveType: "Physical",
        category: "Buff",
        duration: 1,
        effect: "Enter a stance, reflecting the damage of the next move that hits you. The reflected hit's base damage is the incoming move's damage divided by 2, increased by 5% per level, and can no longer exceed 20. Each Sense stack you hold adds 10% more damage, up to +40%. The reflected hit can crit, trigger gear enchants, and is affected by weapon passives and shards. If you fail to reflect a hit you gain a 5-20% defense debuff.",
        image: "https://trello.com/1/cards/68c4e8377457fe90caa1db35/attachments/69760ba9c07fd9a8d6d72458/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172427.png"
      },
      {
        slot: "3rd Learn",
        level: 35,
        type: "Active",
        name: "Soul Reversal",
        quote: "Consume all of your Sense to heighten your allies' strength and evasion until your next turn.",
        cost: 3,
        cooldown: 14,
        moveType: "Physical",
        category: "Buff",
        duration: 1,
        effect: "Consumes all of your Sense. Until your next turn, all allies gain a Damage buff and an Autododge chance of 10% per Sense consumed (10X%, where X is the Sense consumed). You also gain +4% proc chance on everything per Sense consumed for 2 turns (4X%).",
        image: "https://trello.com/1/cards/68c4e8377457fe90caa1db35/attachments/69760ba864721dee19643e29/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172408.png"
      }
    ]
  },
  "Boreas (1%)": {
    innatePassives: [
      {
        level: 1,
        name: "Frost Stacks",
        description: "Your Physical and Magic affinity moves become Ice affinity moves. When using an Ice affinity move, gain 1 stack. Each stack grants 7% Damage and 4% Damage Reduction, up to 35% Damage and 20% Damage Reduction. Using a non-Ice affinity move removes 1 stack. Buff moves do not change stacks."
      },
      {
        level: 1,
        name: "Cold Application",
        description: "Attacking an enemy has a (~25%) chance to apply 2 Cold stacks."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Chilling Winds",
        quote: "Release a burst of cold outwards, hitting all enemies and applying Cold stacks.",
        cost: 1,
        cooldown: 4,
        moveType: "Ice",
        category: "Attack",
        damage: 9,
        scaling: "STR/60 + ARC/60",
        effect: "Hits all enemies, dealing moderate damage, and applies 2 Cold, 2 Vulnerable, and 2 Weakened, with a ?% chance to apply 1 Stun. Status effects are applied before the attack lands, allowing them to affect the damage.",
        image: "https://trello.com/1/cards/67e06e6b711c06ba1cf30453/attachments/69760c2c9fc7381e2510411f/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172709.png"
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Active",
        name: "Inner Frost",
        quote: "Heavy stun yourself for one turn. At the end, deal AoE dmg to all enemies.",
        cost: 2,
        cooldown: 12,
        moveType: "Ice",
        category: "Attack",
        damage: 21,
        scaling: "STR/60 + ARC/60",
        effect: "Receive 1 stack of Heavy Stun. At the end of its duration, deal high damage to all enemies and apply 1 Vulnerable and 4 Cold. Status effects are applied before the attack lands, allowing them to affect the damage.",
        image: "https://trello.com/1/cards/67e06e6b711c06ba1cf30453/attachments/69760c2bc9d3e290ac9d359a/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125172647.png"
      }
    ]
  },

  // Fulgora (1%), added 2026-12-03 from the owner's text. Stella's Brand's
  // element is "?" in the source, so it carries no moveType.
  "Fulgora (1%)": {
    innatePassives: [
      {
        level: 1,
        name: "Spatial Attunement",
        description: "Your Star Core takes the element closest to your soul color. Moves of your core's element deal 15% more damage. Using a move of another element switches your core to it. You take 10% more damage from elements other than your core."
      },
      {
        level: 1,
        name: "Star Core Resonance",
        description: "Using a move of your core's element grants a Polar Star (max 5). Switching cores costs 1 Polar Star. Moves of your core's element ignore 10% of the target's resistance to that element (up to 20% against enemies that resist it)."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 20,
        type: "Active",
        name: "Stella's Brand",
        quote: "Lock your Star Core and consume every Polar Star to brand a Star Field beneath you.",
        cost: 2,
        cooldown: 12,
        category: "Attack",
        duration: 3,
        damage: 4,
        scaling: "STR/60 + ARC/60",
        effect: "Attack / Heal | Element not stated | Proc coefficient 1 (?).\n\nLock your Star Core and consume every Polar Star to brand a Star Field beneath you for 3 turns. While it lasts, you take 15% more damage from every affinity and lose 5% max HP each turn (none under 10% HP).\n\n• 1-3 Polar Stars: the field bursts every turn, hitting all enemies (STR/60, ARC/60) once per star.\n• 4-5 Polar Stars: the field inverts, dealing nothing and healing you instead."
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Active",
        name: "Essence Evocation",
        quote: "Lose your Star Core affinity to unleash an effect based on your core's element.",
        cost: 2,
        cooldown: 12,
        category: "Buff",
        duration: 3,
        effect: "Type: your core's element | Proc coefficient 1.\n\nLose your Star Core affinity and lock Spatial Attunement and Star Core Resonance for 3 turns, unleashing an effect based on your core's element. Effects that reach more than one enemy are 33% weaker. Timed effects last 3 turns.\n\n• Physical: you and allies gain 10% crit rate.\n• Arcane: gain 3 NRG, allies gain 2.\n• Fire: detonate Burning without consuming it.\n• Ice: each Cold stack lowers enemy DR by 1%, up to 10%.\n• Nature: allies gain +2 regen and 1.2x incoming healing.\n• Poison: deal 50% of the target's Poison as damage and consume 5% of it.\n• Holy: the next enemy attack that lands heals you for 10% max HP and cleanses 2 debuffs.\n• Dark: +7.5% Multi per NRG left over.\n• Hex: apply 10 random Crippled, Weakened or Vulnerable.\n• Corruption: take 2.5% max HP true damage per turn, gain 15 Corrupt Energy and 30 Corrupt Power per turn, and Corrupt Energy decays 20% slower."
      }
    ]
  },

  // ── OBSCURE RACES ─────────────────────────────────────────────────────────
  "Lentum (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "Slime Speaker",
        description: "Allows you to speak with the King Slime statue without the Gelat Band."
      },
      {
        level: 1,
        name: "Slime Coloration",
        description: "Slimes summoned by the Gelat Band will have the same color as Lentum."
      },
      {
        level: 1,
        name: "Slime Regen",
        description: "Has 2 HP passive regeneration on its own."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 20,
        type: "Active",
        name: "Bane",
        quote: "Snap your fingers, creating a poison explosion, applying poison to your target and foes adjacent.",
        cost: 1,
        cooldown: 7,
        moveType: "Poison",
        category: "Attack",
        damage: 7,
        scaling: "STR/ARC",
        effect: "Deal damage and apply 3 poison to target and adjacent enemies.",
        image: "https://trello.com/1/cards/67c264d142324b97e969c236/attachments/69760ff24678dee060c2f6b9/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174229.png"
      },
      {
        slot: "2nd Learn",
        level: 30,
        type: "Passive",
        name: "Slimy Shield",
        quote: "When blocking a physical attack, blind and weaken your attacker.",
        effect: "When guarding/blocking melee attacks apply 2 weakened and 1 blind to the attacker."
      },
      {
        slot: "3rd Learn",
        level: 40,
        type: "Active",
        name: "Mucilage",
        quote: "Coat a target ally or self with your slime, creating a barrier that reduces incoming damage (depending on type, to a minimum of 1) from attacks for 3 turns.",
        cost: 3,
        cooldown: 12,
        moveType: "Magic",
        category: "Buff",
        duration: 3,
        effect: "Target yourself or an ally to get a damage reduction with an X% for 3 turns. (fire-type skills ignore mucilage)",
        image: "https://trello.com/1/cards/67c264d142324b97e969c236/attachments/69760ff3dc0e94a30105dc7a/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174306.png"
      }
    ]
  },
  "Amorus (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "Stun Immunity",
        description: "Immune to Stun Status Effect."
      },
      {
        level: 1,
        name: "Holy/Nature Weakness",
        description: "Holy and Nature affinity attacks deal 15% more damage to you."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Sinister Gaze",
        quote: "Stare at your enemy with your cursed eye to deal damage, empowered by the debuffs on you.",
        cost: 2,
        cooldown: 8,
        moveType: "Hex",
        category: "Attack/Buff",
        duration: "2 turns",
        damage: 7,
        scaling: "STR/80 + ARC/80",
        effect: "Deal damage to a target. Each debuff on you gives Sinister Gaze 35% more damage, up to 3 debuffs. It no longer cleanses or shares your debuffs, and no longer copies the target's buffs.",
        image: "https://trello.com/1/cards/67c264d744c6e0a59cc1cf57/attachments/697610a1b88b078367369dc0/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174518.png"
      },
      {
        slot: "2nd Learn",
        level: 15,
        type: "Passive",
        name: "Hexed Blood",
        quote: "Gives immunity to the hexed status effect.",
        effect: "Becomes immune to Hex Status Effect."
      },
      {
        slot: "3rd Learn",
        level: 35,
        type: "Active",
        name: "Undulating Hex",
        quote: "Unleash a large burst of hex from your cursed side that forms into a large blade of hex that drops onto a foe.",
        cost: 3,
        cooldown: 9,
        moveType: "Hex",
        category: "Attack",
        damage: 15,
        scaling: "STR/80 + ARC/80",
        effect: "Target an enemy, dealing damage and applying 1 hex, and also damages adjacent enemies for non-lethal damage. Cannot be dodged or blocked.",
        image: "https://trello.com/1/cards/67c264d744c6e0a59cc1cf57/attachments/697610a311515c77d6c25756/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174611.png"
      }
    ]
  },
  "Sheea (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "4 Lives",
        description: "You have 4 lives compared to the usual 3. If played on the \"Mortal\" trial, This passive is replaced by a chance to get 1 bonus energy on your turn."
      },
      {
        level: 1,
        name: "Reduced Cooldowns",
        description: "Cooldown to all moves is reduced by 1 turn."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Skyward Bolt",
        quote: "Condense your light into a bolt of shocking energy, has a chance to blind.",
        cost: 2,
        cooldown: 6,
        moveType: "Holy",
        category: "Attack",
        damage: 10,
        scaling: "STR/ARC",
        effect: "Shoots a bolt to a target, deals damage and has a chance to apply 2 blind.",
        image: "https://trello.com/1/cards/67c264d96e98da9ed20197c1/attachments/69761167850a7e2c6c96117b/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174933.png"
      },
      {
        slot: "2nd Learn",
        level: 25,
        type: "Active",
        name: "His Incandescence",
        quote: "Cleanse the target's debuffs and grant them a small-moderate buff to their highest stat.",
        cost: 3,
        cooldown: 8,
        moveType: "Holy",
        category: "Buff",
        duration: "?",
        effect: "Target yourself or ally, cleansing their debuffs, buffing their highest stat and giving a small heal. (doesn't heal if target had cursed before cleansing)",
        image: "https://trello.com/1/cards/67c264d96e98da9ed20197c1/attachments/69761165cb74c5eb51c47bf2/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125174902.png"
      }
    ]
  },
  "Inferion (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "2 Lives",
        description: "You have 2 lives compared to the usual 3."
      },
      {
        level: 1,
        name: "Burning Fury",
        description: "You get a non-visual ~15% attack buff while under burning, ghostflame or inferno. This does not stack and there is no defense buff."
      },
      {
        level: 1,
        name: "Magic Frailty",
        description: "You take 25% more magic damage and 10% less poison damage."
      },
      {
        level: 1,
        name: "Demonic Presence",
        description: "Every 5 turns, gain a 5% extra damage buff, 5% defense buff and 1 extra regen. Stacks 5 times. (the extra regen buff is bugged right now)"
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 15,
        type: "Passive",
        name: "Demonic Rage",
        quote: "rejuvenation comes with a price",
        effect: "Revive yourself, healing back to 50% of your max hp. Has a cooldown of 5 fights/encounters. (Note: it says it's a passive but it's actually a toolbar skill, you need to use right after you die and fall on the ground. ONLY WORKS IF YOU ARE IN A PARTY OR IN A BOSS FIGHT WITH MORE THAN 1 LIFE)"
      },
      {
        slot: "2nd Learn",
        level: 30,
        type: "Active",
        name: "Inferno Rift",
        quote: "Condense fire into your leg, then kick the floor, creating a wave of flame forwards towards an enemy, hits adjacent.",
        cost: 3,
        cooldown: 9,
        moveType: "Fire",
        category: "Attack",
        damage: 12,
        scaling: "STR/75 + ARC/75",
        effect: "Deal damage to target and adjacent enemies, applying 2 sunder and 3 burn to target, and 3 burn to yourself.",
        image: "https://trello.com/1/cards/67c264dceddd935095207ce9/attachments/6976150b1ad79d849306c1f5/download/%D0%91%D0%B5%D0%B7%2B%D0%BD%D0%B0%D0%B7%D0%B2%D0%B0%D0%BD%D0%B8%D1%8F31_20260125180506.png"
      }
    ]
  },
  "Gynx (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "Meditative Energy",
        description: "When meditating, gain 2 energy instead of 1."
      }
    ],
    learns: [
      {
        slot: "Level 5",
        level: 5,
        type: "Active",
        name: "Primordial Roar",
        quote: "Let out a frightening yell.",
        cost: 0,
        cooldown: 10,
        moveType: "Physical",
        category: "Utility",
        duration: 3,
        effect: "Reduces enemy damage by 25% for 3 turns (currently bugged). All statuses on you excluding Stuns do not decay for the next 3 turns. At the end of this duration you are granted 2X ShieldHP, where X equals the amount of negative statuses on you (includes stacks of the same status)."
      },
      {
        slot: "Level 20",
        level: 20,
        type: "Passive",
        name: "Energy Mantle",
        quote: "???",
        effect: "If you decide to meditate, all damage you take will be recorded and then converted into ShieldHP at the start of your next turn. This is based on the TrueDMG of an attack, disregarding any defense modifications you have. Even if you dodge an attack it is still counted. The ShieldHP provided cannot exceed your END stat and will cap at this number."
      },
      {
        slot: "Level 40",
        level: 40,
        type: "Active",
        name: "Hand of the Colossus",
        quote: "Pulverise an enemy with a powerful clap.",
        cost: 2,
        cooldown: 8,
        moveType: "Physical",
        category: "Attack",
        damage: 10,
        scaling: "STR/? + END/?",
        effect: "Enemy-wide melee attack (blockable and dodgeable). Applies 3 turns of Weakened alongside 2 turns of Taunt to all hit enemies."
      }
    ]
  },

  // ── WITHERED GROVE RACES ──────────────────────────────────────────────────
  // Added in the last week of the update and, per the changelog, untested
  // beyond appearance and actives "generally working" — expect drift.
  "Arborivia (3%)": {
    innatePassives: [
      {
        level: 5,
        name: "Vine Guard",
        description: "Landing an attack grants 2.5% DR and +0.75 Flat Regen, stacking cumulatively up to 5 times. The stacks dissipate if you do not attack for a turn.\n\nThe regen scales with stats such as Outgoing healing. Can only trigger once per turn."
      },
      {
        level: 15,
        name: "Foliage",
        description: "Vine Guard also grants a 10% chance to gain a bonus NRG at the start of your turn. This increases by 10% per Vine Guard stack you are holding, capping at 50%."
      },
      {
        level: 30,
        name: "Overgrowth",
        description: "Casting a move while at max HP raises your CRIT% and DR by 10% and your SPD by 20 until the start of your next turn.\n\nThe buff is granted at the point of casting, not when the move deals damage."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 10,
        type: "Active",
        name: "Leaf Thrust",
        quote: "Blow a barrage of leaves at the opponent, this move has a high chance to land a critical hit.",
        cost: 1,
        cooldown: 6,
        moveType: "Nature",
        category: "Damage",
        scaling: "STR/80 + ARC/80",
        damage: "2*3",
        effect: "Enemy-wide ranged attack. Unblockable and dodgeable.\n\nThis move has 50 extra CRIT%."
      },
      {
        slot: "2nd Learn",
        level: 40,
        type: "Active",
        name: "Maple Vindication",
        quote: "Cast a large tree behind yourself, dealing light damage to all opponents while active.",
        cost: 3,
        cooldown: 10,
        moveType: "Nature",
        category: "Damage",
        duration: 3,
        scaling: "STR/80 + ARC/90",
        damage: "2",
        effect: "Enemy-wide and party-wide, ranged, unblockable and undodgeable. Cannot stack.\n\nGrants +1 FlatRGN and 10% DR. Every 1 BaseDMG you deal raises the strength of both by 5%, stacking additively — dealing 20 BaseDMG over the duration means +2 FlatRGN and 20% DR to you and your allies. The FlatRGN granted can scale with Outgoing healing.\n\nLike Ranger's Perennial Canopy this damages all opponents at the start of your turn while active, but unlike it this also deals damage on the turn it is cast. The most recently cast Maple Vindication takes precedence.\n\nThe tree colour follows your race variant's colour and the leaves your soul colour."
      }
    ]
  },

  "Calvariae (3%)": {
    innatePassives: [
      {
        level: 1,
        name: "Broken Bones",
        description: "Upon losing HP equal to 5% or more of your max HP, recover 4 HP on your next turn. This can trigger up to 3 times in a turn and stacks up to 3 times in total.\n\nThe healing amount scales with Incoming healing, NOT Outgoing."
      },
      {
        level: 20,
        name: "Frail Body",
        description: "If an instance of damage would deal 15% or more of your max HP, halve it and take the other half on your next turn.\n\nThe calculation runs after DR and other factors, reducing the incoming hit by 50%. The delayed half is TrueDMG and ignores all DR. Moves dealing TrueDMG cannot trigger this, and it cannot trigger while damage is already stored."
      },
      {
        level: 30,
        name: "Frugality",
        description: "Broken Bones now also raises your Incoming Healing by 20% when it triggers, until the end of your next turn."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Bone Throw",
        quote: "Rip two bones out of your body, causing you to deal light damage to yourself, then throw them at the opponent.",
        cost: 0,
        cooldown: 3,
        moveType: "Physical",
        category: "Damage",
        scaling: "STR/75",
        damage: "3.5*2",
        effect: "Single-target ranged attack. Blockable and dodgeable.\n\nThe second hit applies 2 turns of Bleeding. Costs you 5% of your max HP as True SelfDMG."
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Active",
        name: "Brittle Cure",
        quote: "Deal heavy self damage based on your current HP, then grant yourself DR.",
        cost: 1,
        cooldown: 8,
        moveType: "Physical",
        category: "Buff",
        duration: 4,
        effect: "Self-target utility.\n\nDeals 2 x 10% of your current HP as True SelfDMG and grants a 25% DR buff. Taking damage while active gives 1 NRG, once per turn.\n\nThe buff is granted before the self damage is dealt."
      }
    ]
  },
  // ── OBTAINABLE: PUMPULP ───────────────────────────────────────────────────
  // Halloween update (owner, 2026-10-18). Both actives switch between Nature
  // and Fire each time you meditate; they are listed as Nature. Neither move's
  // scaling is stated.
  "Pumpulp (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "Harvest Wind",
        description: "You can use the scroll move Wind Reflect on any class."
      },
      {
        level: 1,
        name: "Flaming Touch",
        description: "Your hits have an 8% chance to apply 2 stacks of Burning to the target."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 15,
        type: "Active",
        name: "Gourd Roll",
        quote: "Turn into a huge pumpkin and roll into an enemy. Its element switches between Nature and Fire each time you meditate. Nature burns lightly and heals your weakest ally with every hit. Fire burns heavily with every hit.",
        cost: 2,
        cooldown: 7,
        moveType: "Nature",
        category: "Attack",
        damage: "3x4",
        effect: "Single-Target | Utility | Nature or Fire (switches each time you meditate).\n\nNature: burns lightly and heals your weakest ally with every hit. Fire: burns heavily with every hit. Applies 2 Burning (3 before the 2026-11-24 patch). Scaling is not stated."
      },
      {
        slot: "2nd Learn",
        level: 25,
        type: "Passive",
        name: "Burning Care",
        quote: "Your heals become stronger depending on how much your enemies are burning.",
        effect: "Gain outgoing healing based on how many stacks of Burning are on enemies (caps at 25%)."
      },
      {
        slot: "3rd Learn",
        level: 30,
        type: "Passive",
        name: "Nature's Grace",
        quote: "Using Nature moves regenerates your party.",
        effect: "Using Nature moves heals your party for 2.5% HP. This heal does not scale."
      },
      {
        slot: "4th Learn",
        level: 35,
        type: "Active",
        name: "Root Lantern",
        quote: "Emit radiance from your face. Its element switches between Nature and Fire each time you meditate. Nature grants an ally regeneration and damage reduction for 2 turns. Fire sets an enemy ablaze and empowers your team for 2 turns based on how badly it burns.",
        cost: 3,
        cooldown: 9,
        moveType: "Nature",
        category: "Buff",
        duration: 2,
        effect: "Utility | Team-Wide | Nature or Fire (switches each time you meditate).\n\nNature: an ally gains regeneration and damage reduction for 2 turns. Fire: sets an enemy ablaze and empowers your team for 2 turns, based on how badly it burns."
      }
    ]
  },
  // Winter update (2026-12-23), from its patch notes. Damage scalings are only
  // published for Cinder Combustion, so the other moves carry none.
  "Cresdan (3%)": {
    innatePassives: [
      {
        level: 1,
        name: "Mooncharm",
        description: "Each energy you spend gives 1 Mooncharm, up to 15. Each one you hold gives +2% proc coefficient, and +2% to the Bleed and Poison stacks you apply."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Call Moonwolf",
        quote: "Spend all your Mooncharm (5 or more) to call a wolf you control.",
        cost: 0,
        cooldown: 0,
        moveType: "Physical",
        category: "Utility",
        effect: "Spends all your Mooncharm, at least 5, to call a Moonwolf you control. More Mooncharm makes it stay longer, take more damage and hit harder."
      },
      {
        slot: "Moonwolf",
        level: 5,
        type: "Active",
        name: "Rake",
        quote: "",
        cost: 0,
        cooldown: 0,
        moveType: "Physical",
        damage: 5,
        effect: "The Moonwolf rakes an enemy with its claws."
      },
      {
        slot: "Moonwolf",
        level: 5,
        type: "Active",
        name: "Moon Fang",
        quote: "",
        cost: 2,
        cooldown: 3,
        moveType: "Physical",
        damage: 11,
        effect: "The Moonwolf bites an enemy, applying 3 Bleed."
      },
      {
        slot: "Moonwolf",
        level: 5,
        type: "Active",
        name: "Gorge",
        quote: "",
        cost: 3,
        cooldown: 5,
        moveType: "Physical",
        damage: 12,
        effect: "The Moonwolf tears into an enemy. The damage goes up by 10% for each stack of Bleed on them, up to double."
      },
      {
        slot: "2nd Learn",
        level: 20,
        type: "Passive",
        name: "Waxing Moon",
        quote: "",
        effect: "Your hits and your Moonwolf's apply 1 Moonscar, up to 5. Each one makes Bleed deal 10% more to that enemy, no matter who applied the Bleed."
      },
      {
        slot: "3rd Learn",
        level: 30,
        type: "Active",
        name: "Moonfall Hunt",
        quote: "",
        cost: 3,
        cooldown: 8,
        moveType: "Physical",
        category: "Attack",
        damage: 16,
        effect: "Leap onto an enemy, applying 3 Bleed. Gives you 3 extra Mooncharm, and 2 energy to your Moonwolf if it is out."
      },
      {
        slot: "4th Learn",
        level: 40,
        type: "Active",
        name: "Wolf Moon",
        quote: "",
        cost: 0,
        cooldown: 0,
        moveType: "Physical",
        category: "Buff",
        effect: "Needs 10 Mooncharm. Become a giant werewolf: each of your hits is followed by a claw swipe. You lose 4 Mooncharm per turn and turn back at 0. Does not use your turn."
      },
      {
        slot: "5th Learn",
        level: 40,
        type: "Active",
        name: "Moon Eater",
        quote: "",
        cost: 3,
        cooldown: 0,
        moveType: "Physical",
        category: "Attack",
        damage: 3,
        effect: "Only in Wolf Moon. Eats all your Mooncharm for 3 damage each (the figure here is for one), and 15% more for each turn you have been transformed. Ends the form."
      }
    ]
  },
  "Flurie (3%)": {
    innatePassives: [
      {
        level: 1,
        name: "Carnivore",
        description: "Strike and Shoot apply 2 Poisoned. Magic Missile applies 2 Weakened. Moves that cost 1 or more energy get a 10% bonus as Nature damage."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 5,
        type: "Active",
        name: "Snap Bite",
        quote: "",
        cost: 1,
        cooldown: 3,
        moveType: "Nature",
        category: "Attack",
        damage: 9,
        effect: "Your arm stretches into a whip that applies 1 Cold. It hits again for every 10 Poison on the target, up to 5 more times, and heals you for each stack of Weakened on it."
      },
      {
        slot: "2nd Learn",
        level: 20,
        type: "Passive",
        name: "Overwinter",
        quote: "",
        effect: "While an enemy is Cold, its Weakened does not wear off and Poisoned hurts it 15% more."
      },
      {
        slot: "3rd Learn",
        level: 30,
        type: "Active",
        name: "Lost Forest",
        quote: "",
        cost: 3,
        cooldown: 15,
        moveType: "Nature",
        category: "Buff",
        duration: 3,
        effect: "For 3 turns your whole team cannot be given most harmful statuses. A blocked one heals that ally instead, and so does every stack of status that wears off."
      },
      {
        slot: "4th Learn",
        level: 40,
        type: "Active",
        name: "Black Garden Blood",
        quote: "",
        cost: 6,
        cooldown: 20,
        moveType: "Nature",
        category: "Attack",
        damage: 30,
        effect: "Impale an enemy. They stay Weakened for the rest of the fight and get True Poison: 3 Poison every round, and they take 5% extra from every hit."
      }
    ]
  },
  "Cyendal (Ob)": {
    innatePassives: [
      {
        level: 1,
        name: "Heat Instinct",
        description: "You know Fireball on any class and with any weapon. For you it is a Bonus Action, has a 6 turn cooldown and always applies 2 Burning."
      },
      {
        level: 1,
        name: "Burning Infliction",
        description: "Statuses you apply have a 15% chance to also apply that many Burning, up to 10. If the target was already Burning, there is a 33% chance to also apply 2 Cinderflame. All Burning you apply is doubled, and doubled again if the target is already Burning."
      }
    ],
    learns: [
      {
        slot: "1st Learn",
        level: 25,
        type: "Active",
        name: "Flames of the Heart",
        quote: "",
        moveType: "Fire",
        category: "Buff",
        duration: 2,
        effect: "Eats all Burning on every enemy. Every ally gets that much grey health for 2 turns, up to half of their max HP. While their HP is under that line they have One Shot Protection once a turn, and each save gives you 2 Ashborn, your own included.\n\nCost and cooldown are not published."
      },
      {
        slot: "2nd Learn",
        level: 35,
        type: "Active",
        name: "Cinder Combustion",
        quote: "",
        moveType: "Fire",
        category: "Attack",
        duration: 5,
        damage: 15,
        scaling: "STR/75 + ARC/75",
        effect: "Wings of fire surround the fight for 5 turns. Each turn they eat 10 stacks of Burning, Cinderflame or Ghostflame from all enemies. Ashborn covers what is missing, each one counting for 2 stacks. If fed, they hit every enemy for the damage shown and heal every ally for 5% of their max HP.\n\nCost and cooldown are not published."
      },
      {
        slot: "3rd Learn",
        level: 40,
        type: "Passive",
        name: "Ash Reborn",
        quote: "",
        effect: "While Cinder Combustion's wings are up and an enemy is Burning, a killing hit costs you 3 Ashborn instead. You lose HP equal to 25% of that hit for the rest of the fight and are Stunned for 1 turn."
      }
    ]
  }
};
