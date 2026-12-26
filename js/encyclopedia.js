/* ── Encyclopedia + Tracker System ───────────────────────────────────────────
   Single IIFE that owns:
     • ENC_ITEMS / TYPE_ORDER / boss-move / artifact / mark / covenant data
     • Encyclopedia list + detail render (main page)
     • Venia Orb Tracker · Petent Tracker · Astra Tracker
   PiP support: _vtDoc / _ptDoc / _atDoc / _chatDoc (set by overlay.js) let
   each tracker render into the Document PiP window instead of the main page.
   Exposes: _ENC_ITEMS, _encGetDetail, _encFilter, _encSearch, _encGotoItem,
            _encMoveBack, _veniaTrackerOpen/Close/Popout, _petentTrackerOpen/
            Close/Popout, _astraTrackerOpen/Close/Popout,
            _vtSetDoc, _ptSetDoc, _atSetDoc, _vtRender, _ptRender, _atRender
   ──────────────────────────────────────────────────────────────────────────── */
(function () {
  /* ── Item data: [name, type, description] ────────────────────────────────
     description = '' means no known in-game description yet               */
  const ENC_ITEMS = [

    /* ── ORES ─────────────────────────────────────────────────────────── */
    ['Aestic Ore',            'Ore',             'Can be mined in a cave near <button class="enc-desc-link" data-enc-nav="Icerift Approach">Icerift Approach</button> (Barber side) using a Pickaxe or Dynamite.\n\nUsed to craft the following armor:\n\nDroppable Blueprint: <button class="enc-desc-link" data-enc-nav="Explorer">Explorer</button>, <button class="enc-desc-link" data-enc-nav="Nobleman">Nobleman</button>, <button class="enc-desc-link" data-enc-nav="Chainmail Guard">Chainmail Guard</button>\n\nSuperclass: Paladin (<button class="enc-desc-link" data-enc-nav="Paladin Cuirass">Paladin Cuirass</button>), Berserker (<button class="enc-desc-link" data-enc-nav="Raging Warrior">Raging Warrior</button>), Elementalist (<button class="enc-desc-link" data-enc-nav="Arcane Robes">Arcane Robes</button>), Ranger (<button class="enc-desc-link" data-enc-nav="Lifebound Archer">Lifebound Archer</button>), Rogue (<button class="enc-desc-link" data-enc-nav="Rogue Hunter">Rogue Hunter</button>), Assassin (<button class="enc-desc-link" data-enc-nav="Shadow Cloak">Shadow Cloak</button>), Monk (<button class="enc-desc-link" data-enc-nav="Traveling Pasmark">Traveling Pasmark</button>), Brawler (<button class="enc-desc-link" data-enc-nav="Wandering Practitioner">Wandering Practitioner</button>), Darkwraith (<button class="enc-desc-link" data-enc-nav="Shade Walker">Shade Walker</button>), Saint (<button class="enc-desc-link" data-enc-nav="Pathfinder Martyr">Pathfinder Martyr</button>), Lancer (<button class="enc-desc-link" data-enc-nav="Armored Lancer">Armored Lancer</button>), Impaler (<button class="enc-desc-link" data-enc-nav="Bloody Menace">Bloody Menace</button>), Lionheart (<button class="enc-desc-link" data-enc-nav="Venerated Legionnaire">Venerated Legionnaire</button>), Arbiter (<button class="enc-desc-link" data-enc-nav="Deathmantle">Deathmantle</button>)'],
    ['Ferrus Ore',            'Ore',             'Can be mined in a cave near <button class="enc-desc-link" data-enc-nav="Icerift Approach">Icerift Approach</button> (Barber side) using a Pickaxe or Dynamite.\n\nUsed to craft the following armor:\n\nDroppable Blueprint: <button class="enc-desc-link" data-enc-nav="Trapper">Trapper</button>, <button class="enc-desc-link" data-enc-nav="Chainmail Guard">Chainmail Guard</button>\n\nSuperclass: Paladin (<button class="enc-desc-link" data-enc-nav="Paladin Cuirass">Paladin Cuirass</button>), Blade Dancer (<button class="enc-desc-link" data-enc-nav="Adept Warrior">Adept Warrior</button>), Berserker (<button class="enc-desc-link" data-enc-nav="Raging Warrior">Raging Warrior</button>), Rogue (<button class="enc-desc-link" data-enc-nav="Rogue Hunter">Rogue Hunter</button>), Assassin (<button class="enc-desc-link" data-enc-nav="Shadow Cloak">Shadow Cloak</button>), Brawler (<button class="enc-desc-link" data-enc-nav="Wandering Practitioner">Wandering Practitioner</button>), Darkwraith (<button class="enc-desc-link" data-enc-nav="Shade Walker">Shade Walker</button>), Saint (<button class="enc-desc-link" data-enc-nav="Pathfinder Martyr">Pathfinder Martyr</button>), Lancer (<button class="enc-desc-link" data-enc-nav="Armored Lancer">Armored Lancer</button>), Lionheart (<button class="enc-desc-link" data-enc-nav="Venerated Legionnaire">Venerated Legionnaire</button>), Citadel (<button class="enc-desc-link" data-enc-nav="Fortified Seer">Fortified Seer</button>)'],
    ['Laneus Ore',            'Ore',             'Can be mined in the Assassin Trainer cave near the <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button> entrance using a Pickaxe or Dynamite.\n\nUsed to craft the following armor:\n\nDroppable Blueprint: None\n\nSuperclass: Blade Dancer (<button class="enc-desc-link" data-enc-nav="Adept Warrior">Adept Warrior</button>), Berserker (<button class="enc-desc-link" data-enc-nav="Raging Warrior">Raging Warrior</button>), Elementalist (<button class="enc-desc-link" data-enc-nav="Arcane Robes">Arcane Robes</button>), Hexer (<button class="enc-desc-link" data-enc-nav="Magister Apprentice">Magister Apprentice</button>), Necromancer (<button class="enc-desc-link" data-enc-nav="Corrupt Caster">Corrupt Caster</button>), Ranger (<button class="enc-desc-link" data-enc-nav="Lifebound Archer">Lifebound Archer</button>), Assassin (<button class="enc-desc-link" data-enc-nav="Shadow Cloak">Shadow Cloak</button>), Monk (<button class="enc-desc-link" data-enc-nav="Traveling Pasmark">Traveling Pasmark</button>), Saint (<button class="enc-desc-link" data-enc-nav="Pathfinder Martyr">Pathfinder Martyr</button>), Impaler (<button class="enc-desc-link" data-enc-nav="Bloody Menace">Bloody Menace</button>), Lionheart (<button class="enc-desc-link" data-enc-nav="Venerated Legionnaire">Venerated Legionnaire</button>), Citadel (<button class="enc-desc-link" data-enc-nav="Fortified Seer">Fortified Seer</button>), Arbiter (<button class="enc-desc-link" data-enc-nav="Deathmantle">Deathmantle</button>)'],

    /* ── INGREDIENTS ──────────────────────────────────────────────────── */
    ['Carnastool',            'Ingredient',      'Can be found in the Desert.'],
    ['Cryastem',              'Ingredient',      'Can be found in <button class="enc-desc-link" data-enc-nav="Icerift Approach">Icerift Approach</button>.'],
    ['Crylight',              'Ingredient',      'Rarely found in place of Everthistle.'],
    ['Driproot',              'Ingredient',      'Can be found in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Forest</button>.'],
    ['Everthistle',           'Ingredient',      'Can be found in the forest around <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button> and <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot</button>.'],
    ['Haze Chunk',            'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Fog Spirit">Fog Spirit</button>, which can be encountered in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Forest</button>.'],
    ['Hightail',              'Ingredient',      'Can be found in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Forest</button>.'],
    ['Mushroom Cap',          'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Zombie Mushroom">Zombie Mushroom</button> and <button class="enc-desc-link" data-enc-nav="Venom Shroom">Venom Shroom</button>, which can be encountered in <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button> and <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Forest</button>, respectively.\n\nCan be bought from Mysterious Merchant (Events).'],
    ['Restless Fragment',     'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Stray Sandstorm">Stray Sandstorm</button>, which can be encountered in the Desert.\n\nCan be bought from Mysterious Merchant (Events).'],
    ['Rot Core',              'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Cess Horror">Cess Horror</button> and Sentient Darkness, which can be encountered in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Forest</button>.'],
    ['Sand Core',             'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Sand Elemental">Sand Elemental</button>, which can be encountered in the Desert.\n\nCan be bought from Mysterious Merchant (Events).'],
    ['Slime Chunk',           'Ingredient',      'Drops from <button class="enc-desc-link" data-enc-nav="Slime">Slimes</button>, which can be encountered in <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button>.\n\nCan be bought from Mysterious Merchant (Events).'],


    /* ── GEAR ─────────────────────────────────────────────────────────── */
    ['7 Leafed Everthisel',   'Gear',            ''],
    ['Arbusta Tear',          'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Thief">Thief</button>, <button class="enc-desc-link" data-enc-nav="Slime">Slime</button>, <button class="enc-desc-link" data-enc-nav="Grass Spirit">Grass Spirit</button>, and <button class="enc-desc-link" data-enc-nav="Zombie Mushroom">Zombie Mushroom</button>.'],
    ['Aspect of Maladaptation','Gear',           'Drops from <button class="enc-desc-link" data-enc-nav="Thorian, The Rotten">Thorian</button>.'],
    ['Band Of Crushing Force', 'Gear',           'Drops from <button class="enc-desc-link" data-enc-nav="Sand Golem">Sand Golem</button>.\n\nA band that amplifies the raw force behind physical strikes.'],
    ['Blazing Perforator',    'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Yar\'Thul, The Blazing Dragon">Yar\'Thul</button>.'],
    ['Chocolate Egg',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>. Can also be obtained from an <button class="enc-desc-link" data-enc-nav="Egg Basket">Egg Basket</button>.\n\nA festive egg of mysterious origin. A rare seasonal collectible.'],
    ['Coagulated Finger Nail','Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Cursed Corpse">Cursed Corpse</button>.'],
    ['Crystal Sphere',        'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Sand Elemental">Sand Elemental</button>.'],
    ['Crystalized Star',      'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gon">Gon</button>, <button class="enc-desc-link" data-enc-nav="Thanasludd">Thanasludd</button>, and <button class="enc-desc-link" data-enc-nav="Star Slime">Star Slime</button>.\n\nGain a flat +3 Luck every successful crit for 2 turns. The stacks have no cap.'],
    ['Cursed Brand',          'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Cursed Corpse">Cursed Corpse</button> and <button class="enc-desc-link" data-enc-nav="Sentient Darkness">Sentient Darkness</button>.\n\nA brand marked with a curse. Grants power at the cost of the wearer\'s stability.'],
    ['Deathbeak Dagger',      'Gear',            ''],
    ['Delicate Purse',        'Gear',            'Grants 200 gold at the end of an encounter. Taking damage during the fight reduces the gold received.'],
    ['Desert Escutcheon',     'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Duneguard">Duneguard</button>.'],
    ['Divine Promise',        'Gear',            ''],
    ['Dragon Memior',         'Gear',            ''],
    ['Dust Devil\'s Eye',     'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.'],
    ['Dust Storm',            'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Stray Sandstorm">Stray Sandstorm</button>.'],
    ['Ramizcan Idol',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Stray Sandstorm">Stray Sandstorm</button>.\n\nGrants a 15% damage buff for 1 turn after blocking or parrying. Stacks up to 2 times.'],
    ['Grain Of Balance',      'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Stray Sandstorm">Stray Sandstorm</button>.\n\nTakes 25% off your highest stat and grants half of the stat points lost to your other stats (it used to grant a quarter).'],
    ['Egg Shelmet',           'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>. Can also be obtained from an <button class="enc-desc-link" data-enc-nav="Egg Basket">Egg Basket</button>.\n\nA helmet fashioned from a giant egg shell. Provides modest protection.'],
    ['Elemental Infuser',     'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Pterathanaian">Pterathanaian</button>.'],
    ['Elementary Resonance',  'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Frosted Slime">Frosted Slime</button> and <button class="enc-desc-link" data-enc-nav="Joyous Spirit">Joyous Spirit</button>.'],
    ['Eroded Blade',          'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.'],
    ['Everbeating Drum',      'Gear',            ''],
    ['Expedite Anklet',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Fog Spirit">Fog Spirit</button>.\n\nAn anklet enchanted to increase the wearer\'s movement speed.'],
    ['Focused Mind',          'Gear',            ''],
    ['Forest Charm',          'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Grass Spirit">Grass Spirit</button>.'],
    ['Frozen Diadem',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button>.'],
    ['Frostburned Rune',      'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Yar\'Thul, The Blazing Dragon">Yar\'Thul</button> and <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button>.'],
    ['Frosty Topper',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Frosted Slime">Frosted Slime</button> and <button class="enc-desc-link" data-enc-nav="Joyous Spirit">Joyous Spirit</button>.'],
    ['Gelat Band',            'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Slime King">Slime King</button>.'],
    ['Gilded Pouch',          'Gear',            ''],
    ['Gleaming Carrot',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>. Can also be obtained from an <button class="enc-desc-link" data-enc-nav="Egg Basket">Egg Basket</button>.'],
    ['Golem Rune Core',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Sand Golem">Sand Golem</button>.'],
    ['Imbued Chains',         'Gear',            ''],
    ['Imbuement Reliquary',   'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Seraphon">Seraphon</button>.'],
    ['Imperial Headband',     'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Lava Crab">Lava Crab</button>.'],
    ['Impure Crown',          'Gear',            ''],
    ['Natural 21', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>. Called Lethal Blackjack before the Winter update.\n\nInnate: +7 Luck.\n\nMeditating adds up the base damage of the skills you used in the last 3 turns. How close you are to 21 changes your crits:\n\n• Exactly 21: +15% crit chance and 1.15x crit damage for 4 turns.\n• 1 away: +7.5% crit chance and 1.075x crit damage for 3 turns.\n• 2 away: +5% crit chance and 1.05x crit damage for 2 turns.\n• 3 or more away: lose 5% crit chance for each point you were off by, for 5 turns.'],
    ["Madseer's Codex",       'Gear',            ''],
    ['Magma Charm',           'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Lava Crab">Lava Crab</button>.'],
    ['Molten Carapace',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Lava Crab">Lava Crab</button>.'],
    ["Narthana's Leaf",       'Gear',            ''],
    ['Open Hand',             'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.'],
    ['Parasitic Leech',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Goblin">Goblin</button>.'],
    ['Party Egg',             'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>.\n\nActive — Egg Throw (Cost: 2, CD: 6): Throws an egg dealing 5 damage (SPD/80 scaling). On hit grants 7.5% speed boost and applies 2 random status effects.'],
    ["Pathfinder's Mark",     'Gear',            ''],
    ['Phantom Ooze',          'Gear',            ''],
    ["Ptera's Heart",         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Pterathanaian">Pterathanaian</button>.'],
    ['Rabbit Pelt',           'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>. Can also be obtained from an <button class="enc-desc-link" data-enc-nav="Egg Basket">Egg Basket</button>.'],
    ["Rabbit's Foot",         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Gigapascha">Gigapascha</button>. Can also be obtained from an <button class="enc-desc-link" data-enc-nav="Egg Basket">Egg Basket</button>.\n\nA lucky rabbit\'s foot. Said to bring fortune to whoever carries it.'],
    ['Sanguine Fang',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Cess Horror">Cess Horror</button>.'],
    ['Shard of Blight',       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Fog Spirit">Fog Spirit</button>, <button class="enc-desc-link" data-enc-nav="Cursed Corpse">Cursed Corpse</button>, and <button class="enc-desc-link" data-enc-nav="Sentient Darkness">Sentient Darkness</button>.'],
    ['Shattered Clockhand',   'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Thief">Thief (Mob)</button>.\n\nWhen using Strike, you have a 30% chance to decrease all your move cooldowns by 1 turn.'],
    ['Snorb',                 'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Frosted Slime">Frosted Slime</button> and <button class="enc-desc-link" data-enc-nav="Joyous Spirit">Joyous Spirit</button>.'],
    ['Spiked Steel Ball',     'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Desert Bandit">Desert Bandit</button>.\n\nPassive: 30–40% chance to apply 1 Vulnerable and 1 Weakened on hit. When this effect procs, a separate hit deals 35% of the attack\'s damage, added onto the final value.'],
    ['Spore Root',            'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Zombie Mushroom">Zombie Mushroom</button>.'],
    ['Stone Brand',           'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Sand Golem">Sand Golem</button>.'],
    ['Tainted Quiver',        'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Thorian, The Rotten">Thorian</button>.'],
    ['Tear Blood Crystal',    'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Carnis">Carnis</button>.'],
    ['The Biggest Pebble',    'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Thief">Thief</button> and <button class="enc-desc-link" data-enc-nav="Slime">Slime</button>.\n\nAn impressive specimen of a pebble. Completely unremarkable, yet somehow sought after.'],
    ['The Last Straw',        'Gear',            ''],
    ['The Smallest Boulder',  'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.'],
    ["Traveler's Lamp",       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Cursed Corpse">Cursed Corpse</button>.'],
    ['Vainglorious Locket',   'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Metrom\'s Vessel">Metrom\'s Vessel</button>.'],
    ['Vow of Ruin',           'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button>.'],
    ['Blazing Brand',         'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Magma Golem">Magma Golem</button>.\n\nWhen enemies attack your summons, they take small damage and receive 3 Burn.'],
    ['Vulcan Knuckle',        'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Magma Golem">Magma Golem</button>.'],
    ['Wicked Crown',          'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Venom Shroom">Venom Shroom</button>.'],
    ["Yarthul's Wrath",       'Gear',            'Drops from <button class="enc-desc-link" data-enc-nav="Yar\'Thul, The Blazing Dragon">Yar\'Thul</button>.'],

    /* Withered Grove — the "Corrupt Power" gears. Each grants a small
       unconditional bonus on every attack. Once per turn, while in a Corruption
       Form with enough Corrupt Power banked, that bonus can be spent up to a
       much larger one. Dropped by the Withered Grove enemies. */
    ['Ages Pages', 'Gear', 'Drops from Withered Grove enemies. Reworked in the Winter update.\n\nInnate: +4 Luck.\n\nA Page orbits you for every turn you do not attack and every hit that does not crit, up to 8. Each Page gives +4% Crit Chance. A crit uses up all your Pages.\n\nIn a Corruption Form: critting with more than 3 Pages gives 10 Corrupt Power and 2 Corrupt Energy.'],
    ['Blooming Eye', 'Gear', 'Drops from Withered Grove enemies. Reworked in the Winter update.\n\nInnate: +5 Arcane.\n\nYour first hit on an enemy Marks it for 3 turns and ends its Invisibility. Your hits on Marked enemies pierce 15% of their defenses and resistances, and get a 10% damage boost if they are Sundered.\n\nIn a Corruption Form: they pierce 30%, and the Sundered boost grows by 0.05% for each Corrupt Power you have.'],
    ['Crystalline Spike', 'Gear', 'Drops from Withered Grove enemies. Reworked in the Winter update.\n\nInnate: +4 Strength.\n\nYour hits put a Crystal on the target, and it grows by 1 each turn. Each Crystal makes the target take 2% more damage from you, up to 10%.\n\nAt 5 Crystals they shatter for 5% of the damage you dealt since the first one, or 10% if the fifth Crystal grows between hits.\n\nIn a Corruption Form: your hits add 2.'],
    ['Shadow Gauntlets',      'Gear',            'Drops from Withered Grove enemies.\n\nAlways grants +1% Lifesteal. Once per turn while in a Corruption Form, spending 45 Corrupt Power raises this to +25% Lifesteal for that attack.'],
    ['Infected Skin', 'Gear', 'Drops from Withered Grove enemies. Reworked in the Winter update.\n\nInnate: +2 Strength, +2 Endurance.\n\n20% of the damage you take is held back and dealt to you over your next 2 turns.\n\nIn a Corruption Form: 35% is held back, and that part gets up to 3x your Damage Resist, growing with your Corrupt Energy. Whatever is left when the fight ends is gone.'],
    ['Lucky Horns', 'Gear', 'Drops from Withered Grove enemies. Reworked in the Winter update.\n\nInnate: +4 Speed.\n\nYour hits have a 10% chance to deal 40% more damage as true damage. The chance goes up to 20% at 100 Corrupt Energy.\n\nIn a Corruption Form: the chance is always 40%. Each one costs 5 Corrupt Energy and 10 Corrupt Power, taking health for what you cannot pay, and your Corrupt Energy drains 15% faster.'],
    /* Withered Grove gears. The changelog's stat table lists these without a
       source; the game dev confirmed the area. Effects are still undocumented. */
    ['Dread Fang',            'Gear',            'Drops from Withered Grove enemies.'],
    ['Empty Blade',           'Gear',            'Drops from Withered Grove enemies.'],
    ['Faded Heirloom',        'Gear',            'Drops from Withered Grove enemies.'],
    ['Ring of Heroism',       'Gear',            'Drops from Withered Grove enemies.'],

    /* Halloween Gears (2026 event): effects from the patch notes; the base
       stats are not known yet. */
    ['Witch Broom',           'Gear',            'Halloween event gear.\n\nAfter gaining a speed boost for 3 consecutive turns, rise up into the sky and gain one stack of Invisible, and give your next attack +33% Crit Chance (expires after 1 turn).'],
    ['Witch Cap',             'Gear',            'Halloween event gear.\n\nAt the start of your turn, gain a 30% chance to throw a nerfed Dangerous Mixture at the enemy with the most health. The first time this happens, and every third time after that, it applies 3 stacks of Sundered.'],
    ['Stained Mask',          'Gear',            'Halloween event gear.\n\nFor every 5 stacks of Bleed you apply to an enemy, apply 3 additional stacks of Bleed to both yourself and the enemy. (Bleed applied this way cannot trigger the effect again.)'],
    ['Haunted Cloth',         'Gear',            'Halloween event gear.\n\nAt the start of a fight, gain 5 stacks of Blinded (bypasses resist). If you have any stacks of Blinded on you, Meditating applies 2 stacks of Blinded to both you and all enemies on the field, whilst Guarding applies 4 stacks of Blinded to all enemies.\n\nAdditionally, if you have any stacks of Blinded on you, gain Crit Chance equal to the amount of stacks of Blinded on enemies divided by 2 (cap of 25%).\n\nAlso, QTE difficulty from shadow bosses is halved.'],
    ['Spider Hairclip',       'Gear',            'Halloween event gear.\n\nWhenever you lose 7.5% HP, summon a Spider (cap of 2 a turn, 2T CD between turns where spiders can be summoned).\n\nSpiders are a new summon that don\'t have a turn and don\'t count towards the summon cap, however 1 player can only have 2 at a time, with a party having a max of 5 at a time. They attack at the start of your turn, applying 2 stacks of Weakened, and dealing 7.5 Base Damage, which scales off of ARC/75. They have 10 Base HP which doesn\'t scale, and they absorb 20% of the damage you take. Cap of 5 Spiders at a time.'],
    ['Pumpkin Guts',          'Gear',            'Halloween event gear.\n\nTaking more than 7.5% of your Max HP in one turn applies 2 stacks of 3 random status effects onto the enemy that dealt the damage. Taking more than 30% of your Max HP in one turn applies 10% HP regen for 2 turns.'],
    ['Ectoplasmic Gel',       'Gear',            'Halloween event gear.\n\nUpon receiving DR, gain extra energy chance equal to the DR received for as long as the DR lasts. The extra energy chance is increased by 1.5x if the DR was given by an ally (extra energy chance cap is +75%).'],
    ['Tooth and Nail',        'Gear',            'Halloween event gear.\n\nUsing your highest energy cost super class move grants you DR equal to half your damage buffs on that turn.'],
    ['Broken Compass',        'Gear',            'Drops from the <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Bosses</button>. Rare item: rolls T0-T3.\n\nInnate: +3 Arcane.\n\nUnique Tier challenges:\nU0: Kill 15 enemies during the day.\nU1: Kill 15 enemies during the night.\nU2: Max tier, no challenge.'],
    ['Dark Diary',            'Gear',            'Drops from the <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Bosses</button>. Rare item: rolls T0-T3.\n\nInnate: +3 Luck.\n\nUnique Tier challenges:\nU0: Apply 50 debuffs to enemies (each application counts once, whatever the stacks).\nU1: Use 25 buffs or heals (purple "Dark Diary" text shows progress).\nU2: Max tier, no challenge.'],
    ["Nameless King's Coffin", 'Gear',           'Drops from the <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Bosses</button>. Rare item: rolls T0-T3.\n\nInnate: +1 Strength, +1 Arcane, +2 Endurance.\n\nUnique Tier challenges:\nU0: Survive 10 encounters (escaping counts).\nU1: Take 300 damage in a boss fight.\nU2: Max tier, no challenge.'],
    ['Soul Collector',        'Gear',            'Drops from the <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Bosses</button>. Rare item: rolls T0-T3.\n\nInnate: +3 Arcane.\n\nUnique Tier challenges:\nU0: Spend 20 energy.\nU1: Kill 13 Corrupted enemies.\nU2: Max tier, no challenge.'],
    ['Coiled Cobwebs',        'Gear',            'Halloween event gear.\n\nUsing moves below 3 energy applies 1 or 2 stacks of Crippled onto yourself based off of the energy cost. Reaching 5 stacks of Crippled this way locks all your moves for 1 turn, then sets all your moves that cost 3+ energy to 3 energy cost until they are used for the first time.'],

    /* Winter update gears (2026-12): the patch notes' effects; stats are in the builder. */
    ['Everfrost Horn', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +5 Arcane.\n\nAt the start of your turn, every enemy gets 2 Cold and 2 Vulnerable.'],
    ['Vela\'s Scarf', 'Gear', 'Obtained from: the reward for finding 5 Snowman Heads.\n\nInnate: +4 Endurance.\n\nAt the start of your turn it wraps around your ally with the lowest HP, summons included. When one of you is healed, the other gets a third of it.'],
    ['Rurik\'s Whistle', 'Gear', 'Obtained from: the reward for finding 15 Snowman Heads.\n\nInnate: +3 Arcane.\n\nUsing a move on an ally takes 1 turn off the cooldown of the next move they cast.'],
    ['The Faceless', 'Gear', 'Obtained from: the reward for finding 15 Snowman Heads.\n\nInnate: +5 Endurance.\n\nAn enemy that hits you can\'t target you on its next turn. If it has nobody else to target, it deals 10% less damage to you that turn instead.\n\nMoves that hit your whole team always deal 10% less to you.'],
    ['Lost Light', 'Gear', 'Obtained from: the reward for the 50% goal from Lost Lights.\n\nInnate: +2 Arcane.\n\nAt the start of your turn, removes 1 stack of every bad status from the ally with the most and keeps them, up to 10. Each stack it holds gives you +1.5% healing and Holy damage. It loses 2 on a turn with nothing to take.'],
    ['Snowspark Scarf', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Arcane, +2 Luck.\n\nAll your Ice and Fire moves count as both elements for buffs, passives and damage type.\n\nMoves that aren\'t Ice or Fire get a -15% damage penalty.'],
    ['Elven Tidings', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Luck, +2 Speed.\n\nGain +7.5% outgoing and incoming healing and +0.25 regen every turn that you don\'t take damage. Taking damage in a turn removes 3 of these stacks. Capped at 10 stacks.'],
    ['Santa\'s Machinegun', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +3 Strength, +3 Endurance.\n\nEvery energy you gain grants one Snowball, up to 25. Attacking while at max energy launches every Snowball from the cannon on your back. Each has a proc coefficient of 0.05. Applies 3 Cold for every 5 Snowballs.'],
    ['Snowflake Charm', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Arcane, +2 Speed.\n\nGain a stacking 5% damage boost on each turn you apply Cold, capped at 30%. Not applying Cold on a turn removes 10% of that boost.'],
    ['Gingerbread Talisman', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +5 Endurance.\n\nWhenever you gain Shield HP, gain 20% more. Whenever you lose all your Shield HP, gain 1 energy.'],
    ['Sack of Gifts', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Speed, +2 Luck.\n\nEvery turn you have a 30% chance to throw out a gift, doubled if you were hit the previous turn.\n\nThe gift depends on your alignment:\n• Orderly: 5% self heal\n• Neutral: +3 Energised\n• Chaotic: +10% proc coefficient for 2 turns'],
    ['Woven Mistletoe', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +3 Endurance, +1 Arcane.\n\nEvery turn, a random teammate is marked with Mistletoe. Healing or buffing that player gives you +25% outgoing and incoming healing for 3 turns.'],
    ['Icicle Spine', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Endurance, +1 Luck.\n\nLanding multi-hit moves builds up Icicles on your back equal to the number of hits, up to 25.\n\nLanding a single-hit move breaks them into your attack: each one costs 0.75% HP and adds a 1.5% damage boost.\n\nUsing over 10 Icicles gives the attack a 25% chance to apply that many stacks of Cold.'],
    ['Ulfhednar', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nInnate: +2 Strength, +2 Endurance.\n\nOnce per round, the first bad status an enemy gives you goes back to them instead, with the same stacks.'],
    ['Freeze Ring', 'Gear', 'Obtained from: Frostrents (15%).\n\nInnate: +3 Arcane.\n\nMeditating makes your next attack Ice and gives it a 10% damage boost. If the attack was already Ice, it refunds 1 energy instead.\n\nAll Ice moves have a 10% chance of applying Freezing.'],
    ['Crystalized Moon', 'Gear', 'Obtained from: Mucrofrosts (15%).\n\nInnate: +2 Endurance, +1 Strength.\n\nGuarding an attack that would otherwise do 10% of your max HP grants you 7.5% DR for 4 turns.'],
    ['Frigid Stave', 'Gear', 'Obtained from: Mucrofrosts (10%).\n\nInnate: +2 Arcane, +2 Strength.\n\nDealing damage to yourself applies 3 stacks of Freezing to yourself. Gain a 10% damage boost per stack of Freezing you applied to yourself, up to 50%.'],
    ['Alpha Claws', 'Gear', 'Obtained from: Dreadwolves (10%).\n\nInnate: +2 Strength, +1 Luck.\n\nApplying Weakened has a 33% chance to turn it into the status the target has the most of. If this happens, the stacks of Weakened are given to you instead.'],
    ['Mark of the Pack', 'Gear', 'Obtained from: Dreadwolves (7.5%).\n\nInnate: +2 Strength, +2 Endurance.\n\nApplying Bleed gives the rest of your allies (not you) +3% damage and +3% crit chance against that target for 3 turns, up to 5 stacks.\n\nFor each player in your team wearing this, you included, gain a 2% damage and DR boost.'],
    ['Yeti\'s Paw', 'Gear', 'Obtained from: Frostrents (7.5%).\n\nInnate: +2 Strength, +2 Arcane.\n\nThe duration of your field effects goes up by half of the energy you gained in the 2 turns before using them.\n\nEnergy you gain through extra energy chance is doubled.'],
    ['Static Frost', 'Gear', 'Obtained from: Mucrofrosts (10%).\n\nInnate: +3 Luck, +1 Arcane.\n\nOvercritting an enemy stops the statuses on it from decaying for 1 turn. 5 turn cooldown.'],
    ['Blizzard in a Bottle', 'Gear', 'Obtained from: Rime Golems (15%).\n\nInnate: +2 Speed, +2 Arcane.\n\nWhen applying Cold, you have a 15% chance to also apply 2 stacks of Freezing.'],
    ['Frozen Remains', 'Gear', 'Obtained from: Dreadwolves (10%).\n\nInnate: +1 Arcane, +3 Endurance.\n\nWhenever a summon dies, its killer gets 2 Freezing and 4 Cold.\n\nSummons have a 10% chance to apply 3 Cold. If this crits, it becomes 2 Freezing instead.'],
    ['Revenant Glacier', 'Gear', 'Obtained from: Frostrents (15%).\n\nInnate: +2 Strength, +2 Endurance.\n\nGain lifesteal based on the number of Freezing stacks on your target.\n\nNote: the patch notes do not say how much.'],
    ['Frosted Slush', 'Gear', 'Obtained from: Mucrofrosts (10%).\n\nInnate: +2 Endurance, +3 Speed.\n\nStart the fight with a -25% speed boost. Whenever you gain a speed boost, it is doubled until you reach a speed boost of 50%.'],
    ['Leaking Core', 'Gear', 'Obtained from: Mucrofrosts (10%).\n\nInnate: +2 Endurance, +2 Arcane.\n\nOn every second turn, your attack applies 1 Glassfrost.'],
    ['Poker Face', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nInnate: +7 Luck.\n\nYou can no longer see the energy and health of allies or enemies.\n\nUsing a move with the same energy cost as your target\'s next move refunds the energy, applies 15 Fated and gives you a +10% proc coefficient buff for 4 turns.'],
    ['Double or Nothing', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nInnate: +7 Luck.\n\nGrants a Bonus Action you can only use on the first turn of the battle: a 50/50 roll for either double drops or none.\n\nAfterwards, gain a 50% chance to apply 7 Fated and a 50% chance to remove 5 Fated.'],
    ['Snake Eyes', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nInnate: +7 Luck.\n\nUsing two 1-energy moves in a row gives your next attack an 11% damage boost, +11% crit chance and +11% proc coefficient.'],
    ['Loaded Die', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nInnate: +4 Luck.\n\nA die over your head shows this turn\'s face, and a smaller one shows the next. Faces 1 to 6 change your damage by -10%, 0%, +5%, +10%, +20% and +30%. Your Fated lands on the same face.'],
    ['Arcane Slots', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nInnate: +7 Luck.\n\nAll your moves\' elements are randomised every turn.\n\nUsing the same element 3 turns in a row makes all your moves that element for 4 turns, gives them a 25% damage boost and makes them apply Fated equal to twice their base damage. 7 turn cooldown.'],
    ['Rekindled Coal', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Arcane, +2 Endurance.\n\nWhenever you would apply Cinderflame, apply 3 Burning instead. Every other Burning you apply gets 50% more stacks.'],
    ['Embernest', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Arcane, +2 Endurance.\n\nAt the start of your turn, heal 0.25% of your max HP for each Burning and Cinderflame on your enemies, up to 5%. At full HP, the heal goes to your ally with the lowest HP instead.'],
    ['Scorched Wreath', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Arcane, +2 Luck.\n\nUsing any elemental move except Fire primes you for 2 turns. Your next Fire move uses it up for a 30% damage boost. One move can\'t do both.'],
    ['Pyre Bellows', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Arcane, +2 Strength.\n\nMeditating while an enemy has 25 or more Burning makes your next attack Fire and gives it a 30% damage boost.'],
    ['Cinder Maw', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Strength, +2 Speed.\n\nMoves that cost 3 or more energy eat up to 20 Burning from the target and get a 1.5% damage boost for each one eaten, up to +30%.'],
    ['Ashen Halo', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +4 Luck.\n\n+2% crit chance for each Cinderflame on the target, up to +20%.'],
    ['Phoenix\'s Witness', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +2 Luck, +2 Arcane.\n\nEvery different move your team uses adds 1 Verse, up to 10. Each Verse gives the whole team a 1% damage boost.'],
    ['Undying Charm', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +4 Endurance.\n\nYour tail has 4 flames. A hit for 15% or more of your max HP puts one out, and half of that hit comes back as healing over your next 2 turns. One flame relights every 5 turns.'],
    ['Everlasting Flame', 'Gear', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nInnate: +4 Arcane.\n\nThe first enemy you burn always has at least 10 Burning until it dies. Then the flame moves to the next enemy you burn.'],
    ['Blazing Sycophant', 'Gear', 'Obtained from: combining a Blazing Perforator with an Ember Heart at the Scorchforge.\n\nInnate: +5 Endurance.\n\nEach turn that fire damage over time hurts you gives a 10% damage boost for 3 turns, up to +30%.\n\nIt hurts you 1.5x as much instead of healing you, and 2x more on top of that for 4 turns after you guard.'],
    ['Phoenix\'s Fury', 'Gear', 'Obtained from: combining Yar\'thul\'s Wrath with an Ember Heart at the Scorchforge.\n\nInnate: +2 Strength, +2 Speed.\n\nStart the fight with 2 Overheat. Every 4 turns, gain 1 if you have more than 3 energy, or lose 1 if you don\'t, up to 10.'],
    ['Overscorch Rune', 'Gear', 'Obtained from: combining a Frostburned Rune with an Ember Heart at the Scorchforge.\n\nInnate: +4 Arcane.\n\nYour Fire and Ice hits have a 30% chance to apply 2 Burning. Applying Burning has a 50% chance to turn all Cold on the target into twice as much Burning.'],

    /* ── WEAPONS ──────────────────────────────────────────────────────── */
    ['Blacksteel Axe',        'Weapon',          ''],
    ['Blacksteel Cestus',     'Weapon',          ''],
    ['Blacksteel Dagger',     'Weapon',          ''],
    ['Blacksteel Greatsword', 'Weapon',          'Found next to Kayrein (Raging Warrior trainer).\n\nStarts with 6 empty Shard Slots.'],
    ['Blacksteel Spear',      'Weapon',          ''],
    ['Blacksteel Staff',      'Weapon',          ''],
    ['Blacksteel Sword',      'Weapon',          ''],
    ['Dragon Bone Axe',       'Weapon',          ''],
    ['Dragon Bone Cestus',    'Weapon',          ''],
    ['Dragon Bone Dagger',    'Weapon',          ''],
    ['Dragon Bone Spear',     'Weapon',          ''],
    ['Dragon Bone Staff',     'Weapon',          ''],
    ['Dragon Bone Sword',     'Weapon',          ''],
    ['Ferrus Axe',            'Weapon',          ''],
    ['Ferrus Cestus',         'Weapon',          ''],
    ['Ferrus Dagger',         'Weapon',          ''],
    ['Ferrus Hammer',         'Weapon',          ''],
    ['Ferrus Spear',          'Weapon',          ''],
    ['Ferrus Staff',          'Weapon',          ''],
    ['Ferrus Sword',          'Weapon',          ''],
    ['Corealloy Cestus',      'Weapon',          ''],
    ['Corealloy Dagger',      'Weapon',          ''],
    ['Corealloy Greatsword',  'Weapon',          ''],
    ['Sun Dagger',            'Weapon',          ''],
    ['Sun Greatsword',        'Weapon',          ''],
    ['Sun Hammer (visage)',   'Weapon',          ''],
    ['Sun Spear',             'Weapon',          ''],
    ['Sun Staff',             'Weapon',          ''],
    ['Sun Sword',             'Weapon',          ''],
    ['Ivory Axe',             'Weapon',          ''],
    ['Ivory Cestus',          'Weapon',          ''],
    ['Ivory Dagger',          'Weapon',          ''],
    ['Ivory Greatsword',      'Weapon',          ''],
    ['Ivory Hammer',          'Weapon',          ''],
    ['Ivory Spear',           'Weapon',          ''],
    ['Ivory Staff',           'Weapon',          ''],
    ['Ivory Sword',           'Weapon',          ''],
    ['Jade Staff',            'Weapon',          ''],
    ['Jade Sword',            'Weapon',          ''],
    ['Blightrock/wood Cestus','Weapon',          ''],
    ['Blightrock/wood Dagger','Weapon',          ''],
    ['Blightrock/wood Spear', 'Weapon',          ''],
    ['Blightrock/wood Staff', 'Weapon',          ''],
    ['Blightrock/wood Sword', 'Weapon',          ''],
    ['Icerind Cestus',        'Weapon',          ''],
    ['Icerind Dagger',        'Weapon',          ''],
    ['Icerind Greatsword',    'Weapon',          ''],
    ['Icerind Spear',         'Weapon',          ''],
    ['Icerind Staff',         'Weapon',          ''],
    ['Icerind Sword',         'Weapon',          ''],
    ['Darkblood Cestus',      'Weapon',          ''],
    ['Darkblood Dagger',      'Weapon',          ''],
    ['Darkblood Greatsword',  'Weapon',          ''],
    ['Darkblood Spear',       'Weapon',          ''],
    ['Darkblood Staff',       'Weapon',          ''],
    ['Darkblood Sword',       'Weapon',          ''],
    ['Sandstone Axe',         'Weapon',          ''],
    ['Sandstone Cestus',      'Weapon',          ''],
    ['Sandstone Dagger',      'Weapon',          ''],
    ['Sandstone Hammer',      'Weapon',          ''],
    ['Sandstone Staff',       'Weapon',          ''],
    ['Primordial Axe',        'Weapon',          ''],
    ['Primordial Cestus',     'Weapon',          ''],
    ['Primordial Dagger',     'Weapon',          ''],
    ['Primordial Greatsword', 'Weapon',          ''],
    ['Primordial Hammer',     'Weapon',          ''],
    ['Primordial Spear',      'Weapon',          ''],
    ['Primordial Staff',      'Weapon',          ''],
    ['Primordial Sword',      'Weapon',          ''],

    /* ── UNIQUE WEAPONS ───────────────────────────────────────────────── */
    /* Weapons here have unique attributes that may only have a passive for their own. */
    ['Vastic Glaive', 'Weapon', 'Obtained from: Tor\'run\'s final request (Quest).\n\nStarts with 4 empty Shard Slots.\n\nIts effect depends on the stat it is given. After the Winter update:\n• Strength and Arcane: a bomb with 7 base damage and STR/75 scaling, now raised by your damage buffs. The Arcane one can kill.\n• Endurance: a heal that counts your outgoing and incoming healing, capped at 20% HP, with a 5 turn cooldown.\n• Luck: +30% crit chance for 4 turns, up to 3 stacks.\n• Speed: +25 to every stat except Speed for 3 turns.'],
    ['Star-Seeing Hammer',    'Weapon',          'Obtained from: <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button> and <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.\n\nStarts with 4 empty Shard Slots.\n\nAllows the use of Hammer locked skills. Has no damage buff.\n\nDoes nothing.'],

    /* ── SHIELDS ─────────────────────────────────────────────────────── */
    ['Ferrus Towershield',    'Weapon',          'Obtained from: <button class="enc-desc-link" data-enc-nav="Westwood Heart">Westwood</button> Weapon Shop.\n\nGrants a 40% Damage Reduction.'],
    ['Ivory Shield',          'Weapon',          'Obtained from: Egg Basket.\n\nGrants nothing. literally, it does nothing.'],
    ['Icerind Shield',        'Weapon',          ''],
    ['Sandstone Shield',      'Weapon',          ''],
    ['Primordial Shield',     'Weapon',          ''],
    ['Dragonflame Shield',    'Weapon',          'Obtained from: <button class="enc-desc-link" data-enc-nav="Yar\'Thul">Yar\'Thul, The Blazing Dragon</button>.\n\nGrants a 30% Damage Reduction.\n\nReflects incoming melee damage by 200%.'],
    ['Slimy Buckler',         'Weapon',          'Obtained from: <button class="enc-desc-link" data-enc-nav="Slime King">Slime King</button>.\n\nGrants a 15% Damage Reduction.\n\nApplies 2 Weakened and 1 Blindness upon blocking a Melee attack. Does not stack with Slimy Shield passive (Lentum passive).'],
    ['Targe',                 'Weapon',          'Obtained from: Can be purchased in the <button class="enc-desc-link" data-enc-nav="Old Ruins">Old Ruins</button>.\n\nGrants a 20% Damage Reduction.'],
    ['Thoreo',                'Weapon',          ''],
    ['Ghostgrave Shield',     'Weapon',          ''],

    /* ── BOWS (winter update) ─────────────────────────────────────────── */
    ['Ferrus Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Blacksteel Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Corealloy Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Dragonbone Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Blightwood Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Sun Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Darkblood Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Sandstone Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Primordial Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Icerind Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Ivory Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Candykiller Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Ghostgrave Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Timelocked Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Wildcard Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.'],
    ['Deathbloom Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Snowchime Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Ashreaped Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Cinderscorn Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Emberwrought Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],
    ['Shadow Deathbloom Bow', 'Weapon', 'Bow for Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nIts exact name in the game is not confirmed: it is named after its arrow here.'],

    /* ── ARROWS (off-hand, winter update) ────────────────────────────── */
    ['Ferrus Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Blacksteel Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Corealloy Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Dragonbone Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Blightwood Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Sun Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Darkblood Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Sandstone Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Primordial Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Icerind Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Ivory Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Candykiller Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Ghostgrave Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Timelocked Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Wildcard Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Deathbloom Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Snowchime Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Ashreaped Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Cinderscorn Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Emberwrought Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],
    ['Shadow Deathbloom Arrow', 'Weapon', 'Off-hand item for the bow classes: Marksman, Peacekeeper and Thaumaturge. Added in the Winter update.\n\nWhat it does by itself is not known yet.'],

    /* ── HALLOWEEN WEAPONS ───────────────────────────────────────────── */
    ['Candy Corn Sword',      'Weapon',          ''],
    ['Pop Greatsword',        'Weapon',          ''],
    ['Smarties Spear',        'Weapon',          ''],
    ['Lollistaff',            'Weapon',          ''],
    ['Jolly Dagger',          'Weapon',          ''],
    ['Choco Axe',             'Weapon',          ''],
    ['Rock Candy Hammer',     'Weapon',          ''],
    ['Caramel Fists',         'Weapon',          ''],
    ['Ghostgrave Sword',      'Weapon',          ''],
    ['Ghostgrave Greatsword', 'Weapon',          ''],
    ['Ghostgrave Spear',      'Weapon',          ''],
    ['Ghostgrave Staff',      'Weapon',          ''],
    ['Ghostgrave Dagger',     'Weapon',          ''],
    ['Ghostgrave Scythe',     'Weapon',          ''],
    ['Ghostgrave War Scythe', 'Weapon',          ''],
    ['Ghostgrave Gauntlets',  'Weapon',          ''],

    /* ── TIMELOCKED WEAPONS (Shade boss drops) ───────────────────────── */
    ['Timelocked Steel',      'Weapon',          'Sword.'],
    ['Timelocked Sanctuary',  'Weapon',          'Staff.'],
    ['Timelocked Fragment',   'Weapon',          'Dagger.'],
    ['Timelocked Crater',     'Weapon',          'Gauntlets.'],
    ['Timelocked Sky',        'Weapon',          'Spear.'],
    ['Timelocked Moon',       'Weapon',          'Axe.'],
    ['Timelocked Epoch',      'Weapon',          'Hammer.'],
    ['Timelocked Monolith',   'Weapon',          'Greatsword.'],
    /* Winter update sets. The patch notes describe each set, not the single weapons
       in it, so there is one row per set, named as in the builder's weapon list. */
    ['Snowchime Weapon', 'Weapon', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Unopened Present">Unopened Presents</button> and Frostbound Sacks.\n\nYour hits have a 15% chance to apply 2 stacks of Freezing. At 10 Freezing, 10 stacks are used up and the enemy\'s next move costing 2 or more energy is locked for 3 turns.'],
    ['Emberwrought Weapon', 'Weapon', 'Obtained from: combining any Dragon weapon with an Ember Heart at the Scorchforge.\n\nGrants a 25% damage buff if the attack applies any Burn, or 35% if it applies Ghostflame.\n\nAlso has a 10% chance to apply 2 stacks of Burn.'],
    ['Ashreaped Weapon', 'Weapon', 'Obtained from: <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> and the Scorchforge.\n\nYour hits have a 15% chance to apply 2 stacks of Cinderflame.\n\nWhile the target has Cinderflame, you have a chance to land a bonus hit for 33% of the attack\'s damage. The chance is half of the Burning stacks on the enemy, up to 25%.'],
    ['Cinderscorn Weapon', 'Weapon', 'Obtained from: the Dark Phoenix or the Scorchforge.\n\nYour hits build up Lesser Kindling on the enemy based on your base damage. Crits add 30% more of it.\n\nGrants a 20% damage buff.'],
    ['Wildcard Weapon', 'Weapon', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Judge No.42">Judge No.42</button>.\n\nApplies Fated depending on the energy you have right before paying for a damage move:\n\n• 0: 10 to the target, 3 to you\n• 1: 8 to the target, 3 to you\n• 2: 8 to the target, 2 to you\n• 3: 10 to the target, 1 to you\n• 4: 15 to the target, 2 to you\n• 5: 18 to the target, and a 10% damage or DR boost\n• 6: 25 to the target, and a 10% damage and DR boost for 3 turns\n\nEvery energy used beyond this point applies 5 more.'],
    ['Deathbloom Weapon', 'Weapon', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Overseer of the Withered Grove">the Overseer of the Withered Grove</button>.\n\nEach move plants a Seed in its target. Each Seed gives you a +5% damage buff.\n\nAt 5 Seeds, or when the target dies, they bloom: your party heals 2% max HP per Seed, or 4% if the target died. Extra healing becomes Shield HP, up to 20% of max HP.\n\nGives you Seed Throw, which throws a Seed at an enemy.\n\nIn a Corruption Form: also spends up to 100 Corrupt Power for up to a +20% damage buff for 3 turns, and gives 5 Corrupt Energy per turn for 5 turns.'],
    ['Shadow Deathbloom Weapon', 'Weapon', 'Obtained from: <button class="enc-desc-link" data-enc-nav="Overseer of the Withered Grove">the Overseer of the Withered Grove</button> under sky conditions.\n\nEach move plants a Seed in you, up to 5. Each one gives a +4% damage buff but drinks 1% of your current HP per turn.\n\nWhen you drop below 30% health they bloom: each Seed heals you for 4% max HP and deals 3 base Dark damage, split between all enemies.\n\nGives you Seed Throw, which throws a Seed at an enemy.\n\nIn a Corruption Form: also spends up to 100 Corrupt Power for up to a +20% damage buff for 3 turns, and gives 5 Corrupt Energy per turn for 5 turns.\n\nA thrown Seed counts as your own and does not drink your HP.'],

    /* ── ARTIFACTS ────────────────────────────────────────────────────── */
    ['Celestial Emblem',      'Artifact',        ''],
    ['Ancient Insignia',      'Artifact',        ''],
    ["Arkhaia's Visage",      'Artifact',        ''],
    ['Chaos Orb',             'Artifact',        ''],
    ['Dark Sigil',            'Artifact',        ''],
    ["Heaven's Authority",    'Artifact',        ''],
    ["Metrom's Amulet",       'Artifact',        ''],
    ["Narthana's Sigil",      'Artifact',        ''],
    ['Paranoxian Crux',       'Artifact',        ''],
    ['Reality Watch',         'Artifact',        ''],
    ['Shifting Hourglass',    'Artifact',        ''],
    ['Stellian Core',         'Artifact',        ''],

    /* ── LESSER ARTIFACTS ─────────────────────────────────────────────── */
    ['Echo shard',            'Lesser Artifact', '"A glowing shard of collective memories, holding it floods your mind with techniques you shouldn\'t know."'],
    ['Lineage Shard',         'Lesser Artifact', ''],
    ['Memory Fragment',       'Lesser Artifact', ''],
    ['Phoenix Tear',          'Lesser Artifact', ''],
    ['Resplendent Essence',   'Lesser Artifact', ''],
    ['Skyward Totem',         'Lesser Artifact', ''],
    ['Soul Dust',             'Lesser Artifact', ''],
    ['Void Key',              'Lesser Artifact', 'Drops from Corrupted bosses (1/10).\n\nGrants access to the <button class="enc-desc-link" data-enc-nav="Metrom\'s Vessel">Metrom\'s Vessel</button> raid. Offered to Aretim/Metrom in the Meditation Church, it starts the current <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Boss</button> fight.'],
    ['Ancestral Lineage Shard', 'Lesser Artifact', 'Forcefully guarantees a 1% race — you cannot roll a non-1% race from it. Extremely rare drop from bosses.'],
    ['Darkened Totem',        'Lesser Artifact', 'Summons Shadow and Corrupt Shadow bosses: stronger versions with more HP, more damage and better loot.\n\nCrafted by Aderyn in the meditation area from 3 Skyward Totems.'],
    ['Starpoint Charm',       'Lesser Artifact', 'Drops from shadow bosses. Turn in to the Lieutenant after Quest 4 for the <button class="enc-desc-link" data-enc-nav="Polaris">Polaris</button> enchant.\n\nTurning it in alongside a Moonlit Charm grants <button class="enc-desc-link" data-enc-nav="Skyblaze">Skyblaze</button> instead.'],
    ['Moonlit Charm',         'Lesser Artifact', 'Drops from shadow bosses. Turn in to the Lieutenant after Quest 4 for the <button class="enc-desc-link" data-enc-nav="Octantis">Octantis</button> enchant.\n\nTurning it in alongside a Starpoint Charm grants <button class="enc-desc-link" data-enc-nav="Skyblaze">Skyblaze</button> instead.'],

    /* ── GEAR TRAIT ORBS ──────────────────────────────────────────────────
       An orb rolls one trait at random out of the five in its family, so you
       cannot pick which you get. Two tiers, T1 and T2, and those are final. */
    ['Strength Orb 1',        'Misc', 'Rolls one random Strength (Force) trait at T1: Heavy Hand, Riposte, Cleave, Momentum or Sunder.'],
    ['Strength Orb 2',        'Misc', 'Rolls one random Strength (Force) trait at T2: Heavy Hand, Riposte, Cleave, Momentum or Sunder.'],
    ['Endurance Orb 1',       'Misc', 'Rolls one random Endurance (Attrition) trait at T1: Vital, Convalescent, Lifebound, Unyielding or Stalwart.'],
    ['Endurance Orb 2',       'Misc', 'Rolls one random Endurance (Attrition) trait at T2: Vital, Convalescent, Lifebound, Unyielding or Stalwart.'],
    ['Arcane Orb 1',          'Misc', 'Rolls one random Arcane (Tempo) trait at T1: Conduit, Attuned, Channeling, Resonant or Overflow.'],
    ['Arcane Orb 2',          'Misc', 'Rolls one random Arcane (Tempo) trait at T2: Conduit, Attuned, Channeling, Resonant or Overflow.'],
    ['Speed Orb 1',           'Misc', 'Rolls one random Speed (Initiative) trait at T1: Preemptive, Fleet, Opportunist, Fleeting or Evasive.'],
    ['Speed Orb 2',           'Misc', 'Rolls one random Speed (Initiative) trait at T2: Preemptive, Fleet, Opportunist, Fleeting or Evasive.'],
    ['Luck Orb 1',            'Misc', 'Rolls one random Luck (Crits and Spoils) trait at T1: Fortunate, Devastating, Scavenger, Windfall or Uncanny.'],
    ['Luck Orb 2',            'Misc', 'Rolls one random Luck (Crits and Spoils) trait at T2: Fortunate, Devastating, Scavenger, Windfall or Uncanny.'],
    ["Dominant's Fealty",     'Misc', 'A crown intended as a reward for holding T4 or T5 marks before the wipe. Per the changelog this was never awarded properly and is on the buglist — the item exists but is not granted correctly.'],

    /* ── WEAPON MODIFIERS ─────────────────────────────────────────────── */
    ['Arcanium Crystal',      'Weapon Modifier', 'Currently obtainable from: <button class="enc-desc-link" data-enc-nav="Seraphon">Seraphon</button>, <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button> &amp; <button class="enc-desc-link" data-enc-nav="Metrom\'s Vessel">Metrom\'s Vessel</button>.\n\nAllows you to add 1 shard slot to a weapon at the Shard NPC. Weapons can have a maximum of 7 shard slots.'],
    ['Tempurus Gem',          'Weapon Modifier', 'Currently obtainable from: <button class="enc-desc-link" data-enc-nav="Seraphon">Seraphon</button>, <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button> &amp; <button class="enc-desc-link" data-enc-nav="Metrom\'s Vessel">Metrom\'s Vessel</button>.\n\nAllows you to remove 1 shard from your weapon at the Shard NPC. You can choose which shard to remove, and it will be returned to your inventory.'],

    /* ── ENCHANTS ─────────────────────────────────────────────────────── */
    ['Blessed',               'Enchant',         "Obtained from Raphion's Blessing (Seraphon)."],
    ['Cursed',                'Enchant',         'Requires Level 35. Obtained from Jyphar\'s Cursed Corpse Cleansing Quest in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>.'],
    ['Frosted',               'Enchant',         'Only obtainable during the Winter Event. Can be purchased from Sierrka, God of Festivities for 500 Crystallized Joy.'],
    ['Frost Burn (mod)',       'Enchant',         ''],
    ['Hiemal',                'Enchant',         'Obtained by defeating Corrupted <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button> and speaking with Thuriaz. You do not need to be the host or be alive to receive it.'],
    ['Inferno',               'Enchant',         'Requires Level 25. Obtained from the Parkour in <button class="enc-desc-link" data-enc-nav="Mount Thul">Mount Thul</button>.'],
    ['Ivory',                 'Enchant',         'Obtained during the Easter Event. Can be purchased from the Easter event for 1,000 Egg Shells.'],
    ['Lifesong',              'Enchant',         'Requires Level 35. Obtained from Narthana\'s Lifesong Quest in <button class="enc-desc-link" data-enc-nav="The Forgotten Sanctum">The Forgotten Sanctum</button>.'],
    ['Midas',                 'Enchant',         'Obtained from Lodyssa\'s Midas Quest in <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button>.'],
    ['Reaper',                'Enchant',         'Requires Level 35. Obtained from the Reaper room in the Desert — requires full lives, or 1 life in Legendary mode + a Lineage Shard.'],
    ['Spectral',              'Enchant',         "Obtained from Arkhaia's Curse (Arkhaia)."],
    ['Storm (mod)',            'Enchant',         ''],
    ['Polaris',               'Enchant',         'Of Sun — Burst.\n\nCorrupt Energy Burn: +20%\nRecoil Self Damage: -20%\nCorrupt Power Gain: +15%\n\nReach your Corruption Form faster, at the cost of it ending sooner.\n\nObtained by turning a Starpoint Charm in to the Lieutenant after Quest 4.'],
    ['Octantis',              'Enchant',         'Of Moon — Uptime.\n\nCorrupt Energy Burn: -20%\nRecoil Self Damage: -30%\n\nThe opposite of Polaris: hold your form longer. Particularly useful for Heresy and Tyranny, which want uptime.\n\nObtained by turning a Moonlit Charm in to the Lieutenant after Quest 4.'],
    ['Skyblaze',              'Enchant',         'Of Other Planes — Both.\n\nCorrupt Energy Burn: -20%\nRecoil Self Damage: -30%\nCorrupt Power Gain: +15%\nCorrupt Energy Gain: +30%\n\nPassive health drain: 2% max health at the end of your turn, ramping 0.5% per turn to a 6% cap. Stops while above 75% max health, never takes you below 10 HP, and resets and switches off while in a Corrupt Form.\n\nObtained by turning in both the Starpoint and Moonlit Charms at the same time.'],
    ['Ghoststeel',            'Enchant',         '15% chance to steal energy on proc. Successful steals grant a +5% damage buff and +12% resistance bypass, up to 5 stacks.'],
    ['Wraith',                'Enchant',         'Hits apply 1 stack of Haunted (2 if the attack is above 15 base damage). Haunted makes the target deal 1% less damage and take 3% more damage per stack, up to 5 stacks, and decays normally.'],
    ['Spooked',               'Enchant',         'At the start of your turn, either gain 1 energy and heal 5% of max HP, or lose 1 energy and lose 5% of max HP. The chance of the good outcome increases by 5% per energy you hold.'],
    ['Ignition', 'Enchant', 'Attacks have a 15% chance to apply 5 Burning to the enemy and to you.\n\nIncreases damage by 20% against enemies with Burning or Ghostflame.\n\nObtained by combining the Inferno enchant with an Ember Heart at the Scorchforge.'],
    ['Jolly', 'Enchant', 'When you overheal an ally, half of the extra goes to your ally with the lowest HP. If that heals them for more than 10% of their max HP, you get +33% outgoing healing for 4 turns.\n\nObtained from Unopened Presents and Frostbound Sacks.'],
    ['Fervor', 'Enchant', 'Attacks have a 15% chance to apply 2 Burning. Applying Burning heals you for half the stacks, up to 15 HP a turn.\n\nObtained from <button class="enc-desc-link" data-enc-nav="The Phoenix">the Phoenix</button> or the Scorchforge.'],
    ['Ardour', 'Enchant', 'Attacks have a 20% chance to apply 2 Burning. Any Burning you apply has a 15% chance to become Cinderflame.\n\nObtained from the Dark Phoenix or the Scorchforge.'],

    /* ── BASE CLASSES ─────────────────────────────────────────────────── */
    ['Thief',          'Base Class',  'A nimble fighter specializing in quick strikes, bleeding, and gold acquisition. Cost: 200g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Ranger (Or)">Ranger (Or)</button>, <button class="enc-desc-link" data-enc-nav="Rogue (N)">Rogue (N)</button>, <button class="enc-desc-link" data-enc-nav="Assassin (Ch)">Assassin (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Boots, The Thief">Boots, The Thief</button>'],
    ['Warrior',        'Base Class',  'A sturdy front-line fighter with balanced offense and defense. Cost: 200g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Paladin (Or)">Paladin (Or)</button>, <button class="enc-desc-link" data-enc-nav="Blade Dancer (N)">Blade Dancer (N)</button>, <button class="enc-desc-link" data-enc-nav="Berserker (Ch)">Berserker (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Ysa, The Warrior">Ysa, The Warrior</button>'],
    ['Wizard',         'Base Class',  'A powerful magic caster wielding elemental and arcane energy. Cost: 120g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Elementalist (Or)">Elementalist (Or)</button>, <button class="enc-desc-link" data-enc-nav="Hexer (N)">Hexer (N)</button>, <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancer (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Arandor, The Wizard">Arandor, The Wizard</button>'],
    ['Martial Artist', 'Base Class',  'A disciplined hand-to-hand combatant focused on energy management and precise strikes. Cost: 220g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Monk (Or)">Monk (Or)</button>, <button class="enc-desc-link" data-enc-nav="Brawler (N)">Brawler (N)</button>, <button class="enc-desc-link" data-enc-nav="Darkwraith (Ch)">Darkwraith (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Doran, The Martial Artist">Doran, The Martial Artist</button>'],
    ['Slayer',         'Base Class',  'An aggressive fighter built for high single-target damage output. Cost: 200g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Saint (Or)">Saint (Or)</button>, <button class="enc-desc-link" data-enc-nav="Lancer (N)">Lancer (N)</button>, <button class="enc-desc-link" data-enc-nav="Impaler (Ch)">Impaler (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Tivek, The Slayer">Tivek, The Slayer</button>'],
    ['Marauder',       'Base Class',  'A heavy-hitting brawler that overpowers enemies with raw force. Skill costs: 125g each.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Lionheart (N)">Lionheart (N)</button>, <button class="enc-desc-link" data-enc-nav="Apostate (Ch)">Apostate (Ch)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Geron, the Marauder">Geron, the Marauder</button>'],
    ['Sentry',         'Base Class',  'A defensive support class focused on protection and battlefield control. Cost: 500g.\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Citadel (Or)">Citadel (Or)</button>, <button class="enc-desc-link" data-enc-nav="Arbiter (N)">Arbiter (N)</button>\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Lagolt, the Sentry">Lagolt, the Sentry</button>'],
    ['Marksman', 'Base Class', 'The bow class: ranged attacks that crit more often the healthier you are. Cost: 500g (125g per skill).\n\nEvolves into: <button class="enc-desc-link" data-enc-nav="Peacekeeper (Or)">Peacekeeper (Or)</button>, <button class="enc-desc-link" data-enc-nav="Thaumaturge (N)">Thaumaturge (N)</button>'],

    /* ── SUPER CLASSES ────────────────────────────────────────────────── */
    ['Ranger (Or)',       'Super Class', '<button class="enc-desc-link" data-enc-nav="Thief">Thief (Base Class)</button> → Orthodox path. Cost: 2,000g.\n\nA mobile crit-and-speed-focused fighter with nature magic. Gains stacking damage buffs (up to +150%) and an outgoing healing buff on every dodge or crit. Strike scales with Arcane.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Orkin, Lifebound Archer">Orkin, Lifebound Archer</button>'],
    ['Rogue (N)',         'Super Class', '<button class="enc-desc-link" data-enc-nav="Thief">Thief (Base Class)</button> → Neutral path. Cost: 3,750g.\n\nA stealth and burst-damage specialist that excels at bleed stacking and high single-hit damage.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Aberon, Rogue Hunter">Aberon, Rogue Hunter</button>'],
    ['Assassin (Ch)',     'Super Class', '<button class="enc-desc-link" data-enc-nav="Thief">Thief (Base Class)</button> → Chaotic path. Cost: 2,000g.\n\nA high-damage finisher focused on critical bursts and eliminating targets before they can react.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Inette, Shadow Cloak">Inette, Shadow Cloak</button>'],
    ['Paladin (Or)',      'Super Class', '<button class="enc-desc-link" data-enc-nav="Warrior">Warrior</button> → Orthodox path. Cost: 2,400g.\n\nA holy warrior combining frontline tanking with healing and divine protection.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Dernon, Paladin Warrior">Dernon, Paladin Warrior</button>'],
    ['Blade Dancer (N)',  'Super Class', '<button class="enc-desc-link" data-enc-nav="Warrior">Warrior</button> → Neutral path. Cost: 3,750g.\n\nA speed-based swordsman with flowing combo attacks and high mobility. Its main hand and off hand enchants both work at once, at full effect.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Leoran, Adept Warrior">Leoran, Adept Warrior</button>'],
    ['Berserker (Ch)',    'Super Class', '<button class="enc-desc-link" data-enc-nav="Warrior">Warrior</button> → Chaotic path. Cost: 2,000g.\n\nA rage-fueled fighter that deals massive damage at the cost of defense.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Kayrein, Raging Warrior">Kayrein, Raging Warrior</button>'],
    ['Elementalist (Or)','Super Class', '<button class="enc-desc-link" data-enc-nav="Wizard">Wizard</button> → Orthodox path. Cost: 2,000g.\n\nA master of all elements wielding powerful area-of-effect attacks and multi-element combinations.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Landrum, Arcane Trainer">Landrum, Arcane Trainer</button>'],
    ['Hexer (N)',         'Super Class', '<button class="enc-desc-link" data-enc-nav="Wizard">Wizard</button> → Neutral path. Cost: 3,750g.\n\nA debuffer and status effect specialist who weakens enemies and turns their strengths against them.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Ophelia, Magister Apprentice">Ophelia, Magister Apprentice</button>'],
    ['Necromancer (Ch)', 'Super Class', '<button class="enc-desc-link" data-enc-nav="Wizard">Wizard</button> → Chaotic path. Cost: 2,000g.\n\nGathers Umbral Spheres from the fallen and spends them to raise and command skeletons. Reworked in the Winter update.\n\nIts skeletons are unlocked by four quests from Ulys, and its <button class="enc-desc-link" data-enc-nav="Books of Command">Books of Command</button> change how they fight.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Ulys, Corrupt Caster">Ulys, Corrupt Caster</button>'],
    ['Monk (Or)',         'Super Class', '<button class="enc-desc-link" data-enc-nav="Martial Artist">Martial Artist</button> → Orthodox path. Cost: 2,400g.\n\nA balanced fighter using focus, precision, and inner power to overcome enemies.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Luther, Traveling Pasmark">Luther, Traveling Pasmark</button>'],
    ['Brawler (N)',       'Super Class', '<button class="enc-desc-link" data-enc-nav="Martial Artist">Martial Artist</button> → Neutral path. Cost: 3,750g.\n\nA pure melee powerhouse with crushing combos and unrelenting close-range pressure.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Gren, Wandering Practitioner">Gren, Wandering Practitioner</button>'],
    ['Darkwraith (Ch)',   'Super Class', '<button class="enc-desc-link" data-enc-nav="Martial Artist">Martial Artist</button> → Chaotic path. Cost: 2,000g.\n\nA corrupted fighter channeling dark energy to deliver devastating blows and powerful debuffs.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Momma Darkbeast, Mother of Dark">Momma Darkbeast, Mother of Dark</button>'],
    ['Saint (Or)',        'Super Class', '<button class="enc-desc-link" data-enc-nav="Slayer">Slayer</button> → Orthodox path. Cost: 2,000g.\n\nA holy healer and divine support class focused on protecting and restoring allies.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Fernain, Pathfinder Martyr">Fernain, Pathfinder Martyr</button>'],
    ['Lancer (N)',        'Super Class', '<button class="enc-desc-link" data-enc-nav="Slayer">Slayer</button> → Neutral path. Cost: 3,750g.\n\nA spear-specialized high-damage dealer with superior range and piercing attacks.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Relan, Armored Lancer">Relan, Armored Lancer</button>'],
    ['Impaler (Ch)',      'Super Class', '<button class="enc-desc-link" data-enc-nav="Slayer">Slayer</button> → Chaotic path. Cost: 2,400g.\n\nAn aggressive spear fighter that delivers devastating piercing attacks to single targets.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Orin, Bloody Menace">Orin, Bloody Menace</button>'],
    ['Lionheart (N)',     'Super Class', '<button class="enc-desc-link" data-enc-nav="Marauder">Marauder</button> → Neutral path. Cost: 6,250g.\n\nA fearless warrior with overwhelming power and unmatched tenacity in battle.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Ardentis, Venerated Legionnaire">Ardentis, Venerated Legionnaire</button>'],
    ['Apostate (Ch)',     'Super Class', '<button class="enc-desc-link" data-enc-nav="Marauder">Marauder</button> → Chaotic path. Cost: 3,125g (625g per skill).\n\nA cursed axe wielder that builds Resonance every turn and, at 6 or more, transforms into Paroxysm, turning it into Bloodied lifesteal for the whole team.'],
    ['Citadel (Or)',      'Super Class', '<button class="enc-desc-link" data-enc-nav="Sentry">Sentry</button> → Orthodox path. Cost: 2,000g.\n\nA near-impenetrable fortress tank with extreme damage reduction and team protection.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Nevithas, Fortified Seer">Nevithas, Fortified Seer</button>'],
    ['Arbiter (N)',       'Super Class', '<button class="enc-desc-link" data-enc-nav="Sentry">Sentry</button> → Neutral path. Cost: 6,250g.\n\nA judge-like fighter that controls the battlefield and punishes enemies who break the rules.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Kether, Deathmantle">Kether, Deathmantle</button>'],
    ['Peacekeeper (Or)', 'Super Class', '<button class="enc-desc-link" data-enc-nav="Marksman">Marksman</button> → Orderly path. Level 15. Cost: 3,125g (625g per skill).\n\nA Holy attacker that builds up Holy Seekers, arrows of light that fire along with its attacks, and leaves its targets Blinded.'],
    ['Thaumaturge (N)', 'Super Class', '<button class="enc-desc-link" data-enc-nav="Marksman">Marksman</button> → Neutral path. Level 15. Cost: 3,750g.\n\nA support that marks enemies with Tremble, gathers Worship from its allies and turns it into Belief, which strengthens its skills.'],
    ['Swordmancer', 'Super Class', 'A secret super class open to every base class, added in the Winter update. Its moves and how to get it are not published.\n\nWhat is known comes from the <button class="enc-desc-link" data-enc-nav="Ferrea">Ferrea</button> mark, whose moves do more for a Swordmancer.'],

    /* ── SUB CLASSES ──────────────────────────────────────────────────── */
    ['Bard',        'Sub Class', 'A support sub-class that uses music and song to buff allies and inflict debuffs on enemies. Cost: 1,200g.\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Cantia, The Bard">Cantia, The Bard</button>'],
    ['Beastmaster', 'Sub Class', 'Total cost: 750g + 3 mob drops\n\nSkill costs: 250g + 1 mob drop\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Thorin, The Beastmaster">Thorin, The Beastmaster</button>'],
    ['Alchemist',   'Sub Class', 'Total cost: 800g + Small Healing Potion, Ferrus Skin Potion, Invisibility Potion\n\nSkill costs: 200g + 1 potion (First 3 skills) / 200g (4th skill)\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Selia, The Alchemist">Selia, The Alchemist</button>'],
    ['Blacksmith',  'Sub Class', 'Total cost: 3,000g + 10 Crafted Armor\n\nSkill costs: 500g (First skill) / 1,000g + 5 Crafted Armor (Second skill) / 1,500g + 5 Crafted Armor (Third skill)\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Adelma, the Blacksmith">Adelma, the Blacksmith</button>'],
    ['Miner',       'Sub Class', 'Total cost: 1,000g + 45 Ores\n\nSkill costs: 250g (First skill) / 250g + 20 Ferrus Ore (Second skill) / 500g + 10 Ferrus Ore and 15 Aestic Ore (Third skill)\n\nTrainer: <button class="enc-desc-link" data-enc-nav="Vanio, the Miner">Vanio, the Miner</button>'],
    ['Fisher', 'Sub Class', 'A sub class added in the Winter update. Its skills, trainer and cost are not in the patch notes.'],

    /* ── RACES ────────────────────────────────────────────────────────── */
    ['Estella (24%)',    'Race', 'Common race (24% chance). An endurance-focused race that gains defensive power at low HP.\n\nInnate: While below 40% max HP, gain a permanent 10% defense buff and a 50% healing buff for two turns after triggering.'],
    ['Stultus (20%)',    'Race', 'Common race (20% chance). A speed-to-crit race where every 10 Speed equals 1% bonus critical chance. Crit chance from this passive is uncapped at 100%.'],
    ['Nisse (20%)',      'Race', 'Common race (20% chance). An energy-generating race with a passive chance to gain extra energy each turn.'],
    ['Vastayan (9%)',    'Race', 'Uncommon race (9% chance). A hybrid race with a prehensile tail, higher jump, and summon affinity. Magic and Hex affinity moves deal 10% more damage.'],
    ['Veneri (6%)',      'Race', 'Rare race (6% chance). A gold-oriented race — gain a damage buff based on gold held (0.2% per 500g, capped at 20% at 50k gold). Higher enchant proc chance.'],
    ['Ophimar (6%)',     'Race', 'Rare race (6% chance). A reptilian race resistant to damage-over-time effects. Decays Poison, Bleed, and Burn by 2 instead of 1. Starts battles with 4 turns of Thorns.'],
    ['Drauga (6%)',      'Race', 'Rare race (6% chance). A vampiric race that heals for 15% of damage on crits and gains a permanent speed buff after each kill.'],
    ['Corvolus (3%)',    'Race', 'Rare race (3% chance). An arcane race with 30% bonus damage to Holy and Magic affinity skills and 1.15x essence gain. Can give allies magic damage buffs.'],
    ['Daminos (3%)',     'Race', 'Rare race (3% chance). A resilient race with 4 lives (instead of 3) and 15% outgoing healing bonus. At ≤25% HP, gains passive 2% HP regen until hit again.'],
    ['Dullahan (1%)',    'Race', 'Legendary race (1% chance). A headless race with 4 lives, 20% fire resistance, extra essence from kills, and 4 additional stat points per 10 levels (20 extra by lv50).'],
    ['Vydeer (1%)',      'Race', 'Legendary race (1% chance). A sensory race immune to Blind, gaining 1.5% crit per turn (cap 15%). Gains 1 Sense when dodging (once per turn); if hit while above 4 Sense, it spends 4 Sense to autododge the attack. Soul Reversal spends all Sense for a party-wide damage and autododge buff of 10% per Sense.'],
    ['Boreas (1%)',      'Race', 'Legendary race (1% chance). A frost race that stacks ice power: its Physical and Magic moves become Ice, and each Ice affinity move grants 1 stack (+10% dmg, +4% DR per stack, up to +50% dmg and 20% DR). Non-Ice moves remove 1 stack. Attacks have ~25% chance to apply 2 Cold.'],
    ['Fulgora (1%)',     'Race', 'Legendary race (1% chance). A star race whose Star Core takes an element: moves of that element deal 15% more damage, ignore some of the target\'s resistance and grant Polar Stars (max 5), while other elements hit it 10% harder. Stella\'s Brand spends the stars on a Star Field that bursts on all enemies or heals you; Essence Evocation gives up the core for an effect based on its element.'],
    ['Cresdan (3%)', 'Race', 'Rare race (3% chance). A moonlit warrior: every energy spent gives 1 Mooncharm (up to 15), each worth +2% proc coefficient and +2% Bleed and Poison stacks. Spends Mooncharm to call a Moonwolf or become a werewolf. Base stats: STR 2, ARC 1, END 1, LCK 1, SPD 3.'],
    ['Flurie (3%)', 'Race', 'Rare race (3% chance). A nature-bound protector: Strike and Shoot apply 2 Poisoned, Magic Missile applies 2 Weakened, and moves costing 1 or more energy deal 10% bonus Nature damage. Base stats: STR 1, ARC 3, END 1, LCK 2, SPD 1.'],
    ['Lentum (Obtainable)',      'Race', 'How to obtain:\n\nNote: Always have Gelat Band equipped and do it all in the same server.\n\n1. Equip Gelat Band and speak with King Slime Statue to get quest.\n2. Find 4 Slime Statues, speak with them and return to King Slime Statue.\n3. Give him 100 Slime Chunks. (Should get "my fallen subjects" dialogue)\n4. Kill King Slime and return to statue to obtain Lentum.'],
    ['Amorus (Obtainable)',      'Race', 'How to obtain:\n\n1. Have 35+ level and speak with Thanasius in <button class="enc-desc-link" data-enc-nav="Amoran Chasm">Amoran Chasm</button>.\n2. Offer him the following: Phoenix Tear, Lineage Shard, Memory Fragment, Soul Dust, Narthana\'s Sigil, Dark Sigil, Reality Watch, Stellian Core, Shifting Hourglass, Chaos Orb, Metrom\'s Amulet, Void Key.\n3. Speak with him again to obtain Amorus.'],
    ['Sheea (Obtainable)',       'Race', 'How to obtain:\n\n1. Speak with Sky Man, give him Mushroom Cap, Sand Core and Rot Core, then speak with him again and teleport.\n2. Join the Church of Raphion and progress it to Rank 20.\n3. Return to the Church and speak with Mael to start the Seraphon fight.\n4. Win the fight and speak with Mael to obtain Sheea.'],
    ['Inferion (Obtainable)',    'Race', 'How to obtain:\n\n1. Come to <button class="enc-desc-link" data-enc-nav="Deeproot Depths">Deeproot Depths</button> and find the mirror, speak with it and choose the middle dialogue to get "Prayer" in your inventory.\n2. Use "Prayer" to start a fight with the Sheea Elementalist.\n3. Fight the Sheea Elementalist (you can fight in a party, just get the final blow) and speak with the mirror again to teleport.\n4. Join the Cult of Thanasius and progress it to Rank 20.\n5. Come back to the Cult and speak with Mephisto to start the Arkhaia fight.\n6. Win the fight and speak with Mephisto again to obtain Inferion.'],
    ['Gynx (Obtainable)',        'Race', 'How to obtain:\n\n1. Defeat Handaconda on the character slot where you want the race. (Normal or Corrupted both work)\n2. Have a Forgotten Relic in your inventory while having 3 gear drops from Handaconda equipped. These include: Open Hand, Dust Devil\'s Eye, Eroded Blade, and The Smallest Boulder.\n3. Talk to the Handaconda fight NPC Thuriaz to obtain Gynx.'],
    ['Arborivia (3%)',   'Race', 'Rare race (3% chance). A tree race built around sustain: landing attacks stacks Vine Guard for DR and flat regen, which also feeds a growing chance at bonus energy each turn.\n\nVisuals: different horns based on your soul colour. Variants give different wood types.\n\nAdded in the last week of the update and untested beyond appearance and actives — expect changes to its stats and design.'],
    ['Calvariae (3%)',   'Race', 'Rare race (3% chance). A bone race that trades health for value: Broken Bones returns HP after taking a heavy hit, Frail Body splits big hits across two turns, and both of its actives cost you your own health.\n\nVisuals: different skulls based on your soul colour, which is also your eye colour. Variants give different skin tones.\n\nAdded in the last week of the update and untested beyond appearance and actives — expect changes to its stats and design.'],
    ['Pumpulp (Obtainable)',     'Race', 'Halloween race - a support-DPS hybrid of flames and roots. Obtained by drinking a Hallow\'s Brew from the event shop. Base stats: STR 1, ARC 4, END 4, LCK 1, SPD 2.\n\nInnate: Harvest Wind (Wind Reflect on any class) and Flaming Touch (15% chance to apply 2 Burning on hit). Gourd Roll (Lv15) and Root Lantern (Lv35) switch between Nature and Fire each time you meditate; Burning Care (Lv25) turns the Burning on enemies into outgoing healing (cap 25%); Nature\'s Grace (Lv30) heals your party 3% HP whenever you use a Nature move.'],
    ['Cyendal (Obtainable)', 'Race', 'A race of fire and rebirth: it knows Fireball on any class, spreads Burning with every status it applies, and can come back from a killing hit. Base stats: STR 3, ARC 3, END 3, LCK 1, SPD 1.\n\nHow to obtain: not in the patch notes.'],

    /* ── BOSSES (ordered by progression) ─────────────────────────────── */
    ["Yar'Thul, The Blazing Dragon", 'Boss', 'The boss of <button class="enc-desc-link" data-enc-nav="Mount Thul">Mount Thul</button>. This enemy can block attacks.'],
    ['Thorian, The Rotten',          'Boss', 'The boss of <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button>. This enemy can block attacks.'],
    ['Pterathanaian',                'Mini Boss', 'The mini boss of <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>. Spawns upon using the Warbing Whistle.'],
    ['Seraphon',                     'Boss', 'The boss of <button class="enc-desc-link" data-enc-nav="Illustris">Illustris</button>. Available in the Church of Raphion at rank 20. This enemy can block and dodge attacks.'],
    ['Arkhaia',                      'Boss', 'The boss of the <button class="enc-desc-link" data-enc-nav="Temple of Norn">Temple of Norn</button>. Available in the Cult of Thanasius at rank 20. This enemy can block attacks.\n\nNote: Starting the fight with a Celestial Emblem equipped allows Arkhaia to summon a Sentient Darkness for 3 turns (see Malfeasance).'],
    ["Metrom's Vessel",              'Boss', "A vessel containing Metrom's immense power. One of the game's strongest raid bosses. This enemy can block and dodge attacks."],
    ['Shadeblade',                   'Boss', 'A shade warrior wielding twin dark blades. A swift and dangerous mini boss.'],
    ['Handaconda',                   'Boss', 'A colossal serpentine raid boss. Resistant to physical, holy, and arcane damage. Vulnerable to fire. Only applies Soulless when corrupted.'],
    ['Slime King',                   'Mini Boss', 'The Mini Boss of <button class="enc-desc-link" data-enc-nav="The Crossing">The Crossing</button>. This enemy can dodge attacks.'],
    ['Carnis',                       'Mini Boss', 'The Mini Boss of <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>.'],
    ['Shade of Rex',                 'Boss', "One of the five Shade Bosses, shadows of the 5 Great Heroes: the Shade of Rex 'Tyrannus' Vainglory.\n\nFought by offering a <button class=\"enc-desc-link\" data-enc-nav=\"Void Key\">Void Key</button> to Aretim/Metrom in the Meditation Church. Only one Shade can be fought at a time; they rotate every two weeks. HP rises with party size. This enemy can block and dodge attacks."],
    ['Shade of Ozurie',              'Boss', "One of the five Shade Bosses, shadows of the 5 Great Heroes: the Shade of Ozurie of Tiauga.\n\nFought by offering a <button class=\"enc-desc-link\" data-enc-nav=\"Void Key\">Void Key</button> to Aretim/Metrom in the Meditation Church. Only one Shade can be fought at a time; they rotate every two weeks. HP rises with party size. This enemy can block attacks."],
    ['Shade of Sylvanis',            'Boss', "One of the five Shade Bosses, shadows of the 5 Great Heroes: the Shade of Sylvanis Aldeau.\n\nFought by offering a <button class=\"enc-desc-link\" data-enc-nav=\"Void Key\">Void Key</button> to Aretim/Metrom in the Meditation Church. Only one Shade can be fought at a time; they rotate every two weeks. HP rises with party size. This enemy can block and dodge attacks."],
    ['Shade of Loras',               'Boss', "One of the five Shade Bosses, shadows of the 5 Great Heroes: the Shade of Loras Damino Aldrich.\n\nFought by offering a <button class=\"enc-desc-link\" data-enc-nav=\"Void Key\">Void Key</button> to Aretim/Metrom in the Meditation Church. Only one Shade can be fought at a time; they rotate every two weeks. HP rises with party size. This enemy can block and dodge attacks."],
    ['Shade of Kartha',              'Boss', "One of the five Shade Bosses, shadows of the 5 Great Heroes: the Shade of Karthikeya Akhos Moonlicht.\n\nFought by offering a <button class=\"enc-desc-link\" data-enc-nav=\"Void Key\">Void Key</button> to Aretim/Metrom in the Meditation Church. Only one Shade can be fought at a time; they rotate every two weeks. HP rises with party size. This enemy can block and dodge attacks."],

    /* Winter update bosses. HP and resistances are not published yet. */
    ['The Phoenix', 'Boss', 'Trapped in its Den. There is a darker version of it, the Dark Phoenix. Between them they give the Ashreaped and Cinderscorn weapons, the Fervor and Ardour enchants and the Phoenix gears, which can also be made at the Scorchforge.\n\nHP and resistances: not known yet.'],
    ['Judge No.42', 'Boss', 'Puts you on trial and tests your worth. Gives gears that build around Luck and Fated: Natural 21, Poker Face, Double or Nothing, Snake Eyes, Loaded Die and Arcane Slots, and the Wildcard weapons.\n\nIn a Primus world, Leikith no longer revives you and the verdict is always guilty.\n\nHP and resistances: not known yet.'],
    ['Overseer of the Withered Grove', 'Boss', 'Rules the Withered Grove with cursed fists. The boss of the reworked Withered Grove. Gives the Deathbloom weapons.\n\nHP and resistances: not known yet.'],
    ['Ascended Boryana', 'Boss', 'Inthranos of Frost, filled with unchanneled frost.\n\nHP and resistances: not known yet.'],

    /* ── COVENANTS ───────────────────────────────────────────────────── */
    ['Blades of the World', 'Covenant', 'A gold-focused covenant offering increased guild rewards, a combat active, Mulligan on death, and 2 accessories.\n\nProgression: Donate gold for 1 point, or complete quests on the Blades questboard for 3 points each. Questboard access requires Rank 3.\n\nRank costs: R1: 250G · R3: 750G · R5: ~2,125G / ~5 requests · R10: ~8,125G / ~29 requests (+2 SP) · R13: ~13,375G / ~49 requests · R15: ~17,500G / ~65 requests · R20: ~38,625G / ~116 requests (+3 SP)'],
    ['Way of Life',         'Covenant', 'A healing covenant offering increased outgoing healing, a heal active, and 2 accessories.\n\nProgression: Donate Mossy Runes — Rank 1 costs 1 rune, all others cost 5 runes each. Runes drop from guild requests and brewing potions (1–4 per reward). Cannot be traded.\n\nRank costs: R1: 1 Rune · R5: 25 Runes · R7: 35 Runes · R10: 50 Runes (+2 SP) · R13: 65 Runes · R15: 75 Runes · R20: 100 Runes (+3 SP)'],
    ['Church of Raphion',   'Covenant', 'Note: Cannot join if already in another covenant.\n\nHow to join: Speak with Sky Man and give him a Mushroom Cap, Sand Core, and Rot Core. Speak with him again and teleport. Find Mael and speak with him to join.\n\nA support covenant providing cleansing heals, shield abilities, and the ability to teleport to Seraphon.\n\nProgression: Heal an ally or yourself for +2 progression per heal (regen does not count; Ranger\'s Enrichment does). Required healing per rank equals the rank number.\n\nRank costs: R0: On join · R5: 15 total heals · R10: 30 total heals (+2 SP) · R15: 65 total heals · R20: 105 total heals (+3 SP)'],
    ['Cult of Thanasius',   'Covenant', 'Note: Cannot join if already in another covenant.\n\nHow to join: In <button class="enc-desc-link" data-enc-nav="Deeproot Depths">Deeproot Depths</button>, find the mirror and choose "Death" then "I wish to become its harbringer" to receive the Prayer active. Use Prayer to fight the Sheea Elementalist and defeat it. Speak with the mirror again to teleport. Find Mephisto and speak with him to join.\n\nA dark covenant providing an execute ability, energy on kill, and the ability to teleport to Arkhaia.\n\nProgression: Gain 1 point per enemy killed. Kills via Soul Absorb grant more progression.\n\nRank costs: R0: On join · R5: 15 total absorbs · R10: 30 total absorbs (+2 SP) · R15: 75 total absorbs · R20: 105 total absorbs (+3 SP)'],

    /* ── MARKS ────────────────────────────────────────────────────────── */
    ['Petent', 'Mark', 'A cross-wipe progression system earned by completing specific in-game requirements. Advancing a tier requires placing a Void Key in your Soul Vault and wiping. Grants permanent abilities that persist through all future wipes.'],
    ['Venia',  'Mark', 'A cross-wipe progression system centered around artifact sacrifice and the Midas enchant. Advancing a tier requires wiping while holding the Midas enchant and 50k gold. Grants artifact trading and gold-generating abilities.'],
    ['Astra',  'Mark', 'A cross-wipe progression system centered around the Celestial Emblem. Requires crafting the emblem, defeating specific enemies, and wiping with it equipped. Grants a star-based ability system that powers support and healing moves.'],
    ['Tempurus', 'Mark', 'Mark of Time and Cycles, added in the Winter update. Records what you do in a fight as Temporal Anchors, then spends them to stop time, undo damage or survive a killing hit. How to earn it is not in the patch notes.'],
    ['Ferrea', 'Mark', 'Mark of Balance and Blades, added in the Winter update. Grows stronger with every Blade on the field and lets your team strike together. How to earn it is not in the patch notes.'],

    /* ── TRAINERS ────────────────────────────────────────────────────── */
    ['Cantia, The Bard',        'Trainer', '"...Hm? What do you need, I\'m a bit.. busy right now."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Bard">Bard</button>'],
    ['Thorin, The Beastmaster', 'Trainer', '"...Oh, and who might you be?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Beastmaster">Beastmaster</button>'],
    ['Selia, The Alchemist',    'Trainer', '"...then this one must be..but then...Oh hi, how are you?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Alchemist">Alchemist</button>'],
    ['Adelma, the Blacksmith',  'Trainer', 'Teaches: <button class="enc-desc-link" data-enc-nav="Blacksmith">Blacksmith</button>'],
    ['Vanio, the Miner',        'Trainer', 'Teaches: <button class="enc-desc-link" data-enc-nav="Miner">Miner</button>'],
    ['Ysa, The Warrior',        'Trainer', '"Hey kid, what do you want of me? I\'m a bit busy you know, city knight captain and all."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Warrior">Warrior</button>'],
    ['Arandor, The Wizard',     'Trainer', '"The fields radiate strong energy today, perhaps the day of the chosen one is upon us?"\n"Ah, an aspiring young mage are we? Perhaps I could teach you a thing or two, but do note my services aren\'t free."\n"But of course, the usual price!"\n"I\'ve already taught you all I know, if you still wish to learn more then seek out more talented individuals in the world."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Wizard">Wizard</button>'],
    ['Boots, The Thief',        'Trainer', '"Oh, and why would someone like you be snooping around these parts?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Thief">Thief</button>'],
    ['Doran, The Martial Artist','Trainer', '"Aha, what do you want of someone like me on this nice day?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Martial Artist">Martial Artist</button>'],
    ['Tivek, The Slayer',       'Trainer', '"Hmm? What\'s up kid, I don\'t usually get visitors up here."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Slayer">Slayer</button>'],
    ['Geron, the Marauder',     'Trainer', 'Teaches: <button class="enc-desc-link" data-enc-nav="Marauder">Marauder</button>'],
    ['Lagolt, the Sentry',      'Trainer', 'Teaches: <button class="enc-desc-link" data-enc-nav="Sentry">Sentry</button>'],
    ['Dernon, Paladin Warrior',          'Trainer', '"Hm? What would someone like you be doing out here in this wasteland?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Paladin (Or)">Paladin</button>'],
    ['Leoran, Adept Warrior',            'Trainer', '"Hm? Hello there, how are you?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Blade Dancer (N)">Blade Dancer</button>'],
    ['Kayrein, Raging Warrior',          'Trainer', '"Oh? You managed to get down here? Now that\'s what I\'m talking about, come take a seat my friend!"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Berserker (Ch)">Berserker</button>'],
    ['Landrum, Arcane Trainer',          'Trainer', '"…Oh, I\'m a little busy here, what do you want?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Elementalist (Or)">Elementalist</button>'],
    ['Ophelia, Magister Apprentice',     'Trainer', '"Oh, hi there!"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Hexer (N)">Hexer</button>'],
    ['Ulys, Corrupt Caster',             'Trainer', '"…Hm..but maybe with a bit more..hm? Oh, how did you get here?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancer</button>'],
    ['Orkin, Lifebound Archer',          'Trainer', '"..Hm? What do you need?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Ranger (Or)">Ranger</button>'],
    ['Aberon, Rogue Hunter',             'Trainer', '"Hey kid, it\'s pretty rough out there in the sands isn\'t it?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Rogue (N)">Rogue</button>'],
    ['Inette, Shadow Cloak',             'Trainer', '"..Hm? What do you want?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Assassin (Ch)">Assassin</button>'],
    ['Luther, Traveling Pasmark',        'Trainer', '"Ah, I heard you approaching, what do you seek of me?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Monk (Or)">Monk</button>'],
    ['Gren, Wandering Practitioner',     'Trainer', '"Huh? What do you want kid?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Brawler (N)">Brawler</button>'],
    ['Momma Darkbeast, Mother of Dark',  'Trainer', '"Can\'t you see I\'m busy with my kin, mortal? What is it that you seek?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Darkwraith (Ch)">Darkwraith</button>'],
    ['Fernain, Pathfinder Martyr',       'Trainer', '"When will our lord save us... Oh, my bad, what are you in need of?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Saint (Or)">Saint</button>'],
    ['Relan, Armored Lancer',            'Trainer', '"Hm? What are you doing up here, the gate to tundra is closed."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Lancer (N)">Lancer</button>'],
    ['Orin, Bloody Menace',              'Trainer', '"Huh, what do you want?"\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Impaler (Ch)">Impaler</button>'],
    ['Ardentis, Venerated Legionnaire',  'Trainer', '"Not many find their way up here. Sit. The heat alone will tell me if you belong."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Lionheart (N)">Lionheart</button>'],
    ['Nevithas, Fortified Seer',         'Trainer', '"Raphion watches those who choose to stand. Sit. I will see what you bring."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Citadel (Or)">Citadel</button>'],
    ['Kether, Deathmantle',              'Trainer', '"Few find this place. Fewer still deserve to speak."\n\nTeaches: <button class="enc-desc-link" data-enc-nav="Arbiter (N)">Arbiter</button>'],

    /* ── SCROLLS ─────────────────────────────────────────────────────── */
    ['Lights Out',        'Scroll', 'Class restriction: None.\n\nCost: 1 NRG · Cooldown: 5\nType: Holy · Buff\n\nApplies 3 Blinded and 1 Stunned to all enemies. Has a chance to backfire and apply to yourself instead.'],
    ['Bulk Up',           'Scroll', 'Class restriction: None.\n\nCost: 1 NRG · Cooldown: 6\nType: Physical · Buff\n\nIncreases damage by 20% and decreases the user\'s own defense by 20%. Defense decrease is multiplicative (2 stacks = 44% more dmg taken, 3 stacks = 72%).'],
    ['Immolation',        'Scroll', 'Class restriction: None.\n\nCost: 2 NRG · Cooldown: ∞\nType: Fire · Buff\n\nGain 1 Heat at the start of your turn, up to 5. Each Heat gives +5% damage but makes you take 0.5% of your max HP as damage. While Immolation is active, attacks that hit you take 40% of their base damage back and give the attacker 2 Burning.'],
    ['Steel Body',        'Scroll', 'Class restriction: None.\n\nCost: 2 NRG · Cooldown: 8\nType: Physical · Buff · Duration: 1\n\nDecrease all incoming damage by 80%. Does not work on boss ultimates.'],
    ['Self Cure',         'Scroll', 'Class restriction: None.\n\nCost: 2 NRG · Cooldown: 7\nType: Holy · Buff\n\nTake ~5% of your max HP as damage and remove all status effects applied to you (only one stack of Inferno/Plague removed).'],
    ['Lesser Absorb',     'Scroll', 'Class restriction: Thief, Warrior, Slayer.\n\nCost: 1 NRG · Cooldown: 9\nType: Magic · Buff · Duration: 2\n\nPlaces an orb over an ally, redirecting 5% of the damage they take towards you. Cannot be used on yourself.'],
    ['Lesser Empower',    'Scroll', 'Class restriction: Warrior, Slayer.\n\nCost: 2 NRG · Cooldown: 6\nType: Magic · Buff · Duration: 2\n\nGive the target a 15% damage buff for 2 turns.'],
    ['Torching Soul',     'Scroll', 'Class restriction: Warrior, Martial Artist.\n\nCost: 3 NRG · Cooldown: 20\nType: Fire · Buff · Duration: 5\n\nHeal 3% of max HP every time you consume or are inflicted with Burn. Gain a damage and defense buff per Burn (doesn\'t stack). Duration 5 turns.'],
    ['Surprise Package',  'Scroll', 'Class restriction: Thief, Martial Artist.\n\nCost: 2 NRG · Cooldown: 11\nType: Physical · Buff\n\nPlant a bomb on a target for 3 turns, dealing 30% of max HP (5% for bosses). Explodes with effects based on triggering affinity — Physical/Magic: +35% bonus dmg; Fire: +15% fire dmg + 10 Burning; Holy: 1 Resist + 10% HP heal to party; Ice: 6 Cold to all + -5% def 4 turns; Poison: 20 Poison + 2 Weaken to all; Hex: 1 Hex + 100 true dmg; Dark: 3 Vulnerable + 3 Weakened + disable dodge 4 turns; Nature: Daminos Restructure + remove 1 debuff from each party member.'],
    ['Simple Curse',      'Scroll', 'Class restriction: Wizard, Slayer, Martial Artist.\n\nCost: 2 NRG · Cooldown: 6\nType: Hex · Attack · Damage: 5 (ARC/75)\n\nApplies 2 Vulnerable and 3 Weakened on hit.'],
    ['Ice Shards',        'Scroll', 'Class restriction: Wizard, Thief, Slayer.\n\nCost: 3 NRG · Cooldown: 8\nType: Ice · Attack · Damage: 3.5×4 (ARC/75)\n\nApplies 1 Weakened and 3 Cold on hit.'],
    ['Wind Reflect',      'Scroll', 'Class restriction: Wizard, Slayer.\n\nCost: 2 NRG · Cooldown: 12\nType: Nature · Buff · Duration: 3\n\nPlace a shield on yourself or an ally, preventing physical attacks from hitting them. Does not fully work against bosses.'],
    ['Dark Slash',        'Scroll', 'Class restriction: Thief, Warrior, Marauder.\n\nCost: 2 NRG · Cooldown: 6\nType: Dark · Attack · Damage: 11 (STR/75)\n\nHas a chance to apply 2 Weakened.'],
    ['Fireball',          'Scroll', 'Class restriction: Wizard only.\n\nCost: 2 NRG · Cooldown: 4\nType: Fire · Attack · Damage: 9 (ARC/75)\n\nHas a chance to apply 3 Burning on hit.'],
    ['Blizzard',          'Scroll', 'Class restriction: Wizard only.\n\nCost: 2 NRG · Cooldown: 15\nType: Ice · Buff · Duration: 4\n\nCreates a snowstorm for 4 turns: all defense -20%, fire defense +25%, increasing ice damage by 20% for the team. Also increases the team\'s defense by 10%.'],
    ['Battleworn',        'Scroll', 'Drop only from <button class="enc-desc-link" data-enc-tab="Boss">Bosses</button>.\n\nUnlike other scrolls, this scroll does not give any skills and simply gives 7 mastery points.'],

    /* ── LOST SCROLLS ────────────────────────────────────────────────── */
    ["Metrom's Grasp",    'Lost Scroll', 'Class restriction: None.\n\nCost: 5 NRG · Cooldown: 18\nType: Magic · Buff · Duration: 5\n\nDecreases opponents\' defense by 50%, makes them harder to block/dodge. Grants 40% more damage for DoT effects over 5 turns.'],
    ['Absolute Radiance', 'Lost Scroll', 'Class restriction: None.\n\nCost: 4 NRG · Cooldown: 18\nType: Fire · Buff · Duration: 5\n\nGrowing dmg/DR buff each turn — reaches up to 22.5% more damage by turn 5 (~7.5%/10%/12.5%/15%/22.5%).'],
    ['Wild Impulse',      'Lost Scroll', 'Class restriction: None.\n\nCost: 1 NRG · Cooldown: 10\nType: Magic · Buff\n\nYour next hit becomes a pseudo-AoE, dealing 20% damage to all nearby enemies. Applies 2 Vulnerable and Weakened to all targets hit.'],
    ['Permafrost Curse',  'Lost Scroll', 'Class restriction: Wizard only.\n\nCost: 4 NRG · Cooldown: 10\nType: Ice · Attack · Damage: 14 (STR/80 + ARC/80)\n\nApplies 2 Cold and 1 Stun. Acts as a pseudo-AoE, hitting adjacent enemies as well.'],
    ['Breath of Fungyir', 'Lost Scroll', 'Class restriction: Slayer, Warrior.\n\nCost: 4 NRG · Cooldown: 20\nType: Magic · Buff\n\nEnter a stance and unleash a heavy stun on the opponent. Also fully heals your entire team.'],
    ['Heavenly Prayer',   'Lost Scroll', 'Class restriction: Slayer, Warrior, Wizard.\n\nCost: 5 NRG · Cooldown: 22\nType: Holy · Buff · Duration: 3\n\nGrants 10% Lifesteal for 5 turns, 3 Resist, 15% DR for 3 turns, and Death Defy for 2 turns.'],

    /* ── POTIONS ─────────────────────────────────────────────────────── */
    ['Small Healing Potion',    'Potion', 'Heals a percentage of your HP. Heals approximately 20% of HP at 100 HP, and scales less the higher your HP is.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Slime Chunk">Slime Chunk</button>.'],
    ['Medium Healing Potion',   'Potion', 'A stronger healing potion. Heals approximately 35% of HP at 100 HP, and scales less the higher your HP is.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Slime Chunk">Slime Chunk</button>, 1 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>, 1 <button class="enc-desc-link" data-enc-nav="Hightail">Hightail</button>.'],
    ['Minor Absorbing Potion',  'Potion', 'Grants 1 Resist upon usage.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Hightail">Hightail</button>, 1 <button class="enc-desc-link" data-enc-nav="Mushroom Cap">Mushroom Cap</button>.'],
    ['Ferrus Skin Potion',      'Potion', 'Reduces incoming damage by 20% for 3 turns upon usage.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>, 1 <button class="enc-desc-link" data-enc-nav="Sand Core">Sand Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Mushroom Cap">Mushroom Cap</button>.'],
    ['Minor Empowering Elixir', 'Potion', 'Grants 15% damage buff for 2 turns upon usage.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Sand Core">Sand Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>, 1 <button class="enc-desc-link" data-enc-nav="Cryastem">Cryastem</button>.'],
    ['Minor Energy Elixir',     'Potion', 'Grants Energy upon usage.\n\nUsed inside a fight: grants 2 Energy.\nUsed outside of a fight before joining one: sets your Energy to 1.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>.'],
    ['Average Energy Elixir',   'Potion', 'A stronger energy potion.\n\nUsed inside a fight: grants 3 Energy.\nUsed outside of a fight before joining one: sets your Energy to 1.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Cryastem">Cryastem</button>, 1 <button class="enc-desc-link" data-enc-nav="Restless Fragment">Restless Fragment</button>.'],
    ['Stimulating Brew',        'Potion', 'Grants 15% damage buff and +1 Energy per turn for 2 turns upon usage. Defense down appears to not function.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Rot Core">Rot Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Hightail">Hightail</button>, 2 <button class="enc-desc-link" data-enc-nav="Haze Chunk">Haze Chunk</button>.'],
    ['Energetic SoulBrew',      'Potion', 'Removes all Energy when consumed and grants a 77.7% damage buff for 1 turn. The buff is always 77.7% regardless of how much Energy is consumed. Energy cannot be gained the following turn.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Rot Core">Rot Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Driproot">Driproot</button>, 1 <button class="enc-desc-link" data-enc-nav="Haze Chunk">Haze Chunk</button>.'],
    ['Invisibility Potion',     'Potion', 'Grants 2 stacks of Invisibility upon usage.\n\nInvisibility: Increases escape chance and prevents receiving damage or being targeted by most attacks (does not protect against certain moves such as Oblivion).\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Hightail">Hightail</button>, 1 <button class="enc-desc-link" data-enc-nav="Haze Chunk">Haze Chunk</button>, 2 <button class="enc-desc-link" data-enc-nav="Driproot">Driproot</button>.'],
    ['Rejuvenating Elixir',     'Potion', 'Removes all status debuffs upon usage. Functions like Self Cure but requires no Energy and deals no self-damage.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Restless Fragment">Restless Fragment</button>, 1 <button class="enc-desc-link" data-enc-nav="Hightail">Hightail</button>, 1 <button class="enc-desc-link" data-enc-nav="Haze Chunk">Haze Chunk</button>.'],
    ['Stoneskin Potion',        'Potion', 'Grants 70% Damage Reduction (85% if guarding) for 2 turns upon usage. Cannot block or dodge during the duration.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Sand Core">Sand Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Driproot">Driproot</button>, 1 <button class="enc-desc-link" data-enc-nav="Restless Fragment">Restless Fragment</button>.'],
    ['Light of Grace',          'Potion', 'Revives a randomly chosen dead player to half HP during battle.\n\nRecipe: 1 <button class="enc-desc-link" data-enc-nav="Phoenix Tear">Phoenix Tear</button>, 1 <button class="enc-desc-link" data-enc-nav="Crylight">Crylight</button>, 1 <button class="enc-desc-link" data-enc-nav="Haze Chunk">Haze Chunk</button>, 1 <button class="enc-desc-link" data-enc-nav="Sand Core">Sand Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Driproot">Driproot</button>.'],
    ['Abhorrent Elixir',        'Potion', 'Removes encounter chance for 1 minute. Does not work on the Volcano Bridge.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Cryastem">Cryastem</button>.'],
    ['Alluring Elixir',         'Potion', 'Increases encounter rates and disables encounter immunity after battle for 2 minutes.\n\nRecipe: 2 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>.'],
    ['Heartbreaking Elixir',    'Potion', 'Chaotic alignment potion.\n\nLoses 10% of max HP and grants 2 Chaotic alignment upon use.\n\nRecipe: 3 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Carnastool">Carnastool</button>.'],
    ['Heartsoothing Remedy',    'Potion', 'Orderly alignment potion.\n\nLoses 10% of max HP and grants 2 Orderly alignment upon use.\n\nRecipe: 3 <button class="enc-desc-link" data-enc-nav="Everthistle">Everthistle</button>, 1 <button class="enc-desc-link" data-enc-nav="Cryastem">Cryastem</button>.'],
    ['Radiance Elixir',         'Potion', 'Grants +1 extra slot upon usage, regardless of how many slots you already have. Can only be used once. Cannot be traded.\n\nNote: Recipe order matters — Resplendent Essence must be added before Phoenix Tear.\n\nRecipe: 3 <button class="enc-desc-link" data-enc-nav="Resplendent Essence">Resplendent Essence</button>, 1 <button class="enc-desc-link" data-enc-nav="Phoenix Tear">Phoenix Tear</button>.'],

    /* ── MISC ────────────────────────────────────────────────────────── */
    ['Pickaxe',                    'Misc', 'A utility item used to mine ore for armor. Costs 50g and can be purchased near the blacksmith in <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button>.'],
    ['Starslime Chunk',            'Misc', 'Drops from <button class="enc-desc-link" data-enc-nav="Star Slime">Star Slime</button>.\n\nHas no purpose other than selling it.'],
    ['Astral Shards',              'Misc', 'Obtainable from <button class="enc-desc-link" data-enc-nav="Star Slime">Star Slime</button> or by interacting with a meteor during an Astral Night event with a Pickaxe. Cannot be traded.\n\nUsed to craft <button class="enc-desc-link" data-enc-nav="Celestial Emblem">Celestial Emblem</button> at El\'heith.'],
    ['Old Runic Bolt',             'Misc', 'Drops from Pterathanarian, or can be purchased from Elena at the <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button> entrance for 400g (1,000g after the first purchase). The initial price can be exploited by repeating the initial dialogue.\n\nWhen used, the item is thrown at the ground and reveals any nearby cess anomalies in <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button>.'],
    ['Mossy Rune',                 'Misc', 'Obtainable by completing Guild requests or brewing Potions as a member of the Way of Life covenant. Cannot be traded.\n\nUsed to progress and rank up within the Way of Life covenant.'],
    ["Arkhaia's Curse",            'Misc', 'Drops from <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button>.\n\nWhen used, the item is consumed and you are granted a <button class="enc-desc-link" data-enc-nav="Spectral">Spectral</button> enchant. A confirmation screen appears before use.'],
    ["Raphion's Blessing",         'Misc', 'Drops from <button class="enc-desc-link" data-enc-nav="Seraphon">Seraphon</button>.\n\nWhen used, the item is consumed and you are granted a <button class="enc-desc-link" data-enc-nav="Blessed">Blessed</button> enchant. A confirmation screen appears before use.'],
    ['Forgotten Relic',            'Misc', 'Obtainable from the Desert Hunt quest.\n\nGrants access to the <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button> raid and is also used to obtain the Gynx race.'],
    ['Warbing Whistle',            'Misc', 'Drops from <button class="enc-desc-link" data-enc-nav="Ptoruco">Ptoruco</button>.\n\nWhen used, the user enters a stance and after a few seconds spawns the mini-boss Pterathanaian.'],
    ['Unopened Present', 'Misc', 'Can only be obtained during Winter Solstice. Grants 1 random item.\n\nCannot be traded.\n\nCommon (51%): Gold, Random Scroll\n\nRare (39%): Random Arcanium Shard, Random Potion\n\nEpic (7%): Event Accessory, Crystallized Joy, 2 Unopened Presents, Snorb, Elementary Resonance\n\nLegendary (3%): Random Lost Scroll, Random Lesser Artifact (excluding Void Keys and Echo Shards), Random Icerind Weapon, Echo Shard, Frosty Topper'],
    ['World Tear', 'Misc', 'Starts the <button class="enc-desc-link" data-enc-nav="Primus">Primus</button> world event, which reverts the world to its primal age.\n\nGranted by the Paranoxian Fragment at the end of the Lost Time in Shattered Glass questline, for one artifact from each of four pools.'],
    ['Mount Whistles', 'Misc', 'Items that call a mount to ride.\n\nAdded in the Winter update: Darkbeast Whistle, Dreadwolf Whistle, Skeleton Whistle, Sand Golem Whistle and King Slime Whistle.'],
    ['Egg Basket',                 'Misc', 'Can only be obtained during Easter. Grants 1 random item from the list below.\n\nCannot be traded.\n\nPossible drops: Rabbit Pelt, Egg Shelmet, <button class="enc-desc-link" data-enc-nav="Rabbit\'s Foot">Rabbit\'s Foot</button>, Chocolate Egg, Gleaming Carrot, Ivory Weapons'],

    /* ── ARMOUR ──────────────────────────────────────────────────────── */
    ['Paladin Cuirass',        'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Paladin (Or)">Paladin</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 4 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +20 Endurance, +17.5% Max HP.\n\nDamage Reduction: +10% Physical, +5% Holy, +5% Magic, +5% Fire.\n\nPenalty: -5% Movement Speed.'],
    ['Adept Warrior',          'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Blade Dancer (N)">Blade Dancer</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +15 Endurance, +10% Max HP, +5% Strength, +16.6% Energy, +20% Fall Resistance.\n\nDamage Reduction: +5% Physical, +10% Dark.'],
    ['Raging Warrior',         'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Berserker (Ch)">Berserker</button>\n\nRequirements: Level 20, 750g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 3 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +16 Endurance, +10% Max HP, +10% Increased Healing, +10% Energy.\n\nDamage Reduction: +5% Physical, +10% Hex, +5% Fire.'],
    ['Arcane Robes',           'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Elementalist (Or)">Elementalist</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>.\n\nStats: +15 Endurance, +4 Arcane, +7.5% Arcane.\n\nDamage Reduction: +10% Magic, +10% Poison, +10% Holy, +10% Fire.'],
    ['Magister Apprentice',    'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Hexer (N)">Hexer</button>\n\nRequirements: Level 20, 750g, 3 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +15 Endurance, +3 Arcane, +5% Arcane, +1 HP Regen/turn.\n\nDamage Reduction: +15% Magic, +10% Poison, +10% Fire.'],
    ['Corrupt Caster',         'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancer</button>\n\nRequirements: Level 20, 750g, 3 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +16 Endurance, +5% Max HP, +2 Arcane, +5% Arcane, +10% Energy.\n\nDamage Reduction: +15% Magic, +10% Poison, +10% Holy.'],
    ['Lifebound Archer',       'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Ranger (Or)">Ranger</button>\n\nRequirements: Level 20, 750g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +15 Endurance, +5% Max HP, +3 Arcane, +5% Arcane, +1 HP Regen/turn, +15% Movement Speed.\n\nDamage Reduction: +10% Magic, +10% Poison, +10% Nature.'],
    ['Rogue Hunter',           'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Rogue (N)">Rogue</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +15 Endurance, +7.5% Max HP, +10% Speed, +10% Energy, +1 HP Regen/turn, +20% Movement Speed, +25% Fall Resistance.\n\nDamage Reduction: +5% Physical, +5% Fire.'],
    ['Shadow Cloak',           'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Assassin (Ch)">Assassin</button>\n\nRequirements: Level 20, 750g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +13 Endurance, +7.5% Max HP, +12.5% Energy, +1 HP Regen/turn, +30% Movement Speed, +30% Fall Resistance.\n\nDamage Reduction: +5% Physical, +5% Dark.'],
    ['Traveling Pasmark',      'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Monk (Or)">Monk</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +5 Strength, +16 Endurance, +7.5% Max HP, +5% Strength, +1 HP Regen/turn, +10% Fall Resistance.\n\nDamage Reduction: +5% Physical, +5% Holy, +5% Fire, +5% Dark.'],
    ['Wandering Practitioner', 'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Brawler (N)">Brawler</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +18 Endurance, +7.5% Max HP, +10% Strength, +16.6% Energy, +10% Fall Resistance.\n\nDamage Reduction: +5% Physical, +10% Fire.'],
    ['Shade Walker',           'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Darkwraith (Ch)">Darkwraith</button>\n\nRequirements: Level 20, 750g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 3 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +18 Endurance, +7.5% Max HP, +5% Arcane, +10% Fall Resistance.\n\nDamage Reduction: +5% Physical, +10% Hex, +20% Dark.'],
    ['Pathfinder Martyr',      'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Saint (Or)">Saint</button>\n\nRequirements: Level 20, 750g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +3 Arcane, +1 Speed, +20 Endurance, +7.5% Max HP, +1 HP Regen/turn.\n\nDamage Reduction: +5% Physical, +15% Holy.'],
    ['Armored Lancer',         'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Lancer (N)">Lancer</button>\n\nRequirements: Level 20, 750g, 3 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +20 Endurance, +15% Max HP, +12.5% Energy.\n\nDamage Reduction: +10% Physical, +10% Magic, +5% Fire.\n\nPenalty: -5% Movement Speed.'],
    ['Bloody Menace',          'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Impaler (Ch)">Impaler</button>\n\nRequirements: Level 20, 750g, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +22 Endurance, +10% Max HP, +20% Increased Healing.\n\nDamage Reduction: +10% Physical, +5% Hex, +5% Poison.'],
    ['Venerated Legionnaire',  'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Lionheart (N)">Lionheart</button>\n\nRequirements: Level 20, 750g, 8 <button class="enc-desc-link" data-enc-nav="Mushroom Cap">Mushroom Cap</button>, 12 <button class="enc-desc-link" data-enc-nav="Slime Chunk">Slime Chunk</button>, 1 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>, 2 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>.\n\nStats: +17 Endurance, +12.5% Max HP.\n\nDamage Reduction: +15% Physical, +15% Fire, +10% Ice, +10% Nature, +5% Dark, +5% Magic.'],
    ['Fortified Seer',         'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Citadel (Or)">Citadel</button>\n\nRequirements: Level 20, 750g, 8 <button class="enc-desc-link" data-enc-nav="Sand Core">Sand Core</button>, 3 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +35 Endurance, +5% Max HP.\n\nDamage Reduction: +15% Dark, +15% Hex, +10% Holy, +10% Ice, +10% Fire, +10% Physical.'],
    ['Deathmantle',            'Armour', 'Superclass: <button class="enc-desc-link" data-enc-nav="Arbiter (N)">Arbiter</button>\n\nRequirements: Level 20, 750g, 5 <button class="enc-desc-link" data-enc-nav="Rot Core">Rot Core</button>, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 3 <button class="enc-desc-link" data-enc-nav="Laneus Ore">Laneus Ore</button>.\n\nStats: +25 Endurance, +2.5% Max HP, +10% Arcane.\n\nDamage Reduction: +20% Dark, +15% Holy, +10% Magic, +10% Ice, +5% Physical.'],
    ['Budding Mage',            'Armour', 'Requirements: Level 5, 80g.\n\nStats: +5 Endurance, +1 Arcane.\n\nDamage Reduction: +10% Magic, +10% Poison.'],
    ['Chainmail Guard',         'Armour', 'Requirements: Level 8, 140g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>, 1 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +15 Endurance, +10% Max HP.\n\nDamage Reduction: +10% Physical.\n\nPenalty: -15% Movement Speed, -15% Magic.'],
    ['Explorer',               'Armour', 'Requirements: Level 5, 90g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>.\n\nStats: +12 Endurance, +15% Movement Speed, +10% Fall Resistance.\n\nDamage Reduction: +10% Physical.'],
    ['Nobleman',               'Armour', 'Requirements: Level 10, 150g, 1 <button class="enc-desc-link" data-enc-nav="Aestic Ore">Aestic Ore</button>.\n\nStats: +10 Endurance, +5% Movement Speed.\n\nDamage Reduction: +10% Physical, +5% Magic.'],
    ['Shadowy Crook',          'Armour', 'Requirements: Level 7, 100g.\n\nStats: +10 Endurance, +10% Movement Speed, +1 Speed, +2 Luck.\n\nDamage Reduction: +5% Physical.'],
    ['Trapper',                'Armour', 'Requirements: Level 10, 140g, 1 <button class="enc-desc-link" data-enc-nav="Ferrus Ore">Ferrus Ore</button>.\n\nStats: +18 Endurance, +5% Movement Speed, +2 Strength.\n\nDamage Reduction: +10% Physical.'],
    ['Wandering Scoundrel',    'Armour', 'Requirements: Level 5, 125g.\n\nStats: +15 Endurance, +25% Movement Speed, +10% Fall Resistance.\n\nDamage Reduction: +5% Physical.'],
    ['Wayfarer',               'Armour', 'Requirements: Level 10, 145g.\n\nStats: +15 Endurance, +15% Movement Speed, +15% Fall Resistance.\n\nDamage Reduction: +15% Physical.'],

    /* ── MOBS ─────────────────────────────────────────────────────────── */
    ['Goblin',            'Mob', 'Forest Night cycle mob. This enemy can block and dodge attacks.'],
    ['Star Slime',        'Mob', 'Astral Night mob. This enemy can dodge attacks.'],
    ['Gon',               'Mob', 'Forest Night cycle mob. Can only be encountered past level 15.'],
    ['Thanasludd',        'Mob', 'Forest Night cycle mob. Can only be encountered past level 20.'],
    ['Night Raider',      'Mob', 'Desert Night cycle mob. This enemy can block and dodge attacks.'],
    ['Duneguard',         'Mob', 'Desert Night cycle mob.'],
    ['Sentient Darkness', 'Mob', 'Deeproot Night cycle mob. This enemy cannot block or dodge attacks.'],
    ['Ptoruco',           'Mob', 'Deeproot Night cycle mob. Can only be encountered past level 15.'],
    ['White Bunny',       'Mob', 'Easter Events mob. Spawns only in <button class="enc-desc-link" data-enc-nav="The Crossing">The Crossing</button>. This enemy can dodge attacks.'],
    ['Sand Bunny',        'Mob', 'Easter Events mob.\n\nTakes increasingly reduced damage the more consecutive hits it takes in one turn.'],
    ['Magmatic Bunny',    'Mob', 'Easter Events mob.\n\nCan have up to, but not more than, 4 energy.'],
    ['Malevolent Bunny',  'Mob', 'Easter Events mob.\n\nDoes not gain energy.'],
    ['Gigapascha',        'Mob', 'Easter Events mini-boss mob. Spawns only in <button class="enc-desc-link" data-enc-nav="The Crossing">The Crossing</button> during the day. This enemy can dodge attacks.'],
    ['Frosted Slime',     'Mob', 'Winter Solstice Events mob. This enemy can dodge attacks.'],
    ['Joyous Spirit',     'Mob', 'Winter Solstice Events mob. Currently disabled from encounters due to bugs. This enemy can dodge attacks.'],
    ['Thief',             'Mob', '<button class="enc-desc-link" data-enc-nav="The Crossing">The Crossing</button> mob. This enemy can block attacks.'],
    /* Withered Grove, level 35-50 band. */
    ['Reanimant',         'Mob', 'Withered Grove mob (level 35-50). 145 HP, 15% Block, never dodges, 2.6 Essence multiplier.\n\nResists Physical (0.85), Poison (0.4), Dark (0.7). Weak to Ice (1.1), Fire (1.25), Holy (1.4). Drops nothing.\n\nShriek (1 NRG, 4T): +20% damage to itself for 3 turns, then 6 Poisoned to your whole team.\nDouble Slam (2 NRG, 3T): two hits of 11, each undodged hit adding a Weakened stack.\nRotten Swipe (0 NRG): flat 12, its energy-less filler.'],
    ['Infused Mushroom',  'Mob', 'Withered Grove mob (level 35-50). 110 HP, 10% Block, 12% Dodge, regenerates 2 HP per tick, 2.5 Essence multiplier.\n\nResists Poison (0.2), Nature (0.7), Physical (0.9). Weak to Ice (1.1), Holy (1.1), Fire (1.35).\n\nIts whole kit stacks and spreads Poison, with no zero-cost filler move.\n\nSpore Rupture (2 NRG, 3T): 20 base — dodging it increases the damage instead of avoiding it, and 2 Poisoned land regardless of block or dodge.\nPoison Perforation (2 NRG, 6T): doubles Poison on every poisoned enemy on its team, costing itself 15% max HP.\nCaustic Rupture (1 NRG, 4T): unblockable and undodgeable, 4 damage per Poison stack you carry, splashing 90% to anyone adjacent.\nInfested Slam (2 NRG, 8T): 22 base; if undodged and you already have Poison, adds a stack and copies your full stack count onto a nearby enemy.'],
    ['Tunechudd',         'Mob', 'Withered Grove mob (level 35-50). 155 HP, no Block, 20% Dodge, 2.8 Essence multiplier.\n\nResists Dark (0.6). Weak to Magic (1.1), Holy (1.3).\n\nPlays for a 3-stack Sharpen into a fully buffed Cleave, using Acid Thorns to punish you for stalling it out.\n\nSharpen (0 NRG, 2T): a Sharpened stack, up to 3, each +15% damage to its next attacks.\nAcid Thorns (2 NRG, 4T): while active, anyone landing a non-DOT hit on it takes 2 Poisoned back.\nVigorous Cleave (2 NRG, 3T): hits your whole team for 14 base each, scaled by its Sharpened stacks, then clears them.'],
    ['Zealot',            'Mob', 'Withered Grove mob (level 35-50). 120 HP, no Block, no Dodge, 2.8 Essence multiplier.\n\nResists Dark (0.6), Poison (0.7). Weak to Holy (1.35).\n\nCorrupted Blood (3 NRG, 12T): 50% lifesteal for 6 turns.\nFrenzied Rush (0 NRG): three hits, dodge-only, 19 base, rising 1.1x for every consecutive turn it repeats and resetting if it uses anything else.\nConsumption (2 NRG, 5T): steals 15% of your max HP as damage (8% if blocked) and heals itself 1.2x what it stole.\nEnraged Strike (0 NRG): flat 13 filler.'],
    ['Magical Zealot',    'Mob', 'Withered Grove mob (level 35-50). 130 HP, 10% Block, 10% Dodge, 2.7 Essence multiplier.\n\nResists Fire (0.6), Magic (0.8), Nature (0.9), Dark (0.9). Weak to Physical (1.2), Holy (1.15). Drops nothing.\n\nFlame Packer (2 NRG, 1T): 14 with 2x adjacent splash, applying 2 turns of Burning on a clean hit.\nSealed Empowerment (3 NRG, 15T): casts a Domain giving both sides 1 energy per turn until 10 total energy has been spent in the fight.\nThorny Heal Scroll (3 NRG, 12T): heals its lowest-HP ally for 10% of that ally\'s max HP, costing itself 5% of its own.\nStrike (0 NRG): flat 5 filler.'],
    ['Arboreal Animant',  'Mob', 'Withered Grove mob (level 35-50). 175 HP, 15% Block, never dodges, regenerates 3 HP per turn, 3.0 Essence multiplier.\n\nResists Nature (0.4), Poison (0.6), Dark (0.75), Physical (0.85). Weak to Ice (1.15), Holy (1.1), Fire (1.5).\n\nOlden Growth (6 NRG, 15T): raises a Domain giving both sides 10% lifesteal and Seeding everyone with a 2-turn counter. A Seed reaching 0 unhealed applies Vulnerable for 2 turns; healing a Seeded character clears it and lashes a random enemy for 5% max HP true damage. The Domain ends once 15 cumulative Nature damage has been dealt.\nDark Seeded Soil (2 NRG, 3T): unblockable and undodgeable, 6 damage per Seeded target, consuming the Seed.\nEssence Tunement (2 NRG, 5T): three dodge-only volleys at your whole team, 7 each, every landed volley adding Weakened.\nGrown Ashes (0 NRG): team-wide filler, 12 base, halved if you dodge but unchanged if you block — so dodging is worse than blocking here. Seeds everyone it hits and heals itself for 50% of total damage dealt.'],
    ['Slime',             'Mob', 'Forest mob. This enemy can dodge attacks.'],
    ['Grass Spirit',      'Mob', 'Forest mob. This enemy cannot block or dodge attacks.'],
    ['Zombie Mushroom',   'Mob', 'Forest mob. This enemy can block attacks.'],
    ['Sand Elemental',    'Mob', 'Desert mob. This enemy can dodge attacks.'],
    ['Desert Bandit',     'Mob', 'Desert mob. This enemy can block and dodge attacks.'],
    ['Stray Sandstorm',   'Mob', 'Desert mob. This enemy can dodge attacks.'],
    ['Sand Golem',        'Mob', 'Desert mob. This enemy can block attacks.'],
    ['Fog Spirit',        'Mob', 'Deeproot mob. This enemy can dodge attacks.'],
    ['Venom Shroom',      'Mob', 'Deeproot mob. This enemy can block and dodge attacks.'],
    ['Cursed Corpse',     'Mob', 'Deeproot mob. This enemy can block and dodge attacks.'],
    ['Cess Horror',       'Mob', 'Deeproot mob. This enemy can block attacks.'],
    ['Lava Crab',         'Mob', '<button class="enc-desc-link" data-enc-nav="Mount Thul">Mount Thul</button> mob. This enemy can dodge attacks.'],
    ['Magma Golem',       'Mob', '<button class="enc-desc-link" data-enc-nav="Mount Thul">Mount Thul</button> mob. This enemy can block attacks.'],
    ['Shadeblade',        'Mini Boss', 'A shade warrior wielding twin dark blades. A swift and dangerous mini boss.'],

    /* ── LOCATIONS ───────────────────────────────────────────────────── */
    ['Caldera Town',          'Locations', 'A humble town nestled into the forest.'],
    ['The Crossing',          'Locations', 'The crossroads between all regions in the world.'],
    ['Icerift Approach',      'Locations', 'The grand entrance to the frozen wasteland.'],
    ['Tundra Outskirts', 'Locations', 'The frigid wastes past the gates of the Tundra, opened in the Winter update. Home to Frostrents, Mucrofrosts, Dreadwolves and Rime Golems.'],
    ['Waving Sands',          'Locations', 'The blazing sun bears down upon a barren land.'],
    ['Old Ruins',             'Locations', 'An abandoned town of the past, terrorized by the beast of the volcano.'],
    ['Sanctuary of Blades',   'Locations', 'A hidden village, home to the elusive Blades of the World.'],
    ['Snake Pit',             'Locations', 'A pit holding the largest snake known to mankind.'],
    ['Mount Thul',            'Locations', 'An ancient active volcano, inhabited by a great beast.'],
    ['Inferno Chamber',       'Locations', 'The heart of lava, home to a blazing monstrosity.'],
    ['Deeproot Canopy',       'Locations', 'The skyward trees deny outsiders and shield life inside.'],
    ['Westwood Heart',        'Locations', 'A sprawling raised town built upon decades of history.'],
    ['Deeproot Depths',       'Locations', 'A system of old overgrown tunnels once used in the past.'],
    ['The Forgotten Sanctum', 'Locations', 'An eternal garden that will forever stand amidst the curse.'],
    ['Cessgrounds',           'Locations', 'An area completely torn to ruin by the curse on the <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>.'],
    ['Amoran Chasm',          'Locations', 'In a cursed cave, Thanasius, once revered, now resides amidst the desolate ruins of the sacred deep-root.'],
    ['Cursed Remnants',       'Locations', 'A collection of old floating ruins located in the heart of the <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>.'],
    ['Illustris',             'Locations', 'A dazzling city perched high atop the clouds. Home of the Sheea and the Benevolent Church of Raphion.'],
    ["Heaven's Point",        'Locations', 'Aspiring warriors have come here for generations in an attempt to prove their worth to the gods.'],
    ['Temple of Norn',        'Locations', 'An old religious site buried deep underground. Followers of Thanasius have come here to worship him.'],
    ['Chamber of Malice',     'Locations', 'Devout followers of Thanasius are given a trial here in order to prove their loyalty to him.'],
    ['The Temporal Jailhouse','Locations', 'A grand structure located in a pocket of space used to contain great threats.'],
    ['The Spirit Domain',     'Locations', 'A shattered space, home to many spirits.'],
    ['Fractured Realm',       'Locations', 'The end, the start and all in between.'],

    /* ── TRIALS ──────────────────────────────────────────────────────── */
    ['Zombie Mushroom Trial', 'Trial', 'Located in the <button class="enc-desc-link" data-enc-nav="Icerift Approach">Icerift</button> void. Hold out a <button class="enc-desc-link" data-enc-nav="Void Key">Void Key</button> before jumping into the void to enter.\n\nCompleting this trial unlocks the <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera</button> portal for <button class="enc-desc-link" data-enc-nav="Venia">Rima</button>.'],
    ['Sand Golem Trial',      'Trial', 'Hold out a <button class="enc-desc-link" data-enc-nav="Void Key">Void Key</button> before jumping into the void to enter.\n\nCompleting this trial unlocks the <button class="enc-desc-link" data-enc-nav="Old Ruins">Ruins</button>, <button class="enc-desc-link" data-enc-nav="Sanctuary of Blades">Blades</button>, and <button class="enc-desc-link" data-enc-nav="Mount Thul">Volcano</button> portals for <button class="enc-desc-link" data-enc-nav="Venia">Rima</button>.'],
    ['Cursed Corpse Trial',   'Trial', 'Hold out a <button class="enc-desc-link" data-enc-nav="Void Key">Void Key</button> before jumping into the void to enter.\n\nCompleting this trial unlocks the <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot</button>, <button class="enc-desc-link" data-enc-nav="Westwood Heart">Westwood</button>, and <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button> portals for <button class="enc-desc-link" data-enc-nav="Venia">Rima</button>.'],
    ['Iron Lineage',          'Trial', '"You are alone in your quest. No Trading, no Dueling, no forming Parties with other players."\n\nObtainment: Beat any boss solo.'],
    ['Mortal',                'Trial', '"You only have one life. Make the most of it!"\n\nObtainment: None.'],
    ['I Feel No Pain',        'Trial', '"You cannot see your Health or Energy during combat. All moves with Energy costs are now freely selectable regardless if you have the Energy to use them or not. If you use a move that requires more Energy than what you have, you skip your turn and fail to use it."\n\nObtainment: Attack an enemy with a Trap active (e.g. burst trap on a veneri racial mob).'],
    ['Slow Start',            'Trial', '"You are Stunned (2T) when starting Combat. Additionally, you take your turn after everyone else has went."\n\nObtainment: Have your turn timer run out.'],
    ['No Insurance?',         'Trial', '"You cannot speak to Doctors"\n\nObtainment: Speak to Doctors 10 times in one life.'],
    ['Loose Change',          'Trial', '"Lose 1% of your current Gold rounded up every time you get hit"\n\nObtainment: Hit the Gold cap (50,000 Gold).'],
    ['Dust to Dust',          'Trial', '"You cannot use Phoenix Tears"\n\nObtainment: None.'],
    ['He Won\'t Save You',    'Trial', '"When exiting battles, your Encounter protection lasts 5 seconds less than regular"\n\nObtainment: Get into another battle in less than 30 seconds after a battle ended.'],
    ['Is There No Escape?',   'Trial', '"You cannot escape fights"\n\nObtainment: Fail to escape 5 times in a row.'],
    ['Potential Man',         'Trial', '"Level and Alignment requirements for classes are doubled"\n\nObtainment: Get your first Super Class.'],
    ['Unbridled Horror',      'Trial', '"Has a 25% chance of spawning a corrupted mob. Additionally, remove level restrictions on encountering monsters"\n\nObtainment: Encounter a Sentient Darkness.'],
    ['Quick Thinking',        'Trial', '"Your turns last half the time. Turns additionally expire during solo encounters"\n\nObtainment: End your fight on Turn 1.'],
    ['Lasting Consequences',  'Trial', '"Status effects inflicted on you will persist when a Fight ends"\n\nObtainment: None.'],
    ['Vagrant',               'Trial', '"You can\'t set your Spawn"\n\nObtainment: None.'],
    ['Death Claims You',      'Trial', '"When you reach 0 HP in combat, you immediately die. No bleed out state"\n\nObtainment: Wipe for the first time.'],
    ['In This Economy?',      'Trial', '"Selling items will grant you half the Gold"\n\nObtainment: Gain the Midas enchantment.'],
    ['My Pants Don\'t Have Pockets', 'Trial', '"Lose one Gear slot"\n\nObtainment: None.'],
    ['Past Stigma',           'Trial', '"Start with a random amount of Alignment, from 10 to -10"\n\nNote: Most super classes require on average around 15 of either positive or negative alignment points.\n\nObtainment: None.'],
    ['Weak Stomach',          'Trial', '"If you consume another potion within the last 3 turns of consuming a potion, you lose 25% of your health, get Stunned (1T), and reset your Potion limit"\n\nObtainment: Exhaust your Potion limits in a battle.'],

    ['Starter Quest (Daze)',          'Quest', 'The NPC named Yorn, located in the center of Caldera to welcome new Lightmarkeds.\n\nIf you are under level 4, you can ask him for help. He will give you a quest to kill 3 Slimes. If you are level 4 or higher, you can still get the quest, but you will also have the option to buy the skill for 250g. Both options count toward Petent mark requirements.\n\nIf you choose to complete the quest and return to him, he will reward you with 30g, 1 Abhorrent Elixir, the Self Cure skill, and the Daze skill. If you choose to buy the skill, you will only receive the Self Cure and Daze skills.\n\n(ACTIVE) Daze - Cost: 2 | Cooldown: 5 | Type: Physical | Category: Attack | Damage: 9 | Scaling: STR/75 | Effect: Applies 2 Weakened.'],
    ['Potion Help (Orderly/Chaotic)', 'Quest', 'The NPC named Byfra, who is located on the balcony near the Blacksmith, asks you to help him with his alchemy and requests that you bring him a Small Healing Potion. There are two possible outcomes to this quest:\n\nGive him the right potion: If you give him a Small Healing Potion, he will reward you with 50g and an unknown amount of Orderly alignment.\n\nGive him the wrong potion: If you give him an Abhorrent Elixir, he will reward you with 50g and an unknown amount of Chaotic alignment. (Alternatively, the Abhorrent Elixir can be purchased from the potion shop at spawn.)\n\nRegardless of your choice, both options count toward Petent mark requirements.'],
    ['Guild Request Help',            'Quest', 'The NPC named Horiya, who sits behind the Bank building, asks if you can help with a Guild request. If you accept, she asks you to bring her a Sand Core. Returning with the Sand Core and giving it to her rewards you with 30g and Everbeating Drums.\n\nSand Cores drop from Sand Elementals at a chance.'],
    ['Delivery Quest (Orderly)',      'Quest', 'The NPC named Poira, who stands in front of the Merchant building, asks if you can deliver a package to their friend Jeith. If you accept, you are tasked with going to the Old Ruins to give the package to Jeith. Completing the quest rewards you with 40g, 1 Small Healing Potion, 1 Abhorrent Elixir, and an unknown amount of Orderly alignment.\n\nNote: Talking to Jeith completes the quest, you do not need to return to the original NPC.'],
    ['Midas Quest',                   'Quest', 'NOTE: This quest is not required for Petent.\n\nThe NPC named Lodyssa, located at the Calderan Tavern, gives you the quest to obtain the Midas enchantment. You must fight Yar\'thul on that slot before being able to obtain the quest.\n\nThe goal of the quest is to sell 200 items to the merchant. Anything that can be sold to the merchant counts toward the quest.\n\nProgress dialogues:\n0% (less than 51 sold): "Let me take a look here.. its seems you\'ve only started, your fortune is one you have to make yourself, keep at it though!"\n\n25% (51+ sold): "Let me take a look here.. You\'re getting there, your fortune is one you have to make yourself, keep at it!"\n\n50% (101+ sold): "Let me take a look here.. You\'re almost there, your fortune is one you have to make yourself, keep at it!"\n\n100% (200 sold): "Let me take a look here.. Ah, yes now that is quite the fortune you have there. Well then, i think you\'re worthy now. What do you say about receiving a blessing from a deity?"'],

    ['Spare Gold?',                   'Quest', 'The NPC named Kuur, located in the forest on the desert side, asks if you can spare them some gold. If you accept, you will be forced to give all your gold to them in exchange for the Weird Accessory.\n\nWeird Accessory: An equippable cosmetic item that makes all damage taken 50% more than usual.\n\nNote: It is recommended to trade your gold to an alt beforehand.'],
    ['Sky Man Quest (Church Unlock)', 'Quest', 'The NPC named Lorra, located in the forest in the right corner of the Deeproot side, asks if you can help reactivate the portal behind them. If you accept, you are tasked with obtaining 1 Sand Core, 1 Mushroom Cap, and 1 Rot Core.\n\nFinishing this quest allows you to enter Illustris, where you can also find the Church of Raphion covenant.'],

    ['Looking For Help (Orderly/Chaotic)', 'Quest', 'The NPC named Tiso, who is located in the Old Ruins, asks you to help his friend Selivus, who has a bounty on his head and is currently in the Volcano. There are two possible outcomes:\n\nHelp his friend: Give Selivus a Minor Energy Elixir, then return to Tiso. He will reward you with 200g and ? amount of Orderly alignment.\n\nKill his friend: Kill Selivus, then speak with Ryzar at the Blades of the World covenant to claim the bounty. He will reward you with 500g and ? amount of Chaotic alignment.\n\nNote: Returning to Tiso after killing Selivus is unnecessary — he will only learn of his friend\'s death and provide no additional reward.\n\nBoth options count toward Petent mark requirements.'],
    ['Desert Hunt',                       'Quest', 'The NPC named Thuriaz, located near the Blades of the World covenant in the Desert Caves, tasks you with defeating 100 desert enemies. Once completed, speak with him again to receive the Forgotten Relic.'],
    ['Bone Man Quest',                    'Quest', 'The NPC named Lyothis, located at the entrance of the Volcano, asks you to explore the desert and collect four different bones scattered throughout the area. After collecting all four, he rewards you with the Dragon Memoir.'],

    ['Push a guy of a bridge (Chaotic)',  'Quest', 'The NPC named Krit, who is located in Westwood Heart, sits on the bridge between the second and third platforms. Pushing him off will reward you with ? amount of Chaotic alignment.'],
    ['Leaf Man Quest',                    'Quest', "The NPC named Tae'el, who is located on the balcony of Westwood's second platform, tasks you with traveling to The Forgotten Sanctum. Upon doing so, you will receive Narthana's Leaf and the quest will be completed."],
    ['Potion Help v2 (Chaotic)',          'Quest', 'The NPC named Velizo, who is located in the abandoned house in front of Westwood Heart, asks you to bring him 2 Slime Chunks and 1 Cryastem. Upon completion, he will reward you with 50g, 1 Minor Energy Elixir, and ? amount of Chaotic alignment.'],
    ['Potion Help v2 (Orderly)',          'Quest', "The NPC named Trian, who is located in the house at the entrance of Westwood's third platform, asks you to bring him 3 Carnastools. Upon completion, he will reward you with 20g and ? amount of Orderly alignment."],
    ['Crylight Quest (Chaotic)',          'Quest', "The NPC named Diiz, who is located on the balcony of Westwood's first platform, asks if you can obtain a Crylight to help him. Upon completion, he will reward you with 2000g, 1 Invisibility Potion, and ? amount of Chaotic alignment."],
    ['Crylight Quest (Orderly)',          'Quest', 'The NPC named Pheend, who is located inside the Way of Life building on Westwood\'s third platform, asks if you can obtain a Crylight to help him. Upon completion, he will reward you with 2000g, 1 Invisibility Potion, and ? amount of Orderly alignment.'],
    ['Cursed Corpse Cleansing',           'Quest', 'NOTE: This quest is not required for Petent.\n\nYou interact with a cursed corpse named Jyphar, who tasks you with a multi-step process to obtain an enchantment.\n\nStep 1: Kill 10 cursed corpses. Only your kills count — kills by party members do not.\n\nStep 2: Start and finish a fight while having the Cursed status effect active. The fight must end by killing the enemies; PvP does not count.\n\nStep 3: Run into a Cess Anomaly in Cessgrounds and "die" to it.\n\nTip: The easiest way to become Cursed is to get hit by a Venom Shroom using Toxic Burst while having at least 1 Poison stack, which applies 2 stacks of Cursed.'],
    ['Lifesong Quest',                    'Quest', 'NOTE: This quest is not required for Petent.\n\nThe NPC named Narthana, who manifests as a large tree in the Deeproot Depths, asks if you are interested in a piece of her power. The goal is to heal other players for a total of 5000 HP.\n\nHealing yourself or healing outside of combat does not count. Overhealing and healing summons do count.'],
    ["Tor'run's final request",           'Quest', "The NPC named Tor'run tasks you with taking a flower from Cessgrounds to a graveyard near the right of the entrance to the Volcano — the grave of their close friend. Returning to Tor'run afterward rewards you with the Vastic Glaive."],
    ['The Old Blade (Warrior)', 'Quest', 'NOTE: only for <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancers</button>. Level 20.\n\nTeaches Call Skeleton to raise the Skeletal Warrior.\n\nLet your skeletons land the killing blow on 6 Night Raiders, which only come out at night. Against the sixth your own attacks do nothing, though healing and support still work: your skeletons have to win it.'],
    ['The Last Watch (Knight)', 'Quest', 'NOTE: only for <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancers</button>. Level 25.\n\nTeaches Call Skeleton to raise the Skeletal Knight.\n\n1. Ask Dernon for advice on protecting people.\n2. Beat 4 Duneguards, which only come out at night. The guard\'s soul speaks after the last one.\n3. Let your skeletons take 400 damage in Waving Sands, added up over as many fights as needed.'],
    ['The Way Out (Archer)', 'Quest', 'NOTE: only for <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancers</button>. Level 30.\n\nTeaches Call Skeleton to raise the Skeletal Archer.\n\n1. Ask Orkin about arrows.\n2. Collect the 5 arrows Orkin shot around Westwood, then go back to Orkin.\n3. Beat the Cursed Corpse in Deeproot with a bow on its back.'],
    ['The Unfinished Spell (Mage)', 'Quest', 'NOTE: only for <button class="enc-desc-link" data-enc-nav="Necromancer (Ch)">Necromancers</button>. Level 35.\n\nTeaches Call Skeleton to raise the Skeletal Mage.\n\nWin fights on Mount Thul while holding Umbral Spheres. The whole Spheres you have left go into the magic circle, which needs 15; every 5 lights another ring. At 15 you see a soul, speak to it and harness its power.'],

    ['Mysterious Merchant', 'Event', 'Sells a variety of items. Spawns every in-game hour at xx:00 and stays for 10 minutes. Has 3 possible spawn locations in Caldera.'],
    ['Corrupted Skies',     'Event', '"The sky is clouded with dark energies..." Occurs at a chance when the server changes to day or when Skyward Totem is used. All non-Forest mobs gain 50% more HP and a 20% Damage Buff.'],
    ['Astral Night',        'Event', 'Triggers at a chance when the server turns to night. Spawns a meteorite and allows for encounters with Star Slime.'],
    ['Winter Solstice',     'Event', 'Limited event that occurred during Winter 2024/2025. Slimes were replaced with winter variants. Players earned Crystallized Joy exchangeable for Icerind Weapons, Frosted, and more.'],
    ['Winter Solstice 2026', 'Event', 'The Winter Solstice of the Winter update. Gather Crystallised Joy, play the minigames, find Snowman Heads and work towards a server-wide goal.'],
    ['Primus', 'Event', '"The sky turns to bronze, and the world begins to come apart..." The hardest difficulty layer in the game, above both Shadow and Corrupt. Started with a World Tear.'],
    ['Easter',              'Event', 'Limited event that occurred during 2026. Introduced five new Bunny enemies that dropped Easter Eggs, exchangeable for the Ivory enchantment or Egg Basket.'],

    ['Soul Tree',                       'Mechanic', 'The Soul Tree is a persistent upgrade tree purchased with Soul Points. Nodes can be purchased in any order.\n\nPATH OF DESTRUCTION (Leftmost Branch)\n\nDenature: DoT Damage +2% per rank\nCosts: I:25  II:50  III:75  IV:100  V:125\n\nCritical Point: Base crit damage +2% per rank\nCosts: I:50  II:100  III:150  IV:200  V:250\n\nStrike First, No Mercy: First attack +5% damage per rank, expires after 2 turns\nCosts: I:100  II:200  III:300  IV:400  V:500\n\nComeback: Gain +1 energy per turn when at or below 25% HP\nCost: I:1000\n\nEnergy-Back Guarantee: Killing an enemy grants 1 energy\nCost: I:750\n\nLil Bit of Crit: Base crit chance +1% per rank\nCosts: I:50  II:100  III:150  IV:200  V:250\n\nCombat Focus: After meditating, damage +2% per rank for 2 turns (one turn effectively)\nCosts: I:50  II:100  III:150  IV:200  V:250\n\nRun That Back: Failing a minigame or having your attack dodged reduces the skill\'s cooldown by 1 turn\nCost: I:500\n\nPATH OF EMPOWERMENT (Middle Branch)\n\nEnduring Vessel: Base HP +2 per rank\nCosts: I:20  II:40  III:60  IV:80  V:100\n\nCalm Mind: Meditate damage vulnerability -5% per rank\nCosts: I:50  II:100  III:150\n\nBattle Renewal: Post-combat healing +2.5% per rank\nCosts: I:20  II:40  III:60  IV:80\n\nMending: Heal +0.5 HP at start of turn per rank (does not scale with outgoing healing)\nCosts: I:20  II:40  III:60  IV:80  V:100\n\nSwiftfoot: Allows dodging while guarding (if dodgeable)\nCost: I:1000\n\nImpervious: Start the fight with 1 Resist\nCost: I:750\n\nChug Chug Chug: Grants an additional potion slot per category per rank\nCosts: I:100  II:200  III:300\n\nLight Work, No Reaction: Minigame easier by 0.05 per rank\nCosts: I:50  II:100  III:150  IV:200  V:250\n\nPATH OF SUNDRY (Rightmost Branch)\n\nEssence Eater: Essence gain +10% per rank\nCosts: I:25  II:50  III:75  IV:100  V:125\n\nEven Further Beyond: Essence cap +1 per rank\nCosts: I:25  II:50  III:75  IV:100  V:125\n\nOverprepared Adventurer: Grants starting gear per rank\nI:25 + Small Healing Potion ×3, Matorr\'s Encyclopedia  |  II:100 + Pickaxe  |  III:200 + Minor Energy Elixir ×5  |  IV:300 + Explorer Blueprint  |  V:400 + Daze, Self Cure\n\nFriends in High Places: Illustris portal starts open (portal to Church of Raphion)\nCost: I:100\n\nShifting Origins: Choose respawn location from attuned spots\nCost: I:100\n\nPath Maker: Fast Travel spots carry over on death\nCost: I:250\n\nUninteresting Loan: Starting Gold +200 per rank\nCosts: I:25  II:50  III:75  IV:100  V:125\n\nEscape Artist: Escape chance +2% per rank (base is 20% without speed)\nCosts: I:25  II:50  III:75  IV:100  V:125\n\nExpert Harvester: 25% chance for double harvest (stacks with Way of Life\'s Gatherer)\nCost: I:500\n\nRaphion\'s Resume: Covenant/Class level requirement -1 per rank (applies to Super, Base, and Sub classes)\nCosts: I:50  II:100  III:150  IV:200  V:250\n\nSoul Vault: Unlocks the Soul Vault at the bank, carry 1 item through a wipe\nCost: I:500'],
    ['Triumphs \u2191',                  'Mechanic', 'Triumphs are objectives completed to earn Soul Points. Enabling Trials multiplies the Soul Points received.\n\nNote: Soul Points are only awarded after wiping and respawning as a new character. Wiping via Lineage Shard does not grant Soul Points.\n\nREPEATABLE TRIUMPHS\nBase Class — 15 Soul Points\nObtained a unique enchant — 30 Soul Points\n? (unknown)\n\nFIRST-TIME TRIUMPHS\nFirst Base Class — 20 Soul Points\nFirst Super Class — 50 Soul Points\nFirst Mid Rank Covenant — 50 Soul Points\nFirst Boss Completed — 50 Soul Points\nFirst Artifact Equipped — 75 Soul Points\nFirst Max Rank Covenant — 75 Soul Points'],
    ['Move Scaling',                    'Mechanic', 'Nearly every damage-dealing active in Arcane Lineage scales off stats. The formula is:\n\nBaseDMG × (1 + (stat / scaling))\n\nBaseDMG = base damage of the attack\nStat = the caster\'s relevant stat value\nScaling = a per-move number that controls stat influence\n\nExample: 200 STR, using Strike (BaseDMG: 5, scaling: STR/75)\n5 × (1 + (200/75)) ≈ 18.33 damage\n\nIf you have DMG multipliers, apply them at the end.\n\nDUAL/MULTI SCALING\nBaseDMG × (1 + (stat1/scaling1 + stat2/scaling2))\n\nExample: 100 STR and 100 ARC, using Lifeless Skull (BaseDMG: 13, both /80)\n13 × (1 + (100/80 + 100/80)) = 13 × (1 + 2.5) = 45.5 damage\n\nThis pattern continues for moves that scale with more than 2 stats.'],
    ['Alignment',                       'Mechanic', 'Alignment (also known as Reputation) is required to obtain Super Classes.\n\nOrderly Classes require Orderly alignment\nNeutral Classes require Any alignment\nChaotic Classes require Chaotic alignment\n\nAlignment can be obtained from Alignment Potions and Alignment Quests.\n\nAlignment Potions:\nHeartsoothing Remedy — Orderly Alignment\nHeartbreaking Elixir — Chaotic Alignment\n\nTip: Drink 8–9 potions BEFORE doing 2 quests for maximum efficiency when obtaining your class.'],
    ['Status Effects',                  'Mechanic', 'Poison: Takes damage equal to stacks at start of turn, then 20% of the stacks are removed. Lethal.\n\nBleed: Takes 3% max HP as DoT when acting or blocking a hit.\n\nBurn: Takes 0.7% max HP DoT per stack at turn start, increasing with stacks. Capped at 20 stacks.\n\nGhostflame: Takes 3.85% max HP as DoT at turn start.\n\nVulnerable: Intakes 20% more damage.\n\nHexed: Incoming attacks deal double damage, removing one stack per hit.\n\nBlinded: Increased QTE difficulty for dodging and class minigames.\n\nWeakened: Deals 20% less damage.\n\nCursed: Halves incoming and outgoing healing.\n\nStun: Unable to dodge or block; next turn skipped. Taking hits removes ONE stack.\n\nHeavy Stun: Unable to dodge or block; next turn skipped.\n\nCrippled: Unable to block or dodge; disables Guarding/Escape for players.\n\nCold: Using a skill makes its cooldown 50% longer.\n\nSundered: Incoming attacks ignore resistances.\n\nFractured: Intakes 35%+ Physical/Magic damage.\n\nTaunted: Will attack the player who applied it.\n\nResist: Immune to any status effect until one is received. Cannot resist Heavy Stun or Inferno.\n\nInvisibility: Immune to damage and targeting; increases escape chance. Status effects still deal damage. Enemies skip their turn if the whole party is invisible. Next attack deals 20% more damage.\n\nOverheat: +8% damage and +7.5% speed per stack. Capped at 10 stacks.\n\nBloodlust: From the Berserker passive of the same name. +5% damage per stack, or +10% per stack while in Rage (toggled with Rage Empower). Heals you while below half health. Gained by attacking or being attacked; lost every turn unless you are in Rage.\n\nEnergized: 10X% chance to gain additional Energy (X = stacks).\n\nThorns: Reflects damage (needs testing).\n\nInferno: Lose HP per turn based on stacks; decreases outgoing and incoming healing per stack. Consumed by Blaze Core, Magma Beam, and Armageddon. Bypasses Resist.\n\nPlague: Each stack decreases damage and defense by an increasing amount per stack.\n\nPurified: Any healing is redirected to Seraphon. Lifesteal (excluding Parasitic Leech) and passive regen are unaffected.\n\nSee DoT Info for detailed damage breakdowns.\n\nFreezing: Each stack makes the target\'s move cooldowns 5% longer, up to 12 stacks. All stacks go if none is applied for a turn.\n\nCinderflame: Takes 1.74% max HP as DoT at turn start. Each hit on the target has a 10% chance to apply 7 Burn, affected by proc coefficient.\n\nLesser Kindling: At 100 stacks they are all removed, deal 20% max HP as DoT (2% on bosses) and apply 7 Cinderflame.\n\nFated: Each turn, a chance to roll a die that grows with the stacks: a boss\'s chance equals its stacks, a player\'s is a tenth of them. Over 100 stacks can roll twice; the cap is 250.\n1 (6 in 24): 50 true damage.\n2 (5 in 24): lose 1 energy, 10% less damage for 2 turns.\n3 (4 in 24): 5 stacks of 4 random statuses.\n4 (3 in 24): 15 Poison and 3 Sundered.\n5 (2 in 24): % true damage (amount not published yet).\n6 (1 in 24): % true damage (amount not published yet) and 3 Hexed.\nPlayers take a tenth of the flat true damage and ten times the % true damage.\n\nGlassfrost: Each stack stores the damage of the hit that applied it. At 6 stacks it shatters for 50% of that. On a boss, the shatter cannot take more than 10% of its current HP.\n\nMooncharm: Cresdan only. Each one you hold gives +2% proc coefficient, and +2% to the Bleed and Poison stacks you apply. Up to 15.\n\nMoonscar: Applied by a Cresdan, up to 5. Each one makes Bleed deal 10% more to that enemy, no matter who applied the Bleed.\n\nTremble: Applied by a Thaumaturge. An attack whose first hit has 10 or more base damage uses 1 stack and gives the attacker +20% crit chance and +10% damage for 3 turns. A smaller first hit makes an arrow of light strike the target (5 base damage, ARC/75, 0.75 proc coefficient), applying 3 Weakened and 15% Defense Down. One stack per player per turn.\n\nWorship: Held by a Thaumaturge. Takes 0.35% more damage per stack.\n\nBelief: Held by a Thaumaturge. 15% damage reduction, and strengthens its skills.'],
    ['Mastery',                         'Mechanic', 'Mastery is the upgrade tree for your Super Class. Access via "I\'d like to learn more about myself." in Trainer dialogue.\n\nMastery Points: Earned by killing Bosses and Mobs (Bosses give more). Max 35 Mastery Points. Get progressively harder to earn the more you have.\n\nBreakthrough Points: Earned by consuming an Echo Shard. Maximum advisable: 3–4 breakthroughs.\n\nOn wipe: Last mastery point count is saved, along with 3 original breakthroughs.\n\nTree Structure (Left / Middle / Right):\n0-0-0 = Start (no Breakthrough points)\n1-1-1 = Passives (first Breakthrough per path)\n2-2-2 = Proficiencies (second Breakthrough per path)\n\nNote: Paths 2-2-0 and 0-2-2 are exceptions — the 1-0-0 and 0-0-1 nodes are skipped respectively to have enough mastery points for the rest.'],
    ['Class Evolutions', 'Mechanic', 'A second set of upgrades for every super class, added in the Winter update: three evolutions and a final one.'],
    ['Corrupt Cards', 'Mechanic', 'Cards dropped by Primus bosses: Farsight, Truesight, DarkFlare, Wellspring and Souldrive.'],
    ['Books of Command', 'Mechanic', 'Books for Necromancers that give commands for their summons: Enlightenment, Captaineer, Weaponry, Flamas, Imprecaccion, Gelidition and Sonneteer.'],
    ['Day/Night Cycle',                 'Mechanic', 'The game swaps between day and night every 13 minutes. All servers share the same cycle unless broken by a Totem.\n\nPlayers receive early alerts before transitions.\n\nNight: Spawns special enemies; chance to trigger Astral Night.\nDay: Chance to trigger Corrupted Skies.\n\nIf a Totem is used during Night (no active Astral Night), it forces Day and triggers Corrupted Skies. If Astral Night is active, the Totem has no effect.'],
    ['Untradable Items',                'Mechanic', 'Untradable items cannot be traded in any way.\n\nList of Untradable Items:\nUnopened Present\nRadiance Elixir\nCelestial Emblem\nAstral Shards\nMossy Rune'],
    ['DoT Info',                        'Mechanic', 'BLEED\nDeals flat 3% of Max HP when the afflicted unit: uses a move, Guards, Meditates, or Escapes. Also triggers on blocking a hit. Not affected by modifiers.\n\nPOISON\nDeals damage equal to total stacks before turn start, then removes 20% of the stacks. Does not scale with DoT modifiers. Lethal.\n\nBURN\nDeals 0.7% Max HP on turn start, increasing by 0.2% per stack. Caps at 20 stacks. Based on stacks before the turn begins.\n\nGHOSTFLAME\nDeals 3.85% Max HP at base each turn. +0.35% per unique status on the target. Calculated before statuses decay.\n\nEXTRA INFO\nSummons do not inherit your DoT modifiers.\n\nIf multiple entities apply the same effect with different DoT modifiers, the value is set by the first source and stays until the effect is removed.\n\nGhostflame damage increases from new statuses (e.g. Blinded) scale with the modifier of whoever applies those statuses, regardless of who originally applied Ghostflame.\n\nDark Sigil and Spore Root have a NULL DoT value — their Weaken/Vulnerable/Poison will not increase Ghostflame damage. Chaos Orb and Enchants share your DoT value.\n\nMetrom\'s Vessel shares the same DoT resist as other bosses; wings do not change this.\n\nPoison resistance and fire resistance do not affect Burn/Poison damage respectively.'],
    ['Outgoing and Incoming Healing',   'Mechanic', 'Every player starts with 100% outgoing and 100% incoming healing. All in-combat healing buffs are ADDITIVE and affect both.\n\nExample: 150% outgoing + a 50% buff = 200% (not 225%).\n\nPassive regeneration scales with outgoing healing. Way of Life simply doubles the final regen result. A buff that heals over multiple turns does NOT scale with outgoing or incoming healing — it is a flat amount.\n\nLifesteal is not affected by outgoing or incoming healing, except for Parasitic Leech (considered a heal).\n\nWhen using a healing move on another player: caster\'s outgoing healing × receiver\'s incoming healing, plus any additional stat scaling (e.g. Arcane/Strength for Saint moves).'],
    ['Damage Reduction',                'Mechanic', 'Damage reduction (DR) from every source adds up as points, and the total decides how much damage you take.\n\nPositive DR: damage taken is multiplied by 100 / (100 + DR), so it never reaches zero. Damage reduced = DR / (100 + DR). 50 DR takes 67% damage, 100 DR takes half, 300 DR takes a quarter.\n\nNegative DR: damage taken is multiplied by 2 − 100 / (100 − DR), between 1× and 2×. Damage increased = 1 − 100 / (100 − DR). −50 DR takes 1.33× damage, −100 DR takes 1.5×.\n\nBlocking adds an extra 10% of your Strength as DR.'],
    ['Diminishing Returns/Fatigues',    'Mechanic', 'Diminishing Returns (Weapon Shards): The same shard type becomes less effective after the first 2.\nEffectiveness order: 100% → 100% → 25% → 25% → 25% → 25% → 25%\n\nBlock/Dodge Fatigue: Each successful dodge or block reduces the QTE bar size by 10%. Minimum size: 40% of original.\n\nCrit Fatigue: Removed from the game. It used to lower your crit chance after each successful crit until a crit failed.'],
    ['Titles',                          'Mechanic', 'Titles are permanent text displayed next to your in-game name. Obtained by winning events or being the first to achieve something.\n\nFool — First to wipe 100 times\nSoul Wanderer — First to reroll race 50 times\nProdigy — First Super Class\nHero — First enchant\nLoyal — First max guilds\nHands of Midas — First 100k from selling items\nArchmage — First Lost Scroll\nRiftwalker — First Petent\nVenian Prince — First Venia\nAccursed One — First Amorus\nSlime Prince — First Lentum\nSlayer of Beasts — First Boss (not Slime King)\nTinkerer — First to wear full B2 (no longer exists)\nStarborn — First Astra'],

    /* ── WEAPON SHARDS ───────────────────────────────────────────────────── */
    ['Striking Shard',     'Weapon Shard', 'Hitting an enemy above 80% of their max HP will increase the damage of your hit.\n\nRadiant (R): ~8.2%\nPure (P): ~7.5%\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Shattering Shard',   'Weapon Shard', 'Increases your damage for every negative status effect currently applied to your target.\n\nRadiant (R): ~3% per debuff\nPure (P): ~2.5% per debuff\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Regenerative Shard', 'Weapon Shard', 'Grants lifesteal to all your attacks.\n\nRadiant (R): 0.75%\nPure (P): 0.7%\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Voltaic Shard',      'Weapon Shard', 'Hitting an enemy has a small chance of granting you one energy.\n\nRadiant (R): Unknown chance\nPure (P): ~10% chance\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Executing Shard',    'Weapon Shard', 'Hitting an enemy below ~25% of their max HP increases the damage of your hit.\n\nRadiant (R): ~10%\nPure (P): Unknown\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Reversing Shard',    'Weapon Shard', 'Increases your damage for each negative status effect currently applied to you.\n\nRadiant (R): ~5.12% per debuff\nPure (P): ~4.5% per debuff\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],
    ['Empowering Shard',   'Weapon Shard', 'Passively increases the damage of your attacks.\n\nRadiant (R): ~4.1%\nPure (P): ~3.5%\n\nNote: Diminishing returns apply when more than 2 of the same shard base type are equipped (reduced to 25% effectiveness).'],

    /* ── SIGNIFICANT NPCS ────────────────────────────────────────────────── */
    ['Hythera, Goddess of Fire',  'Significant NPC', ''],
    ['Narthana, Goddess of Life', 'Significant NPC', ''],
    ['Lodyssa, God of Wealth',    'Significant NPC', ''],
    ['Sierrka, God of Festivities', 'Significant NPC', ''],
    ['Dead King',                 'Significant NPC', ''],
    ['Jyphar',                    'Significant NPC', ''],
    ["El'heith",                  'Significant NPC', ''],
    ['The Dealer',                'Significant NPC', ''],
  ];

  /* ── Config ─────────────────────────────────────────────────────────────── */
  const TYPE_ORDER = [
    'Base Class', 'Super Class', 'Sub Class',
    'Race',
    'Enchant',
    'Ore', 'Ingredient', 'Potion', 'Weapon', 'Gear', 'Misc',
    'Artifact', 'Lesser Artifact', 'Weapon Modifier', 'Weapon Shard',
    'Armour',
    'Locations',
    'Scroll', 'Lost Scroll',
    'Trainer',
    'Boss', 'Mini Boss', 'Mob', 'Covenant', 'Mark',
    'Quest',
    'Event',
    'Mechanic',
    'Trial',
    'Significant NPC',
  ];

  const TYPE_ICONS = {
    'Base Class':      '⚔',
    'Super Class':     '✦',
    'Sub Class':       '◈',
    'Race':            '◎',
    'Enchant':         '✧',
    'Ore':             '⛏',
    'Ingredient':      '🌿',
    'Potion':          '🧪',
    'Weapon':          '🗡',
    'Gear':            '🛡',
    'Artifact':        '◆',
    'Lesser Artifact': '◇',
    'Weapon Modifier': '💎',
    'Armour':          '🛡',
    'Misc':            '📦',
    'Boss':            '☠',
    'Mini Boss':       '💀',
    'Mob':             '👾',
    'Trainer':         '🎓',
    'Locations':        '🗺',
    'Scroll':          '📜',
    'Lost Scroll':     '📜',
    'Covenant':        '⚑',
    'Mark':            '◉',
    'Quest':           '📋',
    'Event':           '🎉',
    'Mechanic':        '⚙',
    'Trial':           '⚐',
    'Significant NPC': '👤',
    'Weapon Shard':    '💠',
  };

  const CLASS_TYPES   = new Set(['Base Class', 'Super Class', 'Sub Class', 'Race', 'Weapon', 'Gear', 'Covenant', 'Mark']);
  const NO_SORT_TYPES = new Set(['Boss', 'Mini Boss', 'Mob', 'Trainer']);

  /* Weapon families — order defines display order, prefix used for matching */
  const WEAPON_GROUPS = [
    { label: 'Ferrus',      prefix: 'Ferrus ',        desc: 'Obtained from: Caldera Weapon Shop.\n\nStarts with 6 empty Shard Slots.\n\nAllows the use of weapon-locked skills in respect to their weapon type. Has no damage buff.' },
    { label: 'Blacksteel',  prefix: 'Blacksteel ',    desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Westwood Heart">Westwood</button> Weapon Shop.\n\nStarts with 4 empty Shard Slots.' },
    { label: 'Dragon Bone', prefix: 'Dragon Bone ',   desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Yar\'Thul">Yar\'Thul, The Blazing Dragon</button>.\n\nStarts with 3 empty Shard Slots.' },
    { label: 'Corealloy',   prefix: 'Corealloy ',     desc: 'Obtained from: Mysterious Merchant (Event).\n\nStarts with 5 empty Shard Slots.' },
    { label: 'Sun',         prefix: 'Sun ',           desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Seraphon">Seraphon</button>, <button class="enc-desc-link" data-enc-nav="Arkhaia">Arkhaia</button>.\n\nStarts with 3 empty Shard Slots.' },
    { label: 'Ivory',       prefix: 'Ivory ',         desc: 'Obtained from: Egg Basket.\n\nStarts with 4 empty Shard Slots.' },
    { label: 'Jade',        prefix: 'Jade ',          desc: 'Obtained from: Mysterious Merchant (Event).\n\nStarts with 5 empty Shard Slots.' },
    { label: 'Blightrock',  prefix: 'Blightrock/wood ', desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Thorian">Thorian, The Rotten</button>.\n\nStarts with 3 empty Shard Slots.' },
    { label: 'Icerind',     prefix: 'Icerind ',       desc: 'Obtained from: Unopened Present.\n\nStarts with 3 empty Shard Slots.' },
    { label: 'Darkblood',   prefix: 'Darkblood ',     desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Metrom\'s Vessel">Metrom\'s Vessel</button>.\n\nStarts with 2 empty Shard Slots.' },
    { label: 'Sandstone',   prefix: 'Sandstone ',     desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.\n\nStarts with 3 empty Shard Slots.' },
    { label: 'Primordial',  prefix: 'Primordial ',    desc: 'Obtained from: <button class="enc-desc-link" data-enc-nav="Handaconda">Handaconda</button>.\n\nStarts with 4 empty Shard Slots.' },
    { label: 'Candy',       names: new Set(['Candy Corn Sword', 'Pop Greatsword', 'Smarties Spear', 'Lollistaff', 'Jolly Dagger', 'Choco Axe', 'Rock Candy Hammer', 'Caramel Fists', 'Thoreo']) },
    { label: 'Ghostgrave',  prefix: 'Ghostgrave ' },
    { label: 'Timelocked',  prefix: 'Timelocked ',    desc: 'Obtained from: the <button class="enc-desc-link" data-enc-nav="Shade of Rex">Shade Bosses</button>.\n\nStarts with 5 empty Shard Slots. No innate stat increase; unrollable. The glow follows your Soul Color, and the weapon looks more elaborate at each Unique Tier.\n\nUnique Tiers unlock the effects by completing challenges:\nU0: Kill 50 enemies.\nU1: Kill 3 Bosses.\nU2: Kill 1 Shade Boss while <button class="enc-desc-link" data-enc-nav="Corrupted Skies">Corrupted Skies</button> is active.\nU3: Max tier, no challenge.' },
    { label: 'Winter Update Sets', names: new Set(['Snowchime Weapon', 'Emberwrought Weapon', 'Ashreaped Weapon', 'Cinderscorn Weapon', 'Wildcard Weapon', 'Deathbloom Weapon', 'Shadow Deathbloom Weapon']), desc: 'Seven sets added in the Winter update. Each covers any weapon type.' },
    { label: 'Unique',      names: new Set(['Vastic Glaive', 'Star-Seeing Hammer']) },
    { label: 'Shields',     names: new Set(['Ferrus Towershield', 'Ivory Shield', 'Icerind Shield', 'Sandstone Shield', 'Primordial Shield', 'Dragonflame Shield', 'Slimy Buckler', 'Targe', 'Thoreo', 'Ghostgrave Shield']) },
    { label: 'Bows', names: new Set(['Ferrus Bow', 'Blacksteel Bow', 'Corealloy Bow', 'Dragonbone Bow', 'Blightwood Bow', 'Sun Bow', 'Darkblood Bow', 'Sandstone Bow', 'Primordial Bow', 'Icerind Bow', 'Ivory Bow', 'Candykiller Bow', 'Ghostgrave Bow', 'Timelocked Bow', 'Wildcard Bow', 'Deathbloom Bow', 'Snowchime Bow', 'Ashreaped Bow', 'Cinderscorn Bow', 'Emberwrought Bow', 'Shadow Deathbloom Bow']), desc: 'Has the passive of its weapon set.' },
    { label: 'Arrows', names: new Set(['Ferrus Arrow', 'Blacksteel Arrow', 'Corealloy Arrow', 'Dragonbone Arrow', 'Blightwood Arrow', 'Sun Arrow', 'Darkblood Arrow', 'Sandstone Arrow', 'Primordial Arrow', 'Icerind Arrow', 'Ivory Arrow', 'Candykiller Arrow', 'Ghostgrave Arrow', 'Timelocked Arrow', 'Wildcard Arrow', 'Deathbloom Arrow', 'Snowchime Arrow', 'Ashreaped Arrow', 'Cinderscorn Arrow', 'Emberwrought Arrow', 'Shadow Deathbloom Arrow']) },
  ];

  /* Trainer categories — order defines display order */
  const MOB_GROUPS = [
    { label: 'Day',                    names: new Set(['Thief', 'Slime', 'Grass Spirit', 'Zombie Mushroom', 'Sand Elemental', 'Desert Bandit', 'Stray Sandstorm', 'Sand Golem', 'Fog Spirit', 'Venom Shroom', 'Cursed Corpse', 'Cess Horror', 'Lava Crab', 'Magma Golem']) },
    { label: 'Night',                  names: new Set(['Goblin', 'Star Slime', 'Gon', 'Thanasludd', 'Night Raider', 'Duneguard', 'Sentient Darkness', 'Ptoruco']) },
    { label: 'Easter Enemies',         names: new Set(['White Bunny', 'Sand Bunny', 'Magmatic Bunny', 'Malevolent Bunny', 'Gigapascha']) },
    { label: 'Winter Solstice Enemies', names: new Set(['Frosted Slime', 'Joyous Spirit']) },
    { label: 'Withered Grove', desc: 'Withered Grove enemies, level 35-50 band.', names: new Set(['Reanimant', 'Infused Mushroom', 'Tunechudd', 'Zealot', 'Magical Zealot', 'Arboreal Animant']) },
  ];

  const TRAINER_GROUPS = [
    { label: 'Sub Class Trainers', names: new Set(['Cantia, The Bard', 'Thorin, The Beastmaster', 'Selia, The Alchemist', 'Adelma, the Blacksmith', 'Vanio, the Miner']) },
    { label: 'Base Class Trainers', names: new Set(['Ysa, The Warrior', 'Arandor, The Wizard', 'Boots, The Thief', 'Doran, The Martial Artist', 'Tivek, The Slayer', 'Geron, the Marauder', 'Lagolt, the Sentry']) },
    { label: 'Super Class Trainers', names: new Set(['Dernon, Paladin Warrior', 'Leoran, Adept Warrior', 'Kayrein, Raging Warrior', 'Landrum, Arcane Trainer', 'Ophelia, Magister Apprentice', 'Ulys, Corrupt Caster', 'Orkin, Lifebound Archer', 'Aberon, Rogue Hunter', 'Inette, Shadow Cloak', 'Luther, Traveling Pasmark', 'Gren, Wandering Practitioner', 'Momma Darkbeast, Mother of Dark', 'Fernain, Pathfinder Martyr', 'Relan, Armored Lancer', 'Orin, Bloody Menace', 'Ardentis, Venerated Legionnaire', 'Nevithas, Fortified Seer', 'Kether, Deathmantle']) },
  ];

  const MISC_GROUPS = [
    { label: 'Event Items', names: new Set(['Unopened Present', 'Egg Basket']) },
  ];

  const POTION_GROUPS = [
    { label: 'Low Tier', names: new Set(['Small Healing Potion', 'Medium Healing Potion']) },
    { label: 'Buff',     names: new Set(['Minor Absorbing Potion', 'Ferrus Skin Potion', 'Minor Empowering Elixir', 'Minor Energy Elixir', 'Average Energy Elixir', 'Stimulating Brew', 'Energetic SoulBrew', 'Invisibility Potion', 'Rejuvenating Elixir', 'Stoneskin Potion', 'Light of Grace']) },
    { label: 'N/A',      names: new Set(['Abhorrent Elixir', 'Alluring Elixir', 'Heartbreaking Elixir', 'Heartsoothing Remedy', 'Radiance Elixir']) },
  ];

  const SCROLL_GROUPS = [
    { label: 'Mastery Scroll', names: new Set(['Battleworn']) },
  ];

  const ARMOUR_GROUPS = [
    { label: 'Super Class Armours', names: new Set(['Paladin Cuirass', 'Adept Warrior', 'Raging Warrior', 'Arcane Robes', 'Magister Apprentice', 'Corrupt Caster', 'Lifebound Archer', 'Rogue Hunter', 'Shadow Cloak', 'Traveling Pasmark', 'Wandering Practitioner', 'Shade Walker', 'Pathfinder Martyr', 'Armored Lancer', 'Bloody Menace', 'Venerated Legionnaire', 'Fortified Seer', 'Deathmantle']) },
    { label: 'Droppable Blueprint', names: new Set(['Budding Mage', 'Chainmail Guard', 'Explorer', 'Nobleman', 'Shadowy Crook', 'Trapper', 'Wandering Scoundrel', 'Wayfarer']) },
  ];

  const GEAR_GROUPS = [
    { label: 'Easter Gears',          desc: 'Can only be obtained during Easter Events.',          names: new Set(['Rabbit Pelt', 'Egg Shelmet', 'Chocolate Egg', 'Party Egg', 'Gleaming Carrot', "Rabbit's Foot"]) },
    { label: 'Winter Solstice Gears', desc: 'Can only be obtained during Winter Solstice Events.', names: new Set(['Snorb', 'Elementary Resonance', 'Frosty Topper', 'Everfrost Horn', "Vela's Scarf", "Rurik's Whistle", 'The Faceless', 'Lost Light', 'Snowspark Scarf', 'Elven Tidings', "Santa's Machinegun", 'Snowflake Charm', 'Gingerbread Talisman', 'Sack of Gifts', 'Woven Mistletoe', 'Icicle Spine', 'Ulfhednar']) },
    { label: 'Forest Gears',          names: new Set(['7 Leafed Everthisel', 'Shattered Clockhand', 'The Biggest Pebble', 'Arbusta Tear', 'Parasitic Leech', 'Spore Root', 'Forest Charm', 'Elemental Infuser', 'Crystalized Star', "Pathfinder's Mark", 'Gilded Pouch']) },
    { label: 'Desert Gears',          names: new Set(['Crystal Sphere', 'Dust Storm', 'Golem Rune Core', 'Spiked Steel Ball', 'Stone Brand', 'Ramizcan Idol', 'Band Of Crushing Force', 'Grain Of Balance', "Madseer's Codex", 'Impure Crown', 'The Last Straw', 'Imbued Chains', 'Delicate Purse', 'Desert Escutcheon']) },
    { label: 'Deeproot Gears',        names: new Set(['Cursed Brand', "Narthana's Leaf", 'Wicked Crown', 'Sanguine Fang', 'Coagulated Finger Nail', 'Shard of Blight', "Traveler's Lamp", 'Expedite Anklet', 'Phantom Ooze']) },
    { label: 'Volcano Gears',         names: new Set(['Imperial Headband', 'Magma Charm', 'Vulcan Knuckle', 'Dragon Memior', 'Blazing Brand', 'Molten Carapace']) },
    { label: 'Bosses/Minibosses Gears', names: new Set(['Gelat Band', 'Tear Blood Crystal', "Ptera's Heart", 'Deathbeak Dagger', 'Blazing Perforator', "Yarthul's Wrath", 'Frostburned Rune', 'Vow of Ruin', 'Frozen Diadem', 'Imbuement Reliquary', 'Divine Promise', 'Focused Mind', 'Aspect of Maladaptation', 'Tainted Quiver', 'Vainglorious Locket', 'The Smallest Boulder', 'Eroded Blade', "Dust Devil's Eye", 'Open Hand']) },
    { label: 'Withered Grove', desc: 'Drops from Withered Grove enemies.', names: new Set(['Ages Pages', 'Blooming Eye', 'Crystalline Spike', 'Dread Fang', 'Empty Blade', 'Faded Heirloom', 'Infected Skin', 'Lucky Horns', 'Ring of Heroism', 'Shadow Gauntlets']) },
    { label: 'Halloween Gears',       desc: 'Can only be obtained during Halloween Events.', names: new Set(['Witch Broom', 'Witch Cap', 'Stained Mask', 'Haunted Cloth', 'Spider Hairclip', 'Pumpkin Guts', 'Ectoplasmic Gel', 'Tooth and Nail', 'Coiled Cobwebs']) },
    { label: 'Shade Gears',           desc: 'Drops from the Shade Bosses. Each gear unlocks its effects by Unique Tier (U0-U2) as you complete its challenges, and looks more elaborate at each tier.', names: new Set(['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector']) },
    { label: 'Tundra Outskirts Gears', desc: 'Drops from the enemies of the Tundra Outskirts.', names: new Set(['Freeze Ring', 'Crystalized Moon', 'Frigid Stave', 'Alpha Claws', 'Mark of the Pack', "Yeti's Paw", 'Static Frost', 'Blizzard in a Bottle', 'Frozen Remains', 'Revenant Glacier', 'Frosted Slush', 'Leaking Core']) },
    { label: 'Judge No.42 Gears',     desc: 'Drops from Judge No.42. Most of them build around Luck and the Fated status.', names: new Set(['Natural 21', 'Poker Face', 'Double or Nothing', 'Snake Eyes', 'Loaded Die', 'Arcane Slots']) },
    { label: 'Phoenix Gears',         desc: 'From the Phoenix, or made at the Scorchforge with an Ember Heart.', names: new Set(['Rekindled Coal', 'Embernest', 'Scorched Wreath', 'Pyre Bellows', 'Cinder Maw', 'Ashen Halo', "Phoenix's Witness", 'Undying Charm', 'Everlasting Flame', 'Blazing Sycophant', "Phoenix's Fury", 'Overscorch Rune']) },
    { label: 'N/A',                   names: new Set(['Everbeating Drum']) },
  ];

  const TRIAL_GROUPS = [
    { label: 'Petent Trials', desc: 'Hold out a Void Key before jumping into a void to enter. Completing each trial unlocks Rima portal destinations.', names: new Set(['Zombie Mushroom Trial', 'Sand Golem Trial', 'Cursed Corpse Trial']) },
    { label: 'Player Creation Trials', sectionHeader: true },
    { label: '(Greater) +15 Soul Point Multiplier & Soul Essence Multiplier', names: new Set(['Iron Lineage', 'Mortal']), alwaysShow: true },
    { label: '(Lesser) +10 Soul Point Multiplier & Soul Essence Multiplier', names: new Set(['I Feel No Pain']), alwaysShow: true },
    { label: '(Lesser) +5 Soul Point Multiplier & Soul Essence Multiplier', names: new Set(['Slow Start', 'No Insurance?', 'Loose Change', 'Dust to Dust', "He Won't Save You"]), alwaysShow: true },
    { label: '(Lesser) +3 Soul Point Multiplier & Soul Essence Multiplier', names: new Set(['Is There No Escape?', 'Potential Man']), alwaysShow: true },
    { label: '(Lesser) +2 Soul Point Multiplier & Soul Essence Multiplier', names: new Set(['Unbridled Horror', 'Quick Thinking', 'Lasting Consequences', 'Vagrant', 'Death Claims You', 'In This Economy?', "My Pants Don't Have Pockets", 'Past Stigma', 'Weak Stomach']), alwaysShow: true },
  ];

  const EVENT_GROUPS = [
    { label: 'Basic Events',   sectionHeader: true, names: new Set(['Mysterious Merchant', 'Corrupted Skies', 'Astral Night', 'Primus']) },
    { label: 'Limited Events', sectionHeader: true, names: new Set(['Winter Solstice', 'Winter Solstice 2026', 'Easter']) },
  ];

  const EVENT_DATA = {
    'Mysterious Merchant': {
      timing: 'Spawns every in-game hour at xx:00, stays for 10 minutes. Has 3 possible spawn locations.',
      locations: [
        'Nearby the hole that leads to the training dummy.',
        'Right next to the build quest board in spawn.',
        'Nearby the Blacksmith in Caldera.',
      ],
      stock: [
        { category: 'Misc',            items: [{ text: 'Random Accessory (cosmetic — does not currently exist)' }] },
        { category: 'Mob Drops',       items: [{ text: 'Slime Chunk', link: true }, { text: 'Mushroom Cap', link: true }, { text: 'Sand Core', link: true }, { text: 'Restless Fragment', link: true }] },
        { category: 'Weapons', items: [
          { text: 'Corealloy Cestus',     link: true }, { text: 'Corealloy Dagger',     link: true }, { text: 'Corealloy Greatsword', link: true },
          { text: 'Jade Staff',           link: true }, { text: 'Jade Sword',           link: true },
        ]},
        { category: 'Scrolls',         items: [{ text: 'All Scrolls (excluding Battleworn Scroll)', encTab: 'Scroll' }] },
        { category: 'Potions',         items: [{ text: 'All Potions', encTab: 'Potion' }] },
        { category: 'Pseudo Artifacts',items: [{ text: 'Resplendent Essence', link: true }, { text: 'Lineage Shard', link: true }, { text: 'Phoenix Tear', link: true }, { text: 'Memory Fragment', link: true }, { text: 'Soul Dust', link: true }] },
      ],
    },
    'Corrupted Skies': {
      trigger: 'Occurs at a chance when the server changes to day, or when Skyward Totem is used.',
      desc: '"The sky is clouded with dark energies..."',
      effects: [
        'All mobs EXCEPT those in the Forest gain 50% more HP.',
        'All affected mobs gain a 20% Damage Buff.',
        "Metrom's Vessel has additional changes during this event.",
      ],
    },
    'Astral Night': {
      trigger: 'Triggers at a chance when the server turns to night.',
      effects: [
        'Spawns a meteorite.',
        'Allows for encounters with Star Slime.',
      ],
      notes: ['Sends "KABOOM" in chat when the event starts and "WOOM..." when it ends.'],
    },
    'Winter Solstice': {
      timing: 'Occurred during Winter 2024/2025.',
      effects: [
        'Slimes were replaced with winter variants that dropped Unopened Presents.',
        'Players earned Crystallized Joy, exchangeable for various items.',
      ],
      stock: [
        { category: 'Crystallized Joy Exchange', items: [
          { text: 'Unopened Present', link: true },
          { text: 'Icerind Cestus',      link: true },
          { text: 'Icerind Dagger',      link: true },
          { text: 'Icerind Greatsword',  link: true },
          { text: 'Icerind Spear',       link: true },
          { text: 'Icerind Staff',       link: true },
          { text: 'Icerind Sword',       link: true },
          { text: 'Icerind Shield',      link: true },
          { text: 'Frosted',             link: true },
          { text: 'Winter Accessories' },
        ]},
      ],
      notes: ['Frosted is obtainable during Winter Solstice 2023(2024) & 2025.'],
    },
    'Winter Solstice 2026': {
      timing: 'Began with the Winter update in December 2026.',
      effects: [
        'Activities: the Snowball Show, Balloon Shooting, Ice Fishing and Winter Racing.',
        'Snowman Heads to collect for rewards, daily tasks and a server-wide goal.',
        'An Event Shop and Event Ranks, paid for with Crystallised Joy.',
        'Unopened Presents and Frostbound Sacks give the event gears, the Jolly enchant and Snowchime weapons.',
        'Ribbons can be used to craft the event gears and Snowchime weapons if the drops never come.',
      ],
    },
    'Primus': {
      trigger: 'Offer one artifact from each of the four pools below to the Paranoxian Fragment, at the end of the Lost Time in Shattered Glass questline. It gives you a World Tear, which starts the event.',
      effects: [
        'Mobs gain 4.5x HP and 1.5x damage.',
        'Players take 25% more true damage from all attacks.',
        'Cursed negates 95% of healing.',
      ],
      stock: [
        { category: 'Pool 1', items: [{ text: 'Shifting Hourglass', link: true }, { text: 'Narthana\'s Sigil', link: true }, { text: 'Reality Watch', link: true }] },
        { category: 'Pool 2', items: [{ text: 'Stellian Core', link: true }, { text: 'Metrom\'s Amulet', link: true }, { text: 'Dark Sigil', link: true }] },
        { category: 'Pool 3', items: [{ text: 'Arkhaia\'s Visage', link: true }, { text: 'Heaven\'s Authority', link: true }] },
        { category: 'Pool 4', items: [{ text: 'Paranoxian Crux', link: true }, { text: 'Chaos Orb', link: true }, { text: 'Ancient Insignia', link: true }] },
      ],
      notes: [
        'Primus bosses drop Corrupt Cards.',
        'Yar\'Thul: starts with 30,000 HP, deals 5% more damage per Inferno stack, and its attacks have more base damage.',
        'Thorian: applies twice the Plague stacks, and 5 stacks kill a player at once. Its QTE is much harder and scales much faster.',
        'Seraphon: Calling Light always summons 2 Sheea Elementalists.',
        'Arkhaia: uses Phlegethon right after every Cocytus, and the other way around.',
        'Handaconda: applies 2 turns of Soulless in paper, 1 turn of Stun in rock or 2 turns of Fractured in scissors, and gains twice the Thousand Screams buffs.',
        'Duraelis: when all of his Hollow Soul Wisps or Soul Weapons are killed, he casts Feigo at once and is then stunned. With enough NRG he casts it again on his next turn. Wisps and Weapons have a 50% chance to apply Soulflame.',
        'Judge No.42: Leikith no longer revives you, and the verdict is always guilty.',
      ],
    },
    'Easter': {
      timing: 'Occurred during 2026.',
      effects: [
        'Introduced five new Bunny enemies.',
        'Enemies dropped Easter Eggs.',
      ],
      stock: [
        { category: 'Easter Egg Exchange', items: [
          { text: 'Ivory',      link: true },
          { text: 'Egg Basket', link: true },
        ]},
        { category: 'Egg Basket Drops', items: [
          { text: 'Ivory Axe',        link: true },
          { text: 'Ivory Cestus',     link: true },
          { text: 'Ivory Dagger',     link: true },
          { text: 'Ivory Greatsword', link: true },
          { text: 'Ivory Hammer',     link: true },
          { text: 'Ivory Spear',      link: true },
          { text: 'Ivory Staff',      link: true },
          { text: 'Ivory Sword',      link: true },
          { text: 'Ivory Shield',     link: true },
          { text: 'Rabbit Pelt',      link: true },
          { text: 'Egg Shelmet',      link: true },
          { text: "Rabbit's Foot",    link: true },
          { text: 'Chocolate Egg',    link: true },
          { text: 'Gleaming Carrot',  link: true },
        ]},
      ],
    },
  };

  const MECHANIC_GROUPS = [
    { label: 'Important',       sectionHeader: true, names: new Set(['Soul Tree', 'Triumphs \u2191', 'Move Scaling', 'Alignment', 'Status Effects', 'Mastery', 'Class Evolutions']) },
    { label: 'Additional Info', sectionHeader: true, names: new Set(['Day/Night Cycle', 'Untradable Items', 'DoT Info', 'Outgoing and Incoming Healing', 'Damage Reduction', 'Diminishing Returns/Fatigues', 'Titles', 'Corrupt Cards', 'Books of Command']) },
  ];

  const MECHANIC_DATA = {
    'Soul Tree': {
      note: 'Nodes can be purchased in any order.',
      branches: [
        { label: 'Path of Destruction', sublabel: 'Leftmost Branch', nodes: [
          { name: 'Denature',               effect: 'DoT Damage increases by 2% per rank.', costs: [25,50,75,100,125] },
          { name: 'Critical Point',         effect: 'Base crit damage +2% per rank (+10% at rank V).', costs: [50,100,150,200,250] },
          { name: 'Strike First, No Mercy', effect: 'First attack +5% damage per rank, expires after 2 turns.', costs: [100,200,300,400,500] },
          { name: 'Comeback',               effect: 'Gain +1 energy per turn when at or below 25% HP.', costs: [1000] },
          { name: 'Energy-Back Guarantee',  effect: 'Killing an enemy grants 1 energy.', costs: [750] },
          { name: 'Lil Bit of Crit',        effect: 'Base crit chance +1% per rank.', costs: [50,100,150,200,250] },
          { name: 'Combat Focus',           effect: 'After meditating, damage +2% per rank for 2 turns (one turn effectively).', costs: [50,100,150,200,250] },
          { name: 'Run That Back',          effect: "Failing a minigame or having your attack dodged reduces the skill's cooldown by 1 turn.", costs: [500] },
        ]},
        { label: 'Path of Empowerment', sublabel: 'Middle Branch', nodes: [
          { name: 'Enduring Vessel',         effect: 'Base HP +2 per rank.', costs: [20,40,60,80,100] },
          { name: 'Calm Mind',               effect: 'Meditate damage vulnerability -5% per rank.', costs: [50,100,150] },
          { name: 'Battle Renewal',          effect: 'Post-combat healing +2.5% per rank.', costs: [20,40,60,80] },
          { name: 'Mending',                 effect: 'Heal +0.5 HP at start of turn per rank. Does not scale with outgoing healing.', costs: [20,40,60,80,100] },
          { name: 'Swiftfoot',               effect: 'Allows dodging while guarding (if dodgeable).', costs: [1000] },
          { name: 'Impervious',              effect: 'Start the fight with 1 Resist.', costs: [750] },
          { name: 'Chug Chug Chug',          effect: 'Grants an additional potion slot per category per rank.', costs: [100,200,300] },
          { name: 'Light Work, No Reaction', effect: 'Minigame easier by 0.05 per rank.', costs: [50,100,150,200,250] },
        ]},
        { label: 'Path of Sundry', sublabel: 'Rightmost Branch', nodes: [
          { name: 'Essence Eater',           effect: 'Essence gain +10% per rank.', costs: [25,50,75,100,125] },
          { name: 'Even Further Beyond',     effect: 'Essence cap +1 per rank.', costs: [25,50,75,100,125] },
          { name: 'Overprepared Adventurer', effect: "Grants starting gear per rank.\nI: Small Healing Potion \xd73, Matorr's Encyclopedia\nII: Pickaxe\nIII: Minor Energy Elixir \xd75\nIV: Explorer Blueprint Unlocked\nV: Daze, Self Cure", costs: [25,100,200,300,400] },
          { name: 'Friends in High Places',  effect: 'Illustris portal starts open (portal to Church of Raphion).', costs: [100] },
          { name: 'Shifting Origins',        effect: 'Choose respawn location from attuned spots.', costs: [100] },
          { name: 'Path Maker',              effect: 'Fast Travel spots carry over on death.', costs: [250] },
          { name: 'Uninteresting Loan',      effect: 'Starting Gold +200 per rank.', costs: [25,50,75,100,125] },
          { name: 'Escape Artist',           effect: 'Escape chance +2% per rank. Base escape chance is 20% without speed.', costs: [25,50,75,100,125] },
          { name: 'Expert Harvester',        effect: "25% chance for double harvest. Stacks with Way of Life's Gatherer.", costs: [500] },
          { name: "Raphion's Resume",        effect: 'Covenant/Class level requirement -1 per rank. Applies to Super, Base, and Sub classes.', costs: [50,100,150,200,250] },
          { name: 'Soul Vault',              effect: 'Unlocks the Soul Vault at the bank. Carry 1 item through a wipe.', costs: [500] },
        ]},
      ],
    },
    'Triumphs \u2191': {
      note: 'Soul Points are only awarded after wiping and respawning as a new character. Wiping via Lineage Shard does not grant Soul Points. Enabling Trials multiplies Soul Points received.',
      categories: [
        { label: 'Repeatable Triumphs', items: [
          { name: 'Obtained a Base Class', reward: '15 SP' },
          { name: 'Obtained a unique enchant', reward: '30 SP' },
          { name: '?', reward: '?' },
        ]},
        { label: 'First-Time Triumphs', items: [
          { name: 'First Base Class',        reward: '20 SP' },
          { name: 'First Super Class',       reward: '50 SP' },
          { name: 'First Mid Rank Covenant', reward: '50 SP' },
          { name: 'First Boss Completed',    reward: '50 SP' },
          { name: 'First Artifact Equipped', reward: '75 SP' },
          { name: 'First Max Rank Covenant', reward: '75 SP' },
        ]},
      ],
    },
    'Move Scaling': {
      formula: 'BaseDMG \u00d7 (1 + (stat / scaling))',
      dualFormula: 'BaseDMG \u00d7 (1 + (stat1/scaling1 + stat2/scaling2))',
      vars: [
        { label: 'BaseDMG',  text: 'The base damage value of the move.' },
        { label: 'Stat',     text: "The caster's relevant stat value (e.g. STR, ARC)." },
        { label: 'Scaling',  text: 'A per-move number that controls how much the stat influences damage.' },
      ],
      examples: [
        { desc: '200 STR using Strike (BaseDMG: 5, scaling: STR/75)', calc: '5 \u00d7 (1 + (200/75)) \u2248 18.33 damage' },
        { desc: '100 STR and 100 ARC using Lifeless Skull (BaseDMG: 13, both /80)', calc: '13 \u00d7 (1 + (100/80 + 100/80)) = 45.5 damage' },
      ],
      note: 'Apply DMG multipliers at the end, after calculating the base formula result.',
    },
    'Alignment': {
      alignments: [
        { type: 'Orderly', desc: 'Required for Orderly Super Classes.', color: '#4488ee' },
        { type: 'Neutral', desc: 'Required for Neutral Super Classes. Any alignment works.', color: '#888' },
        { type: 'Chaotic', desc: 'Required for Chaotic Super Classes.', color: '#ee4444' },
      ],
      potions: [
        { name: 'Heartsoothing Remedy', type: 'Orderly' },
        { name: 'Heartbreaking Elixir', type: 'Chaotic' },
      ],
      tip: 'Drink 8\u20139 potions BEFORE doing 2 quests for maximum efficiency when obtaining your class.',
    },
    'Status Effects': {
      statuses: [
        { name: 'Poison',       desc: 'Takes damage equal to stacks at start of turn, then 20% of the stacks are removed. Lethal.' },
        { name: 'Bleed',        desc: 'Takes 3% max HP as DoT when acting or blocking a hit.' },
        { name: 'Burn',         desc: 'Takes 0.7% max HP DoT per stack at turn start, increasing with stacks. Capped at 20 stacks.' },
        { name: 'Ghostflame',   desc: 'Takes 3.85% max HP as DoT at turn start.' },
        { name: 'Vulnerable',   desc: 'Intakes 20% more damage.' },
        { name: 'Hexed',        desc: 'Incoming attacks deal double damage, removing one stack per hit.' },
        { name: 'Blinded',      desc: 'Increased QTE difficulty for dodging and class minigames.' },
        { name: 'Weakened',     desc: 'Deals 20% less damage.' },
        { name: 'Cursed',       desc: 'Halves incoming and outgoing healing.' },
        { name: 'Stun',         desc: 'Unable to dodge or block; next turn skipped. Taking hits removes ONE stack.' },
        { name: 'Heavy Stun',   desc: 'Unable to dodge or block; next turn skipped.' },
        { name: 'Crippled',     desc: 'Unable to block or dodge; disables Guarding/Escape for players.' },
        { name: 'Cold',         desc: 'Using a skill makes its cooldown 50% longer.' },
        { name: 'Sundered',     desc: 'Incoming attacks ignore resistances.' },
        { name: 'Fractured',    desc: 'Intakes 35%+ Physical/Magic damage.' },
        { name: 'Taunted',      desc: 'Will attack the player who applied it.' },
        { name: 'Resist',       desc: 'Immune to any status effect until one is received. Cannot resist Heavy Stun or Inferno.' },
        { name: 'Invisibility', desc: 'Immune to damage and targeting; increases escape chance. Status effects still deal damage. Enemies skip turn if the whole party is invisible. Next attack deals 20% more damage.' },
        { name: 'Overheat',     desc: '+8% damage and +7.5% speed per stack. Capped at 10 stacks.' },
        { name: 'Bloodlust',    desc: 'From the Berserker passive of the same name. +5% damage per stack, or +10% per stack while in Rage (toggled with Rage Empower). Heals you while below half health. Gained by attacking or being attacked; lost every turn unless you are in Rage.' },
        { name: 'Energized',    desc: '10X% chance to gain additional Energy (X = stacks).' },
        { name: 'Thorns',       desc: 'Reflects damage. (Needs testing.)' },
        { name: 'Inferno',      desc: 'Lose HP per turn based on stacks; decreases outgoing and incoming healing per stack. Consumed by Blaze Core, Magma Beam, and Armageddon. Bypasses Resist.' },
        { name: 'Plague',       desc: 'Each stack decreases damage and defense by an increasing amount per stack.' },
        { name: 'Subspace',     desc: 'Each stack gives the target\'s skills that cost less than 2 energy a 2.5% chance to fail, capped at 15% (7 stacks). Applied by Timelocked weapons.' },
        { name: 'Freezing', desc: 'Each stack makes the target\'s move cooldowns 5% longer, up to 12 stacks. All stacks go if none is applied for a turn.' },
        { name: 'Cinderflame', desc: 'Takes 1.74% max HP as DoT at turn start. Each hit on the target has a 10% chance to apply 7 Burn, affected by proc coefficient.' },
        { name: 'Lesser Kindling', desc: 'At 100 stacks they are all removed, deal 20% max HP as DoT (2% on bosses) and apply 7 Cinderflame.' },
        { name: 'Fated', desc: 'Each turn, a chance to roll a die that grows with the stacks: a boss\'s chance equals its stacks, a player\'s is a tenth of them. Over 100 stacks can roll twice; the cap is 250.\n1 (6 in 24): 50 true damage.\n2 (5 in 24): lose 1 energy, 10% less damage for 2 turns.\n3 (4 in 24): 5 stacks of 4 random statuses.\n4 (3 in 24): 15 Poison and 3 Sundered.\n5 (2 in 24): % true damage (amount not published yet).\n6 (1 in 24): % true damage (amount not published yet) and 3 Hexed.\nPlayers take a tenth of the flat true damage and ten times the % true damage.' },
        { name: 'Glassfrost', desc: 'Each stack stores the damage of the hit that applied it. At 6 stacks it shatters for 50% of that. On a boss, the shatter cannot take more than 10% of its current HP.' },
        { name: 'Mooncharm', desc: 'Cresdan only. Each one you hold gives +2% proc coefficient, and +2% to the Bleed and Poison stacks you apply. Up to 15.' },
        { name: 'Moonscar', desc: 'Applied by a Cresdan, up to 5. Each one makes Bleed deal 10% more to that enemy, no matter who applied the Bleed.' },
        { name: 'Tremble', desc: 'Applied by a Thaumaturge. An attack whose first hit has 10 or more base damage uses 1 stack and gives the attacker +20% crit chance and +10% damage for 3 turns. A smaller first hit makes an arrow of light strike the target (5 base damage, ARC/75, 0.75 proc coefficient), applying 3 Weakened and 15% Defense Down. One stack per player per turn.' },
        { name: 'Worship', desc: 'Held by a Thaumaturge. Takes 0.35% more damage per stack.' },
        { name: 'Belief', desc: 'Held by a Thaumaturge. 15% damage reduction, and strengthens its skills.' },
        { name: 'Purified',     desc:'Any healing is redirected to Seraphon. Lifesteal (excluding Parasitic Leech) and passive regen are unaffected.' },
      ],
    },
    'Mastery': {
      note: "Access via \"I'd like to learn more about myself.\" in Trainer dialogue.",
      sections: [
        { label: 'Mastery Points',      text: 'Earned by killing Bosses and Mobs (Bosses give more progress). Max 35 Mastery Points. Get progressively harder to earn the more you have.' },
        { label: 'Breakthrough Points', text: 'Earned by consuming an Echo Shard. Maximum advisable: 3\u20134 breakthroughs.\nOn wipe: last mastery count is saved along with 3 original breakthroughs.' },
        { label: 'Tree Structure',      text: '0-0-0 = Start (no Breakthrough points)\n1-1-1 = Passives (1st Breakthrough per path)\n2-2-2 = Proficiencies (2nd Breakthrough per path)\n\nPaths 2-2-0 and 0-2-2 are exceptions \u2014 certain nodes are skipped to have enough mastery points for the rest.' },
      ],
    },
    'Class Evolutions': {
      note: 'Every super class has three evolutions tied to a stat or a playstyle, and a final fourth one.',
      sections: [],   // filled below: the tools read this table as plain data
      tip: 'Open a super class in this encyclopedia to read what its evolutions do.',
    },
    'Corrupt Cards': {
      note: 'Dropped by Primus bosses. Talk to Aretim and answer "I\'d like to see my Corrupt Cards" to view yours. The numbers go from tier 1 upwards, and the developers say the balance is not final.',
      sections: [
        { label: 'Farsight', text: 'Quick time events are easier: 20% / 30% / 40%.' },
        { label: 'Truesight', text: 'Chance to ignore Blinded: 10% / 20% / 30%.\nBlinded lasts 25% / 50% / 75% shorter, and hurts your quick time events 15% / 25% / 35% less.' },
        { label: 'DarkFlare', text: 'Fire damage: +10% / +18% / +26% / +34% / +42%.\nYour Burning deals 10% / 20% / 30% / 40% / 50% more.' },
        { label: 'Wellspring', text: 'Healing given and received: +15% / +25% / +35% / +45% / +55%.\nYou lose 10% / 8.5% / 7% / 5.5% / 4% of your max health.' },
        { label: 'Souldrive', text: 'Corrupt Energy each turn: +25% / +35% / +45%.' },
      ],
    },
    'Books of Command': {
      note: 'Equippable books only Necromancers can use. Each gives up to 3 commands that change how your summons work.',
      sections: [
        { label: 'Rules', text: 'Commands are Bonus Actions unless they say otherwise. Calling a skeleton and giving a Command share the one Bonus Action you get each turn. Free actions can be used as often as you can afford.\nSummon rank: most summons are 1, Dark Skeletons are 2, the Guardian is 3.' },
        { label: 'Enlightenment — healing', text: 'Seraphon, 1 in 10.\n• Sacrificial Creation (1 NRG): sacrifice a summon to heal a target for 15 / 25 / 35% of the summon\'s max HP, by its rank.\n• Empower (1 NRG): sacrifice half of a summon\'s max HP to give a target +10 / 17.5 / 25% damage for 3 turns.\n• Transfusion (1 NRG): give some of your HP to heal a summon by 5 / 25 / 40%.' },
        { label: 'Captaineer — turns', text: 'Mob drop.\n• Act (1 NRG): a summon acts again.\n• Bolster (2 NRG): a summon takes 30% of a target\'s damage for 3 turns. Damage the summon takes is raised by 25%, and any overkill goes back to the target.\n• Reprieve (0 NRG): stun up to 4 summons for +1 NRG per 2 (at least 2).' },
        { label: 'Weaponry — proc coefficient', text: 'Mob drop.\n• Enchantment (2 NRG): your summons can apply your enchant for 3 turns.\n• Armament (1 NRG): an ally gets +30% proc coefficient for 3 turns.\n• Endowment (2 or more NRG): an ally applies your enchant on hit for 3 turns, with 0.25 proc coefficient for every 2 NRG.' },
        { label: 'Flamas — burn', text: 'Yar\'Thul, 1 in 10.\n• Soul Burn (1 NRG): your summons inflict Burning equal to their damage / 12.5 for 3 turns.\n• Inflame (2 NRG): a summon burns to death over 3 turns and cannot act. Meanwhile your allies apply Burning on hit at 0.20 proc coefficient. If it burns all the way down, it deals its max HP as Fire damage to all enemies, +2.5% per Burning on them (50% at 20).\n• Extinguish (free action): removes all but 1 stack of one type of burning. Burning and Ghostflame cost 1 NRG, Inferno 2, Soulflame 3.' },
        { label: 'Imprecaccion — curses', text: 'Thorian, 1 in 10.\n• Bonded Life (2 NRG): for 3 turns, 50% of the damage your summon receives also goes to the target, at 200%.\n• Hammer and Nail (3 NRG): detonate a summon onto a target, which gets the summon\'s debuffs and takes its max HP plus its missing HP as damage.\n• Straw Doll (1 NRG, free action): move a target\'s debuffs to a summon.' },
        { label: 'Gelidition — defense', text: 'Chests in the Tundra Outskirts, 1 in 5.\n• Entomb (0 NRG): for 3 turns a summon draws 150% more aggro and takes 20% less damage, but cannot act.\n• Glaciate (0 NRG): sacrifice up to 3 summons to shield your allies for 33% of their combined health.\n• Cryofracture (1 NRG): remove any Cold and 1 Glassfrost from allies. Your summons gain 3 Cold each and inflict 1 Glassfrost on hit for 3 turns.' },
        { label: 'Sonneteer — stories', text: 'A level 50 quest from the Necromancer trainer. Its summons start at 50% health and damage, +25% per rank up to rank 3, and learn their next move with each rank.\n• Creation (0 NRG, free action): bring a summon from the Simulacrum at rank 0, up to 2.\n• Destiny (1 NRG): rank one of them up.\n• Reviviction (3 NRG): bring back one that died this fight, at its rank.' },
      ],
    },
    'Day/Night Cycle': {
      sections: [
        { label: 'Cycle Duration', text: 'Swaps every 13 minutes. All servers share the same cycle unless broken by a Totem. Players receive early alerts before transitions.' },
        { label: 'Night',         text: 'Spawns special enemies. Chance to trigger Astral Night.' },
        { label: 'Day',           text: 'Chance to trigger Corrupted Skies.' },
        { label: 'Totem',         text: 'Using a Totem during Night (without active Astral Night) forces Day and triggers Corrupted Skies. If Astral Night is active, the Totem has no effect.' },
      ],
    },
    'Untradable Items': {
      list: ['Unopened Present', 'Radiance Elixir', 'Celestial Emblem', 'Astral Shards', 'Mossy Rune'],
    },
    'DoT Info': {
      dotTypes: [
        { name: 'Bleed',      desc: 'Deals flat 3% of Max HP when the afflicted unit: uses a move, Guards, Meditates, or Escapes. Also triggers on blocking a hit. Not affected by modifiers.' },
        { name: 'Poison',     desc: 'Deals damage equal to total stacks before turn start, then removes 20% of the stacks. Does not scale with DoT modifiers. Lethal.' },
        { name: 'Burn',       desc: 'Deals 0.7% Max HP on turn start, increasing by 0.2% per stack. Caps at 20 stacks. Based on stacks before the turn begins.' },
        { name: 'Ghostflame', desc: 'Deals 3.85% Max HP at base each turn. +0.35% per unique status on the target. Calculated before statuses decay.' },
      ],
      extraInfo: [
        'Summons do not inherit your DoT modifiers.',
        'If multiple entities apply the same effect with different DoT modifiers, the value is set by the first source and stays until removed.',
        "Ghostflame damage increases from new statuses scale with the modifier of whoever applies those statuses, regardless of who originally applied Ghostflame.",
        "Dark Sigil and Spore Root have a NULL DoT value \u2014 their Weaken/Vulnerable/Poison will not increase Ghostflame damage. Chaos Orb and Enchants share your DoT value.",
        "Metrom's Vessel shares the same DoT resist as other bosses; wings do not change this.",
        "Poison resistance and fire resistance do not affect Burn/Poison damage respectively.",
      ],
    },
    'Outgoing and Incoming Healing': {
      sections: [
        { label: 'Base Values',         text: 'Every player starts with 100% outgoing and 100% incoming healing. All in-combat healing buffs are ADDITIVE and affect both.' },
        { label: 'Additive Example',    text: '150% outgoing + a 50% buff = 200% (not 225%).' },
        { label: 'Passive Regen',       text: "Passive regen scales with outgoing healing. Way of Life doubles the final regen result. A buff that heals over multiple turns does NOT scale \u2014 it is a flat amount." },
        { label: 'Lifesteal',           text: 'Not affected by outgoing or incoming healing, except for Parasitic Leech (which is considered a heal).' },
        { label: 'Healing Moves',       text: "Applies the caster's outgoing healing \u00d7 the receiver's incoming healing, plus any additional stat scaling (e.g. Arcane/Strength for Saint moves)." },
      ],
    },
    'Damage Reduction': {
      sections: [
        { label: 'Adding Up',     text: 'Damage reduction (DR) from every source adds up as points. Blocking adds an extra 10% of your Strength.' },
        { label: 'Positive DR',   text: 'Damage taken × 100 / (100 + DR). It never reaches zero: damage reduced = DR / (100 + DR). 50 DR takes 67% damage, 100 DR takes half, 300 DR takes a quarter.' },
        { label: 'Negative DR',   text: 'Damage taken × (2 − 100 / (100 − DR)), between 1× and 2×: damage increased = 1 − 100 / (100 − DR). −50 DR takes 1.33× damage, −100 DR takes 1.5×.' },
      ],
    },
    'Diminishing Returns/Fatigues': {
      fatigues: [
        { name: 'Diminishing Returns (Weapon Shards)', desc: 'The same shard type becomes less effective after the first 2 shards.', progression: '100% \u2192 100% \u2192 25% \u2192 25% \u2192 25% \u2192 25% \u2192 25%' },
        { name: 'Block/Dodge Fatigue', desc: 'Each successful dodge or block reduces the QTE bar size by 10%. Minimum QTE size: 40% of original.' },
        { name: 'Crit Fatigue',        desc: 'Removed from the game. It used to lower your crit chance after each successful crit until a crit failed.' },
      ],
    },
    'Titles': {
      titles: [
        { title: 'Fool',             achievement: 'First to wipe 100 times' },
        { title: 'Soul Wanderer',    achievement: 'First to reroll race 50 times' },
        { title: 'Prodigy',          achievement: 'First Super Class' },
        { title: 'Hero',             achievement: 'First enchant' },
        { title: 'Loyal',            achievement: 'First max guilds' },
        { title: 'Hands of Midas',   achievement: 'First 100k from selling items' },
        { title: 'Archmage',         achievement: 'First Lost Scroll' },
        { title: 'Riftwalker',       achievement: 'First Petent' },
        { title: 'Venian Prince',    achievement: 'First Venia' },
        { title: 'Accursed One',     achievement: 'First Amorus' },
        { title: 'Slime Prince',     achievement: 'First Lentum' },
        { title: 'Slayer of Beasts', achievement: 'First Boss (not Slime King)' },
        { title: 'Tinkerer',         achievement: 'First to wear full B2 (no longer exists)' },
        { title: 'Starborn',         achievement: 'First Astra' },
      ],
    },
  };

  MECHANIC_DATA['Class Evolutions'].sections = Object.entries(window.CLASS_EVOLUTIONS || {})
    .map(([cls, list]) => ({ label: cls, text: list.map(v => v.name).join(' \u00b7 ') }));

  const QUEST_GROUPS = [
    { label: 'Necromancer Quests', sectionHeader: true, names: new Set(['The Old Blade (Warrior)', 'The Last Watch (Knight)', 'The Way Out (Archer)', 'The Unfinished Spell (Mage)']) },
    { label: 'Caldera Quests',  sectionHeader: true, names: new Set(['Starter Quest (Daze)', 'Potion Help (Orderly/Chaotic)', 'Guild Request Help', 'Delivery Quest (Orderly)', 'Midas Quest']) },
    { label: 'Crossing Quests', sectionHeader: true, names: new Set(['Spare Gold?', 'Sky Man Quest (Church Unlock)']) },
    { label: 'Desert Quests',   sectionHeader: true, names: new Set(['Looking For Help (Orderly/Chaotic)', 'Desert Hunt', 'Bone Man Quest']) },
    { label: 'Deeproot Quests', sectionHeader: true, names: new Set(['Push a guy of a bridge (Chaotic)', 'Leaf Man Quest', 'Potion Help v2 (Chaotic)', 'Potion Help v2 (Orderly)', 'Crylight Quest (Chaotic)', 'Crylight Quest (Orderly)', 'Cursed Corpse Cleansing', 'Lifesong Quest', "Tor'run's final request"]) },
  ];

  const QUEST_DATA = {
    'The Old Blade (Warrior)': {
      npc: 'Ulys', location: 'Waving Sands, at night', petent: false,
      desc: 'Teaches Call Skeleton to raise the Skeletal Warrior.\n\nLet your skeletons land the killing blow on 6 Night Raiders, which only come out at night. Against the sixth your own attacks do nothing, though healing and support still work: your skeletons have to win it.',
      outcomes: [
        { label: 'Complete the Quest', rewards: [{ text: 'Call Skeleton can raise the Skeletal Warrior' }] },
      ],
      notes: ['Only for Necromancers, from level 20. Ulys gives the four quests one after another.'],
    },
    'The Last Watch (Knight)': {
      npc: 'Ulys', location: 'Dernon, then Waving Sands at night', petent: false,
      desc: 'Teaches Call Skeleton to raise the Skeletal Knight.\n\n1. Ask Dernon for advice on protecting people.\n2. Beat 4 Duneguards, which only come out at night. The guard\'s soul speaks after the last one.\n3. Let your skeletons take 400 damage in Waving Sands, added up over as many fights as needed.',
      outcomes: [
        { label: 'Complete the Quest', rewards: [{ text: 'Call Skeleton can raise the Skeletal Knight' }] },
      ],
      notes: ['Only for Necromancers, from level 25. Ulys gives the four quests one after another.'],
    },
    'The Way Out (Archer)': {
      npc: 'Ulys', location: 'Orkin and Westwood, then Deeproot Canopy', petent: false,
      desc: 'Teaches Call Skeleton to raise the Skeletal Archer.\n\n1. Ask Orkin about arrows.\n2. Collect the 5 arrows Orkin shot around Westwood, then go back to Orkin.\n3. Beat the Cursed Corpse in Deeproot with a bow on its back.',
      outcomes: [
        { label: 'Complete the Quest', rewards: [{ text: 'Call Skeleton can raise the Skeletal Archer' }] },
      ],
      notes: ['Only for Necromancers, from level 30. Ulys gives the four quests one after another.'],
    },
    'The Unfinished Spell (Mage)': {
      npc: 'Ulys', location: 'Mount Thul', petent: false,
      desc: 'Teaches Call Skeleton to raise the Skeletal Mage.\n\nWin fights on Mount Thul while holding Umbral Spheres. The whole Spheres you have left go into the magic circle, which needs 15; every 5 lights another ring. At 15 you see a soul, speak to it and harness its power.',
      outcomes: [
        { label: 'Complete the Quest', rewards: [{ text: 'Call Skeleton can raise the Skeletal Mage' }] },
      ],
      notes: ['Only for Necromancers, from level 35. Ulys gives the four quests one after another.'],
    },
    'Starter Quest (Daze)': {
      npc: 'Yorn', location: 'Center of Caldera', petent: true,
      desc: 'Yorn welcomes new Lightmarkeds to Caldera. Under level 4, he tasks you with killing 3 Slimes. At level 4 or higher, you may also purchase the skill directly for 250g.',
      outcomes: [
        { label: 'Complete the Quest', rewards: [{ text: '30g' }, { text: 'Abhorrent Elixir', link: true }, { text: 'Self Cure', link: true }, { text: 'Daze', link: true }] },
        { label: 'Buy Skill (250g)',   rewards: [{ text: 'Self Cure', link: true }, { text: 'Daze', link: true }] },
      ],
      skill: { name: 'Daze', cost: 2, cd: 5, type: 'Physical', category: 'Attack', dmg: 9, scaling: 'STR/75', effect: 'Applies 2 Weakened.' },
      notes: ['Both options count toward Petent mark requirements.'],
    },
    'Potion Help (Orderly/Chaotic)': {
      npc: 'Byfra', location: 'Balcony near the Blacksmith', petent: true,
      desc: 'Byfra asks for help with his alchemy, requesting you bring him a specific potion. Two outcomes are possible.',
      outcomes: [
        { label: 'Give Small Healing Potion', rewards: [{ text: '50g' }, { text: '? Orderly alignment' }] },
        { label: 'Give Abhorrent Elixir',     rewards: [{ text: '50g' }, { text: '? Chaotic alignment' }] },
      ],
      notes: ['Both options count toward Petent mark requirements.', 'Abhorrent Elixir can be purchased from the potion shop at spawn.'],
    },
    'Guild Request Help': {
      npc: 'Horiya', location: 'Behind the Bank building', petent: true,
      desc: 'Horiya asks for help with a Guild request, tasking you to obtain a Sand Core.',
      outcomes: [
        { label: 'Return with Sand Core', rewards: [{ text: '30g' }, { text: 'Everbeating Drums', link: true }] },
      ],
      notes: ['Sand Cores drop from Sand Elementals at a chance.', 'Counts toward Petent mark requirements.'],
    },
    'Delivery Quest (Orderly)': {
      npc: 'Poira', location: 'In front of the Merchant building', petent: true,
      desc: 'Poira asks you to deliver a package to their friend Jeith at the Old Ruins.',
      outcomes: [
        { label: 'Deliver to Jeith at Old Ruins', rewards: [{ text: '40g' }, { text: 'Small Healing Potion', link: true }, { text: 'Abhorrent Elixir', link: true }, { text: '? Orderly alignment' }] },
      ],
      notes: ['Talking to Jeith completes the quest; you do not need to return to Poira.', 'Counts toward Petent mark requirements.'],
    },
    'Midas Quest': {
      npc: 'Lodyssa', location: 'Calderan Tavern', petent: false,
      desc: 'Lodyssa tasks you with obtaining the Midas enchantment by selling 200 items to the merchant. Anything sellable to the merchant counts toward the quest.',
      prereq: "Must fight Yar'thul on that slot before the quest becomes available.",
      outcomes: [
        { label: 'Sell 200 items', rewards: [{ text: 'Midas', link: true }] },
      ],
      progress: [
        { range: '0–50 items',    dialogue: "Let me take a look here.. its seems you've only started, your fortune is one you have to make yourself, keep at it though!" },
        { range: '51–100 items',  dialogue: "Let me take a look here.. You're getting there, your fortune is one you have to make yourself, keep at it!" },
        { range: '101–199 items', dialogue: "Let me take a look here.. You're almost there, your fortune is one you have to make yourself, keep at it!" },
        { range: '200 items',     dialogue: "Let me take a look here.. Ah, yes now that is quite the fortune you have there. Well then, i think you're worthy now. What do you say about receiving a blessing from a deity?" },
      ],
      notes: ['This quest is NOT required for Petent.'],
    },
    'Spare Gold?': {
      npc: 'Kuur', location: 'Forest on the desert side', petent: true,
      desc: 'Kuur asks if you can spare them some gold. Accepting forces you to hand over all your gold in exchange for the Weird Accessory.',
      outcomes: [
        { label: 'Give all your gold', rewards: [{ text: 'Weird Accessory' }] },
      ],
      notes: ['Weird Accessory is an equippable cosmetic that makes all damage taken 50% more than usual.', 'Recommended to trade your gold to an alt before accepting.'],
    },
    'Sky Man Quest (Church Unlock)': {
      npc: 'Lorra', location: 'Forest, right corner of the Deeproot side', petent: true,
      desc: 'Lorra asks you to help reactivate the portal behind them. You must obtain 1 Sand Core, 1 Mushroom Cap, and 1 Rot Core.',
      outcomes: [
        { label: 'Return with all three items', rewards: [{ text: 'Illustris access', }, { text: 'Church of Raphion', link: true }] },
      ],
      notes: ['Completing this quest unlocks Illustris and the Church of Raphion covenant.'],
    },
    'Looking For Help (Orderly/Chaotic)': {
      npc: 'Tiso', location: 'Old Ruins', petent: true,
      desc: "Tiso asks you to help his friend Selivus, who has a bounty on his head and is currently in the Volcano.",
      outcomes: [
        { label: 'Help his friend (give Minor Energy Elixir → return to Tiso)', rewards: [{ text: '200g' }, { text: '? Orderly alignment' }] },
        { label: 'Kill his friend (kill Selivus → claim bounty from Ryzar at Blades of the World)', rewards: [{ text: '500g' }, { text: '? Chaotic alignment' }] },
      ],
      notes: ['Returning to Tiso after killing Selivus is unnecessary — he provides no additional reward.', 'Both options count toward Petent mark requirements.'],
    },
    'Desert Hunt': {
      npc: 'Thuriaz', location: 'Near Blades of the World, Desert Caves', petent: false,
      desc: 'Thuriaz tasks you with defeating 100 desert enemies. Return to him once finished.',
      outcomes: [
        { label: 'Defeat 100 desert enemies', rewards: [{ text: 'Forgotten Relic', link: true }] },
      ],
    },
    'Bone Man Quest': {
      npc: 'Lyothis', location: 'Entrance of the Volcano', petent: false,
      desc: 'Lyothis asks you to explore the desert and collect four different bones scattered throughout the area.',
      outcomes: [
        { label: 'Collect all four bones', rewards: [{ text: 'Dragon Memoir', link: true }] },
      ],
      locations: [
        'Right of the entrance to the Volcano, in the corner.',
        'Into the entrance to ruins, nearby the rock that\'s farther away.',
        'Left of the bard building, in the corner.',
        'In the corner of the ravine on the same side you enter Blades of the World, all the way at the end.',
      ],
    },
    'Push a guy of a bridge (Chaotic)': {
      npc: 'Krit', location: "Westwood Heart, bridge between 2nd and 3rd platforms", petent: true,
      desc: 'Krit sits on the bridge between the second and third platforms. Pushing him off rewards Chaotic alignment.',
      outcomes: [
        { label: 'Push Krit off the bridge', rewards: [{ text: '? Chaotic alignment' }] },
      ],
    },
    'Leaf Man Quest': {
      npc: "Tae'el", location: "Balcony of Westwood's second platform", petent: true,
      desc: "Tae'el tasks you with traveling to The Forgotten Sanctum. Upon arriving, you will receive Narthana's Leaf and the quest will be completed.",
      outcomes: [
        { label: 'Travel to The Forgotten Sanctum', rewards: [{ text: "Narthana's Leaf", link: true }] },
      ],
    },
    'Potion Help v2 (Chaotic)': {
      npc: 'Velizo', location: 'Abandoned house in front of Westwood Heart', petent: true,
      desc: 'Velizo asks you to bring him 2 Slime Chunks and 1 Cryastem.',
      outcomes: [
        { label: 'Bring 2 Slime Chunks and 1 Cryastem', rewards: [{ text: '50g' }, { text: 'Minor Energy Elixir', link: true }, { text: '? Chaotic alignment' }] },
      ],
    },
    'Potion Help v2 (Orderly)': {
      npc: 'Trian', location: "House at the entrance of Westwood's third platform", petent: true,
      desc: 'Trian asks you to bring him 3 Carnastools.',
      outcomes: [
        { label: 'Bring 3 Carnastools', rewards: [{ text: '20g' }, { text: '? Orderly alignment' }] },
      ],
    },
    'Crylight Quest (Chaotic)': {
      npc: 'Diiz', location: "Balcony of Westwood's first platform", petent: true,
      desc: 'Diiz asks if you can obtain a Crylight to help him.',
      outcomes: [
        { label: 'Bring a Crylight', rewards: [{ text: '2000g' }, { text: 'Invisibility Potion', link: true }, { text: '? Chaotic alignment' }] },
      ],
    },
    'Crylight Quest (Orderly)': {
      npc: 'Pheend', location: "Way of Life building, Westwood's third platform", petent: true,
      desc: 'Pheend asks if you can obtain a Crylight to help him.',
      outcomes: [
        { label: 'Bring a Crylight', rewards: [{ text: '2000g' }, { text: 'Invisibility Potion', link: true }, { text: '? Orderly alignment' }] },
      ],
    },
    'Cursed Corpse Cleansing': {
      npc: 'Jyphar (Cursed Corpse)', location: 'Cessgrounds', petent: true,
      desc: 'A cursed corpse named Jyphar tasks you with a multi-step process to obtain an enchantment.',
      steps: [
        'Kill 10 cursed corpses. Only your own kills count — party member kills do not.',
        'Start and finish a fight while having the Cursed status effect active. Must end by killing the enemies; PvP does not count.',
        'Run into a Cess Anomaly in Cessgrounds and "die" to it.',
      ],
      outcomes: [
        { label: 'Complete all three steps', rewards: [{ text: 'enchantment reward' }] },
      ],
      notes: ['Easiest way to become Cursed: get hit by a Venom Shroom using Toxic Burst while having at least 1 Poison stack, applying 2 stacks of Cursed.', 'This quest is NOT required for Petent.'],
    },
    'Lifesong Quest': {
      npc: 'Narthana', location: 'Deeproot Depths (manifests as a large tree)', petent: false,
      desc: 'Narthana offers a piece of her power in exchange for healing other players for a total of 5000 HP.',
      outcomes: [
        { label: 'Heal 5000 HP total', rewards: [{ text: 'Lifesong enchantment' }] },
      ],
      progress: [
        { range: '0–1249 HP',  dialogue: "Hmm, I'm afraid not, keep doing good deeds and soothing the souls of many, and perhaps one day you will be ready." },
        { range: '1250+ HP',   dialogue: "Hmm, you're improving but still far off, keep doing good deeds and soothing the souls of many, and perhaps one day you will be ready." },
        { range: '2500+ HP',   dialogue: "Hmm, you're getting there, keep doing good deeds and soothing the souls of many, and perhaps one day you will be ready." },
        { range: '3750+ HP',   dialogue: "Hmm, you're almost there, keep doing good deeds and soothing the souls of many, and perhaps one day you will be ready." },
        { range: '5000 HP',    dialogue: "Ah yes, I can feel the beauty of your soul even in my weakened state. My name is Narthana, are you ready for my gift?" },
      ],
      notes: ['Healing yourself or healing outside of combat does not count.', 'Overhealing and healing summons do count.', 'This quest is NOT required for Petent.'],
    },
    "Tor'run's final request": {
      npc: "Tor'run", location: 'Cessgrounds', petent: true,
      desc: "Tor'run asks you to carry a flower from Cessgrounds to a graveyard near the right of the entrance to the Volcano — the grave of their close friend.",
      outcomes: [
        { label: "Deliver the flower, then return to Tor'run", rewards: [{ text: 'Vastic Glaive', link: true }] },
      ],
    },
  };

  /* ── Boss move / passive data ───────────────────────────────────────────── */
  // A plain literal on purpose: tools/ai/extract-data.js evaluates it in
  // isolation, so entries cannot reference shared constants (the five Shade
  // bosses repeat their drop table and first two passives for that reason).
  const BOSS_MOVE_DATA = {
    /* Winter update bosses: only their loot is known so far. */
    'Judge No.42': {
      passives: [],
      learns: [],
      loot: {
        categories: [
          { label: 'Gears', items: ['Natural 21', 'Poker Face', 'Double or Nothing', 'Snake Eyes', 'Loaded Die', 'Arcane Slots'] },
          { label: 'Weapons', items: ['Wildcard Weapon'] },
        ],
      },
    },
    'The Phoenix': {
      passives: [],
      learns: [],
      loot: {
        categories: [
          { label: 'Gears', items: ['Rekindled Coal', 'Embernest', 'Scorched Wreath', 'Pyre Bellows', 'Cinder Maw', 'Ashen Halo', "Phoenix's Witness", 'Undying Charm', 'Everlasting Flame', 'Blazing Sycophant', "Phoenix's Fury", 'Overscorch Rune'] },
          { label: 'Weapons', items: ['Ashreaped Weapon', 'Cinderscorn Weapon'] },
          { label: 'Enchants', items: ['Fervor', 'Ardour'] },
        ],
        notes: [
          'The Cinderscorn weapons and Ardour come from the Dark Phoenix.',
          "Blazing Sycophant, Phoenix's Fury and Overscorch Rune are made at the Scorchforge from an older gear and an Ember Heart.",
        ],
      },
    },
    'Overseer of the Withered Grove': {
      passives: [],
      learns: [],
      loot: {
        categories: [
          { label: 'Weapons', items: ['Deathbloom Weapon', 'Shadow Deathbloom Weapon'] },
        ],
        notes: [
          'The Shadow Deathbloom weapons only drop under sky conditions.',
        ],
      },
    },
    "Yar'Thul, The Blazing Dragon": {
      passives: [
        { name: 'Can Block',           description: 'This enemy can block attacks.' },
        { name: 'Energy Surge',        description: 'Unknown chance to gain 2 energy instead of 1 per turn.' },
        { name: 'Inferno Immunity',    description: 'Immune to the Inferno status.' },
        { name: 'Lifesteal (Corrupted)', description: '[Corrupted exclusive] When dealing damage, has slight lifesteal that increases the more inferno stacks you have.' },
      ],
      learns: [
        // ── Priority moves ────────────────────────────────────────────────────
        { name: 'Inferno',           type: 'Active', cost: 0, cooldown: 0,  moveType: 'Fire',
          category: 'Status · AOE',
          condition: "It is Yar'thul's first turn",
          effect: 'Applies 1 Inferno to all opponents. Inferno bypasses Resist. The stacks gradually increase over the course of the fight (may increase more when fighting solo).' },
        { name: 'Blaze Eruption',    type: 'Active', cost: 2, cooldown: 7,  moveType: 'Fire',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: 'An opponent has the Burning status and Yar\'thul has 2 energy',
          effect: '15 Base Damage. Can only target opponents who are Burning. Cannot be countered.' },
        { name: 'Blaze Core',        type: 'Active', cost: 3, cooldown: 8,  moveType: 'Fire',
          category: 'Status',
          condition: "Yar'thul is under ~75% HP and has 3 energy",
          effect: "Consumes half of Yar'thul's current Inferno stacks to heal. Healing increases with the number of stacks consumed." },
        { name: 'Armageddon',        type: 'Active', cost: 6, cooldown: 13, moveType: 'Fire',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: "Yar'thul is under 50% HP and has 6 energy",
          effect: '? Base Damage. Applies 50% Heal Down, 3(?) Burning, and has a chance to apply 1 Stun. Bypasses all forms of counters.' },
        // ── Non-priority moves ────────────────────────────────────────────────
        { name: 'Fire Claw',         type: 'Active', cost: 0, cooldown: 0,  moveType: 'Fire',
          category: 'Single Hit · Single Target · Blockable',
          condition: '',
          effect: '15 Base Damage. Ignores half of defense on block / guard.' },
        { name: 'Hellfire',          type: 'Active', cost: 1, cooldown: 5,  moveType: 'Fire',
          category: 'Multihit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '8 Base Damage. Hits 3×. Each hit applies 3 Burning (9 Burning total).' },
        { name: 'Magma Pillar',      type: 'Active', cost: 2, cooldown: 8,  moveType: 'Fire',
          category: 'Status · 3 turn duration',
          condition: '',
          effect: "Places a magma pillar. When a player attacks Yar'thul, they take damage and receive 2 Burning and 2(?) Inferno. Can trigger multiple times per attack." },
        { name: 'Magma Beam',        type: 'Active', cost: 4, cooldown: 9,  moveType: 'Fire',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '30 Base Damage. Charges on the first turn, then attacks on the second turn. Ignores half of the target\'s defense when they guard.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ["Yarthul's Wrath", 'Blazing Perforator', 'Frostburned Rune'] },
          { label: 'Weapons',          items: ['Dragon Weapons'] },
          { label: 'Artifacts',        items: ['Reality Watch', "Narthana's Sigil", 'Shifting Hourglass', 'Skyward Totem'] },
          { label: 'Lesser Artifacts', items: ['All Lesser Artifacts'] },
        ],
        notes: [
          'Can drop Void Key while Corrupted.',
          "Can also drop Weapon Shards of any tier, any scroll including Lost Scrolls (excluding Metrom's Grasp), and blueprints.",
        ],
      },
    },

    'Thorian, The Rotten': {
      passives: [
        { name: 'Can Block',            description: 'This enemy can block attacks.' },
        { name: 'Elemental Adaptation', description: 'Adapts to the last damage type used against it. If hit by the same element while adapted to it, that hit heals Thorian instead of dealing damage.' },
        { name: 'Status Immunity',      description: 'Immune to Plague, Cursed, and Hex. Any applied Hex is converted into Vulnerable instead.' },
        { name: 'Energy Surge',         description: 'Chance to gain 2 energy instead of 1 per turn.' },
      ],
      learns: [
        // ── Priority moves (highest → lowest priority) ────────────────────────
        { name: 'Blasphemous Obliteration', type: 'Active', cost: 5, cooldown: 13, moveType: 'Hex',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: 'Thorian is below 50% HP and has 5 energy',
          effect: 'Heavy damage that ignores defense and scales with the target\'s Plague stacks. Applies 1 Plague and 3 Cursed.\n\nIf this attack deals no damage, additionally applies 2 Hexed.\n\nIgnores traps and all forms of counter.' },
        { name: 'Overflowing Curse',        type: 'Active', cost: 0, cooldown: 4,  moveType: 'Hex',
          category: 'Debuff · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: 'Puts all players into a QTE window. Players must defend their soul from Thorian\'s corruption — failing the QTE applies 2 Plague stacks.\n\nIgnores traps and all forms of counter.' },
        { name: 'Hexing Burst',             type: 'Active', cost: 1, cooldown: 6,  moveType: 'Hex',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: 'Heals Thorian on use. Can apply Cursed and Hexed.\n\n• Applies Hex to players above ~95% HP.\n• Applies Cursed to players who have Vulnerable or Weakened.\n\nNote: Loses hard priority if any party member is not at full health — the more hurt the party is, the more likely a different move is chosen instead.' },
        { name: 'Plague Rupture',           type: 'Active', cost: 2, cooldown: 5,  moveType: 'Poison',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '8 Base Damage per hit. Ignores defense. Number of hits, Vulnerable, Weakness, and Cursed stacks applied all scale with the target\'s Plague stacks (e.g. 4 Plague = 4 hits + 4 of each status = 32 total damage).' },
        // ── Standard moves (no fixed priority, chosen at random) ──────────────
        { name: 'Cess Breath',              type: 'Active', cost: 1, cooldown: 4,  moveType: 'Poison',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '18 Base Damage. Ignores half of defense on block / guard.' },
        { name: 'Cursed Wave',              type: 'Active', cost: 2, cooldown: 5,  moveType: 'Hex',
          category: 'Single Hit · AOE · Blockable',
          condition: '',
          effect: '25 Base Damage. Deals adjacent damage to up to three players. Has a chance to apply 2 Cursed to the main target.\n\nIgnores traps and all forms of counter.' },
        { name: 'Warped Crush',             type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · AOE · Blockable / Dodgeable',
          condition: '',
          effect: '16 Base Damage. Deals adjacent damage to up to three players. Ignores half of defense on block / guard.\n\nNote: Much lower chance of being used compared to Cess Breath and Cursed Wave.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Aspect of Maladaptation', 'Tainted Quiver'] },
          { label: 'Weapons',          items: ['Blight Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
          { label: 'Artifacts',        items: ['Dark Sigil', "Metrom's Amulet", 'Stellian Core', 'Skyward Totem'] },
          { label: 'Lesser Artifacts', items: ['All Lesser Artifacts'] },
        ],
        notes: [
          'Can drop Void Key while Corrupted.',
          "Can also drop Weapon Shards of any tier, any scroll including Lost Scrolls (excluding Metrom's Grasp), and blueprints.",
        ],
      },
    },

    'Pterathanaian': {
      passives: [
        { name: 'HP Regeneration',    description: 'Regenerates 10 HP per turn.' },
        { name: 'Status Immunity',    description: 'Immune to Ghostflame and Burn.' },
        { name: 'Amulet Immunity',    description: "Immune to Metrom's Amulet." },
        { name: 'Elemental Adaptation', description: 'Adapts to the last damage type used against it. If hit by the same element while adapted to it, that hit heals Pterathanaian instead of dealing damage.' },
      ],
      learns: [
        { name: 'Humming Strike',   type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical',
          category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: '??? Base Damage.' },
        { name: 'Shrieking Soul',   type: 'Active', cost: 2, cooldown: 4, moveType: 'Dark',
          category: 'Status',
          condition: '',
          effect: 'Summons 2 Ptoruco.' },
        { name: 'Wicked Element',   type: 'Active', cost: 2, cooldown: 4, moveType: 'Physical',
          category: 'Single Hit · Single Target · Blockable / Undodgeable',
          condition: '',
          effect: 'Applies 3 Sundered and 3 stacks of a random debuff (Fire, Cursed, Vulnerable, or Weakened).' },
        { name: 'Dark Descension',  type: 'Active', cost: 3, cooldown: 0, moveType: 'Dark',
          category: '??? · AOE · Unblockable / Undodgeable',
          condition: 'Pterathanaian is below 50% HP and has 3 energy',
          effect: 'Goes invisible for 1 turn before attacking. Applies 3 Cursed and 10 Poison.\n\nNote: Cooldown unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Deathbeak Dagger', "Ptera's Heart"] },
        ],
        notes: [
          'Can drop Weapon Arcanium Shards up to Pure rarity, all Basic Scrolls, and blueprints.',
        ],
      },
    },

    'Seraphon': {
      passives: [
        { name: 'Can Block & Dodge',    description: 'This enemy can block and dodge attacks.' },
        { name: 'Amulet Immunity',      description: "Immune to Metrom's Amulet." },
        { name: 'Status Immunity',      description: 'Immune to Purified, Weakened, and Blinded.' },
        { name: 'Energy Surge',         description: 'Chance to gain 2 energy instead of 1 per turn.' },
      ],
      learns: [
        // ── Priority moves (always used in strict priority order) ─────────────
        { name: 'Searing Light',    type: 'Active', cost: 3, cooldown: 4, moveType: 'Holy',
          category: 'Single Hit · Single Target · Blockable',
          condition: '',
          effect: '33 Base Damage. Applies 2 Purified, 2 Sundered, 2 Blinded.' },
        { name: 'Calling Light',    type: 'Active', cost: 2, cooldown: 9, moveType: 'Holy',
          category: 'Summon',
          condition: '',
          effect: 'Summons a Sheea Saint, Elementalist, or Paladin. Summoned allies have all skills from their class plus Skyward Bolt.\n\nAt less than 50% HP, summons 2 allies instead of 1.' },
        { name: 'Justice',          type: 'Active', cost: 1, cooldown: 4, moveType: 'Holy',
          category: 'Multihit · AOE · Blockable',
          condition: '',
          effect: '3 Base Damage. Hits 8×. Applies 2 Purified and 2 Blinded.' },
        { name: 'High Retribution', type: 'Active', cost: 2, cooldown: 6, moveType: 'Holy',
          category: 'Healing',
          condition: '',
          effect: 'Heals Seraphon. Healing scales with the number of debuff stacks currently on Seraphon.\n\nNote: Priority increases the more status effects and stacks Seraphon has.' },
        { name: 'Holy Javelin',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Holy',
          category: 'Single Hit · Single Target · Blockable',
          condition: '',
          effect: '22 Base Damage. Applies 2 Purified.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Imbuement Reliquary'] },
          { label: 'Weapons',          items: ['Sun Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
          { label: 'Misc',             items: ["Raphion's Blessing"] },
          { label: 'Artifacts',        items: ['Shifting Hourglass', 'Stellian Core', 'Skyward Totem'] },
          { label: 'Lesser Artifacts', items: ['All Lesser Artifacts'] },
        ],
        notes: [
          'Can drop Void Key while Corrupted.',
          "Can also drop Weapon Shards of any tier, any scroll including Lost Scrolls (excluding Metrom's Grasp), and blueprints.",
        ],
      },
    },

    'Arkhaia': {
      passives: [
        { name: 'Can Block',         description: 'This enemy can block attacks.' },
        { name: 'HP Regeneration',   description: 'Regenerates 2 HP per turn.' },
        { name: 'Amulet Immunity',   description: "Immune to Metrom's Amulet." },
        { name: 'Status Immunity',   description: 'Immune to Ghostflame and Burn.' },
        { name: 'Energy Surge',      description: 'Chance to gain 2 energy instead of 1 per turn.' },
      ],
      learns: [
        // ── Priority moves (always used in strict priority order) ─────────────
        { name: 'Styx',                              type: 'Active', cost: 3, cooldown: 8,  moveType: 'Dark',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '65 Base Damage. Applies Heavy Stun to Arkhaia, then on the next turn slams all players for heavy damage and applies 4 Weakened and 2 Sundered.\n\nChains the target for 3 turns if no chain is currently active.\n\nAt less than 50% HP, no longer inflicts Heavy Stun on itself.' },
        { name: 'Phlegethon',                        type: 'Active', cost: 2, cooldown: 5,  moveType: 'Fire',
          category: 'Single Hit · AOE · Blockable',
          condition: '',
          effect: '45 Base Damage. Applies 4 Ghostflame. The Ghostflame is always inflicted, even on dodge.' },
        { name: 'Cocytus',                           type: 'Active', cost: 2, cooldown: 5,  moveType: 'Ice',
          category: 'Single Hit · AOE · Dodgeable',
          condition: '',
          effect: '36 Base Damage. Applies 3 Cold.' },
        { name: 'Acheron',                           type: 'Active', cost: 1, cooldown: 5,  moveType: 'Dark',
          category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: '25 Base Damage. Applies 3 Bleed.' },
        { name: 'Banshee Wail',                      type: 'Active', cost: 0, cooldown: 7,  moveType: 'Dark',
          category: 'Trap · Single Target · 3 turn duration',
          condition: 'No chain is currently active',
          effect: 'Chains 1 player for 3 turns. All damage and statuses applied to Arkhaia are redirected to the chained player.\n\n• If redirected damage brings the chained player below 50% HP, the chain is removed early.\n• If redirected damage exceeds the chained player\'s current HP, they are incapacitated — the next hit against them will be fatal and unrevivable.\n\nWill not be used if a chain is already active.' },
        { name: 'Malfeasance (Celestial Emblem only)', type: 'Active', cost: 1, cooldown: 10, moveType: 'Dark',
          category: 'Summon',
          condition: 'Fight started with Celestial Emblem equipped',
          effect: 'Summons a Sentient Darkness with 360 HP and all of its skills. Disappears after 3 turns.' },
        { name: 'Maul',                              type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: '21 Base Damage. Applies 2 Cursed.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Vow of Ruin', 'Frozen Diadem', 'Frostburned Rune'] },
          { label: 'Weapons',          items: ['Star-Seeing Hammer', 'Sun Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
          { label: 'Misc',             items: ["Arkhaia's Curse"] },
          { label: 'Artifacts',        items: ["Arkhaia's Visage", 'Dark Sigil', "Metrom's Amulet", 'Skyward Totem'] },
          { label: 'Lesser Artifacts', items: ['All Lesser Artifacts'] },
        ],
        notes: [
          'Can drop Void Key while Corrupted.',
          "Can also drop Weapon Shards of any tier, any scroll including Lost Scrolls (excluding Metrom's Grasp), and blueprints.",
        ],
      },
    },

    "Metrom's Vessel": {
      passives: [
        { name: 'Double Turn',             description: 'Has two turns where most enemies would have one. Statuses decay and DoT activates on both turns.' },
        { name: 'HP Regeneration',         description: 'Regenerates ~50 HP per turn.' },
        { name: 'Status Immunity',         description: 'Immune to Stun and Cursed.' },
        { name: "Amulet Reversal",         description: "Metrom's Amulet heals this boss instead of dealing damage." },
        { name: 'Darkblood Immunity',      description: 'Cannot have statuses from Darkblood Weapons reflected upon him.' },
        { name: 'Energy Surge',            description: 'Unknown chance to gain 2 energy instead of 1 per turn.' },
        { name: 'Can Block & Dodge',       description: 'This enemy can block and dodge attacks.' },
        { name: 'Unkillable (Phase 1)',    description: 'Cannot be killed before Phase 2. If brought to 100 HP beforehand, heals to 5,000 HP and enters Phase 2.' },
        { name: 'Phase 1 — Wings',         description: 'Spawns with 6 wings that heavily reduce incoming damage per wing. A wing disappears each time a status effect is applied or Eclipse is used. When all 6 wings are gone, enters offensive state and unlocks Oblivion.' },
        { name: 'Phase 2 — Offense/Defense', description: 'Starts Phase 2 in offensive state (high damage). After ~500 damage taken, switches to defensive state (less damage dealt and taken). Swaps back after an unknown number of turns. If at 100 HP when Phase 2 triggers, permanently stays in offensive state (likely a bug).' },
      ],
      learns: [
        // ── Priority moves (ordered by priority) ──────────────────────────
        { name: 'Unyielding Fury',    type: 'Active', cost: 2, cooldown: 11, moveType: 'Dark',     category: 'Status · AOE',
          condition: 'Phase 2 only',
          effect: 'Applies 2 Hex and 3 Blinded to all opponents. Negates their energy gain for 2 turns and locks out their ability to meditate.' },
        { name: 'Oblivion',           type: 'Active', cost: 5, cooldown: 11, moveType: 'Dark',     category: 'Multihit · AOE · Unblockable / Undodgeable',
          condition: 'Offensive state with 5 energy',
          effect: 'Hits everyone for exactly 50% of their total HP as true damage (not affected by damage buffs or damage reduction). Applies 1 Cursed, 2 Weakened, 2 Blinded. Reduces healing by 50% for 2 turns.\n\nCorrupted: Deals 75% HP. Applies 2 Cursed, 5 Weakened, 5 Blinded.\n\nShadow (Darkened Totem): Also deals 75% HP, the same as Corrupted.' },
        { name: 'Invoke Shadeblades', type: 'Active', cost: 3, cooldown: 0,  moveType: 'Dark',     category: 'Status',
          condition: '3 energy + missing ≥1 summon',
          effect: 'Summons 2 Shadeblades (or 1 if 1 is already active). Max 2 Shadeblades at once.\n\nCorrupted: Shadeblades spawn with 300 HP instead of 200 HP.' },
        { name: 'Deathbound',         type: 'Active', cost: 2, cooldown: 7,  moveType: 'Dark',     category: 'Single Hit · Semi-AOE · Undodgeable',
          condition: '2 energy. Loses priority in Phase 2',
          effect: '15 base damage. Hits two targets. Applies 2 Sundered.\n\nCorrupted: Applies 3 Sundered instead of 2.' },
        { name: 'Eclipse',            type: 'Active', cost: 0, cooldown: 4,  moveType: 'Hex',      category: 'Status',
          condition: 'All priority moves on cooldown. Loses priority in Phase 2',
          effect: 'Increases Metrom\'s damage notably. In Phase 2 defensive state: reflects all incoming physical damage 1:1 back to the attacker.' },
        { name: 'Mini Shadebringer',  type: 'Active', cost: 0, cooldown: 4,  moveType: 'Dark',     category: 'Multihit · Single Target · Unblockable / Undodgeable',
          condition: 'Phase 2 only',
          effect: '4×3 base damage. Damage increases the longer Metrom\'s is in his offensive state in Phase 2.' },
        // ── Non-priority moves ─────────────────────────────────────────────
        { name: 'Rending Slash',      type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: '13 base damage. Ignores half of defense on block/guard. Applies 3 Weakened on hit.' },
        { name: 'Shadebringer',       type: 'Active', cost: 1, cooldown: 5,  moveType: 'Dark',     category: 'Multihit · Unblockable / Undodgeable',
          condition: '',
          effect: '8×3 base damage.\n\nDefensive state (Phase 1): Single target. Applies 1 Cursed per unblocked hit. Can be blocked solo due to a bug.\n\nOffensive state / Phase 2: Full AOE, always unblockable/undodgeable. Applies 1 Cursed per hit.' },
        { name: 'Blackout',           type: 'Active', cost: 2, cooldown: 4,  moveType: 'Dark',     category: 'Single Hit · Dodgeable',
          condition: '',
          effect: '10 base damage.\n\nDefensive state (Phase 1): Single target, dodgeable. On hit: extends your last used move\'s cooldown.\n\nOffensive state / Phase 2: Full AOE, unblockable/undodgeable. Extends everyone\'s last move cooldown. May deal less damage.' },
        { name: 'Hexed Rend',         type: 'Active', cost: 3, cooldown: 6,  moveType: 'Hex',      category: 'Single Hit · Dodgeable',
          condition: '',
          effect: '16 base damage.\n\nDefensive state (Phase 1): Single target, dodgeable (blockable for most builds). Applies 1 Hexed + 1 Cursed on hit.\n\nOffensive state / Phase 2: Full AOE, unblockable/undodgeable. Loses status application.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Vainglorious Locket'] },
          { label: 'Weapons',          items: ['Darkblood Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
          { label: 'Artifacts',        items: ['Chaos Orb', 'Skyward Totem'] },
          { label: 'Lesser Artifacts', items: ['All Lesser Artifacts'] },
        ],
        notes: [
          'Can drop Void Key while Corrupted.',
          'Can also drop Weapon Shards of any tier, any scroll including Lost Scrolls, and blueprints.',
        ],
      },
    },
    'Handaconda': {
      passives: [
        { name: 'Thousand Screams', description: "Gains a 12.5% damage increase every time Handaconda uses 'One More Time'." },
        { name: 'HP Regeneration',  description: 'Regenerates 10 HP per turn.' },
      ],
      learns: [
        { name: 'Grand Slam',      type: 'Active', cost: 0, cooldown: 12, moveType: 'Physical',
          category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: '30 Base Damage + 20% of target\'s max HP. Applies Self Heavy Stun to Handaconda, then attacks. Applies Heavy Stun 2 to all targets.' },
        { name: 'Crushing Lunge',  type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · Single Target',
          condition: '',
          effect: 'Applies 1 Stunned.' },
        { name: 'Pulverize',       type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · AOE',
          condition: '',
          effect: 'Deals 10% of target\'s max HP as damage. Applies 1 Soulless, only while corrupted (it also applied outside Corrupted before the 2026-11-24 patch).' },
        { name: 'Parting Dunes',   type: 'Active', cost: 0, cooldown: 2,  moveType: 'Physical',
          category: 'Single Hit · AOE',
          condition: '',
          effect: 'Damage uses a new formula (buffed). Details unknown.' },
        { name: 'Desert Deadeye',  type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · Single Target',
          condition: '',
          effect: '28 Base Damage.' },
        { name: 'Megido',          type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Single Hit · AOE',
          condition: '',
          effect: '45 Base Damage.' },
        { name: 'Scissors Stance', type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical',
          category: 'Stance',
          condition: '',
          effect: 'Has 3 modes. In scissors mode, Handaconda has thorns that deal damage to attackers (no longer reflects incoming damage).' },
        { name: 'One More Time',   type: 'Active', cooldown: 6,
          condition: '',
          effect: 'Each use gives Handaconda another Thousand Screams stack (+12.5% damage). Cost, type and other effects unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',   items: ['The Smallest Boulder', 'Eroded Blade', "Dust Devil's Eye", 'Open Hand'] },
          { label: 'Weapons', items: ['Sandstone Weapons', 'Primordial Weapons (Corrupted only)'] },
        ],
        notes: [],
      },
    },

    'Shade of Rex': {
      passives: [
        { name: 'Double Energy', description: 'Gains 2 energy per turn instead of 1.' },
        { name: 'Double Turn',   description: 'Takes 2 turns in a row instead of 1.' },
        { name: 'Can Block and Dodge', description: 'This enemy can block and dodge attacks.' },
        { name: 'Bloodlust',                description: 'Berserks harder as he gets close to falling (with a cooldown). Deals 40% more damage while at low HP.' },
        { name: 'Seeing Red',               description: 'Below 50% HP: gains 2% lifesteal and deals an additional 25% more damage.' },
        { name: 'Rage Empower Proficiency', description: 'Leaving Rage grants Shield HP equal to 1% of his max HP per Bloodlust stack. Entering Rage removes the shield.' },
        { name: 'Raging Blood',             description: 'At the start of his turn, gains 1 Bloodlust if he has a negative status effect.' },
        { name: 'Berserkin Time',           description: 'Starts combat with Rage applied.' },
        { name: 'Heavy Training',           description: 'Wields a Greatsword.' },
        { name: 'Last Stand',               description: 'At 25% HP and below, permanently enters Rage.' },
      ],
      learns: [
        { name: 'Carnage',       type: 'Active', cost: '3+X', cooldown: 7, moveType: 'Dark',     category: '10 Hits · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: 'Deals 29.5 damage. Used with 6 Energy, applies 1 Sundered.' },
        { name: 'Head Splitter', type: 'Active', cost: 2, cooldown: 4, moveType: 'Physical', category: 'Single Hit · Single Target · Unblockable / Undodgeable',
          condition: 'Targets the player with the lowest current % HP',
          effect: 'Deals 18.5 damage and applies 3 Vulnerable.' },
        { name: 'Rage Empower',  type: 'Active', cost: 1, cooldown: 0, moveType: 'Physical', category: 'Utility · Toggle',
          condition: 'Not used again until his shield is broken',
          effect: 'Toggles Rage on and off.' },
        { name: 'Double Slash',  type: 'Active', cost: 2, cooldown: 4, moveType: 'Physical', category: '2 Hits · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 5 damage per hit.' },
        { name: 'Pommel Strike', type: 'Active', cost: 1, cooldown: 3, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: 'Used on the player who most recently dealt him the most damage',
          effect: 'Deals 7 damage. 50% chance to apply 1 Stun on hit.' },
        { name: 'Bulk Up',       type: 'Active', cost: 1, cooldown: 6, moveType: 'Physical', category: 'Utility · Self Buff / Debuff',
          condition: '',
          effect: 'Casts Bulk Up.' },
        { name: 'Strike',        type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 5 damage.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector'] },
          { label: 'Weapons',          items: ['Timelocked Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
        ],
        notes: [
          'Can also drop Basic Scrolls (except Self Cure), droppable Blueprint Armours, and Weapon Arcanium Shards up to the Pure rarity.',
        ],
      },
    },

    'Shade of Ozurie': {
      passives: [
        { name: 'Double Energy', description: 'Gains 2 energy per turn instead of 1.' },
        { name: 'Double Turn',   description: 'Takes 2 turns in a row instead of 1.' },
        { name: 'Can Block',     description: 'This enemy can block attacks.' },
        { name: 'Cursed Fists',  description: 'His strikes have +20% crit chance and apply 1 Cursed. All Darkwraith and Darkbeast skills deal 10% more damage.' },
        { name: 'Darkborne',     description: 'Landing at least one hit with a Martial Artist skill generates 1 Darkcore, plus 1 more if any of those hits crits.' },
        { name: 'Shroud',        description: 'Each hit he takes gives 1 Shroud. At 3 Shroud (2 below 40% max HP) the next hit he takes deals 0 damage and the counter resets.' },
        { name: 'Bonus Action',  description: 'Has 3 Bonus Action moves. He can cast one per turn on top of a normal action, so up to 4 skills in one turn rotation.' },
      ],
      learns: [
        { name: 'Dark Smite',        type: 'Active', cost: 2, cooldown: 4, moveType: 'Dark',     category: '4 Hits · Single Target · Unblockable / Undodgeable',
          condition: 'Targets the player with the lowest current % HP',
          effect: 'Deals 2.5 damage 4 times. +30 Crit Chance.' },
        { name: 'Darkcore Eruption', type: 'Active', cost: 1, cooldown: 4, moveType: 'Dark',     category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: '',
          effect: 'Per Darkcore consumed: 3.5 damage, 1 Blinded and 1 Weakened to all enemies.\n\n4+ Darkcores: also applies 3 Vulnerable.\n6 Darkcores: also applies 2 Sundered.' },
        { name: 'Call Darkbeast',    type: 'Active', cost: 0, cooldown: 5, moveType: 'Dark',     category: 'Utility · Bonus Action · Summon',
          condition: '',
          effect: 'Summons a Darkbeast to fight alongside him.\n\nPer Darkcore consumed: +5% HP and damage for the Darkbeast.\n4+ Darkcores: it gains passive regen and Shade Roar.\n6 Darkcores: it deals 50% more damage.' },
        { name: 'Shadow Form',       type: 'Active', cost: 1, cooldown: 7, moveType: 'Physical', category: 'Utility · Self Buff',
          condition: 'Only on his second turn, never his first',
          effect: 'Applies 3 Invisible to himself. While Invisible he cannot be targeted directly, and his next attack deals 20% more damage and cannot be blocked or dodged (you still get the QTE). Attacking removes all Invisible stacks.' },
        { name: 'Stealth Strike',    type: 'Active', cost: 2, cooldown: 6, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: 'Always right after Shadow Form if he is still Invisible',
          effect: 'Deals 10 damage, 100% more if cast while Invisible. +10 Crit Chance.\n\nTarget has Poison: applies 2 Cursed.\nTarget has Cursed: applies 3 Poisoned.' },
        { name: 'Poison Fan',        type: 'Active', cost: 3, cooldown: 7, moveType: 'Poison',   category: '4 Hits · Adjacent · Unblockable / Dodgeable',
          condition: 'Aims at the target with the most unpoisoned adjacent allies',
          effect: 'Hits a target and adjacent allies 4 times for 3.5 damage. Applies 5 Poisoned on hit.' },
        { name: 'Blazing Barrage',   type: 'Active', cost: 2, cooldown: 5, moveType: 'Fire',     category: '6 Hits · Single Target · Blockable / Dodgeable',
          condition: 'Cast on whoever breaks his Invisible when Flame Drop is unavailable',
          effect: 'Deals 2.75 damage 6 times, +5% per Burn stack on the target (cap 8). Applies 2 Burn on the 2nd, 4th and 6th hits; every 4 Burn it applies also applies 2 Weakened and 2 Vulnerable.' },
        { name: 'Flame Drop',        type: 'Active', cost: 3, cooldown: 5, moveType: 'Fire',     category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: 'Cast on his next turn at whoever hit him while Invisible',
          effect: 'Deals 15 damage.' },
        { name: 'Fire Sutra',        type: 'Active', cost: 1, cooldown: 6, moveType: 'Fire',     category: 'Utility · Self Buff · Bonus Action · 5 Turns',
          condition: '',
          effect: 'Gives himself a 15% damage buff; his hits have a 25% chance to apply 2 Burn.' },
        { name: 'Holy Mantra',       type: 'Active', cost: 2, cooldown: 6, moveType: 'Holy',     category: 'Utility · Self Buff · Bonus Action · Regen · 4 Turns',
          condition: 'Cast on himself or his Darkbeasts',
          effect: 'Applies 2 Resist, 1.5% max HP regen per turn, and 25% less damage taken.' },
        { name: 'Strike',            type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 5 damage.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector'] },
          { label: 'Weapons',          items: ['Timelocked Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
        ],
        notes: [
          'Can also drop Basic Scrolls (except Self Cure), droppable Blueprint Armours, and Weapon Arcanium Shards up to the Pure rarity.',
        ],
      },
    },

    'Shade of Sylvanis': {
      passives: [
        { name: 'Double Energy', description: 'Gains 2 energy per turn instead of 1.' },
        { name: 'Double Turn',   description: 'Takes 2 turns in a row instead of 1.' },
        { name: 'Can Block and Dodge', description: 'This enemy can block and dodge attacks.' },
        { name: 'Verdant Archer',      description: 'Gains a damage and speed buff on every dodge. Strike scales with Arcane.' },
        { name: "Nature's Wrath",      description: "Verdant Archer's damage buff is increased." },
        { name: 'Proposal',            description: 'At 50% HP he "remembers his peak" and gains Stinger Proficiency (the initial stab applies Sundered) and Perennial Canopy Proficiency (duration 6 turns).' },
      ],
      learns: [
        { name: 'Dagger Spread',    type: 'Active', cost: 1, cooldown: 5,  moveType: 'Physical', category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: 'Tends to use it after a player dodges him or while low on HP',
          effect: 'Deals 9 damage to all enemies.' },
        { name: 'Slash Barrage',    type: 'Active', cost: 2, cooldown: 5,  moveType: 'Physical', category: '3 Hits · Single Target · Unblockable / Undodgeable',
          condition: 'Always follows Stab if the target still bleeds',
          effect: 'Deals ~5.7 damage per hit, increased by 225% if the target has Bleed.' },
        { name: 'Poison Fan',       type: 'Active', cost: 3, cooldown: 7,  moveType: 'Poison',   category: '4 Hits · Adjacent · Unblockable / Dodgeable',
          condition: '',
          effect: 'Hits a target and adjacent allies 4 times for 3.5 damage. Applies 5 Poisoned on hit.' },
        { name: 'Enrichment',       type: 'Active', cost: 1, cooldown: 5,  moveType: 'Nature',   category: 'Buff · Regen · Heal · 4 Turns · Lingering',
          condition: 'Only when he has taken too much damage',
          effect: 'Heals 5% of his max HP, then 2.5% max HP per turn as regen.' },
        { name: 'Perennial Canopy', type: 'Active', cost: 3, cooldown: 12, moveType: 'Nature',   category: '1 Hit per Turn · AOE · 4 Turns · Lingering · Unblockable / Undodgeable',
          condition: '',
          effect: "Deals 3 damage to all enemies each of Sylvanis' turns for 4 turns (12 in total)." },
        { name: 'Flourish',         type: 'Active', cost: 2, cooldown: 6,  moveType: 'Nature',   category: 'Single Hit · AOE · Charge-up · Unblockable / Undodgeable',
          condition: 'Only on his second turn, never his first',
          effect: 'Deals 10.5 damage to all enemies.' },
        { name: 'Stinger',          type: 'Active', cost: 2, cooldown: 4,  moveType: 'Poison',   category: '2 Hits · Single + Adjacent · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 3.5 damage to one target, then 7 damage to it and adjacent allies. The second hit applies 2 Poisoned and 2 Vulnerable to the main target.' },
        { name: 'Pocket Sand',      type: 'Active', cost: 2, cooldown: 3,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: 'Targets whoever most recently dealt him the most damage',
          effect: 'Deals 8 damage. Applies 4 Blinded on hit.' },
        { name: 'Stab',             type: 'Active', cost: 1, cooldown: 2,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 6 damage. Applies 2 Bleeding on hit and marks the target for Slash Barrage next turn.' },
        { name: 'Strike',           type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 5 damage.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector'] },
          { label: 'Weapons',          items: ['Timelocked Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
        ],
        notes: [
          'Can also drop Basic Scrolls (except Self Cure), droppable Blueprint Armours, and Weapon Arcanium Shards up to the Pure rarity.',
        ],
      },
    },

    'Shade of Loras': {
      passives: [
        { name: 'Double Energy', description: 'Gains 2 energy per turn instead of 1.' },
        { name: 'Double Turn',   description: 'Takes 2 turns in a row instead of 1.' },
        { name: 'Can Block and Dodge', description: 'This enemy can block and dodge attacks.' },
        { name: 'Max HP Scaling',      description: "His attacks deal additional damage scaling on the target's max HP." },
        { name: 'Holy Emissary',       description: 'Increases all healing by 35%.' },
        { name: 'Blood Debt',          description: 'Self-damage from his moves is recorded and can be healed back later (Holy Grace).' },
        { name: 'Blood Price',         description: 'Deals 1% more damage for every 2% of his max HP missing.' },
        { name: 'Re-manifest',         description: 'At 50% max HP, phase 2: clears his status effects, resets Blood Debt, gains 6 energy, and gains Bloody Burst Proficiency (3 shards instead of 2), Blood Eruption Proficiency (30% more damage, costs 10% max HP, but he takes 30% more damage for 3 turns), Cleansing Prayer Proficiency (1 Resist and 5% DR for 2 turns), Light Burst Proficiency (30% more damage, 2 Weakened and 2 Vulnerable, 2% regen for 2 turns), Holy Grace Proficiency (25% regen buff for 3 turns), All For One (more HP regen, 40% more incoming healing, 20% lifesteal) and Siphoning (5% lifesteal against bleeding enemies).' },
      ],
      learns: [
        { name: 'Serpent Strike',   type: 'Active', cost: 1, cooldown: 4, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 6 damage. Applies 2 Bleed on hit.' },
        { name: 'Rending Barrage',  type: 'Active', cost: 2, cooldown: 5, moveType: 'Physical', category: '3 Hits · Single Target · Heal · Blockable / Undodgeable',
          condition: '',
          effect: 'Deals 3.5 damage 3 times and applies 3 Bleed to the target and to Loras. If the target was already bleeding, hits a 4th time for 8.5 damage and heals him 7.5% of his max HP.' },
        { name: 'Bloody Burst',     type: 'Active', cost: 1, cooldown: 4, moveType: 'Physical', category: '2 Hits · AOE · Self-Damage · Blockable / Undodgeable',
          condition: '',
          effect: 'Deals 4.5 damage twice to all enemies. Applies 2 Bleed to Loras and costs 7.5% of his max HP.' },
        { name: 'Blood Eruption',   type: 'Active', cost: 3, cooldown: 8, moveType: 'Magic',    category: 'Single Hit · AOE · Self-Damage · Unblockable / Undodgeable',
          condition: '',
          effect: 'Deals 20 damage and applies 5 Bleed to all enemies. Applies 5 Bleed to Loras and costs 15% of his max HP.' },
        { name: 'Discharge',        type: 'Active', cost: 2, cooldown: 4, moveType: 'Magic',    category: 'Single Hit · Adjacent · Blockable / Undodgeable',
          condition: '',
          effect: 'Deals 12 damage to one target and 35% of that to one adjacent enemy. 33% chance to apply 1 Stun.' },
        { name: 'Empowered Pierce', type: 'Active', cost: 3, cooldown: 6, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Undodgeable',
          condition: '',
          effect: 'Deals 14 damage, 20% more if his last move was Discharge. 25% chance to apply 1 Stun on hit.' },
        { name: 'Light Burst',      type: 'Active', cost: 2, cooldown: 5, moveType: 'Holy',     category: 'Single Hit · AOE · Debuff · 3 Turns · Unblockable / Undodgeable',
          condition: '',
          effect: 'Deals 9 damage and applies 3 Blind to all enemies. Targets deal 25% less damage for the duration.' },
        { name: 'Holy Grace',       type: 'Active', cost: 2, cooldown: 5, moveType: 'Holy',     category: 'Heal · Buff · Utility',
          condition: 'He kneels first; dealing 6% of his max HP while he kneels cancels the heal',
          effect: 'Heals 18 + 4% of his max HP, plus his current Blood Debt.' },
        { name: 'Cleansing Prayer', type: 'Active', cost: 2, cooldown: 5, moveType: 'Holy',     category: 'Heal · Utility',
          condition: '',
          effect: 'Heals 5 + 0.5% of his max HP and clears his negative status effects.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector'] },
          { label: 'Weapons',          items: ['Timelocked Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
        ],
        notes: [
          'Can also drop Basic Scrolls (except Self Cure), droppable Blueprint Armours, and Weapon Arcanium Shards up to the Pure rarity.',
        ],
      },
    },

    'Shade of Kartha': {
      passives: [
        { name: 'Double Energy', description: 'Gains 2 energy per turn instead of 1.' },
        { name: 'Double Turn',   description: 'Takes 2 turns in a row instead of 1.' },
        { name: 'Can Block and Dodge', description: 'This enemy can block and dodge attacks.' },
        { name: 'Heated Recovery',     description: 'Attacks against burning enemies have 5% lifesteal.' },
        { name: 'Energy Manipulator',  description: '+3.75% ATKP per energy she has, up to 22.5% at 6 energy.' },
        { name: 'Flaming Empowerment', description: 'Deals 20% more damage to enemies with Burn or Ghostflame.' },
        { name: 'Two Hands',           description: 'Always uses a Staff skill on the first turn and a Fist skill on the second turn of her rotation.' },
      ],
      learns: [
        { name: 'Blaze',           type: 'Active', cost: 1,     cooldown: 4,  moveType: 'Fire',     category: 'Single Hit · AOE · Blockable / Dodgeable',
          condition: 'Usually her opener; aims at players without Burn or Vulnerable',
          effect: 'Deals 10 damage (20% more to burning targets) and applies 8 Burn and 3 Vulnerable to all targets.' },
        { name: 'Lightning Crash', type: 'Active', cost: '3+X', cooldown: 8,  moveType: 'Magic',    category: 'Single Hit · AOE · Unblockable / Undodgeable',
          condition: 'Only at 6 energy; she saves up with Strike or Magic Missile and a line of dialogue',
          effect: 'Deals 20 damage to all targets. 25% chance to apply 1 Stun, guaranteed at 6 energy.' },
        { name: 'Gale Uplift',     type: 'Active', cost: 2,     cooldown: 10, moveType: 'Nature',   category: '2 Hits · AOE · Debuff · Self Buff · 3 Turns · Unblockable / Undodgeable',
          condition: '',
          effect: 'Deals 7 damage twice to all targets. She gains +10 speed and a small auto-dodge chance; all players lose 20% speed.' },
        { name: 'Magic Missile',   type: 'Active', cost: 0,     cooldown: 0,  moveType: 'Magic',    category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 6 damage.' },
        { name: 'Fire Sutra',      type: 'Active', cost: 1,     cooldown: 6,  moveType: 'Fire',     category: 'Utility · Self Buff · Bonus Action · 5 Turns',
          condition: '',
          effect: 'Gives herself a 15% damage buff; her hits have a 25% chance to apply 2 Burn.' },
        { name: 'Blazing Barrage', type: 'Active', cost: 2,     cooldown: 5,  moveType: 'Fire',     category: '6 Hits · Single Target · Blockable / Dodgeable',
          condition: 'Aims at the player with the most Burn',
          effect: 'Deals 2.75 damage 6 times, +5% per Burn stack on the target (cap 8). Applies 2 Burn on the 2nd, 4th and 6th hits; every 4 Burn it applies also applies 2 Weakened and 2 Vulnerable.' },
        { name: 'Flame Drop',      type: 'Active', cost: 3,     cooldown: 5,  moveType: 'Fire',     category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 15 damage.' },
        { name: 'Holy Mantra',     type: 'Active', cost: 2,     cooldown: 6,  moveType: 'Holy',     category: 'Utility · Self Buff · Bonus Action · Regen · 4 Turns',
          condition: '',
          effect: 'Applies 2 Resist, 1.5% max HP regen per turn, and 25% less damage taken.' },
        { name: 'Crushing Strike', type: 'Active', cost: 2,     cooldown: 6,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Undodgeable',
          condition: 'Followed by Burst Combo on the same target',
          effect: 'Deals 9 damage and applies 3 Vulnerable.' },
        { name: 'Burst Combo',     type: 'Active', cost: 3,     cooldown: 6,  moveType: 'Physical', category: '4 Hits · Single Target · Unblockable / Dodgeable',
          condition: 'Targets whoever Crushing Strike hit last',
          effect: 'Deals 2.5 damage 4 times. Against a Vulnerable target the 4th hit deals 35% more and applies 2 Bleed and 2 Vulnerable.' },
        { name: 'Party Table',     type: 'Active', cost: 2,     cooldown: 4,  moveType: 'Physical', category: '8 Hits · Adjacent · Blockable / Dodgeable',
          condition: '',
          effect: 'Hits the main target and adjacent allies 8 times for 1.5 damage.' },
        { name: 'Barrage',         type: 'Active', cost: 2,     cooldown: 4,  moveType: 'Physical', category: '3 Hits · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 3.3 damage 3 times.' },
        { name: 'Tense Up',        type: 'Active', cost: 2,     cooldown: 6,  moveType: 'Physical', category: 'Utility · Self Buff · 4 Turns',
          condition: '',
          effect: 'Takes 20% less damage.' },
        { name: 'Endure',          type: 'Active', cost: 1,     cooldown: 5,  moveType: 'Physical', category: 'Utility · Self Buff · 2 Turns',
          condition: '',
          effect: 'Takes 25% less damage.' },
        { name: 'Strike',          type: 'Active', cost: 0,     cooldown: 0,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: 'Deals 5 damage.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',            items: ['Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector'] },
          { label: 'Weapons',          items: ['Timelocked Weapons'] },
          { label: 'Weapon Modifiers', items: ['Arcanium Crystal', 'Tempurus Gem'] },
        ],
        notes: [
          'Can also drop Basic Scrolls (except Self Cure), droppable Blueprint Armours, and Weapon Arcanium Shards up to the Pure rarity.',
        ],
      },
    },

    'Shadeblade': {
      passives: [
        { name: 'Summon Only', description: "Can only be summoned by Metrom's Vessel. Has no exclusive drops." },
      ],
      learns: [
        { name: 'Shade Slash', type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          condition: '',
          effect: '30 base damage. Applies 1 Sunder and steals 1 energy if the attack is not blocked or dodged.' },
      ],
    },

    'Slime King': {
      passives: [
        { name: 'Can Dodge', description: 'This enemy can dodge attacks.' },
      ],
      learns: [
        { name: 'Slime Creation',   type: 'Active', cost: 1, cooldown: 10, moveType: 'Poison',   category: 'Summon',
          effect: 'Summons a Slime with 15 HP and all Slime skills.' },
        { name: 'Crush',            type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deal damage.' },
        { name: 'Poison Eruption',  type: 'Active', cost: 2, cooldown: 5,  moveType: 'Poison',   category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deal damage. Applies 3 Poison.' },
        { name: 'Scalding Spray',   type: 'Active', cost: 2, cooldown: 3,  moveType: 'Poison',   category: 'Single Hit · AoE · Blockable',
          effect: 'Deal damage. Applies 3 Poison and 2 Burn.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',   items: ['Gelat Band'] },
          { label: 'Weapons', items: ['Slimy Buckler'] },
        ],
        notes: ['Can drop Weapon Arcanium Shards up to Pure rarity, all Basic Scrolls and blueprints.'],
      },
    },

    'Carnis': {
      passives: [
        { name: 'HP Regeneration', description: 'Regenerates 5 HP per turn.' },
        { name: 'Energy Surge',    description: 'Has a chance to gain 2 energy instead of 1 per turn.' },
      ],
      learns: [
        { name: 'Lesser Heal',     type: 'Active', cost: 2, cooldown: 0, moveType: 'Nature',   category: 'Healing',
          effect: 'Heals ~5% of max HP.' },
        { name: 'Tense Up',        type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Buff',
          effect: 'Grants 30% True Damage Reduction.' },
        { name: 'Strike',          type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deal damage.' },
        { name: 'Triple Stab',     type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Multihit · Single Target · Blockable / Dodgeable',
          effect: 'Deal damage.' },
        { name: 'Rending Barrage', type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Multihit · Single Target · Blockable',
          effect: 'Deal damage. Deals an extra hit if the target has the Bleed status effect.' },
        { name: 'Bloody Burst',    type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Multihit · AoE · Blockable',
          effect: 'Deal damage.' },
        { name: 'Blood Eruption',  type: 'Active', cost: 3, cooldown: 0, moveType: 'Magic',    category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deal damage. Applies 5 Bleed.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Tear Blood Crystal'] },
        ],
        notes: ['Can drop Weapon Arcanium Shards up to Pure rarity, all Basic Scrolls and blueprints.'],
      },
    },

    'White Bunny': {
      passives: [
        { name: 'Regeneration',     description: 'Regenerates 4 HP per turn.' },
        { name: 'Locked And Loaded', description: 'Unknown effect.' },
        { name: '???',              description: 'When the bunny dodges a hit, it gains 2(?) energy.' },
      ],
      learns: [
        { name: 'Hop Kick',     type: 'Active', cost: 1, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 6 damage.' },
        { name: 'Craze Frenzy', type: 'Active', cost: 4, cooldown: 9, moveType: 'Physical', category: 'Multihit (x10) · Single Target · Blockable / Dodgeable',
          effect: 'Deals 1×10 damage.' },
      ],
      loot: { categories: [], notes: [] },
    },

    'Sand Bunny': {
      passives: [],
      learns: [
        { name: 'Hop Kick',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: '' },
        { name: "Sand Em' Home", type: 'Active', cost: 4, cooldown: 0, moveType: 'Physical', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 20 damage.' },
      ],
      loot: { categories: [], notes: [] },
    },

    'Magmatic Bunny': {
      passives: [],
      learns: [
        { name: 'Hop Kick',          type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: '' },
        { name: 'Earful of Magma',   type: 'Active', cost: 3, cooldown: 0, moveType: 'Fire',     category: 'Single Hit · Single Target · Unblockable / Undodgeable',
          effect: 'Applies Burning and Vulnerable.' },
      ],
      loot: { categories: [], notes: [] },
    },

    'Malevolent Bunny': {
      passives: [],
      learns: [
        { name: 'Hop Kick',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: '' },
        { name: 'Black Warren', type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Summon',
          effect: 'Summons another Malevolent Bunny with half the summoner\'s current max HP.' },
      ],
      loot: { categories: [], notes: [] },
    },

    'Gigapascha': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 8 HP per turn.' },
        { name: 'Form Swap (?)', description: 'Ravenous Form — does something. Triggers once below ~60% max HP.' },
      ],
      learns: [
        { name: 'Devastating Hop', type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 25 damage.' },
        { name: 'Shell Supreme',   type: 'Active', cost: 2, cooldown: 9, moveType: 'Holy',     category: 'Single Target · Unblockable / Undodgeable',
          effect: '' },
        { name: "Easter's Morning", type: 'Active', cost: 5, cooldown: 0, moveType: 'Holy',    category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 50 damage.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Rabbit Pelt', 'Egg Shelmet', 'Chocolate Egg', 'Party Egg', 'Gleaming Carrot', "Rabbit's Foot"] },
        ],
        notes: [],
      },
    },

    'Frosted Slime': {
      passives: [
        { name: 'Energy Chance', description: 'Has a chance to gain an extra energy on its turn.' },
      ],
      learns: [
        { name: 'Frosty Smack', type: 'Active', cost: 0, cooldown: 0, moveType: 'Ice', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 5 damage.' },
        { name: 'Frost Spit',   type: 'Active', cost: 2, cooldown: 2, moveType: 'Ice', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 7.3 damage. Applies 2 Cold to the target.' },
        { name: 'Present',      type: 'Active', cost: 3, cooldown: 4, moveType: 'Ice', category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Does one of two effects: deals 11 damage to the target, or heals the target 10(?) HP (this heal will remove Overheat stacks).' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Snorb', 'Elementary Resonance', 'Frosty Topper'] },
        ],
        notes: ['Drops 2 Crystallized Joy (4 if Corrupted).', 'Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Joyous Spirit': {
      passives: [
        { name: '?', description: 'Unknown.' },
      ],
      learns: [
        { name: '?', type: 'Active', cost: 0, cooldown: 0, moveType: '?', category: '?', effect: 'Unknown.' },
        { name: '?', type: 'Active', cost: 0, cooldown: 0, moveType: '?', category: '?', effect: 'Unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Snorb', 'Elementary Resonance', 'Frosty Topper'] },
        ],
        notes: ['Drops 2 Crystallized Joy (4 if Corrupted).', 'Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Thief': {
      passives: [
        { name: 'Random Race', description: 'Spawns with a random Race (cosmetic only). Cannot spawn with Obtainable or 1% Races.' },
      ],
      learns: [
        { name: 'Strike', type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 5 damage.' },
        { name: 'Stab',   type: 'Active', cost: 1, cooldown: 2, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 6 damage. Applies 2 Bleed. Has a 40% extra chance to crit. The enemy can "fail the QTE" for this move.' },
        { name: 'Steal',  type: 'Active', cost: 2, cooldown: 1, moveType: 'Physical', category: 'Single Target · Dodgeable',
          effect: 'Steals 15% of your money. Gives stolen money to the killer on death.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Shattered Clockhand', 'The Biggest Pebble', 'Arbusta Tear'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Slime': {
      passives: [],
      learns: [
        { name: 'Smack',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 6 damage.' },
        { name: 'Acid Spit', type: 'Active', cost: 2, cooldown: 4, moveType: 'Poison',   category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 4 damage. Applies 2 Poison.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Slime Chunk'] },
          { label: 'Gears',       items: ['The Biggest Pebble', 'Arbusta Tear'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Grass Spirit': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 1 HP per turn.' },
      ],
      learns: [
        { name: "Nature's Embrace", type: 'Active', cost: 2, cooldown: 4, moveType: 'Nature',   category: 'Healing · AoE',
          effect: 'Heals self and allies for 40% of their max HP.' },
        { name: 'Grass Bolt',       type: 'Active', cost: 0, cooldown: 0, moveType: 'Nature',   category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 6 damage.' },
        { name: 'Vine Trap',        type: 'Active', cost: 3, cooldown: 7, moveType: 'Physical', category: 'Single Target · Dodgeable',
          effect: 'Applies 3 Stun and 2 Crippling.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Arbusta Tear', 'Forest Charm'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Zombie Mushroom': {
      passives: [],
      learns: [
        { name: 'Shroom Punch', type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 5 damage.' },
        { name: 'Poison Spew',  type: 'Active', cost: 2, cooldown: 5, moveType: 'Poison',   category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 2 damage. Applies 2 Poison.' },
        { name: 'Spore Strike', type: 'Active', cost: 2, cooldown: 4, moveType: 'Poison',   category: 'Multihit (x2) · Single Target · Dodgeable',
          effect: 'Deals 5 damage then 6 damage. Applies 1 Stunned and 2 Blinded on the second hit.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Mushroom Cap'] },
          { label: 'Gears',       items: ['Arbusta Tear', 'Spore Root'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Sand Elemental': {
      passives: [],
      learns: [
        { name: 'Sand Blast',  type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 8 damage.' },
        { name: 'Sandscreen',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 7 damage. Applies 2 Blind. Also applies 2 Weakened if the target is already Blind.' },
        { name: 'Dust Bomb',   type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 18 damage. Applies 2 Vulnerable.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Sand Core'] },
          { label: 'Gears',       items: ['Crystal Sphere'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Desert Bandit': {
      passives: [
        { name: 'Random Race', description: 'Spawns with a random Race and gains its first Move. Cannot spawn with Obtainable or 1% Races.' },
      ],
      learns: [
        { name: 'Sand Blade',       type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 8 damage.' },
        { name: 'Scimitar Impale',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 11 damage. Applies 4 Bleed if the attack is not blocked or dodged.' },
        { name: 'Dust Implode',     type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Deals 5 damage. Applies 3 Crippled and places a bomb on the target. The bomb explodes after 2 turns dealing 15 damage. The bomb is not applied if the attack is blocked or dodged.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Spiked Steel Ball'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Stray Sandstorm': {
      passives: [],
      learns: [
        { name: 'Dust Pulse',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 7 damage.' },
        { name: 'Sand Reform',    type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Buff · Self',
          effect: 'Applies 2 Weakened and 2 Vulnerable to self. Heals all allies for 10% of their max HP. Grants all allies 5% HP regen for 4 turns.' },
        { name: 'Sand Meteor',    type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Spawns a large meteor. After 3 turns it crashes down, dealing damage and applying 2 Weakened.' },
        { name: 'Swirling Storm', type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Buff · AoE',
          effect: 'Grants all allies 13% melee damage reflection for 5 turns.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Restless Fragment'] },
          { label: 'Gears',       items: ['Dust Storm', 'Ramizcan Idol', 'Grain Of Balance'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Sand Golem': {
      passives: [
        { name: 'Regeneration',   description: 'Regenerates 2 HP per turn.' },
        { name: 'Crushing Force', description: 'Deals 75% damage instead of 50% when an attack is blocked.' },
      ],
      learns: [
        { name: 'Smash',        type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 10 damage.' },
        { name: 'Dust Burst',   type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Multihit · Single Target · Dodgeable',
          effect: 'Deals 6 damage per hit. Applies 1 Stun if the target is Blind.' },
        { name: 'Core Rage',    type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Buff · Self',
          effect: 'Applies Heavy Stun to self. On the next turn gains 40% Damage Buff, 15% Damage Reduction, and 2 HP regen. Can be cancelled if enough damage is dealt before the Stun ends. Stackable.' },
        { name: 'Sand Eruption', type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Single Hit · AoE · Dodgeable',
          effect: 'Deals 22 damage. Applies 4 Crippled, 2 Weakened, and 1 Vulnerable to all players hit.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Golem Rune Core', 'Stone Brand', 'Band of Crushing Force'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Fog Spirit': {
      passives: [],
      learns: [
        { name: 'Fog Spread',       type: 'Active', cost: 0, cooldown: 0, moveType: 'Nature', category: 'Single Hit · AoE · Dodgeable',
          effect: 'Deals 7 damage.' },
        { name: 'Airborne Toxins',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Poison', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 7 damage.' },
        { name: 'Haze Reflection',  type: 'Active', cost: 3, cooldown: 0, moveType: 'Nature', category: 'Buff · Self',
          effect: 'Reflects all damage back to the dealer for 3 turns.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Haze Chunk'] },
          { label: 'Gears',       items: ['Shard of Blight', 'Expedite Anklet'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Venom Shroom': {
      passives: [
        { name: 'Poison Absorption', description: 'Poison element attacks heal instead of deal damage.' },
      ],
      learns: [
        { name: 'Poison Breath', type: 'Active', cost: 0, cooldown: 0, moveType: 'Poison', category: 'Single Hit · Single Target · Blockable',
          effect: 'Deals 6 damage. Applies 3 Poison.' },
        { name: 'Toxic Burst',   type: 'Active', cost: 2, cooldown: 0, moveType: 'Poison', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Charge attack — on the next turn deals damage. If the target has Poison, applies 2 Cursed. Cancels if Venom Shroom is below 50% HP.' },
        { name: 'Poison Spikes', type: 'Active', cost: 2, cooldown: 0, moveType: 'Poison', category: 'Buff · Self',
          effect: 'Grants melee damage reflection (inconsistent).' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Mushroom Cap'] },
          { label: 'Gears',       items: ['Wicked Crown'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Cursed Corpse': {
      passives: [
        { name: 'Random Race', description: 'Spawns with a random Race and gains its first Move. Cannot spawn with Obtainable or 1% Races.' },
      ],
      learns: [
        { name: 'Toxic Claw',   type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 9 damage. Applies 2 Poison.' },
        { name: 'Cursed Blow',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Hex',      category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Deals 16 damage. Applies 2 Hex.' },
        { name: 'Soul Curse',   type: 'Active', cost: 2, cooldown: 0, moveType: 'Hex',      category: 'Buff · Self',
          effect: 'Heals 5% HP and becomes immune to the last damage type received. Can only be immune to one type at a time.' },
        { name: 'Blooming Hex', type: 'Active', cost: 3, cooldown: 0, moveType: 'Hex',      category: 'Debuff · AoE',
          effect: 'Only usable when a target is below 50% HP. Applies 2 Weakened and 2 Crippled. When any player attempts to heal, applies 2 Heavy Stun and 1 Sundered.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Cursed Brand', 'Coagulated Finger Nail', 'Shard of Blight', "Traveler's Lamp"] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Cess Horror': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 2 HP per turn.' },
      ],
      learns: [
        { name: 'Imbued Strike',        type: 'Active', cost: 0, cooldown: 0, moveType: 'Dark', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 12 damage. Applies 1 Weakened.' },
        { name: 'Cursed Skewer',        type: 'Active', cost: 2, cooldown: 0, moveType: 'Hex',  category: 'Single Hit · Single Target · Unblockable / Undodgeable',
          effect: 'Deals 11 damage. Applies 2 Sundered.' },
        { name: 'Darkness Infliction',  type: 'Active', cost: 2, cooldown: 0, moveType: '?',    category: 'Debuff · AoE',
          effect: 'Clears all status effects from self. Applies 2 Vulnerable to all players in the fight.' },
        { name: 'Hex Corridor',         type: 'Active', cost: 0, cooldown: 0, moveType: '?',    category: '?',
          effect: 'Unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Rot Core'] },
          { label: 'Gears',       items: ['Sanguine Fang'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Lava Crab': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 2 HP per turn.' },
      ],
      learns: [
        { name: 'Lava Spit', type: 'Active', cost: 0, cooldown: 0, moveType: 'Fire', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 10 damage. Has a chance to apply 2 Burning.' },
        { name: 'Lava Bomb', type: 'Active', cost: 2, cooldown: 0, moveType: 'Fire', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 10 damage. Applies 2 Weakened.' },
        { name: 'Lava Pool', type: 'Active', cost: 3, cooldown: 0, moveType: 'Fire', category: 'Buff · Self',
          effect: 'Places a pool under the caster. All melee attacks against the caster deal 15 damage back to the attacker and apply 4 Burning.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Imperial Headband', 'Magma Charm', 'Molten Carapace'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Magma Golem': {
      passives: [
        { name: 'Crushing Force', description: 'Blocked attacks deal 75% damage instead of 50% of their original damage.' },
      ],
      learns: [
        { name: 'Lava Crush',    type: 'Active', cost: 0, cooldown: 0, moveType: 'Fire', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 12 damage. Always applies 1 Burning, including on dodge.' },
        { name: 'Lava Armor',    type: 'Active', cost: 1, cooldown: 0, moveType: 'Fire', category: 'Buff · Self',
          effect: 'Places armor on self. Shares a portion of melee damage taken with the attacker.' },
        { name: 'Magma Breath',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Fire', category: 'Multihit (x6) · Pseudo AoE · Unblockable / Undodgeable',
          effect: 'Deals 6 hits of 1.5 damage. Applies 2 Burning on the last hit.' },
        { name: 'Lava Domain',   type: 'Active', cost: 3, cooldown: 0, moveType: 'Fire', category: 'Debuff · AoE',
          effect: 'Applies 4 Vulnerable and 1 Hex to all opponents.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Vulcan Knuckle', 'Blazing Brand'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Star Slime': {
      passives: [
        { name: 'Damage Cap', description: 'Can only take up to 5 damage per turn. Metrom Amulet, Spiked Steel Ball, and a few other moves can bypass this.' },
      ],
      learns: [
        { name: 'Seeing Stars',   type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals damage. Has a chance to apply 1 Stun.' },
        { name: 'Acid Star',      type: 'Active', cost: 2, cooldown: 0, moveType: 'Poison',   category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals damage. Applies 3 Poison.' },
        { name: 'Crash Landing',  type: 'Active', cost: 3, cooldown: 0, moveType: 'Poison',   category: 'Single Hit · Single Target · Unblockable / Undodgeable',
          effect: 'Applies 2 Invisibility to self. On the next turn, launches a projectile dealing damage and applying 3 Poison and 3 Vulnerable.' },
      ],
      loot: {
        categories: [
          { label: 'Gears',         items: ['Crystalized Star'] },
          { label: 'Miscellaneous', items: ['Starslime Chunk', 'Astral Shards'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Goblin': {
      passives: [
        { name: 'Base Class', description: 'Spawns with a random Base Class and gains all of its moves.' },
      ],
      learns: [
        { name: 'Strike', type: 'Active', cost: 0, cooldown: 0,  moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 5 damage.' },
        { name: 'Rally',  type: 'Active', cost: 2, cooldown: 30, moveType: 'Physical', category: 'Summon',
          effect: 'Summons a Goblin. The summoned Goblin cannot summon another Goblin, and disappears when the summoner dies.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Parasitic Leech'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Gon': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 2 HP per turn.' },
      ],
      learns: [
        { name: 'Strike',           type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Unknown.' },
        { name: 'Caustic Backhand', type: 'Active', cost: 0, cooldown: 1, moveType: 'Poison',   category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Applies 2 Vulnerable and 4 Poison on hit.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Crystalized Star'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Thanasludd': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 2 HP per turn.' },
      ],
      learns: [
        { name: 'Rotting Bash',     type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Applies 1 Weakened on hit.' },
        { name: 'Inflame',          type: 'Active', cost: 1, cooldown: 4, moveType: 'Fire',     category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Applies 5 Vulnerable and 3 Burn on hit.' },
        { name: 'Unraveling Flesh', type: 'Active', cost: 1, cooldown: 8, moveType: '?',        category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Crystalized Star'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Night Raider': {
      passives: [
        { name: 'Random Race', description: 'Spawns with a random Race and gains its first Move. Cannot spawn with Obtainable or 1% Races.' },
      ],
      learns: [
        { name: 'Sandcleaver',       type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 10 damage.' },
        { name: 'Pocket Quicksand',  type: 'Active', cost: 1, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Deals 6 damage. Applies 4 Blind on hit.' },
        { name: 'Dust Implode Alter',type: 'Active', cost: 1, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Deals 5 damage. Applies 3 Crippled and places a bomb on the target. The bomb explodes after 3 turns dealing 20 damage.' },
        { name: 'Scimitar Impale',   type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 16 damage. Applies 4 Bleed if not blocked or dodged.' },
        { name: 'Thousand Nights',   type: 'Active', cost: 3, cooldown: 0, moveType: 'Physical', category: 'Multihit (x4) · Single Target · Unblockable / Undodgeable',
          effect: 'Applies 1 Heavy Stun to self. On the next turn, dashes to target and lands 4 hits of damage. Applies 4 Bleed.' },
      ],
      loot: {
        categories: [],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Duneguard': {
      passives: [
        { name: 'Regeneration', description: 'Regenerates 4 HP per turn.' },
      ],
      learns: [
        { name: 'Clobber',        type: 'Active', cost: 0, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 14 damage.' },
        { name: 'Sand Castling',  type: 'Active', cost: 0, cooldown: 0, moveType: '?',        category: '?',
          effect: 'Unknown.' },
        { name: 'Desert Pierce',  type: 'Active', cost: 2, cooldown: 0, moveType: 'Physical', category: 'Single Hit · Single Target · Dodgeable',
          effect: 'Deals 15 damage. Applies 1 Stun to itself, and 3 Crippled and 3 Vulnerable to the target.' },
      ],
      loot: {
        categories: [
          { label: 'Gears', items: ['Desert Escutcheon'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Sentient Darkness': {
      passives: [
        { name: 'Weakening', description: 'The less HP it has, the less damage it deals.' },
      ],
      learns: [
        { name: 'The End is Nigh', type: 'Active', cost: 0, cooldown: 0, moveType: 'Dark', category: 'Intimidation',
          effect: 'Currently does nothing — allows you to attack first.' },
        { name: 'Doom',           type: 'Active', cost: 0, cooldown: 0, moveType: 'Dark', category: 'Single Hit · Single Target · Blockable / Dodgeable',
          effect: 'Deals 75 damage.' },
        { name: 'Thread Fate',    type: 'Active', cost: 2, cooldown: 0, moveType: 'Dark', category: 'Single Hit · AoE · Unblockable / Undodgeable',
          effect: 'Deals 65 damage. Applies 3 Vulnerable.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients', items: ['Rot Core'] },
          { label: 'Gears',       items: ['Cursed Brand', 'Shard of Blight'] },
        ],
        notes: ['Also drops a Whistle.', 'Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },

    'Ptoruco': {
      passives: [
        { name: '?', description: 'Unknown.' },
      ],
      learns: [
        { name: '?', type: 'Active', cost: 0, cooldown: 0, moveType: '?', category: '?', effect: 'Unknown.' },
        { name: '?', type: 'Active', cost: 0, cooldown: 0, moveType: '?', category: '?', effect: 'Unknown.' },
      ],
      loot: {
        categories: [
          { label: 'Ingredients',   items: ['Rot Core'] },
          { label: 'Miscellaneous', items: ['Warbing Whistle'] },
        ],
        notes: ['Can drop all Basic Scrolls except Self Cure.', 'Can drop any droppable Blueprint Armors.', 'Can drop Weapon Arcanium Shards up to Pure rarity.'],
      },
    },
  };

  /* ── Mark (Petent) data ─────────────────────────────────────────────────── */
  const MARK_DATA = {
    'Petent': {
      innatePassives: [
        { name: 'Step 1 — Exploration',  description: 'Visit every location and kill every enemy and boss in the game (with a few exclusions — see the checklist). After completing this, holding a Void Key will make it glow bright pink.' },
        { name: 'Step 2 — Void Trials',  description: 'Hold a Void Key (only required for the first tier) and jump into the void in <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera Town</button>, <button class="enc-desc-link" data-enc-nav="Waving Sands">Waving Sands</button>, and <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot</button>. Defeat the enemy of each void trial to receive a Soul Quiver.' },
        { name: 'Step 3 — Quests',       description: 'Complete every quest in the game (with a few exclusions — refer to the spreadsheet).' },
        { name: 'Step 4 — Soul Vault Wipe', description: 'Place a Void Key inside your Soul Vault, then wipe by any means. If all previous steps were completed correctly, your Petent tier will increase.' },
      ],
      learns: [
        { name: 'Tier 1 — Rima', type: 'Passive',
          effect: 'Grants the item "Rima". Hold it out and say a location name to open a portal — you and your party can travel through it.\n\nLocations unlocked per trial:\n• Zombie Mushroom Trial → <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera</button>\n• Sand Golem Trial → <button class="enc-desc-link" data-enc-nav="Old Ruins">Ruins</button>, <button class="enc-desc-link" data-enc-nav="Sanctuary of Blades">Blades</button>, <button class="enc-desc-link" data-enc-nav="Mount Thul">Volcano</button>\n• Cursed Corpse Trial → <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot</button>, <button class="enc-desc-link" data-enc-nav="Westwood Heart">Westwood</button>, <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button>\n\nIt also gives a passive buff that depends on where you are:\n• The Crossing, Icerift Approach: Mulligan against a killing hit\n• Waving Sands, Handaconda: 5% chance to dodge attacks\n• Mount Thul, Yar\'Thul: 10% DR against Fire moves, lava immunity\n• Deeproot, Metrom\'s Vessel: 15% more drops\n• Cessgrounds, Thorian: Cursed is 10% weaker, 20% less cess anomaly damage\n• Deeproot Depths: falling into the void takes you back to the start, less void damage\n• Withered Grove: 20% more corruption gain\n• Tundra Outskirts: Cold builds up half as fast' },
        { name: 'Tier 2 — Conisura', type: 'Active', cost: 3, cooldown: 10, moveType: 'Magic', damage: 5, scaling: 'STR/75 + ARC/75',
          effect: 'Opens a rift on an enemy that swallows half of every negative status on them, then explodes.\n\nBase damage: 5, plus 4 per different effect, up to 10 of them. Hexed counts for double.' },
        { name: 'Tier 3 — Dominioneer', type: 'Passive',
          effect: 'Conisura stores the debuffs it swallows. After using it, a menu lets you turn them into a buff of your choice:\n\n• 10-24 debuffs: tier 1\n• 25-49 debuffs: tier 2\n• 50 or more: tier 3\n\nBuffs (tier 1 / 2 / 3):\n• +10 / 20 / 30% damage\n• +10 / 20 / 30% DR\n• +10 / 20 / 30% speed\n• +10 / 20 / 30% crit chance\n• 1 / 2 / 3 energy\n\nIt also opens every Rima location at once, and they stay through a wipe.' },
      ],
    },
    'Venia': {
      innatePassives: [
        { name: 'Step 1 — Midas Enchant',       description: 'Obtain the Midas enchant.' },
        { name: 'Step 2 — Sell Lesser Artifacts', description: 'Sell Resplendent Essence, Memory Fragment, Soul Dust, Lineage Shard, and Phoenix Tear in any order. If done correctly you will receive a Soul Quiver. You do not need 50k gold while doing this step.' },
        { name: 'Step 3 — 50k Gold',             description: 'Accumulate 50,000 gold.' },
        { name: 'Step 4 — Artifact Sacrifice',   description: 'Sacrifice artifacts to each of the 4 Venia Orbs around the map. Each orb consumes 3 artifacts total. Only unbroken, wanted artifacts count — the artifacts each orb wants persist through all wipes.\n\nOrb Locations (2 of 4 known):\n• <button class="enc-desc-link" data-enc-nav="Caldera Town">Caldera</button> Orb — near the Fists base class trainer at spawn\n• Blades Orb — outside the Blades of the World location, on the path between the two sides of the ravine\n\nAccepted artifacts by source:\n• Lesser Artifacts: Memory Fragment, Soul Dust, Lineage Shard, Phoenix Tear, Resplendent Essence, Void Key, Echo Shard\n• Yar\'thul drops: Reality Watch, Narthana\'s Sigil, Shifting Hourglass\n• Thorian drops: Dark Sigil, Metrom\'s Amulet, Stellian Core\n• Metrom\'s Vessel / Other: Chaos Orb, Skyward Totem' },
        { name: 'Step 5 — Wipe',                 description: 'Wipe while still holding the Midas enchant and 50k gold on you. If all previous steps were completed correctly, your Venia tier will increase.' },
      ],
      learns: [
        { name: 'Tier 1 — Muto', type: 'Passive',
          effect: 'Opens a shop of rare items: selling gives Primal Essence, buying costs it. It now covers every pseudo artifact, boss artifact and boss weapon (no event weapons).\n\nEvery item starts locked. Selling one copy of it in the Muto shop on the slot with Venia unlocks it for good.\n\nItems sell for a share of their buy price by tier. For an item that rolls T2-T5: T2 10%, T3 15%, T4 20%, T5 25%, T6 50%, unidentified 20%.' },
        { name: 'Tier 2 — Permuth', type: 'Active', duration: 3,
          effect: 'A Bonus Action: it does not end your turn. Pick one, each lasting 3 turns:\n\n• 500 gold: +40% to a random stat, leaning towards the ones you invested in (5 turn cooldown)\n• 2,000 gold: +30% to a stat of your choice (8 turn cooldown)\n• 1,250 gold: +15% to all your stats (10 turn cooldown)' },
        { name: 'Tier 3 — Venian', type: 'Passive',
          effect: 'You get more gold at the end of a fight than before the Winter update.\n\nVenian Coffer: stores up to 50,000 gold for Permuth, used before your own gold. It survives death and wipes, but cannot be taken back out.' },
      ],
    },
    'Astra': {
      innatePassives: [
        { name: 'Step 1 — Materials',         description: 'Obtain 5 Astral Shards, a Stellian Core, and 15,000 gold.' },
        { name: 'Step 2 — Celestial Emblem',  description: 'Go to <button class="enc-desc-link" data-enc-nav="The Forgotten Sanctum">The Forgotten Sanctum</button> and talk to El\'heith. He will craft the Celestial Emblem for you using the materials from Step 1.' },
        { name: 'Step 3 — Enemy Kills',       description: 'Defeat the following enemies while the Celestial Emblem is equipped. The player with Celestial Emblem must be the one who initiates the fight.\n\n• Astral: Star Slime\n• Crossing: Goblin, Thanasludd, Gon\n• Desert: Night Raider, Duneguard\n• Deeproot: Sentient Darkness, Ptoruco' },
        { name: 'Step 4 — Defeat Arkhaia',    description: 'Defeat Arkhaia while you have the Celestial Emblem equipped. Either you or someone with Celestial Emblem must initiate the fight.' },
        { name: 'Step 5 — Wipe',              description: 'Wipe while the Celestial Emblem is equipped. If all previous steps were completed correctly, your Astra tier will increase.' },
      ],
      learns: [
        { name: 'Tier 1 — Starborn', type: 'Passive',
          effect: 'Critting or applying debuffs gives you stars, up to 8. Your other Astra moves spend them. Your stars now show in the UI next to Corrupt Energy.' },
        { name: 'Tier 2 — Edo', type: 'Active',
          effect: 'Spends stars on a buff for you and all your allies. Only one can be active at a time:\n\n• 2 stars: +10% speed for 3 turns (3 turn cooldown)\n• 3 stars: +15% DR for 3 turns (6 turn cooldown)\n• 5 stars: +10% flat enchant proc chance for 3 turns (6 turn cooldown)\n• 6 stars: cleanses basic debuffs (6 turn cooldown)\n• 8 stars: 20% heal for the team (8 turn cooldown)' },
        { name: 'Tier 3 — Utor', type: 'Active', cooldown: 6,
          effect: 'Spends all your stars on one effect for yourself. The more stars, the stronger it is: tier 1 from 1, tier 2 from 4, tier 3 at 8.\n\n• Heal: 10 / 20 / 30% HP\n• Energy: 2 / 3 / 4\n• Both: 5% HP and 1 energy / 10% HP and 1 energy / 15% HP and 2 energy' },
      ],
    },
    'Tempurus': {
      innatePassives: [],
      learns: [
        { name: 'Tier 1 — World Chronos', type: 'Passive',
          effect: 'Paradoxical Plication: dodging, a perfect QTE, taking or dealing damage, or doing an action records its time in a Temporal Anchor. You hold up to 6, each for 12 turns. Tiers 2 and 3 spend them. If you would die, 3 can be sealed for good to save you, or they serve as an execution threshold, up to 7.5% on bosses and 35% on enemies.\n\nSpace Time Space: creates a World Time key and opens the World Time Space for everyone within 100 studs. It heals you to full, starts your next combat at max energy and prevents encounters while it is held. You can meditate in it.' },
        { name: 'Tier 2 — Retrograde', type: 'Active', cooldown: 16, damage: 6, scaling: 'ARC/80 + SPD/80',
          effect: 'Needs at least 3 Temporal Anchors. Stops the combat for 2 turns (3-4 Anchors) or 3 turns (5-6 Anchors). Meanwhile you can cleanse negative statuses, return your HP to what it was at the start of the fight, gain max energy, or damage all enemies.\n\nBase damage: 6, plus 3 per Anchor.' },
        { name: 'Tier 3 — Speaker of Eras', type: 'Passive',
          effect: 'In the first 10 turns of a fight you deal between -5% and +15% bonus true damage. In the next 10 turns, rewards are doubled. After 30 turns you regenerate +1 energy, and your energy cap shifts between -1 and +2. Then it starts over. It runs 5 times as fast in the World Time Space.' },
        { name: 'Tier 3 — Soul Time and Shatter', type: 'Active',
          effect: 'Needs 6 Anchors. Your cooldowns go down by 2 for 3 turns, then up by 2 for 3 turns. If you choose not to use a skill meanwhile, you create a body double with half your Anchors, half your skills at random and half your max energy. It fights as a summon with your stats, gears and health, and what it has left comes back to you.\n\nSpeaker of Eras does not work until this is off cooldown again.' },
      ],
    },
    'Ferrea': {
      innatePassives: [],
      learns: [
        { name: 'Tier 1 — Blade Lineage', type: 'Passive',
          effect: '+2.5% damage and outgoing healing for each Blade on the field; dual wielding counts as two. It gets 25% less effective for every 10 Blades, down to 25%. At tier 3 your allies share it.' },
        { name: 'Tier 1 — Soulformed Steel', type: 'Active', cost: 0, cooldown: 15, duration: 3,
          effect: 'Switch to another Blade from your inventory for 3 turns, using its effects, stats and shards.' },
        { name: 'Tier 2 — Unison Raid', type: 'Active', cost: 2, cooldown: 12,
          effect: 'A Bonus Action. You and your Blade-wielding allies Strike the target up to 5 times in total, you first if the count is uneven. Each one counts as a normal Strike.\n\nA Swordmancer gets 1 energy back and strikes with Aria, hitting everyone up to 5 times, and calls Broken Blades to the field: 3 plus the number of enemies.' },
        { name: 'Tier 2 — Master of Shards', type: 'Passive',
          effect: 'Add or remove weapon shards anywhere, for free. At tier 3 you can merge weaker shards into stronger ones.' },
        { name: 'Tier 3 — Eonic Perspicacity', type: 'Active', cost: 2, cooldown: 10,
          effect: 'On yourself: 10% of your highest stat is added to your 3 lowest stats. On an ally: they gain 10% of their highest stat, and 5% of the median of yours. The target also gets your Blade Lineage bonus, or a 50% boost to it if that is you.\n\nA Swordmancer adds 5% of the highest stat to all 5 stats, heals the ally for the stats given, and calls 5 Broken Blades to the field.' },
        { name: 'Tier 3 — Expert Learning', type: 'Passive',
          effect: 'Teleport to your super class trainer at any time.' },
      ],
    },
  };

  /* ── Significant NPC groups & data ─────────────────────────────────────── */
  const NPC_GROUPS = [
  ];

  const NPC_DATA = {
    'Hythera, Goddess of Fire': {
      role: 'Goddess of Fire',
      desc: '"I SEE, YOU SEEM TO HAVE PASSED MY TRIAL."',
      notes: ['Gives the Inferno Enchant when interacted with after completing her trial.'],
    },
    'Narthana, Goddess of Life': {
      role: 'Goddess of Life',
      desc: '"Ah, what an interesting lightmarked that\'s found their way here. Say… are you interested in a piece of my power?"',
      notes: ['Gives the quest to obtain the Lifesong Enchant.'],
    },
    'Lodyssa, God of Wealth': {
      role: 'God of Wealth',
      location: 'Calderan Tavern',
      desc: 'Lodyssa is the God of Wealth and the deity responsible for the Midas Enchant and the Venia Mark.\n\nGives you the quest to obtain the Midas Enchant. You need to fight Yar\'thul on that slot before being able to obtain the quest.',
      notes: ['Despite the feminine name, Lodyssa is male.'],
    },
    'Sierrka, God of Festivities': {
      role: 'God of Festivities',
      desc: 'Sierrka is the God of Festivities and Desire.\n\nWhen the winter solstice arrives on the continent of Astora, the God of Festivities works alongside Raphion to bring a season of giving to the mortal races.',
      notes: ['Appearances: Winter Solstice 2023, Winter Solstice 2025.'],
    },
    'Dead King': {
      desc: 'A corpse lays motionless on the throne…',
      notes: ['Has new dialogue if you possess the Reaper Enchant.'],
    },
    'Jyphar': {
      desc: '"I n-need help, please!"',
      notes: ['Part of the Cursed Enchant obtainment chain.'],
    },
    "El'heith": {
      desc: '"…? Hello there, I didn\'t see you. I\'m just enjoying the scenery, so don\'t mind me"',
      notes: ['Key NPC for the Astra Mark obtainment.'],
    },
    'The Dealer': {
      location: 'Caldera Town, Westwood Heart, and the Tavern in Waving Sands',
      desc: '"Here for some spelldraw I see? Alright then, state your bet. I won\'t do anything below 50."',
      notes: [
        'Allows you to bet gold in a game of Spelldraw — works like blackjack. Minimum bet: 50 gold.',
        'Hit — Draw another card; you can continue acting on your next turn.',
        'Stand — Keep your current cards and forfeit all future turns.',
        'Double — Draw one more card and match your original bet; forfeit all future turns. Doubles your reward if you win.',
        'Winning gives your gold back twofold. Winning via Double gives it back fourfold.',
      ],
    },
  };

  /* ── Covenant data ──────────────────────────────────────────────────────── */
  const COVENANT_DATA = {
    'Blades of the World': {
      innatePassives: [],
      learns: [
        { level: 1,  type: 'Passive', name: 'Mercenary',            quote: '', effect: 'Gain 50% more gold from guild requests and 3× the potion rewards.' },
        { level: 3,  type: 'Passive', name: 'Initiate Blade',       quote: '', effect: 'Grants access to the Blades questboard.' },
        { level: 5,  type: 'Passive', name: "Assassin's Cape",      quote: '', effect: 'Reward item.' },
        { level: 10, type: 'Active',  name: 'Gilded Strike',        quote: '', cost: 2, cooldown: 9, moveType: 'Holy', category: 'Attack', damage: 12, scaling: 'STR/75', effect: "Gain a portion of the enemy's HP in gold on hit. Increases to 190% with the Avarice passive. Does not work on bosses." },
        { level: 13, type: 'Passive', name: "Mercenary's Cape",     quote: '', effect: 'Reward item.' },
        { level: 15, type: 'Passive', name: 'Avarice',              quote: '', effect: 'Gain 30% more gold. The Mysterious Merchant respects you — roughly 30% discount and increased sell prices.' },
        { level: 20, type: 'Passive', name: 'Blessing of Survival', quote: '', effect: 'Grants Mulligan upon reaching 0 HP — survive 1 more turn with 0.1 HP.' },
      ],
    },
    'Way of Life': {
      innatePassives: [],
      learns: [
        { level: 1,  type: 'Passive', name: 'Gatherer',          quote: '', effect: 'Chance to get double the yield when collecting an ingredient.' },
        { level: 5,  type: 'Passive', name: 'Lifebound',         quote: '', effect: 'Gives 15% Outgoing Healing.' },
        { level: 7,  type: 'Passive', name: "Alchemist's Scarf", quote: '', effect: 'Reward item.' },
        { level: 10, type: 'Active',  name: 'Lesser Heal',       quote: '', cost: 2, cooldown: 6, moveType: 'Nature', scaling: 'Outgoing%', effect: 'Heals a target for a base amount. Scales with Outgoing Healing stat.' },
        { level: 13, type: 'Passive', name: 'Blindfold',         quote: '', effect: 'Reward item.' },
        { level: 15, type: 'Passive', name: 'Graced One',        quote: '', effect: 'Lesser Heal now heals for more.' },
        { level: 20, type: 'Passive', name: 'Blessing of Life',  quote: '', effect: 'Doubles all passive regen in fights and adds an additional 1% max HP regen per turn. Grants 1% max HP passive regen every 3 seconds out of combat.' },
      ],
    },
    'Church of Raphion': {
      innatePassives: [],
      learns: [
        { level: 0,  type: 'Active',  name: 'Bless',            quote: '', cost: 1, cooldown: 5, moveType: 'Holy', category: 'Support', scaling: 'Unknown', effect: 'Clears basic debuffs (Burn, Vulnerable, and others) from a target. Heals them for 2% per type of debuff cleansed.' },
        { level: 5,  type: 'Passive', name: 'Supporting Light', quote: '', effect: 'After buffing a target, recover some HP and gain a boost to Damage Reduction for 2 turns.' },
        { level: 10, type: 'Active',  name: 'Holy Light',       quote: '', cost: 2, cooldown: 5, moveType: 'Holy', category: 'Support', scaling: 'END/10', effect: 'Grants the target a 5% DR buff and regen for 4 turns, and a shield. No longer scales with % of max HP; it scales with Endurance at END/10. Dodging an attack still reduces the shield.' },
        { level: 15, type: 'Passive', name: 'Spreading Grace',  quote: '', effect: 'Meditating also gives one other party member +1 energy. Getting hit during your meditation creates a burst of healing for your team.' },
        { level: 20, type: 'Passive', name: 'Consecration',     quote: '', effect: 'Grants the ability to teleport to and host fights against Seraphon.' },
      ],
    },
    'Cult of Thanasius': {
      innatePassives: [],
      learns: [
        { level: 0,  type: 'Active',  name: 'Soul Absorb',        quote: '', cost: 1, cooldown: 4, moveType: 'Dark', category: 'Attack', damage: 2, scaling: 'N/A', effect: 'Deal 2 damage. Instantly kills the enemy if they have 5% or less max HP (2.5% for bosses) and the attack is not blocked or dodged. Blocked, dodged, or Dark-immune targets cannot be executed.' },
        { level: 5,  type: 'Passive', name: 'Internal Corruption', quote: '', effect: 'Killing enemies grants +2 energy. Summons only gain +1 energy from kills.' },
        { level: 10, type: 'Active',  name: 'Death Curtain',       quote: '', cost: 2, cooldown: 6, moveType: 'Dark', category: 'Attack', damage: '6×2', scaling: 'STR/75 + ARC/75', effect: 'Rains projectiles on the target and adjacent enemies. Heals 25% of max HP over 4 turns per enemy killed (capped at 2 enemies, 50% total) and grants 1 energy. Deals double damage against Cursed enemies.' },
        { level: 15, type: 'Passive', name: 'Dark Inversion',      quote: '', effect: 'Dark and Hex affinity attacks deal 10% less damage to you. If such an attack deals more than 20% of your max HP, gain 1 energy.' },
        { level: 20, type: 'Passive', name: 'Pact of Thanasius',   quote: '', effect: 'Grants the ability to teleport to and host fights against Arkhaia.' },
      ],
    },
  };

  /* ── Artifact data ──────────────────────────────────────────────────────── */
  /* obtainableFrom entries: { label, target } where target is the exact ENC_ITEMS name
     (Boss) or null for non-navigable sources (crafting, etc.)                          */
  const ARTIFACT_DATA = {
    'Reality Watch': {
      obtainableFrom: [
        { label: "Yar'thul", target: "Yar'Thul, The Blazing Dragon" },
      ],
      passives: [],
      moves: [
        { name: 'Chronos', cost: 0, cooldown: 12, type: 'N/A', category: 'Buff',
          effect: 'Saves your point in time for 3 turns, after which time reverts and your health and energy rewind. Will not revive you if you die within these 3 turns.' },
      ],
    },
    "Narthana's Sigil": {
      obtainableFrom: [
        { label: "Yar'thul", target: "Yar'Thul, The Blazing Dragon" },
      ],
      passives: [
        { name: 'Empathic Strike', effect: 'When healing 270 HP, will deal X dmg (scales on level) as well as heal X to allies.' },
      ],
      moves: [],
    },
    'Shifting Hourglass': {
      obtainableFrom: [
        { label: "Yar'thul",        target: "Yar'Thul, The Blazing Dragon" },
        { label: 'Seraphon',        target: 'Seraphon' },
        { label: "Metrom's Vessel", target: "Metrom's Vessel" },
      ],
      passives: [],
      moves: [
        { name: 'Sands Of Time', cost: 1, cooldown: 15, type: 'N/A', category: 'Buff',
          effect: 'Enter Heavy Stun for a turn. If Heavy Stun passes and you haven\'t lost 20% of your HP, gives 20% Dmg buff and DR.\n\nCapped at 5 uses per fight.' },
      ],
    },
    'Dark Sigil': {
      obtainableFrom: [
        { label: 'Thorian', target: 'Thorian, The Rotten' },
        { label: 'Arkhaia', target: 'Arkhaia' },
      ],
      passives: [
        { name: 'Dark Orb', effect: 'After applying 6 different instances of statuses towards opponents, shoot out a Dark Orb at them. Deals damage equal to LVL×2 and applies 2 Vulnerable and 2 Weakened to all opponents.' },
      ],
      moves: [],
    },
    'Metroms Amulet': {
      obtainableFrom: [
        { label: 'Thorian', target: 'Thorian, The Rotten' },
        { label: 'Arkhaia', target: 'Arkhaia' },
      ],
      passives: [
        { name: 'Overkill Wave', effect: 'When you kill an enemy, the overkill damage is used to scale an AoE attack that hits all enemies, bypassing reflects. Can crit.\n\nNote: Heals Metrom\'s Vessel if used in the raid and cannot damage Seraphon/Arkhaia.' },
      ],
      moves: [],
    },
    'Stellian Core': {
      obtainableFrom: [
        { label: 'Thorian',  target: 'Thorian, The Rotten' },
        { label: 'Seraphon', target: 'Seraphon' },
      ],
      passives: [
        { name: 'Stellian Empowerment', effect: 'Gives 30% Dmg buff and 15% Crit rate when active. Only activated if you are above 95% of your Max HP.' },
      ],
      moves: [],
    },
    'Chaos Orb': {
      obtainableFrom: [
        { label: "Metrom's Vessel", target: "Metrom's Vessel" },
      ],
      passives: [
        { name: 'Chaotic Cascade', effect: 'When applying a status, you have a 33% chance to apply another status, excluding Heavy Stunned, Fractured, Hex, Stunned, or any boss-exclusive status.\n\nNote: Can apply Ghostflame only if you have the Dullahan race.' },
      ],
      moves: [],
    },
    'Celestial Emblem': {
      obtainableFrom: [
        { label: "Crafted by El'heith (Forgotten Sanctum) — 5 Astral Shards, Stellian Core, 15,000 gold. Cannot be traded.", target: null },
      ],
      passives: [
        { name: 'Celestial Empowerment', effect: 'When fighting a Goblin, Night Raider, Sentient Darkness, Star Slime, or Arkhaia they will become empowered, gaining special effects for each respectively. You must be the one who starts the fight.' },
      ],
      moves: [],
    },
    "Heaven's Authority": {
      obtainableFrom: [
        { label: 'Seraphon', target: 'Seraphon' },
      ],
      passives: [],
      moves: [
        { name: 'Calling Light', cost: 3, cooldown: 9, type: 'N/A', category: 'Summon',
          effect: 'Randomly summon one of three Sheeas: Saint, Paladin, or Elementalist. Summons have 50 base HP, and their damage and health scale the same way as a Necromancer\'s Skeletons. They start with only Strike and Skyward Bolt. If you have their respective weapon type equipped, they gain all abilities of their Super Class.\n\nIf you are at or below 20% Max HP, summon 2 Sheeas instead of 1.' },
      ],
    },
    "Arkhaia's Visage": {
      obtainableFrom: [
        { label: 'Arkhaia', target: 'Arkhaia' },
      ],
      passives: [],
      moves: [
        { name: 'Infernal Pledge', cost: 1, cooldown: 8, type: 'Dark', category: 'Buff',
          effect: 'Creates a link with an enemy for 3 turns. While active, damage taken is shared with the target. (excludes self damage)' },
      ],
    },
    'Paranoxian Crux': {
      obtainableFrom: [
        { label: 'Handaconda', target: 'Handaconda' },
      ],
      passives: [
        { name: 'Crux Conversion', effect: 'When equipped, reduces your max HP by 75%. The removed HP is converted into Shield HP. Can stack with other sources of Shield HP.' },
      ],
      moves: [
        { name: 'Congeal Flesh', cost: 'X', cooldown: 6, type: 'Ice', category: 'Buff',
          effect: 'Restores 15(X)% of your Shield HP, where X is the amount of NRG consumed by the move.' },
      ],
    },
    'Ancient Insignia': {
      obtainableFrom: [
        { label: 'Handaconda', target: 'Handaconda' },
      ],
      passives: [
        { name: 'Shifting Stance', effect: 'Start with a random Stance. Stances switch randomly every 3 turns.\n\n• Paper — Gain 1 Resist for each debuff inflicted on you.\n• Rock — Gain 15% Damage Reduction.\n• Scissors — Gain 5 Energy.' },
      ],
      moves: [
        { name: 'Written in Stone', cost: 1, cooldown: 12, type: 'Physical', category: 'Buff',
          effect: 'Immediately switch your current Stance. The new stance lasts for 4 turns instead of 3.' },
      ],
    },

    /* ── Weapon Modifiers ──────────────────────────────────────────────── */
    'Arcanium Crystal': {
      obtainableFrom: [],
      passives: [],
      moves: [],
    },
    'temperus gem': {
      obtainableFrom: [
        { label: 'Seraphon',        target: 'Seraphon' },
        { label: 'Arkhaia',         target: 'Arkhaia' },
        { label: "Metrom's Vessel", target: "Metrom's Vessel" },
      ],
      passives: [
        { name: '', effect: 'Allows you to remove 1 shard from your weapon at the Shard NPC. You can choose which shard to remove and it will be returned to your inventory.' },
      ],
      moves: [],
    },

    /* ── Enchants ──────────────────────────────────────────────────────── */
    'Blessed': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks build up light within enemies. After 3 stacks it explodes, dealing 2% of the enemy\'s max HP and applying 2 Sundered. Cannot trigger twice in one turn.' },
      ],
      moves: [],
    },
    'Cursed': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a 16.6% chance to apply 3 stacks of one of: Cursed, Poisoned, Blinded, Sundered, Weakened, Vulnerable, or Burning.\n\nGrants immunity to Cess Anomalies in <button class="enc-desc-link" data-enc-nav="Cessgrounds">Cessgrounds</button> and removes Cess Horror from encounters in <button class="enc-desc-link" data-enc-nav="Deeproot Canopy">Deeproot Canopy</button>.\n\nIncreases damage by 30% against Cursed enemies or 20% against Sundered enemies. Does not stack — only the highest buff applies.' },
      ],
      moves: [],
    },
    'Frosted': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a ~16% chance to apply 2 Cold. Not increased by Icerind weapon, though Icerind itself can apply 2 Cold.\n\nCritical hits on Cold enemies cause a small AoE explosion (10 base damage, cannot execute targets, scales with damage modifiers). Triggers once per attack, then goes on cooldown.' },
      ],
      moves: [],
    },
    'Frost Burn (mod)': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a ?% chance to inflict Stun.\n\nAttacks have a ?% chance to increase damage dealt by 50%.\n\nOnly one effect can trigger per attack — Stun and the damage increase cannot proc simultaneously.' },
      ],
      moves: [],
    },
    'Hiemal': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a 25% chance to apply 2 Cold and 2 Weakened.\n\nAttacks have a 10% chance to apply 1 Stun.\n\nBoth proc chances are independent and can both trigger on the same attack.' },
      ],
      moves: [],
    },
    'Inferno': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a 25% chance to apply 3 Burning, even if the enemy dodges.\n\nAll attacks deal 20% more damage when Burn is applied, including the attack that inflicts Burning.' },
      ],
      moves: [],
    },
    'Ivory': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Gaining energy increases all your stats by 4% for 3 turns.' },
      ],
      moves: [],
    },
    'Lifesong': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'On hitting an enemy or healing an ally (Parasitic Leech lifesteal does not count), you have a ?% chance to trigger a 20% Incoming and Outgoing healing buff for 3 turns. Can only proc once per turn from an attack, and up to 3 times total per turn combined with heals.' },
      ],
      moves: [],
    },
    'Midas': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Increased drop rates (untested).\n\nGain gold on enemy death.\n\nAttacks have a 16.6% chance to deal 15% extra damage.\n\nEach proc also grants a 5% LCK buff for 2 turns, stacking up to 20% (4 stacks).' },
      ],
      moves: [],
    },
    'Reaper': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'On proc: boosts damage up to 25% based on the enemy\'s current HP. Also heals for 10% of damage dealt, excluding the Reaper damage boost.\n\nGrants regen per missing life (affected by Outgoing stat):\n• 1 life missing → 1% max HP/turn\n• 2 lives missing → 2% max HP/turn\n• 3 lives missing → 4% max HP/turn\n\nBonus lives from Daminos, Sheea, and Dullahan count. Mortal Trial players receive no regen buff.' },
      ],
      moves: [],
    },
    'Spectral': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: '25% chance to extend a field effect for 1 more turn (a single field effect cannot be extended for more than 3 turns). On proc, gain a +10% proc coefficient buff for 5 turns (+50% cap).' },
      ],
      moves: [],
    },
    'Storm (mod)': {
      obtainableFrom: [],
      passives: [
        { name: '', effect: 'Attacks have a ?% chance to inflict Stun.\n\nAttacks have a ?% chance to increase damage dealt by 50%.\n\nOnly one effect can trigger per attack — Stun and the damage increase cannot proc simultaneously.' },
      ],
      moves: [],
    },

    /* ── Lesser Artifacts ──────────────────────────────────────────────── */
    'Skyward Totem': {
      obtainableFrom: [
        { label: 'All Bosses', target: null },
      ],
      passives: [
        { name: '', effect: 'Triggers the Corrupted Skies event. Intended as single use, but does not always consume.\n\nWill not trigger under these conditions:\n• The skies are already corrupted\n• It is an Astral Night\n• You are inside a boss fight instance' },
      ],
      moves: [],
    },
    'Soul Dust': {
      obtainableFrom: [
        { label: 'Mysterious Merchant', target: null },
        { label: 'All Bosses',          target: null },
      ],
      passives: [
        { name: '', effect: 'Resets your Soul Tree and allows you to reallocate your soul points.' },
      ],
      moves: [],
    },
    'Memory Fragment': {
      obtainableFrom: [
        { label: 'Mysterious Merchant', target: null },
        { label: 'All Bosses',          target: null },
      ],
      passives: [
        { name: '', effect: 'Resets stat points and the Mastery Tree, and allows you to reallocate your stat points and mastery/breakthrough points.' },
      ],
      moves: [],
    },
    'Phoenix Tear': {
      obtainableFrom: [
        { label: 'Mysterious Merchant', target: null },
        { label: 'All Bosses',          target: null },
      ],
      passives: [
        { name: '', effect: 'Restores 1 lost life. Has a 4-hour cooldown. Does not work if you have Mortal Trial and cannot give Inferion a 3rd life.' },
      ],
      moves: [],
    },
    'Lineage Shard': {
      obtainableFrom: [
        { label: 'Mysterious Merchant', target: null },
        { label: 'All Bosses',          target: null },
      ],
      passives: [
        { name: '', effect: 'Wipes your slot and rerolls your race. A confirmation screen appears before use.\n\n(Level requirement: 10)' },
      ],
      moves: [],
    },
    'Resplendent Essence': {
      obtainableFrom: [
        { label: 'Mysterious Merchant', target: null },
        { label: 'All Bosses',          target: null },
      ],
      passives: [
        { name: '', effect: 'Grants +1 extra slot, regardless of how many you already have. Can only be used once.' },
      ],
      moves: [],
    },
    'Void Key': {
      obtainableFrom: [
        { label: 'Corrupted Bosses', target: null },
      ],
      passives: [
        { name: '', effect: "Grants access to the Metrom's Vessel Raid.\n\nThe key will glow when held once all Petent mark requirements are complete." },
      ],
      moves: [],
    },
    'Echo shard': {
      obtainableFrom: [
        { label: 'All Bosses', target: null },
      ],
      passives: [
        { name: '', effect: 'Gives 1 Breakthrough point usable in the Mastery Tree. Breakthrough points persist through wipes, up to a maximum of 3.' },
      ],
      moves: [],
    },
  };

  /* Boss parent→children map. Children are hidden unless parent is toggled. */
  const BOSS_CHILDREN  = { "Metrom's Vessel": ["Shadeblade"] };
  const BOSS_CHILD_SET = new Set(Object.values(BOSS_CHILDREN).flat());
  let _expandedBossParents = new Set();

  /* ── Name maps — encyclopedia names → builder.js keys ───────────────────
     Only entries that differ between the two need to be listed.
     null = weapon exists but has no passive in weaponMoves.              */
  const WEAPON_NAME_MAP = {
    'Blacksteel Cestus':     'Blacksteel Claws',
    'Blacksteel Dagger':     'Blacksteel Knife',
    'Blacksteel Greatsword': 'Greatsword',
    'Blacksteel Sword':      'Blacksteel Sabre',
    'Dragon Bone Axe':       'Dragonpyre Axe',
    'Dragon Bone Cestus':    'Dragonbone Gauntlets',
    'Dragon Bone Dagger':    'Dragontooth Dagger',
    'Dragon Bone Spear':     'Dragonbone Spear',
    'Dragon Bone Staff':     'Dragontooth Staff',
    'Dragon Bone Sword':     'Dragontooth Blade',
    'Ferrus Hammer':         'Ferrus Tenderizer',
    'Ferrus Staff':          'Old Staff',
    'Corealloy Cestus':      'Corealloy Manaclaws',
    'Corealloy Dagger':      'Corealloy Manadagger',
    'Corealloy Greatsword':  'Corealloy Manablade',
    'Jade Staff':            'Jade Prayerstaff',
    'Jade Sword':            'Jade Broadsword',
    'Blightrock/wood Cestus':'Blightrock Gauntlets',
    'Blightrock/wood Dagger':'Blightrock Dagger',
    'Blightrock/wood Spear': 'Blightrock Spear',
    'Blightrock/wood Staff': 'Blightwood Staff',
    'Blightrock/wood Sword': 'Blightrock Sword',
    'Icerind Dagger':        'Icerind Sai',
    'Sandstone Cestus':      'Sandstone Gauntlets',
    'Primordial Cestus':     'Primordial Gauntlets',
  };

  const GEAR_NAME_MAP = {
    '7 Leafed Everthisel':   '7 Leafed Everthistle',
    'Crystalized Star':      'Crystalized Star',
    'Deathbeak Dagger':      'DeathBeak Dagger',
    'Dragon Memior':         'Dragon Memoir',
    'Everbeating Drum':      'Everbeating Drums',
    'Grain of Balance':      'Grain Of Balance',
    'Band Of Crushing Force':'Band of Crushing Force',
    "Pathfinder's Mark":     'Pathfinder Mark',
    'Ramzicon Idol':         'Ramizcan Idol',
    'Shattered Clockhand':   'Shattered Clock Hand',
    "Yarthul's Wrath":       "Yar'thul's Wrath",
  };

  /* ── State ──────────────────────────────────────────────────────────────── */
  let _activeType   = 'all';
  let _searchTerm   = '';
  let _selectedIdx  = -1;
  let _currentView  = 'empty'; // 'empty' | 'item' | 'class' | 'move'
  let _moveSource   = null;    // { idx, isRace, moveIdx }

  /* ── Helpers ────────────────────────────────────────────────────────────── */
  function getFiltered() {
    return ENC_ITEMS.map((it, i) => ({ it, i })).filter(({ it }) => {
      const typeOk   = _activeType === 'all' || it[1] === _activeType;
      const searchOk = !_searchTerm || it[0].toLowerCase().includes(_searchTerm);
      return typeOk && searchOk;
    });
  }

  function getMoveData(idx) {
    const name = ENC_ITEMS[idx][0];
    const type = ENC_ITEMS[idx][1];
    if (type === 'Mark')     return MARK_DATA[name]     || null;
    if (type === 'Covenant') return COVENANT_DATA[name] || null;
    if (type === 'Race') {
      const raceKey = name.replace('(Obtainable)', '(Ob)');
      return raceMoves?.[raceKey] || raceMoves?.[name] || null;
    }
    if (type === 'Weapon') {
      const key = WEAPON_NAME_MAP[name] ?? name;
      return key ? (weaponMoves?.[key] || null) : null;
    }
    if (type === 'Gear') {
      const key = GEAR_NAME_MAP[name] ?? name;
      return key ? (gearMoves?.[key] || null) : null;
    }
    return classMoves?.[name] || null;
  }

  function showPanel(id) {
    ['enc-detail-empty', 'enc-detail-card', 'enc-class-card', 'enc-scroll-card', 'enc-event-card', 'enc-mechanic-card', 'enc-quest-card', 'enc-npc-card', 'enc-move-card'].forEach(pid => {
      const el = document.getElementById(pid);
      if (el) el.style.display = pid === id ? '' : 'none';
    });
  }

  /* ── Render list ────────────────────────────────────────────────────────── */
  function render() {
    const list = document.getElementById('enc-list');
    if (!list) return;
    list.innerHTML = '';

    const filtered  = getFiltered();
    const noResults = document.getElementById('enc-no-results');

    if (!filtered.length) {
      if (noResults) noResults.style.display = '';
      return;
    }
    if (noResults) noResults.style.display = 'none';

    const groups = {};
    TYPE_ORDER.forEach(t => { groups[t] = []; });
    filtered.forEach(({ it, i }) => { if (groups[it[1]]) groups[it[1]].push({ it, i }); });

    TYPE_ORDER.forEach(type => {
      const items = groups[type];
      if (!items.length) return;

      const section = document.createElement('div');
      section.className = 'enc-section';

      const hdr = document.createElement('div');
      hdr.className = 'enc-section-hdr';
      hdr.innerHTML = `<span class="enc-section-icon">${TYPE_ICONS[type] || ''}</span>${type}<span class="enc-section-count">${items.length}</span>`;
      section.appendChild(hdr);

      if (type === 'Weapon') {
        // Group weapons by family with sub-headers
        const byFamily = {};
        WEAPON_GROUPS.forEach(g => { byFamily[g.label] = []; });
        [...items].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
          WEAPON_GROUPS.forEach(g => {
            const matches = g.prefix ? it[0].startsWith(g.prefix) : g.names?.has(it[0]);
            if (matches) byFamily[g.label].push({ it, i });
          });
        });
        WEAPON_GROUPS.forEach(g => {
          const gItems = byFamily[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Trainer') {
        // Group trainers by category with sub-headers
        const byGroup = {};
        TRAINER_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          TRAINER_GROUPS.forEach(g => {
            if (g.names?.has(it[0])) byGroup[g.label].push({ it, i });
          });
        });
        TRAINER_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Mob') {
        // Group mobs by category with sub-headers; ungrouped mobs listed first
        const groupedNames = new Set(MOB_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          ungrouped.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        MOB_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          MOB_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        MOB_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Misc') {
        const groupedNames = new Set(MISC_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          ungrouped.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        MISC_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          MISC_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        MISC_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Potion') {
        const groupedNames = new Set(POTION_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          ungrouped.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        POTION_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          POTION_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        POTION_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Scroll') {
        const groupedNames = new Set(SCROLL_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungrouped].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        SCROLL_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          SCROLL_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        SCROLL_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          gItems.forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Armour') {
        const groupedNames = new Set(ARMOUR_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungrouped].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        ARMOUR_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          ARMOUR_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        ARMOUR_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Gear') {
        const groupedNames = new Set(GEAR_GROUPS.flatMap(g => [...g.names]));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungrouped].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        GEAR_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          GEAR_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        GEAR_GROUPS.forEach(g => {
          const gItems = byGroup[g.label];
          if (!gItems.length) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          if (g.desc) {
            const groupDesc = document.createElement('div');
            groupDesc.className = 'enc-group-desc';
            groupDesc.textContent = g.desc;
            groupDiv.appendChild(groupDesc);
          }
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Event') {
        const groupedEventNames = new Set(EVENT_GROUPS.flatMap(g => g.names ? [...g.names] : []));
        const ungroupedEvents = items.filter(({ it }) => !groupedEventNames.has(it[0]));
        if (ungroupedEvents.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungroupedEvents].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byEventGroup = {};
        EVENT_GROUPS.forEach(g => { if (g.names) byEventGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          EVENT_GROUPS.forEach(g => { if (g.names?.has(it[0])) byEventGroup[g.label].push({ it, i }); });
        });
        EVENT_GROUPS.forEach(g => {
          if (g.sectionHeader) {
            const hdr = document.createElement('div');
            hdr.className = 'enc-trial-section-hdr';
            hdr.textContent = g.label;
            section.appendChild(hdr);
            if (g.names && g.names.size > 0) {
              const gItems = byEventGroup[g.label] || [];
              const groupGrid = document.createElement('div');
              groupGrid.className = 'enc-grid';
              [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
                const btn = document.createElement('button');
                btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
                btn.dataset.idx = i;
                btn.textContent = it[0];
                btn.addEventListener('click', () => selectItem(i));
                groupGrid.appendChild(btn);
              });
              section.appendChild(groupGrid);
            }
            return;
          }
        });
      } else if (type === 'Mechanic') {
        const groupedMechanicNames = new Set(MECHANIC_GROUPS.flatMap(g => g.names ? [...g.names] : []));
        const ungroupedMechanics = items.filter(({ it }) => !groupedMechanicNames.has(it[0]));
        if (ungroupedMechanics.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungroupedMechanics].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byMechanicGroup = {};
        MECHANIC_GROUPS.forEach(g => { if (g.names) byMechanicGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          MECHANIC_GROUPS.forEach(g => { if (g.names?.has(it[0])) byMechanicGroup[g.label].push({ it, i }); });
        });
        MECHANIC_GROUPS.forEach(g => {
          if (g.sectionHeader) {
            const hdr = document.createElement('div');
            hdr.className = 'enc-trial-section-hdr';
            hdr.textContent = g.label;
            section.appendChild(hdr);
            if (g.names && g.names.size > 0) {
              const gItems = byMechanicGroup[g.label] || [];
              const groupGrid = document.createElement('div');
              groupGrid.className = 'enc-grid';
              [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
                const btn = document.createElement('button');
                btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
                btn.dataset.idx = i;
                btn.textContent = it[0];
                btn.addEventListener('click', () => selectItem(i));
                groupGrid.appendChild(btn);
              });
              section.appendChild(groupGrid);
            }
            return;
          }
        });
      } else if (type === 'Quest') {
        const groupedQuestNames = new Set(QUEST_GROUPS.flatMap(g => g.names ? [...g.names] : []));
        const ungroupedQuests = items.filter(({ it }) => !groupedQuestNames.has(it[0]));
        if (ungroupedQuests.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungroupedQuests].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byQuestGroup = {};
        QUEST_GROUPS.forEach(g => { if (g.names) byQuestGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          QUEST_GROUPS.forEach(g => { if (g.names?.has(it[0])) byQuestGroup[g.label].push({ it, i }); });
        });
        QUEST_GROUPS.forEach(g => {
          if (g.sectionHeader) {
            const hdr = document.createElement('div');
            hdr.className = 'enc-trial-section-hdr';
            hdr.textContent = g.label;
            section.appendChild(hdr);
            if (g.names) {
              const gItems = byQuestGroup[g.label] || [];
              const groupGrid = document.createElement('div');
              groupGrid.className = 'enc-grid';
              [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
                const btn = document.createElement('button');
                btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
                btn.dataset.idx = i;
                btn.textContent = it[0];
                btn.addEventListener('click', () => selectItem(i));
                groupGrid.appendChild(btn);
              });
              section.appendChild(groupGrid);
            }
            return;
          }
          const gItems = byQuestGroup[g.label];
          if (!gItems.length && !g.alwaysShow) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          if (g.desc) {
            const groupDesc = document.createElement('div');
            groupDesc.className = 'enc-group-desc';
            groupDesc.textContent = g.desc;
            groupDiv.appendChild(groupDesc);
          }
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else if (type === 'Significant NPC') {
        const groupedNPCNames = new Set(NPC_GROUPS.flatMap(g => g.names ? [...g.names] : []));
        const ungroupedNPCs = items.filter(({ it }) => !groupedNPCNames.has(it[0]));
        if (ungroupedNPCs.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungroupedNPCs].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byNPCGroup = {};
        NPC_GROUPS.forEach(g => { if (g.names) byNPCGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          NPC_GROUPS.forEach(g => { if (g.names?.has(it[0])) byNPCGroup[g.label].push({ it, i }); });
        });
        NPC_GROUPS.forEach(g => {
          if (g.sectionHeader) {
            const hdr = document.createElement('div');
            hdr.className = 'enc-trial-section-hdr';
            hdr.textContent = g.label;
            section.appendChild(hdr);
            if (g.names) {
              const gItems = byNPCGroup[g.label] || [];
              const groupGrid = document.createElement('div');
              groupGrid.className = 'enc-grid';
              [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
                const btn = document.createElement('button');
                btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
                btn.dataset.idx = i;
                btn.textContent = it[0];
                btn.addEventListener('click', () => selectItem(i));
                groupGrid.appendChild(btn);
              });
              section.appendChild(groupGrid);
            }
            return;
          }
        });
      } else if (type === 'Trial') {
        const groupedNames = new Set(TRIAL_GROUPS.flatMap(g => g.names ? [...g.names] : []));
        const ungrouped = items.filter(({ it }) => !groupedNames.has(it[0]));
        if (ungrouped.length) {
          const grid = document.createElement('div');
          grid.className = 'enc-grid';
          [...ungrouped].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            grid.appendChild(btn);
          });
          section.appendChild(grid);
        }
        const byGroup = {};
        TRIAL_GROUPS.forEach(g => { byGroup[g.label] = []; });
        items.forEach(({ it, i }) => {
          TRIAL_GROUPS.forEach(g => { if (g.names?.has(it[0])) byGroup[g.label].push({ it, i }); });
        });
        TRIAL_GROUPS.forEach(g => {
          if (g.sectionHeader) {
            const hdr = document.createElement('div');
            hdr.className = 'enc-trial-section-hdr';
            hdr.textContent = g.label;
            section.appendChild(hdr);
            return;
          }
          const gItems = byGroup[g.label];
          if (!gItems.length && !g.alwaysShow) return;
          const groupDiv = document.createElement('div');
          groupDiv.className = 'enc-weapon-group';
          const groupHdr = document.createElement('div');
          groupHdr.className = 'enc-weapon-group-hdr';
          groupHdr.textContent = g.label;
          groupDiv.appendChild(groupHdr);
          if (g.desc) {
            const groupDesc = document.createElement('div');
            groupDesc.className = 'enc-group-desc';
            groupDesc.textContent = g.desc;
            groupDiv.appendChild(groupDesc);
          }
          const groupGrid = document.createElement('div');
          groupGrid.className = 'enc-grid';
          [...gItems].sort((a, b) => a.it[0].localeCompare(b.it[0])).forEach(({ it, i }) => {
            const btn = document.createElement('button');
            btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '');
            btn.dataset.idx = i;
            btn.textContent = it[0];
            btn.addEventListener('click', () => selectItem(i));
            groupGrid.appendChild(btn);
          });
          groupDiv.appendChild(groupGrid);
          section.appendChild(groupDiv);
        });
      } else {
        const grid = document.createElement('div');
        grid.className = 'enc-grid' + (type === 'Boss' ? ' enc-grid-column' : '');

        const orderedItems = NO_SORT_TYPES.has(type)
          ? items
          : type === 'Race'
          ? [...items].sort((a, b) => {
              const pct = n => { const m = n.match(/\((\d+)%\)/); return m ? parseFloat(m[1]) : -1; };
              return pct(b.it[0]) - pct(a.it[0]);
            })
          : [...items].sort((a, b) => a.it[0].localeCompare(b.it[0]));

        orderedItems.forEach(({ it, i }) => {
          // Children are rendered by their parent toggle — skip here
          if (type === 'Boss' && BOSS_CHILD_SET.has(it[0])) return;

          const hasChildren = type === 'Boss' && !!BOSS_CHILDREN[it[0]];
          const isExpanded  = hasChildren && _expandedBossParents.has(it[0]);

          const btn = document.createElement('button');
          btn.className = 'enc-item-btn' + (_selectedIdx === i ? ' active' : '') + (hasChildren ? ' enc-item-btn-parent' : '');
          btn.dataset.idx = i;

          if (hasChildren) {
            btn.innerHTML = `<span>${it[0]}</span><span class="enc-expand-icon">${isExpanded ? '▼' : '▶'}</span>`;
            btn.querySelector('.enc-expand-icon').addEventListener('click', e => {
              e.stopPropagation();
              const pname = it[0];
              if (_expandedBossParents.has(pname)) _expandedBossParents.delete(pname);
              else _expandedBossParents.add(pname);
              render();
            });
          } else {
            btn.textContent = it[0];
          }

          btn.addEventListener('click', () => selectItem(i));
          grid.appendChild(btn);

          // Render children below the parent when expanded
          if (hasChildren && isExpanded) {
            const childWrap = document.createElement('div');
            childWrap.className = 'enc-boss-children';
            BOSS_CHILDREN[it[0]].forEach(childName => {
              const childIdx = ENC_ITEMS.findIndex(e => e[0] === childName && e[1] === 'Boss');
              if (childIdx === -1) return;
              const childBtn = document.createElement('button');
              childBtn.className = 'enc-item-btn enc-item-btn-child' + (_selectedIdx === childIdx ? ' active' : '');
              childBtn.dataset.idx = childIdx;
              childBtn.textContent = childName;
              childBtn.addEventListener('click', () => selectItem(childIdx));
              childWrap.appendChild(childBtn);
            });
            grid.appendChild(childWrap);
          }
        });

        section.appendChild(grid);
      }
      list.appendChild(section);
    });
  }

  /* ── Select item ────────────────────────────────────────────────────────── */
  function selectItem(idx) {
    if (_selectedIdx === idx) {
      _selectedIdx = -1;
      document.querySelectorAll('.enc-item-btn').forEach(b => b.classList.remove('active'));
      showPanel('enc-detail-empty');
      return;
    }
    _selectedIdx = idx;
    document.querySelectorAll('.enc-item-btn').forEach(b => {
      b.classList.toggle('active', +b.dataset.idx === idx);
    });
    const type = ENC_ITEMS[idx][1];
    if (type === 'Boss' || type === 'Mini Boss' || type === 'Mob') {
      showBossDetail(idx);
    } else if (CLASS_TYPES.has(type)) {
      showClassDetail(idx);
    } else if (type === 'Artifact' || type === 'Lesser Artifact' || type === 'Enchant' || type === 'Weapon Modifier') {
      showArtifactDetail(idx);
    } else if (type === 'Scroll' || type === 'Lost Scroll') {
      showScrollDetail(idx);
    } else if (type === 'Quest') {
      showQuestDetail(idx);
    } else if (type === 'Significant NPC') {
      showNPCDetail(idx);
    } else if (type === 'Event') {
      showEventDetail(idx);
    } else if (type === 'Mechanic') {
      showMechanicDetail(idx);
    } else {
      showItemDetail(idx);
    }
  }

  /* ── Item detail panel ──────────────────────────────────────────────────── */
  function showItemDetail(idx) {
    const it     = ENC_ITEMS[idx];
    _currentView = 'item';
    showPanel('enc-detail-card');

    const nameEl  = document.getElementById('enc-detail-name');
    const typeEl  = document.getElementById('enc-detail-type');
    const descEl  = document.getElementById('enc-detail-desc');
    const extraEl = document.getElementById('enc-detail-extra');
    if (extraEl) extraEl.innerHTML = '';

    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS[it[1]] || '') + ' ' + it[1];
      typeEl.className   = 'enc-detail-type enc-type-' + it[1].replace(/\s+/g, '-');
    }
    if (nameEl) nameEl.textContent = it[0];
    if (descEl) {
      if (it[2]) {
        // For potions: replace Recipe: and Note: with visual labels
        let html = it[2].replace(/\n/g, '<br>');
        if (it[1] === 'Potion') {
          html = html
            .replace(/(<br>)*Recipe:/g, '<span class="enc-item-section-label">Recipe</span>')
            .replace(/(<br>)*Note:/g,   '<span class="enc-item-section-label">Note</span>');
        }
        descEl.innerHTML = html;
        descEl.classList.remove('enc-detail-nodesc');
        descEl.querySelectorAll('[data-enc-nav]').forEach(btn => {
          const targetIdx = ENC_ITEMS.findIndex(e => e[0] === btn.dataset.encNav);
          if (targetIdx !== -1) btn.addEventListener('click', () => selectItem(targetIdx));
        });
        descEl.querySelectorAll('[data-enc-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            const tabBtn = document.querySelector(`.enc-type-tab[data-type="${btn.dataset.encTab}"]`);
            window._encFilter(btn.dataset.encTab, tabBtn || null);
          });
        });
      } else {
        descEl.textContent = 'No description available.';
        descEl.classList.add('enc-detail-nodesc');
      }
    }
  }

  /* ── Scroll / Lost Scroll detail panel ─────────────────────────────────── */
  function showScrollDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const type = it[1];
    const raw  = it[2] || '';

    _currentView = 'scroll';
    showPanel('enc-scroll-card');

    const card = document.getElementById('enc-scroll-card');
    if (!card) return;

    // Type badge
    const badgeEl = card.querySelector('.enc-scroll-type');
    if (badgeEl) {
      badgeEl.textContent = (TYPE_ICONS[type] || '') + ' ' + type;
      badgeEl.className   = 'enc-scroll-type enc-detail-type enc-type-' + type.replace(/\s+/g, '-');
    }

    // Name
    const nameEl = card.querySelector('.enc-scroll-name');
    if (nameEl) nameEl.textContent = it[0];

    // Parse structured fields
    const restrictMatch = raw.match(/Class restriction:\s*([^\n]+)/);
    const costMatch     = raw.match(/Cost:\s*(\S+)\s*NRG/);
    const cdMatch       = raw.match(/Cooldown:\s*([^\n ·]+)/);
    const typeLineMatch = raw.match(/Type:\s*([^·\n]+?)\s*·\s*(Buff|Attack)/);
    const dmgMatch      = raw.match(/Damage:\s*([^\n·]+)/);
    const durMatch      = raw.match(/Duration:\s*(\d+)/);

    // Class restriction label
    const restrictEl = card.querySelector('.enc-scroll-restrict');
    if (restrictEl) {
      if (restrictMatch) {
        restrictEl.textContent = 'Class restriction: ' + restrictMatch[1].replace(/\.$/, '').trim();
        restrictEl.style.display = '';
      } else {
        restrictEl.textContent = '';
        restrictEl.style.display = 'none';
      }
    }

    // Stat chips
    const chipsEl = card.querySelector('.enc-scroll-chips');
    if (chipsEl) {
      chipsEl.innerHTML = '';
      const addChip = (label, val, extra) => {
        const chip = document.createElement('div');
        chip.className = 'enc-stat-chip' + (extra ? ' ' + extra : '');
        chip.innerHTML = `<span class="enc-stat-label">${label}</span><span class="enc-stat-val">${val}</span>`;
        chipsEl.appendChild(chip);
      };
      if (costMatch)     addChip('Cost',     costMatch[1] + ' NRG');
      if (cdMatch)       addChip('Cooldown', cdMatch[1]);
      if (typeLineMatch) {
        addChip('Element', typeLineMatch[1].trim(), 'enc-elem-' + typeLineMatch[1].trim().toLowerCase().replace(/\s+/g, '-'));
        addChip('Kind',    typeLineMatch[2], typeLineMatch[2] === 'Attack' ? 'enc-scroll-attack' : 'enc-scroll-buff');
      }
      if (dmgMatch)      addChip('Damage',   dmgMatch[1].trim());
      if (durMatch)      addChip('Duration', durMatch[1] + ' turns');
    }

    // Effect text — everything after the Type line's paragraph, or full text if no standard header
    const effectEl = card.querySelector('.enc-scroll-effect');
    if (effectEl) {
      let effectHtml;
      if (typeLineMatch) {
        const typeIdx = raw.indexOf('\nType:');
        const afterType = typeIdx !== -1 ? raw.substring(typeIdx) : '';
        const blankIdx  = afterType.indexOf('\n\n');
        effectHtml = blankIdx !== -1 ? afterType.substring(blankIdx + 2).trim() : '';
      } else {
        effectHtml = raw;
      }
      effectEl.innerHTML = effectHtml.replace(/\n/g, '<br>');
      effectEl.querySelectorAll('[data-enc-nav]').forEach(btn => {
        const targetIdx = ENC_ITEMS.findIndex(e => e[0] === btn.dataset.encNav);
        if (targetIdx !== -1) btn.addEventListener('click', () => selectItem(targetIdx));
      });
      effectEl.querySelectorAll('[data-enc-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          const tabBtn = document.querySelector(`.enc-type-tab[data-type="${btn.dataset.encTab}"]`);
          window._encFilter(btn.dataset.encTab, tabBtn || null);
        });
      });
    }
  }

  /* ── Mechanic detail panel ──────────────────────────────────────────────── */
  function showMechanicDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const name = it[0];
    const data = MECHANIC_DATA[name] || {};

    _currentView = 'item';
    showPanel('enc-mechanic-card');

    const card = document.getElementById('enc-mechanic-card');
    if (!card) return;

    const typeEl = card.querySelector('.enc-mech-type');
    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS['Mechanic'] || '') + ' Mechanic';
      typeEl.className = 'enc-mech-type enc-detail-type enc-type-Mechanic';
    }
    const nameEl = card.querySelector('.enc-mech-name');
    if (nameEl) nameEl.textContent = name;

    const body = card.querySelector('.enc-mech-body');
    if (!body) return;
    body.innerHTML = '';

    const mkHdr = (text) => {
      const h = document.createElement('div');
      h.className = 'enc-quest-section-hdr';
      h.textContent = text;
      return h;
    };

    // Top note
    if (data.note) {
      const el = document.createElement('div');
      el.className = 'enc-mech-note';
      el.textContent = data.note;
      body.appendChild(el);
    }

    // Soul Tree branches
    if (data.branches) {
      const romanNumerals = ['I','II','III','IV','V'];
      data.branches.forEach(branch => {
        const branchEl = document.createElement('div');
        branchEl.className = 'enc-mech-branch';
        const btn = document.createElement('button');
        btn.className = 'enc-loot-btn enc-mech-branch-btn';
        btn.innerHTML = '<span>' + branch.label + ' <span class="enc-mech-branch-sub">(' + branch.sublabel + ')</span></span><span class="enc-loot-btn-arrow">\u25be</span>';
        const nodesEl = document.createElement('div');
        nodesEl.className = 'enc-mech-nodes';
        btn.addEventListener('click', () => {
          const open = nodesEl.style.display !== 'none';
          nodesEl.style.display = open ? 'none' : '';
          btn.querySelector('.enc-loot-btn-arrow').textContent = open ? '\u25b8' : '\u25be';
        });
        branch.nodes.forEach(node => {
          const nodeEl = document.createElement('div');
          nodeEl.className = 'enc-mech-node';
          const nName = document.createElement('div');
          nName.className = 'enc-mech-node-name';
          nName.textContent = node.name;
          nodeEl.appendChild(nName);
          const nEffect = document.createElement('div');
          nEffect.className = 'enc-mech-node-effect';
          nEffect.textContent = node.effect;
          nodeEl.appendChild(nEffect);
          const costsRow = document.createElement('div');
          costsRow.className = 'enc-mech-node-costs';
          node.costs.forEach((cost, i) => {
            const chip = document.createElement('span');
            chip.className = 'enc-mech-cost-chip';
            chip.innerHTML = '<span class="enc-mech-cost-rank">' + romanNumerals[i] + '</span><span class="enc-mech-cost-val">' + cost + ' SP</span>';
            costsRow.appendChild(chip);
          });
          nodeEl.appendChild(costsRow);
          nodesEl.appendChild(nodeEl);
        });
        branchEl.appendChild(btn);
        branchEl.appendChild(nodesEl);
        body.appendChild(branchEl);
      });
    }

    // Triumph categories
    if (data.categories) {
      data.categories.forEach(cat => {
        body.appendChild(mkHdr(cat.label));
        const listEl = document.createElement('div');
        listEl.className = 'enc-mech-triumph-list';
        cat.items.forEach(item => {
          const row = document.createElement('div');
          row.className = 'enc-mech-triumph-row';
          const n = document.createElement('span');
          n.className = 'enc-mech-triumph-name';
          n.textContent = item.name;
          const r = document.createElement('span');
          r.className = 'enc-mech-triumph-reward';
          r.textContent = item.reward;
          row.appendChild(n);
          row.appendChild(r);
          listEl.appendChild(row);
        });
        body.appendChild(listEl);
      });
    }

    // Move Scaling formula
    if (data.formula) {
      body.appendChild(mkHdr('Formula'));
      const fEl = document.createElement('div');
      fEl.className = 'enc-mech-formula';
      fEl.textContent = data.formula;
      body.appendChild(fEl);
      if (data.vars) {
        const varsEl = document.createElement('div');
        varsEl.className = 'enc-mech-formula-vars';
        data.vars.forEach(v => {
          const row = document.createElement('div');
          row.className = 'enc-mech-formula-var';
          row.innerHTML = '<span class="enc-mech-var-name">' + v.label + '</span><span class="enc-mech-var-desc">' + v.text + '</span>';
          varsEl.appendChild(row);
        });
        body.appendChild(varsEl);
      }
      if (data.examples) {
        body.appendChild(mkHdr('Examples'));
        data.examples.forEach(ex => {
          const exEl = document.createElement('div');
          exEl.className = 'enc-mech-example';
          const desc = document.createElement('div');
          desc.className = 'enc-mech-example-desc';
          desc.textContent = ex.desc;
          const calc = document.createElement('div');
          calc.className = 'enc-mech-formula';
          calc.textContent = ex.calc;
          exEl.appendChild(desc);
          exEl.appendChild(calc);
          body.appendChild(exEl);
        });
      }
      if (data.dualFormula) {
        body.appendChild(mkHdr('Dual / Multi Scaling'));
        const dfEl = document.createElement('div');
        dfEl.className = 'enc-mech-formula';
        dfEl.textContent = data.dualFormula;
        body.appendChild(dfEl);
      }
    }

    // Alignment
    if (data.alignments) {
      body.appendChild(mkHdr('Alignment Types'));
      const alignRow = document.createElement('div');
      alignRow.className = 'enc-mech-align-row';
      data.alignments.forEach(a => {
        const chip = document.createElement('div');
        chip.className = 'enc-mech-align-chip';
        chip.style.borderColor = a.color;
        chip.innerHTML = '<span class="enc-mech-align-type" style="color:' + a.color + '">' + a.type + '</span><span class="enc-mech-align-desc">' + a.desc + '</span>';
        alignRow.appendChild(chip);
      });
      body.appendChild(alignRow);
      if (data.potions) {
        body.appendChild(mkHdr('Alignment Potions'));
        const potRow = document.createElement('div');
        potRow.className = 'enc-loot-chips';
        data.potions.forEach(p => {
          const btn = document.createElement('button');
          btn.className = 'enc-loot-chip enc-loot-chip-link';
          btn.textContent = p.name + ' (' + p.type + ')';
          const ti = ENC_ITEMS.findIndex(e => e[0] === p.name);
          if (ti !== -1) btn.addEventListener('click', () => selectItem(ti));
          potRow.appendChild(btn);
        });
        body.appendChild(potRow);
      }
    }

    // Status Effects
    if (data.statuses) {
      const statusList = document.createElement('div');
      statusList.className = 'enc-mech-status-list';
      data.statuses.forEach(s => {
        const row = document.createElement('div');
        row.className = 'enc-mech-status';
        const badge = document.createElement('span');
        badge.className = 'enc-mech-status-name';
        badge.textContent = s.name;
        const desc = document.createElement('span');
        desc.className = 'enc-mech-status-desc';
        desc.textContent = s.desc;
        row.appendChild(badge);
        row.appendChild(desc);
        statusList.appendChild(row);
      });
      body.appendChild(statusList);
    }

    // Generic sections (Mastery, Day/Night, Healing -- NOT Move Scaling which uses vars)
    if (data.sections && !data.formula) {
      data.sections.forEach(s => {
        const sec = document.createElement('div');
        sec.className = 'enc-mech-section';
        const lbl = document.createElement('div');
        lbl.className = 'enc-mech-section-label';
        lbl.textContent = s.label;
        const txt = document.createElement('div');
        txt.className = 'enc-mech-section-text';
        txt.textContent = s.text;
        sec.appendChild(lbl);
        sec.appendChild(txt);
        body.appendChild(sec);
      });
    }

    // DoT types
    if (data.dotTypes) {
      body.appendChild(mkHdr('DoT Types'));
      data.dotTypes.forEach(d => {
        const dotCard = document.createElement('div');
        dotCard.className = 'enc-mech-dot-card';
        dotCard.innerHTML = '<div class="enc-mech-dot-name">' + d.name + '</div><div class="enc-mech-dot-desc">' + d.desc + '</div>';
        body.appendChild(dotCard);
      });
      if (data.extraInfo) {
        body.appendChild(mkHdr('Extra Info'));
        data.extraInfo.forEach(info => {
          const el = document.createElement('div');
          el.className = 'enc-quest-note';
          el.textContent = info;
          body.appendChild(el);
        });
      }
    }

    // Fatigues
    if (data.fatigues) {
      data.fatigues.forEach(f => {
        const fatCard = document.createElement('div');
        fatCard.className = 'enc-mech-fatigue-card';
        fatCard.innerHTML = '<div class="enc-mech-dot-name">' + f.name + '</div><div class="enc-mech-dot-desc">' + f.desc + '</div>';
        if (f.progression) {
          const prog = document.createElement('div');
          prog.className = 'enc-mech-formula';
          prog.textContent = f.progression;
          fatCard.appendChild(prog);
        }
        body.appendChild(fatCard);
      });
    }

    // Untradable item list
    if (data.list) {
      const listEl = document.createElement('div');
      listEl.className = 'enc-loot-chips';
      data.list.forEach(itemName => {
        const ti = ENC_ITEMS.findIndex(e => e[0] === itemName);
        if (ti !== -1) {
          const btn = document.createElement('button');
          btn.className = 'enc-loot-chip enc-loot-chip-link';
          btn.textContent = itemName;
          btn.addEventListener('click', () => selectItem(ti));
          listEl.appendChild(btn);
        } else {
          const span = document.createElement('span');
          span.className = 'enc-loot-chip';
          span.textContent = itemName;
          listEl.appendChild(span);
        }
      });
      body.appendChild(listEl);
    }

    // Titles
    if (data.titles) {
      const grid = document.createElement('div');
      grid.className = 'enc-mech-title-grid';
      data.titles.forEach(t => {
        const row = document.createElement('div');
        row.className = 'enc-mech-title-row';
        row.innerHTML = '<span class="enc-mech-title-name">' + t.title + '</span><span class="enc-mech-title-achieve">' + t.achievement + '</span>';
        grid.appendChild(row);
      });
      body.appendChild(grid);
    }

    // Bottom tip
    if (data.tip) {
      const tipEl = document.createElement('div');
      tipEl.className = 'enc-mech-note enc-mech-tip';
      tipEl.textContent = data.tip;
      body.appendChild(tipEl);
    }
  }

  /* ── Event detail panel ─────────────────────────────────────────────────── */
  function showEventDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const name = it[0];
    const data = EVENT_DATA[name] || {};

    _currentView = 'item';
    showPanel('enc-event-card');

    const card = document.getElementById('enc-event-card');
    if (!card) return;

    // Type badge
    const typeEl = card.querySelector('.enc-event-type');
    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS['Event'] || '') + ' Event';
      typeEl.className = 'enc-event-type enc-detail-type enc-type-Event';
    }

    // Name
    const nameEl = card.querySelector('.enc-event-name');
    if (nameEl) nameEl.textContent = name;

    // Timing / trigger pill
    const timingEl = card.querySelector('.enc-event-timing');
    if (timingEl) {
      const text = data.timing || data.trigger || '';
      timingEl.textContent = text;
      timingEl.style.display = text ? '' : 'none';
    }

    // Flavor quote
    const descEl = card.querySelector('.enc-event-desc');
    if (descEl) {
      descEl.textContent = data.desc || '';
      descEl.style.display = data.desc ? '' : 'none';
    }

    // Body sections
    const body = card.querySelector('.enc-event-body');
    if (!body) return;
    body.innerHTML = '';

    const mkSection = (title) => {
      const sec = document.createElement('div');
      sec.className = 'enc-quest-section';
      const hdr = document.createElement('div');
      hdr.className = 'enc-quest-section-hdr';
      hdr.textContent = title;
      sec.appendChild(hdr);
      body.appendChild(sec);
      return sec;
    };

    // Spawn locations
    if (data.locations && data.locations.length) {
      const sec = mkSection('Spawn Locations');
      data.locations.forEach((loc, i) => {
        const el = document.createElement('div');
        el.className = 'enc-quest-location';
        el.innerHTML = `<span class="enc-quest-location-num">${i + 1}</span><span>${loc}</span>`;
        sec.appendChild(el);
      });
    }

    // Stock
    if (data.stock && data.stock.length) {
      const sec = mkSection('Stock');
      data.stock.forEach(cat => {
        const catLabel = document.createElement('div');
        catLabel.className = 'enc-loot-cat-label';
        catLabel.textContent = cat.category;
        sec.appendChild(catLabel);
        const chips = document.createElement('div');
        chips.className = 'enc-loot-chips';
        cat.items.forEach(r => {
          if (r.encTab) {
            const btn = document.createElement('button');
            btn.className = 'enc-loot-chip enc-loot-chip-link';
            btn.textContent = r.text;
            btn.addEventListener('click', () => {
              const tabBtn = document.querySelector(`.enc-type-tab[data-type="${r.encTab}"]`);
              window._encFilter(r.encTab, tabBtn || null);
            });
            chips.appendChild(btn);
          } else if (r.link) {
            const btn = document.createElement('button');
            btn.className = 'enc-loot-chip enc-loot-chip-link';
            btn.textContent = r.text;
            const ti = ENC_ITEMS.findIndex(e => e[0] === r.text);
            if (ti !== -1) btn.addEventListener('click', () => selectItem(ti));
            chips.appendChild(btn);
          } else {
            const span = document.createElement('span');
            span.className = 'enc-loot-chip';
            span.textContent = r.text;
            chips.appendChild(span);
          }
        });
        sec.appendChild(chips);
      });
    }

    // Effects
    if (data.effects && data.effects.length) {
      const sec = mkSection('Effects');
      data.effects.forEach(effect => {
        const el = document.createElement('div');
        el.className = 'enc-quest-note';
        el.textContent = effect;
        sec.appendChild(el);
      });
    }

    // Notes
    if (data.notes && data.notes.length) {
      const sec = mkSection('Notes');
      data.notes.forEach(note => {
        const el = document.createElement('div');
        el.className = 'enc-quest-note';
        el.textContent = note;
        sec.appendChild(el);
      });
    }
  }

  /* ── Quest detail panel ─────────────────────────────────────────────────── */
  function showQuestDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const name = it[0];
    const data = QUEST_DATA[name] || {};

    _currentView = 'item';
    showPanel('enc-quest-card');

    const card = document.getElementById('enc-quest-card');
    if (!card) return;

    // Type badge
    const typeEl = card.querySelector('.enc-quest-type');
    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS['Quest'] || '') + ' Quest';
      typeEl.className = 'enc-quest-type enc-detail-type enc-type-Quest';
    }

    // Petent badge
    const petentEl = card.querySelector('.enc-quest-petent');
    if (petentEl) {
      if (data.petent === true) {
        petentEl.textContent = '✓ Petent';
        petentEl.className = 'enc-quest-petent enc-quest-petent-yes';
      } else if (data.petent === false) {
        petentEl.textContent = 'Not Petent';
        petentEl.className = 'enc-quest-petent enc-quest-petent-no';
      } else {
        petentEl.textContent = '';
        petentEl.className = 'enc-quest-petent';
      }
    }

    // Name
    const nameEl = card.querySelector('.enc-quest-name');
    if (nameEl) nameEl.textContent = name;

    // NPC / Location chips
    const npcRow = card.querySelector('.enc-quest-npc-row');
    if (npcRow) {
      npcRow.innerHTML = '';
      [['NPC', data.npc], ['Location', data.location]].forEach(([label, val]) => {
        if (!val) return;
        const chip = document.createElement('div');
        chip.className = 'enc-quest-npc-chip';
        chip.innerHTML = `<span class="enc-quest-npc-label">${label}</span><span class="enc-quest-npc-val">${val}</span>`;
        npcRow.appendChild(chip);
      });
    }

    // Description
    const descEl = card.querySelector('.enc-quest-desc');
    if (descEl) {
      descEl.textContent = data.desc || '';
      descEl.style.display = data.desc ? '' : 'none';
    }

    // Body sections
    const body = card.querySelector('.enc-quest-body');
    if (!body) return;
    body.innerHTML = '';

    const mkSection = (title) => {
      const sec = document.createElement('div');
      sec.className = 'enc-quest-section';
      const hdr = document.createElement('div');
      hdr.className = 'enc-quest-section-hdr';
      hdr.textContent = title;
      sec.appendChild(hdr);
      body.appendChild(sec);
      return sec;
    };

    // Prerequisite
    if (data.prereq) {
      const el = document.createElement('div');
      el.className = 'enc-quest-prereq';
      el.innerHTML = `<span class="enc-quest-prereq-label">Prerequisite</span>${data.prereq}`;
      body.appendChild(el);
    }

    // Outcomes
    if (data.outcomes && data.outcomes.length) {
      const sec = mkSection('Outcomes');
      data.outcomes.forEach(outcome => {
        const outDiv = document.createElement('div');
        outDiv.className = 'enc-quest-outcome';
        const lbl = document.createElement('div');
        lbl.className = 'enc-quest-outcome-label';
        lbl.textContent = outcome.label;
        outDiv.appendChild(lbl);
        const chips = document.createElement('div');
        chips.className = 'enc-loot-chips';
        outcome.rewards.forEach(r => {
          if (r.link) {
            const btn = document.createElement('button');
            btn.className = 'enc-loot-chip enc-loot-chip-link';
            btn.textContent = r.text;
            const ti = ENC_ITEMS.findIndex(e => e[0] === r.text);
            if (ti !== -1) btn.addEventListener('click', () => selectItem(ti));
            chips.appendChild(btn);
          } else {
            const span = document.createElement('span');
            span.className = 'enc-loot-chip';
            span.textContent = r.text;
            chips.appendChild(span);
          }
        });
        outDiv.appendChild(chips);
        sec.appendChild(outDiv);
      });
    }

    // Skill reward detail
    if (data.skill) {
      const sec = mkSection('Skill Reward: ' + data.skill.name);
      const chipsRow = document.createElement('div');
      chipsRow.className = 'enc-quest-skill-chips';
      [['Cost', data.skill.cost + ' NRG'], ['Cooldown', data.skill.cd], ['Type', data.skill.type],
       ['Category', data.skill.category], ['Damage', data.skill.dmg], ['Scaling', data.skill.scaling]
      ].forEach(([label, val]) => {
        const chip = document.createElement('div');
        chip.className = 'enc-stat-chip';
        chip.innerHTML = `<span class="enc-stat-label">${label}</span><span class="enc-stat-val">${val}</span>`;
        chipsRow.appendChild(chip);
      });
      sec.appendChild(chipsRow);
      const fx = document.createElement('div');
      fx.className = 'enc-quest-skill-effect';
      fx.textContent = data.skill.effect;
      sec.appendChild(fx);
    }

    // Progress dialogues
    if (data.progress && data.progress.length) {
      const sec = mkSection('Progress Dialogues');
      data.progress.forEach(p => {
        const row = document.createElement('div');
        row.className = 'enc-quest-progress-row';
        row.innerHTML = `<span class="enc-quest-progress-range">${p.range}</span><div class="enc-quest-progress-dialogue">"${p.dialogue}"</div>`;
        sec.appendChild(row);
      });
    }

    // Quest steps
    if (data.steps && data.steps.length) {
      const sec = mkSection('Steps');
      data.steps.forEach((step, i) => {
        const el = document.createElement('div');
        el.className = 'enc-quest-location';
        el.innerHTML = `<span class="enc-quest-location-num">${i + 1}</span><span>${step}</span>`;
        sec.appendChild(el);
      });
    }

    // Bone locations
    if (data.locations && data.locations.length) {
      const sec = mkSection('Bone Locations');
      data.locations.forEach((loc, i) => {
        const el = document.createElement('div');
        el.className = 'enc-quest-location';
        el.innerHTML = `<span class="enc-quest-location-num">${i + 1}</span><span>${loc}</span>`;
        sec.appendChild(el);
      });
    }

    // Notes
    if (data.notes && data.notes.length) {
      const sec = mkSection('Notes');
      data.notes.forEach(note => {
        const el = document.createElement('div');
        el.className = 'enc-quest-note';
        el.textContent = note;
        sec.appendChild(el);
      });
    }
  }

  /* ── Significant NPC detail panel ──────────────────────────────────────── */
  function showNPCDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const name = it[0];
    const data = NPC_DATA[name] || {};

    _currentView = 'item';
    showPanel('enc-npc-card');

    const card = document.getElementById('enc-npc-card');
    if (!card) return;

    // Type badge
    const typeEl = card.querySelector('.enc-npc-type');
    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS['Significant NPC'] || '') + ' Significant NPC';
      typeEl.className = 'enc-npc-type enc-detail-type enc-type-Significant-NPC';
    }

    // Name
    const nameEl = card.querySelector('.enc-npc-name');
    if (nameEl) nameEl.textContent = name;

    // Role / location chips row
    const infoRow = card.querySelector('.enc-npc-info-row');
    if (infoRow) {
      infoRow.innerHTML = '';
      if (data.role) {
        const chip = document.createElement('div');
        chip.className = 'enc-quest-npc-chip';
        chip.innerHTML = `<span class="enc-quest-npc-label">Role</span><span class="enc-quest-npc-val">${data.role}</span>`;
        infoRow.appendChild(chip);
      }
      if (data.location) {
        const chip = document.createElement('div');
        chip.className = 'enc-quest-npc-chip';
        chip.innerHTML = `<span class="enc-quest-npc-label">Location</span><span class="enc-quest-npc-val">${data.location}</span>`;
        infoRow.appendChild(chip);
      }
    }

    // Description
    const descEl = card.querySelector('.enc-npc-desc');
    if (descEl) {
      if (data.desc) {
        descEl.innerHTML = data.desc.replace(/\n/g, '<br>');
        descEl.classList.remove('enc-detail-nodesc');
      } else {
        descEl.innerHTML = '';
        descEl.classList.add('enc-detail-nodesc');
      }
    }

    // Body sections
    const body = card.querySelector('.enc-npc-body');
    if (!body) return;
    body.innerHTML = '';

    function mkSection(label) {
      const sec = document.createElement('div');
      sec.className = 'enc-quest-body-section';
      const hdr = document.createElement('div');
      hdr.className = 'enc-quest-section-hdr';
      hdr.textContent = label;
      sec.appendChild(hdr);
      body.appendChild(sec);
      return sec;
    }

    // Quest involvement
    if (data.quests && data.quests.length) {
      const sec = mkSection('Quest Involvement');
      const grid = document.createElement('div');
      grid.className = 'enc-grid';
      data.quests.forEach(qname => {
        const btn = document.createElement('button');
        btn.className = 'enc-loot-chip-link';
        btn.textContent = qname;
        const ti = ENC_ITEMS.findIndex(e => e[0] === qname);
        if (ti !== -1) btn.addEventListener('click', () => selectItem(ti));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
    }

    // Shop stock
    if (data.stock && data.stock.length) {
      const sec = mkSection('Shop Stock');
      data.stock.forEach(s => {
        const row = document.createElement('div');
        row.className = 'enc-npc-stock-row';
        if (s.link) {
          const btn = document.createElement('button');
          btn.className = 'enc-loot-chip-link';
          btn.textContent = s.item;
          if (s.encTab) {
            btn.addEventListener('click', () => window._encFilter(s.encTab, null));
          } else {
            const ti = ENC_ITEMS.findIndex(e => e[0] === s.item);
            if (ti !== -1) btn.addEventListener('click', () => selectItem(ti));
          }
          row.appendChild(btn);
        } else {
          const chip = document.createElement('span');
          chip.className = 'enc-loot-chip';
          chip.textContent = s.item;
          row.appendChild(chip);
        }
        if (s.price) {
          const price = document.createElement('span');
          price.className = 'enc-npc-stock-price';
          price.textContent = s.price;
          row.appendChild(price);
        }
        if (s.note) {
          const note = document.createElement('span');
          note.className = 'enc-npc-stock-note';
          note.textContent = s.note;
          row.appendChild(note);
        }
        sec.appendChild(row);
      });
    }

    // Notes
    if (data.notes && data.notes.length) {
      const sec = mkSection('Notes');
      data.notes.forEach(note => {
        const el = document.createElement('div');
        el.className = 'enc-quest-note';
        el.textContent = note;
        sec.appendChild(el);
      });
    }
  }

  /* ── Artifact detail panel ─────────────────────────────────────────────── */
  function showArtifactDetail(idx) {
    const it   = ENC_ITEMS[idx];
    const data = ARTIFACT_DATA[it[0]] || null;
    _currentView = 'item';
    showPanel('enc-detail-card');

    const nameEl  = document.getElementById('enc-detail-name');
    const typeEl  = document.getElementById('enc-detail-type');
    const descEl  = document.getElementById('enc-detail-desc');
    const extraEl = document.getElementById('enc-detail-extra');

    if (typeEl) {
      typeEl.textContent = (TYPE_ICONS[it[1]] || '') + ' ' + it[1];
      typeEl.className   = 'enc-detail-type enc-type-' + it[1].replace(/\s+/g, '-');
    }
    if (nameEl) nameEl.textContent = it[0];

    if (descEl) {
      if (it[2]) {
        descEl.innerHTML = it[2].replace(/\n/g, '<br>');
        descEl.classList.remove('enc-detail-nodesc');
        descEl.querySelectorAll('[data-enc-nav]').forEach(btn => {
          const targetIdx = ENC_ITEMS.findIndex(e => e[0] === btn.dataset.encNav);
          if (targetIdx !== -1) btn.addEventListener('click', () => selectItem(targetIdx));
        });
      } else {
        descEl.textContent = 'No description available.';
        descEl.classList.add('enc-detail-nodesc');
      }
    }

    if (!extraEl) return;
    extraEl.innerHTML = '';

    if (!data) return;

    if (data.obtainableFrom?.length) {
      const fromDiv = document.createElement('div');
      fromDiv.className = 'enc-artifact-from';
      const lbl = document.createElement('span');
      lbl.className = 'enc-artifact-from-label';
      lbl.textContent = 'Obtainable from: ';
      fromDiv.appendChild(lbl);
      data.obtainableFrom.forEach((src, i) => {
        if (i > 0) {
          const sep = document.createElement('span');
          sep.className = 'enc-artifact-from-sep';
          sep.textContent = ', ';
          fromDiv.appendChild(sep);
        }
        if (src.target) {
          const targetIdx = ENC_ITEMS.findIndex(e => e[0] === src.target);
          const btn = document.createElement('button');
          btn.className = 'enc-artifact-source-btn';
          btn.textContent = src.label;
          if (targetIdx !== -1) {
            btn.addEventListener('click', () => selectItem(targetIdx));
          }
          fromDiv.appendChild(btn);
        } else {
          const span = document.createElement('span');
          span.className = 'enc-artifact-source';
          span.textContent = src.label;
          fromDiv.appendChild(span);
        }
      });
      extraEl.appendChild(fromDiv);
    }

    if (data.passives?.length) {
      const passDiv = document.createElement('div');
      passDiv.className = 'enc-boss-passives';
      let html = `<div class="enc-boss-section-label">Passive</div>`;
      data.passives.forEach(p => {
        const nameHtml = p.name ? `<span class="enc-passive-name">${p.name}</span>` : '';
        html += `<div class="enc-passive-row">${nameHtml}<span class="enc-passive-desc">${p.effect.replace(/\n/g, '<br>')}</span></div>`;
      });
      passDiv.innerHTML = html;
      extraEl.appendChild(passDiv);
    }

    if (data.moves?.length) {
      const movesDiv = document.createElement('div');
      movesDiv.className = 'enc-boss-moves';
      const lbl = document.createElement('div');
      lbl.className = 'enc-boss-section-label';
      lbl.textContent = 'Active';
      movesDiv.appendChild(lbl);

      data.moves.forEach(m => {
        const costText = m.cost !== undefined && m.cost !== '' ? `${m.cost}E` : '';
        const cdText   = m.cooldown ? `CD${m.cooldown}` : '';
        const typeText = m.type && m.type !== 'N/A' ? m.type : '';
        const catText  = m.category || '';
        const metaStr  = [costText, cdText, typeText].filter(Boolean).join(' · ');

        const row = document.createElement('div');
        row.className = 'enc-passive-row';
        let innerHtml = `<span class="enc-passive-name">${m.name}`;
        if (metaStr) innerHtml += `<span class="enc-artifact-move-meta"> — ${metaStr}</span>`;
        innerHtml += `</span><span class="enc-passive-desc">`;
        if (catText) innerHtml += `<span class="enc-boss-move-category">${catText}</span>`;
        innerHtml += (m.effect || '').replace(/\n/g, '<br>') + `</span>`;
        row.innerHTML = innerHtml;
        movesDiv.appendChild(row);
      });

      extraEl.appendChild(movesDiv);
    }
  }

  /* ── Boss detail panel ──────────────────────────────────────────────────── */
  function showBossDetail(idx) {
    const it = ENC_ITEMS[idx];
    _currentView = 'item';
    showPanel('enc-detail-card');

    const nameEl  = document.getElementById('enc-detail-name');
    const typeEl  = document.getElementById('enc-detail-type');
    const descEl  = document.getElementById('enc-detail-desc');
    const extraEl = document.getElementById('enc-detail-extra');

    const bossKey  = it[0];
    const bossData = (typeof BOSS_DATA !== 'undefined') ? BOSS_DATA[bossKey] : null;
    const moveData = BOSS_MOVE_DATA[bossKey] || null;

    if (typeEl) {
      typeEl.textContent = '☠ Boss';
      typeEl.className   = 'enc-detail-type enc-type-Boss';
    }
    if (nameEl) nameEl.textContent = bossKey;
    if (descEl) {
      if (it[2]) {
        descEl.innerHTML = it[2].replace(/\n/g, '<br>');
        descEl.classList.remove('enc-detail-nodesc');
      } else {
        descEl.textContent = 'No description available.';
        descEl.classList.add('enc-detail-nodesc');
      }
    }

    if (!extraEl) return;
    extraEl.innerHTML = '';

    if (bossData) {
      // HP
      let hpHtml = `<div class="enc-boss-section-label">HP</div><div class="enc-boss-hp-rows">`;
      hpHtml += `<div class="enc-boss-hp-row"><span class="enc-boss-hp-label">Normal</span><span class="enc-boss-hp-val">${bossData.hp.toLocaleString()}</span></div>`;
      if (bossData.hpVariants) {
        for (const [variant, hp] of Object.entries(bossData.hpVariants)) {
          hpHtml += `<div class="enc-boss-hp-row"><span class="enc-boss-hp-label">${variant}</span><span class="enc-boss-hp-val enc-boss-hp-corrupted">${hp.toLocaleString()}</span></div>`;
        }
      }
      hpHtml += `</div>`;
      const hpDiv = document.createElement('div');
      hpDiv.className = 'enc-boss-hp';
      hpDiv.innerHTML = hpHtml;
      extraEl.appendChild(hpDiv);

      // Resistances
      if (bossData.res && Object.keys(bossData.res).length) {
        let resHtml = `<div class="enc-boss-section-label">Resistances</div><div class="enc-boss-res-grid">`;
        for (const [dmgType, mult] of Object.entries(bossData.res)) {
          const cls = mult > 1.0 ? 'enc-res-weak' : 'enc-res-resist';
          resHtml += `<div class="enc-res-chip ${cls}"><span class="enc-res-type">${dmgType}</span><span class="enc-res-val">${mult.toFixed(2)}x</span></div>`;
        }
        resHtml += `</div>`;
        const resDiv = document.createElement('div');
        resDiv.className = 'enc-boss-res';
        resDiv.innerHTML = resHtml;
        extraEl.appendChild(resDiv);
      }
    }

    if (moveData) {
      // Loot Table
      if (moveData.loot) {
        const lootWrap = document.createElement('div');
        lootWrap.className = 'enc-loot-section';

        const lootBtn = document.createElement('button');
        lootBtn.className = 'enc-loot-btn';
        const arrow = document.createElement('span');
        arrow.className = 'enc-loot-btn-arrow';
        arrow.textContent = '▾';
        lootBtn.append('Loot Table', arrow);

        const lootBody = document.createElement('div');
        lootBody.className = 'enc-loot-body';
        lootBody.style.display = 'none';

        const WEAPON_PREFIX_MAP = {
          'Dragon Weapons':                      'Dragon Bone ',
          'Blight Weapons':                      'Blightrock/wood ',
          'Sun Weapons':                         'Sun ',
          'Darkblood Weapons':                   'Darkblood ',
          'Sandstone Weapons':                   'Sandstone ',
          'Primordial Weapons (Corrupted only)': 'Primordial ',
          'Timelocked Weapons':                  'Timelocked ',
        };

        moveData.loot.categories.forEach(cat => {
          const catDiv = document.createElement('div');
          const label = document.createElement('div');
          label.className = 'enc-loot-cat-label';
          label.textContent = cat.label;
          catDiv.appendChild(label);

          const chips = document.createElement('div');
          chips.className = 'enc-loot-chips';
          const weaponSets = [];

          cat.items.forEach(item => {
            const weaponPrefix = WEAPON_PREFIX_MAP[item];
            if (weaponPrefix) {
              weaponSets.push({ item, prefix: weaponPrefix });
              return;
            }

            let encIdx;
            if (item === 'All Lesser Artifacts') {
              encIdx = ENC_ITEMS.findIndex(e => e[1] === 'Lesser Artifact');
            } else {
              const lower = item.toLowerCase();
              encIdx = ENC_ITEMS.findIndex(e => e[0].toLowerCase() === lower);
            }
            if (encIdx !== -1) {
              const chip = document.createElement('button');
              chip.className = 'enc-loot-chip enc-loot-chip-link';
              chip.textContent = item;
              chip.addEventListener('click', () => selectItem(encIdx));
              chips.appendChild(chip);
            } else {
              const chip = document.createElement('span');
              chip.className = 'enc-loot-chip';
              chip.textContent = item;
              chips.appendChild(chip);
            }
          });

          if (chips.children.length) catDiv.appendChild(chips);

          weaponSets.forEach(({ item, prefix }) => {
            const setWrap = document.createElement('div');
            setWrap.style.cssText = 'margin-top:4px;';

            const setBtn = document.createElement('button');
            setBtn.className = 'enc-loot-chip enc-loot-chip-link';
            setBtn.style.cssText = 'display:inline-flex;align-items:center;gap:5px;';
            const setArrow = document.createElement('span');
            setArrow.style.cssText = 'font-size:9px;opacity:0.6;';
            setArrow.textContent = '▾';
            setBtn.append(item, setArrow);

            const setList = document.createElement('div');
            setList.className = 'enc-loot-chips';
            setList.style.cssText = 'display:none;margin-top:5px;padding-left:6px;';

            ENC_ITEMS.forEach((e, i) => {
              if (e[1] === 'Weapon' && e[0].startsWith(prefix)) {
                const wBtn = document.createElement('button');
                wBtn.className = 'enc-loot-chip enc-loot-chip-link';
                wBtn.textContent = e[0];
                wBtn.addEventListener('click', ev => { ev.stopPropagation(); selectItem(i); });
                setList.appendChild(wBtn);
              }
            });

            setBtn.addEventListener('click', () => {
              const open = setList.style.display !== 'none';
              setList.style.display = open ? 'none' : 'flex';
              setArrow.textContent = open ? '▾' : '▴';
            });

            setWrap.appendChild(setBtn);
            setWrap.appendChild(setList);
            catDiv.appendChild(setWrap);
          });

          lootBody.appendChild(catDiv);
        });

        if (moveData.loot.notes?.length) {
          const notesDiv = document.createElement('div');
          notesDiv.className = 'enc-loot-notes';
          notesDiv.innerHTML = moveData.loot.notes.join('<br>');
          lootBody.appendChild(notesDiv);
        }

        lootBtn.addEventListener('click', () => {
          const open = lootBody.style.display !== 'none';
          lootBody.style.display = open ? 'none' : 'flex';
          arrow.textContent = open ? '▾' : '▴';
        });

        lootWrap.appendChild(lootBtn);
        lootWrap.appendChild(lootBody);
        extraEl.appendChild(lootWrap);
      }

      // Passives
      if (moveData.passives?.length) {
        const wrap = document.createElement('div');
        wrap.className = 'enc-loot-section';

        const hdr = document.createElement('button');
        hdr.className = 'enc-loot-btn';
        const arr = document.createElement('span');
        arr.className = 'enc-loot-btn-arrow';
        arr.textContent = '▾';
        hdr.append('Passives', arr);

        const body = document.createElement('div');
        body.className = 'enc-boss-passives';
        body.style.display = 'none';
        moveData.passives.forEach(p => {
          const row = document.createElement('div');
          row.className = 'enc-passive-row';
          row.innerHTML = `<span class="enc-passive-name">${p.name}</span><span class="enc-passive-desc">${p.description}</span>`;
          body.appendChild(row);
        });

        hdr.addEventListener('click', () => {
          const open = body.style.display !== 'none';
          body.style.display = open ? 'none' : 'flex';
          arr.textContent = open ? '▾' : '▴';
        });

        wrap.appendChild(hdr);
        wrap.appendChild(body);
        extraEl.appendChild(wrap);
      }

      // Moves
      if (moveData.learns?.length) {
        const wrap = document.createElement('div');
        wrap.className = 'enc-loot-section';

        const hdr = document.createElement('button');
        hdr.className = 'enc-loot-btn';
        const arr = document.createElement('span');
        arr.className = 'enc-loot-btn-arrow';
        arr.textContent = '▾';
        hdr.append('Moves', arr);

        const body = document.createElement('div');
        body.className = 'enc-boss-moves';
        body.style.display = 'none';

        moveData.learns.forEach((m, mi) => {
          const btn = document.createElement('button');
          btn.className = 'enc-move-btn';
          const costText = m.cost !== undefined ? `${m.cost}E` : '';
          const cdText   = m.cooldown           ? `CD${m.cooldown}` : '';
          const metaStr  = [costText, cdText].filter(Boolean).join(' · ');
          btn.innerHTML  = `<span class="enc-move-btn-name">${m.name}</span><span class="enc-move-btn-meta"><span style="font-size:10px;color:#555">${metaStr}</span></span>`;
          btn.addEventListener('click', () => showBossMoveDetail(idx, mi));
          body.appendChild(btn);
        });

        hdr.addEventListener('click', () => {
          const open = body.style.display !== 'none';
          body.style.display = open ? 'none' : 'flex';
          arr.textContent = open ? '▾' : '▴';
        });

        wrap.appendChild(hdr);
        wrap.appendChild(body);
        extraEl.appendChild(wrap);
      }
    }
  }

  /* ── Boss move detail panel ─────────────────────────────────────────────── */
  function showBossMoveDetail(bossIdx, moveIdx) {
    _moveSource  = { classIdx: bossIdx, moveIdx, isBoss: true };
    _currentView = 'move';
    showPanel('enc-move-card');

    const bossName = ENC_ITEMS[bossIdx][0];
    const m        = BOSS_MOVE_DATA[bossName]?.learns?.[moveIdx];
    if (!m) return;

    const card = document.getElementById('enc-move-card');
    if (!card) return;

    const nameEl   = card.querySelector('.enc-move-name');
    const typePill = card.querySelector('.enc-move-type-badge');
    const quoteEl  = card.querySelector('.enc-move-quote');
    const statsEl  = card.querySelector('.enc-move-stats');
    const effectEl = card.querySelector('.enc-move-effect');

    if (nameEl)   nameEl.textContent = m.name;
    if (typePill) { typePill.textContent = m.type || ''; typePill.className = 'enc-move-type-badge enc-mpill-' + (m.type || '').toLowerCase(); }
    if (quoteEl)  { quoteEl.textContent = ''; quoteEl.style.display = 'none'; }

    if (statsEl) {
      statsEl.innerHTML = '';
      const stats = [];
      if (m.cost !== undefined) stats.push({ label: 'Cost', val: m.cost + ' E' });
      if (m.cooldown)           stats.push({ label: 'CD',   val: m.cooldown });
      if (m.moveType)           stats.push({ label: 'Type', val: m.moveType });
      stats.forEach(s => {
        const chip = document.createElement('div');
        chip.className = 'enc-stat-chip';
        chip.innerHTML = `<span class="enc-stat-label">${s.label}</span><span class="enc-stat-val">${s.val}</span>`;
        statsEl.appendChild(chip);
      });
    }

    if (effectEl) {
      let html = '';
      if (m.category) html += `<div class="enc-boss-move-category">${m.category}</div>`;
      if (m.condition) html += `<div class="enc-boss-move-condition"><span class="enc-boss-move-cond-label">Condition</span>${m.condition}</div>`;
      html += (m.effect || '').replace(/\n/g, '<br>');
      effectEl.innerHTML = html;
    }
  }

  /* ── Class / Race detail panel ──────────────────────────────────────────── */
  function showClassDetail(idx) {
    const it      = ENC_ITEMS[idx];
    const name    = it[0];
    const type    = it[1];
    const isRace  = type === 'Race';
    const moveData = getMoveData(idx);

    _currentView = 'class';
    showPanel('enc-class-card');

    const card = document.getElementById('enc-class-card');
    if (!card) return;

    // Type badge
    const badge = card.querySelector('.enc-class-type');
    if (badge) {
      badge.textContent = (TYPE_ICONS[type] || '') + ' ' + type;
      badge.className   = 'enc-class-type enc-type-' + type.replace(/\s+/g, '-');
    }

    // Name
    const nameEl = card.querySelector('.enc-class-name');
    if (nameEl) nameEl.textContent = name;

    // Description
    const descEl = card.querySelector('.enc-class-desc');
    if (descEl) {
      if (it[2]) {
        if (name.includes('(Obtainable)')) {
          descEl.innerHTML = '';
          const btn = document.createElement('button');
          btn.className = 'enc-move-btn';
          btn.innerHTML = `<span class="enc-move-btn-name">How to Obtain</span><span class="enc-move-btn-meta">›</span>`;
          btn.addEventListener('click', () => showObtainDetail(idx));
          descEl.appendChild(btn);
        } else {
          descEl.innerHTML = it[2].replace(/\n/g, '<br>');
          descEl.querySelectorAll('[data-enc-nav]').forEach(btn => {
            const targetIdx = ENC_ITEMS.findIndex(e => e[0] === btn.dataset.encNav);
            if (targetIdx !== -1) btn.addEventListener('click', () => selectItem(targetIdx));
          });
        }
        descEl.classList.remove('enc-detail-nodesc');
      } else if (type === 'Weapon') {
        descEl.innerHTML = '';
        descEl.classList.add('enc-detail-nodesc');
      } else {
        descEl.textContent = 'No description available.';
        descEl.classList.add('enc-detail-nodesc');
      }
      // Weapon group description (obtain source + shard slots)
      if (type === 'Weapon') {
        const grp = WEAPON_GROUPS.find(g => g.prefix ? name.startsWith(g.prefix) : g.names?.has(name));
        if (grp?.desc) {
          const grpDiv = document.createElement('div');
          grpDiv.innerHTML = grp.desc.replace(/\n/g, '<br>');
          grpDiv.querySelectorAll('[data-enc-nav]').forEach(btn => {
            const targetIdx = ENC_ITEMS.findIndex(e => e[0] === btn.dataset.encNav);
            if (targetIdx !== -1) btn.addEventListener('click', () => selectItem(targetIdx));
          });
          descEl.appendChild(grpDiv);
          descEl.classList.remove('enc-detail-nodesc');
        }
      }
    }

    // Innate passives
    const passivesEl = card.querySelector('.enc-class-passives');
    if (passivesEl) {
      passivesEl.innerHTML = '';
      const passives = moveData?.innatePassives || [];
      if (passives.length) {
        const label = document.createElement('div');
        label.className = 'enc-moves-label';
        label.textContent = 'Innate Passives';
        passivesEl.appendChild(label);
        passives.forEach(p => {
          const row = document.createElement('div');
          row.className = 'enc-passive-row';
          row.innerHTML = `<span class="enc-passive-name">${p.name}</span><span class="enc-passive-desc">${p.description || p.effect || ''}</span>`;
          passivesEl.appendChild(row);
        });
      }
    }

    // Extras slot (e.g. tracker buttons)
    const extrasEl = document.getElementById('enc-class-extras');
    if (extrasEl) {
      extrasEl.innerHTML = '';
      if (type === 'Super Class') {
        // Reference text from js/data-evolutions.js.
        const addCards = (title, list) => {
          if (!list?.length) return;
          const label = document.createElement('div');
          label.className = 'enc-moves-label';
          label.textContent = title;
          extrasEl.appendChild(label);
          list.forEach(v => {
            const row = document.createElement('div');
            row.className = 'enc-passive-row';
            row.innerHTML = `<span class="enc-passive-name">${v.name}</span><span class="enc-passive-desc">${v.desc.replace(/\n/g, '<br>')}</span>`;
            extrasEl.appendChild(row);
          });
        };
        addCards('Masteries', window.CLASS_MASTERY_NOTES?.[name]);
        addCards('Evolutions', window.CLASS_EVOLUTIONS?.[name]);
      }
      if (name === 'Venia') {
        const btn = document.createElement('button');
        btn.className = 'vt-open-btn';
        btn.textContent = 'Open Orb Tracker';
        btn.addEventListener('click', window._veniaTrackerOpen);
        extrasEl.appendChild(btn);
      }
      if (name === 'Petent') {
        const btn = document.createElement('button');
        btn.className = 'vt-open-btn';
        btn.textContent = 'Open Location Tracker';
        btn.addEventListener('click', window._petentTrackerOpen);
        extrasEl.appendChild(btn);
      }
      if (name === 'Astra') {
        const btn = document.createElement('button');
        btn.className = 'vt-open-btn';
        btn.textContent = 'Open Astra Tracker';
        btn.addEventListener('click', window._astraTrackerOpen);
        extrasEl.appendChild(btn);
      }
      if (name === 'Amorus (Obtainable)') {
        const btn = document.createElement('button');
        btn.className = 'vt-open-btn';
        btn.textContent = 'Open Amorus Tracker';
        btn.addEventListener('click', window._amorusTrackerOpen);
        extrasEl.appendChild(btn);
      }
    }

    // Learned moves
    const movesEl = card.querySelector('.enc-class-moves');
    if (movesEl) {
      movesEl.innerHTML = '';
      const learns = moveData?.learns || [];
      if (learns.length) {
        const label = document.createElement('div');
        label.className = 'enc-moves-label';
        label.textContent = (type === 'Weapon' || type === 'Gear') ? 'Passives & Actives' : (type === 'Covenant') ? 'Abilities' : 'Moves';
        movesEl.appendChild(label);
        learns.forEach((m, mi) => {
          const btn = document.createElement('button');
          btn.className = 'enc-move-btn';
          const lvlText = m.level != null ? (type === 'Covenant' ? `Rank ${m.level}` : `Lv${m.level}`) : '';
          const typeBadge     = m.type ? `<span class="enc-move-type-pill enc-mpill-${m.type.toLowerCase()}">${m.type}</span>` : '';
          const moveTypeBadge = (m.moveType && m.moveType !== 'N/A') ? `<span class="enc-move-type-pill enc-mpill-${m.moveType.toLowerCase()}">${m.moveType}</span>` : '';
          btn.innerHTML = `<span class="enc-move-btn-name">${m.name}</span><span class="enc-move-btn-meta">${lvlText}${moveTypeBadge}${typeBadge}</span>`;
          btn.addEventListener('click', () => showMoveDetail(idx, mi, isRace));
          movesEl.appendChild(btn);
        });
      }
    }
  }

  /* ── Move detail panel ──────────────────────────────────────────────────── */
  function showMoveDetail(classIdx, moveIdx, isRace) {
    _moveSource  = { classIdx, moveIdx, isRace };
    _currentView = 'move';
    showPanel('enc-move-card');

    const moveData = getMoveData(classIdx);
    const m        = moveData?.learns?.[moveIdx];
    if (!m) return;

    const card = document.getElementById('enc-move-card');
    if (!card) return;

    const nameEl   = card.querySelector('.enc-move-name');
    const typePill = card.querySelector('.enc-move-type-badge');
    const quoteEl  = card.querySelector('.enc-move-quote');
    const statsEl  = card.querySelector('.enc-move-stats');
    const effectEl = card.querySelector('.enc-move-effect');

    if (nameEl) nameEl.textContent = m.name;

    if (typePill) {
      typePill.textContent = m.type || '';
      typePill.className   = 'enc-move-type-badge enc-mpill-' + (m.type || '').toLowerCase();
    }

    if (quoteEl) {
      quoteEl.textContent = m.quote || '';
      quoteEl.style.display = m.quote ? '' : 'none';
    }

    // Stats row
    if (statsEl) {
      statsEl.innerHTML = '';
      const stats = [];
      if (m.level)                stats.push({ label: 'Level', val: m.level });
      if (m.cost !== undefined)   stats.push({ label: 'Cost',  val: m.cost });
      if (m.cooldown !== undefined) stats.push({ label: 'CD',  val: m.cooldown });
      if (m.moveType)             stats.push({ label: 'Type',  val: m.moveType });
      if (m.category)             stats.push({ label: 'Cat',   val: m.category });
      if (m.damage !== undefined) stats.push({ label: 'Dmg',   val: m.damage });
      if (m.scaling)              stats.push({ label: 'Scl',   val: m.scaling });
      if (m.duration !== undefined) stats.push({ label: 'Dur', val: m.duration + ' turns' });
      stats.forEach(s => {
        const chip = document.createElement('div');
        chip.className = 'enc-stat-chip';
        chip.innerHTML = `<span class="enc-stat-label">${s.label}</span><span class="enc-stat-val">${s.val}</span>`;
        statsEl.appendChild(chip);
      });
    }

    if (effectEl) {
      effectEl.innerHTML = (m.effect || '').replace(/\n/g, '<br>');
      if (m.hpCalc) {
        const calc = document.createElement('div');
        calc.className = 'enc-hp-calc';
        calc.innerHTML = `
          <div class="enc-hp-calc-label">Damage Calculator</div>
          <div class="enc-hp-calc-row">
            <span class="enc-hp-calc-stat">Summon HP</span>
            <input type="range" min="0" max="100" value="90" id="enc-summon-hp-slider" class="enc-hp-slider">
            <span id="enc-summon-hp-val" class="enc-hp-calc-pct">90%</span>
          </div>
          <div class="enc-hp-calc-row">
            <span class="enc-hp-calc-stat">Damage</span>
            <span id="enc-summon-dmg-val" class="enc-hp-calc-dmg">≈ 121.5</span>
          </div>`;
        effectEl.appendChild(calc);
        const slider = calc.querySelector('#enc-summon-hp-slider');
        const hpVal  = calc.querySelector('#enc-summon-hp-val');
        const dmgVal = calc.querySelector('#enc-summon-dmg-val');
        function updateCalc() {
          const pct = slider.value / 100;
          const dmg = -110.59717 * pct + 220.07394;
          hpVal.textContent  = slider.value + '%';
          dmgVal.textContent = '≈ ' + dmg.toFixed(1);
        }
        slider.addEventListener('input', updateCalc);
        updateCalc();
      }
    }
  }

  function showObtainDetail(idx) {
    const it = ENC_ITEMS[idx];
    _moveSource  = { classIdx: idx, isRace: true };
    _currentView = 'move';
    showPanel('enc-move-card');

    const card = document.getElementById('enc-move-card');
    if (!card) return;

    const badge   = card.querySelector('.enc-move-type-badge');
    const nameEl  = card.querySelector('.enc-move-name');
    const quoteEl = card.querySelector('.enc-move-quote');
    const statsEl = card.querySelector('.enc-move-stats');
    const effectEl = card.querySelector('.enc-move-effect');

    if (badge)   { badge.textContent = ''; badge.className = 'enc-move-type-badge'; }
    if (nameEl)  nameEl.textContent = `How to Obtain (${it[0].replace(' (Obtainable)', '')})`;
    if (quoteEl) { quoteEl.textContent = ''; quoteEl.style.display = 'none'; }
    if (statsEl) statsEl.innerHTML = '';
    if (effectEl) effectEl.innerHTML = (it[2] || '').replace(/\n/g, '<br>');
  }

  /* ── Public API ──────────────────────────────────────────────────────────── */
  /* ── Overlay API ─────────────────────────────────────────────────────────── */
  window._ENC_ITEMS          = ENC_ITEMS;
  window._ENC_TYPE_ORDER     = TYPE_ORDER;
  window._ENC_TYPE_ICONS     = TYPE_ICONS;
  window._ENC_TRAINER_GROUPS = TRAINER_GROUPS;
  // Read only, for Lost Lore's questions (js/lore.js).
  window._ENC_BOSS_MOVES     = BOSS_MOVE_DATA;
  window._ENC_STATUSES       = MECHANIC_DATA['Status Effects'].statuses;
  window._encGotoItem  = function (idx) {
    if (window.switchPage) window.switchPage('encyclopedia');
    setTimeout(() => selectItem(idx), 80);
  };

  window._encGetDetail = function (idx) {
    const it = ENC_ITEMS[idx];
    if (!it) return '';
    const [name, type, desc] = it;
    const S = (css) => `style="${css}"`;
    const sectionLabel = `font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#555;margin:10px 0 4px;`;
    const passiveName  = `font-size:12px;font-weight:600;color:#ddd;margin-bottom:2px;`;
    const passiveDesc  = `font-size:12px;color:#aaa;line-height:1.5;margin-bottom:8px;`;
    const moveName     = `font-size:12px;font-weight:600;color:#ddd;margin-bottom:2px;`;
    const moveMeta     = `font-size:10px;color:#555;margin-left:6px;`;
    const moveEff      = `font-size:12px;color:#aaa;line-height:1.5;margin-bottom:8px;`;

    let h = `<div ${S('display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;')}>
      <span ${S('font-size:10px;padding:2px 7px;border-radius:3px;background:#1a1a2a;color:#888;font-family:Rajdhani,Arial,sans-serif;font-weight:600;')}>${type}</span>
      <span ${S('font-family:Rajdhani,Arial,sans-serif;font-size:16px;font-weight:700;color:#fff;')}>${name}</span>
    </div>`;

    if (desc) h += `<div ${S('font-size:12px;color:#aaa;line-height:1.6;margin-bottom:10px;')}>${desc.replace(/\n/g,'<br>')}</div>`;

    // Weapon group description (obtain source + shard slots)
    if (type === 'Weapon') {
      const grp = WEAPON_GROUPS.find(g => g.prefix ? name.startsWith(g.prefix) : g.names?.has(name));
      if (grp?.desc) h += `<div ${S('font-size:12px;color:#aaa;line-height:1.6;margin-bottom:10px;')}>${grp.desc.replace(/\n/g,'<br>')}</div>`;
    }

    // Artifact / Enchant / Weapon Modifier
    if (['Artifact','Lesser Artifact','Enchant','Weapon Modifier'].includes(type)) {
      const a = ARTIFACT_DATA?.[name];
      if (a) {
        if (a.obtainableFrom?.length) {
          h += `<div ${S(sectionLabel)}>Obtainable From</div>`;
          a.obtainableFrom.forEach(s => { h += `<div ${S('font-size:12px;color:#999;padding:2px 0;')}>${s.label}</div>`; });
        }
        if (a.passives?.length) {
          h += `<div ${S(sectionLabel)}>Passives</div>`;
          a.passives.forEach(p => {
            if (p.name) h += `<div ${S(passiveName)}>${p.name}</div>`;
            h += `<div ${S(passiveDesc)}>${(p.description||p.effect||'').replace(/\n/g,'<br>')}</div>`;
          });
        }
        if (a.moves?.length) {
          h += `<div ${S(sectionLabel)}>Moves</div>`;
          a.moves.forEach(m => {
            const meta = [m.cost!=null?`Cost:${m.cost}`:'',m.cooldown!=null?`CD:${m.cooldown}`:'',m.moveType||''].filter(Boolean).join(' · ');
            h += `<div ${S(moveName)}>${m.name}${meta?`<span ${S(moveMeta)}>${meta}</span>`:''}</div>`;
            h += `<div ${S(moveEff)}>${(m.effect||'').replace(/\n/g,'<br>')}</div>`;
          });
        }
      }
    }

    // Classes / Races / Weapons / Covenants / Marks / Gear
    if (CLASS_TYPES.has(type)) {
      const md = getMoveData(idx);
      if (md?.innatePassives?.length) {
        h += `<div ${S(sectionLabel)}>Innate Passives</div>`;
        md.innatePassives.forEach(p => {
          if (p.name) h += `<div ${S(passiveName)}>${p.name}</div>`;
          h += `<div ${S(passiveDesc)}>${(p.description||p.effect||'').replace(/\n/g,'<br>')}</div>`;
        });
      }
      if (md?.learns?.length) {
        h += `<div ${S(sectionLabel)}>Moves</div>`;
        md.learns.forEach(m => {
          const lvl = m.level!=null?(type==='Covenant'?`Rank ${m.level}`:`Lv${m.level}`):'';
          h += `<div ${S(moveName)}>${m.name}${lvl?`<span ${S(moveMeta)}>${lvl}</span>`:''}${m.type?`<span ${S(moveMeta)}>${m.type}</span>`:''}</div>`;
          h += `<div ${S(moveEff)}>${(m.effect||'').replace(/\n/g,'<br>')}</div>`;
        });
      }
    }

    // Bosses / Mobs / Mini Bosses
    if (type === 'Boss' || type === 'Mini Boss' || type === 'Mob') {
      const bossKey = type === 'Mob' ? Object.keys(BOSS_MOVE_DATA).find(k => k.toLowerCase() === name.toLowerCase()) || name : name;
      const bd = BOSS_MOVE_DATA?.[bossKey]?.learns || BOSS_MOVE_DATA?.[bossKey];
      if (Array.isArray(bd) && bd.length) {
        h += `<div ${S(sectionLabel)}>Moves & Passives</div>`;
        bd.forEach(m => {
          h += `<div ${S(moveName)}>${m.name}${m.category?`<span ${S(moveMeta)}>${m.category}</span>`:''}</div>`;
          h += `<div ${S(moveEff)}>${(m.effect||'').replace(/\n/g,'<br>')}</div>`;
        });
      }
    }

    return h;
  };

  window._encFilter = function (type, btn) {
    _activeType  = type;
    _selectedIdx = -1;
    document.querySelectorAll('.enc-type-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    const wrap = document.querySelector('.enc-wrap');
    if (wrap) wrap.classList.toggle('enc-typed', type !== 'all');
    showPanel('enc-detail-empty');
    render();
  };

  window._encSearch = function (q) {
    _searchTerm  = q.trim().toLowerCase();
    _selectedIdx = -1;
    showPanel('enc-detail-empty');
    render();
  };

  window._encMoveBack = function () {
    if (_moveSource == null) return;
    if (_moveSource.isBoss) showBossDetail(_moveSource.classIdx);
    else showClassDetail(_moveSource.classIdx);
  };

  /* ── Venia Orb Tracker ──────────────────────────────────────────────────── */
  const VENIA_ORBS = ['Caldera Orb', 'Blades Orb', 'Deeproot Orb', 'Icerift Orb'];

  const VENIA_ARTIFACTS = [
    { name: 'Memory Fragment',     category: 'Lesser Artifact' },
    { name: 'Soul Dust',           category: 'Lesser Artifact' },
    { name: 'Lineage Shard',       category: 'Lesser Artifact' },
    { name: 'Phoenix Tear',        category: 'Lesser Artifact' },
    { name: 'Resplendent Essence', category: 'Lesser Artifact' },
    { name: 'Void Key',            category: 'Lesser Artifact' },
    { name: 'Echo Shard',          category: 'Lesser Artifact' },
    { name: 'Reality Watch',       category: "Yar'thul Drop" },
    { name: "Narthana's Sigil",    category: "Yar'thul Drop" },
    { name: 'Shifting Hourglass',  category: "Yar'thul Drop" },
    { name: 'Dark Sigil',          category: 'Thorian Drop' },
    { name: "Metrom's Amulet",     category: 'Thorian Drop' },
    { name: 'Stellian Core',       category: 'Thorian Drop' },
    { name: 'Chaos Orb',           category: "Metrom's / Other" },
    { name: 'Skyward Totem',       category: "Metrom's / Other" },
    { name: "Arkahia's Visage",    category: "Metrom's / Other" },
    { name: "Heaven's Authority",  category: "Metrom's / Other" },
    { name: 'Paranoxian Crux',     category: "Metrom's / Other" },
  ];

  const VT_KEY = 'al-venia-tracker';

  /* Document targets for PiP support — overlay.js calls _vtSetDoc/_ptSetDoc/
     _atSetDoc to redirect renders into the PiP window. Reset to `document`
     when PiP closes or the user switches tabs.                             */
  let _vtDoc = document;
  let _ptDoc = document;
  let _atDoc = document;
  let _amDoc = document;

  function vtGetMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(VT_KEY));
      if (raw && Array.isArray(raw.tabs)) return raw;
      // migrate old flat format
      return { tabs: [{ id: 't1', name: 'Run 1', data: raw || {} }], activeTab: 't1' };
    } catch {
      return { tabs: [{ id: 't1', name: 'Run 1', data: {} }], activeTab: 't1' };
    }
  }
  function vtSaveMeta(meta)      { localStorage.setItem(VT_KEY, JSON.stringify(meta)); }
  function vtNewId()             { return 't' + Date.now(); }
  function vtActiveTab(meta)     {
    if (!Array.isArray(meta.tabs) || !meta.tabs.length) meta.tabs = [{ id: 't1', name: 'Run 1', data: {} }];
    const tab = meta.tabs.find(t => t.id === meta.activeTab) || meta.tabs[0];
    if (!tab.data || typeof tab.data !== 'object') tab.data = {};
    return tab;
  }
  function vtGetData(meta)       { return vtActiveTab(meta).data; }
  function vtSetData(meta, d)    { vtActiveTab(meta).data = d; }
  function vtGet(d, orb, art)    { return d[orb]?.[art] || 0; }
  function vtGetTier(meta)       { return vtActiveTab(meta).tier || 1; }
  function vtSetTier(meta, tier) { vtActiveTab(meta).tier = tier; }

  // Venia and Petent stop at Tier 3 now. A run someone already set to 4 or 5
  // keeps those buttons, so their saved tab does not lose the tier it is on and
  // become unselectable - the cap applies to what a NEW run can climb to, not
  // retroactively to work already done.
  const MARK_TIER_CAP = 3;

  // Tying the button list to the tier the run is CURRENTLY on made it a one-way
  // door: a Tier 5 run that clicked down to Tier 2 to check something could
  // never get back, because 4 and 5 stopped being drawn. The tab remembers its
  // own high-water mark instead, written once, the first time it is seen above
  // the cap.
  function markTierTop(tab) {
    if (!tab) return MARK_TIER_CAP;
    const tier = tab.tier || 1;
    if (tier > MARK_TIER_CAP && (tab.legacyTop || 0) < tier) tab.legacyTop = tier;
    return Math.max(MARK_TIER_CAP, tab.legacyTop || 0);
  }

  function markTierButtons(top) {
    const out = [];
    for (let t = 1; t <= top; t++) out.push(t);
    return out;
  }

  function vtRenderTier() {
    const el = _vtDoc.getElementById('venia-tracker-tier');
    if (!el) return;
    const meta = vtGetMeta();
    const tier = vtGetTier(meta);
    const before = vtActiveTab(meta).legacyTop || 0;
    const top = markTierTop(vtActiveTab(meta));
    if ((vtActiveTab(meta).legacyTop || 0) !== before) vtSaveMeta(meta);
    el.innerHTML = '';
    const label = _vtDoc.createElement('span');
    label.className = 'pt-tier-label';
    label.textContent = 'Tier:';
    el.appendChild(label);
    markTierButtons(top).forEach(t => {
      const btn = _vtDoc.createElement('button');
      btn.className = 'pt-tier-btn' + (tier === t ? ' pt-tier-active' : '')
                    + (t > MARK_TIER_CAP ? ' pt-tier-legacy' : '');
      if (t > MARK_TIER_CAP) btn.title = 'Tier ' + t + ' no longer exists — kept because this run is on it';
      btn.textContent = `Tier ${t}`;
      btn.addEventListener('click', () => {
        const m = vtGetMeta(); vtSetTier(m, t); vtSaveMeta(m); vtRender();
      });
      el.appendChild(btn);
    });
  }

  function vtRenderTabs(meta) {
    const tabsEl = _vtDoc.getElementById('venia-tracker-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    meta.tabs.forEach(tab => {
      const wrap = _vtDoc.createElement('div');
      wrap.className = 'vt-tab-wrap' + (tab.id === meta.activeTab ? ' vt-tab-active' : '');

      const nameBtn = _vtDoc.createElement('button');
      nameBtn.className = 'vt-tab-btn';
      nameBtn.textContent = tab.name;
      nameBtn.title = 'Click to switch · Double-click to rename';
      nameBtn.addEventListener('click', () => {
        meta.activeTab = tab.id;
        vtSaveMeta(meta);
        vtRender();
      });
      nameBtn.addEventListener('dblclick', e => {
        e.stopPropagation();
        const newName = prompt('Rename tab:', tab.name);
        if (newName && newName.trim()) {
          tab.name = newName.trim();
          vtSaveMeta(meta);
          vtRender();
        }
      });
      wrap.appendChild(nameBtn);

      if (meta.tabs.length > 1) {
        const delBtn = _vtDoc.createElement('button');
        delBtn.className = 'vt-tab-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete tab';
        delBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!confirm(`Delete "${tab.name}"?`)) return;
          const idx = meta.tabs.findIndex(t => t.id === tab.id);
          meta.tabs.splice(idx, 1);
          if (meta.activeTab === tab.id) {
            meta.activeTab = meta.tabs[Math.max(0, idx - 1)].id;
          }
          vtSaveMeta(meta);
          vtRender();
        });
        wrap.appendChild(delBtn);
      }

      tabsEl.appendChild(wrap);
    });

    const addBtn = _vtDoc.createElement('button');
    addBtn.className = 'vt-tab-add';
    addBtn.textContent = '+ Add Tab';
    addBtn.addEventListener('click', () => {
      const name = prompt('Tab name:', `Run ${meta.tabs.length + 1}`);
      if (!name || !name.trim()) return;
      const id = vtNewId();
      meta.tabs.push({ id, name: name.trim(), data: {} });
      meta.activeTab = id;
      vtSaveMeta(meta);
      vtRender();
    });
    tabsEl.appendChild(addBtn);
  }

  function vtRender() {
    const meta = vtGetMeta();
    const data = vtGetData(meta);
    const tier = vtGetTier(meta);
    vtRenderTabs(meta);
    vtRenderTier();

    const grid = _vtDoc.getElementById('venia-tracker-grid');
    if (!grid) return;
    grid.innerHTML = '';
    VENIA_ORBS.forEach(orb => {
      const col = _vtDoc.createElement('div');
      col.className = 'vt-col';

      // Per-column T1 validation: need exactly 3 green before T2+ view activates
      const greenCount = VENIA_ARTIFACTS.filter(a => vtGet(data, orb, a.name) === 1).length;
      const colReady   = tier === 1 || greenCount === 3;

      const hdr = _vtDoc.createElement('div');
      hdr.className = 'vt-col-hdr';
      const warnSpan = (tier > 1 && !colReady)
        ? `<span class="vt-col-warn">${greenCount}/3 T1 picks</span>` : '';
      hdr.innerHTML = `<span>${orb}</span>${warnSpan}<button class="vt-reset-btn" onclick="window._veniaOrbReset('${CSS.escape(orb)}')">Reset</button>`;
      col.appendChild(hdr);

      let lastCat = null;
      VENIA_ARTIFACTS.forEach(a => {
        if (a.category !== lastCat) {
          const catDiv = _vtDoc.createElement('div');
          catDiv.className = 'vt-cat-label';
          catDiv.textContent = a.category;
          col.appendChild(catDiv);
          lastCat = a.category;
        }
        const val = vtGet(data, orb, a.name);
        // Per-tier pick: separate from T1 state, stored in data.tierPicks[tier][orb][artName]
        const tierPick = tier > 1 ? (data.tierPicks?.[tier]?.[orb]?.[a.name] || 0) : 0;
        let cls, icon;
        if (tier > 1 && colReady) {
          if (val === 1) {
            // T1 green: show as green if picked for this tier, dark/unselected otherwise
            cls  = tierPick ? 'vt-state-green' : 'vt-state-collected';
            icon = tierPick ? '✓' : '○';
          } else {
            // Not picked in T1: always red
            cls  = 'vt-state-red';
            icon = '✕';
          }
        } else {
          // T1 view or column not yet valid: normal cycling
          cls  = val === 1 ? 'vt-state-green' : val === 2 ? 'vt-state-red' : '';
          icon = val === 1 ? '✓' : val === 2 ? '✕' : '○';
        }
        const row = _vtDoc.createElement('button');
        row.className = `vt-artifact-row ${cls}`;
        row.innerHTML = `<span class="vt-artifact-icon">${icon}</span><span class="vt-artifact-name">${a.name}</span>`;
        row.addEventListener('click', () => {
          const m = vtGetMeta();
          const d = vtGetData(m);
          const curTier = vtGetTier(m);
          const curVal  = vtGet(d, orb, a.name);
          if (curTier > 1 && curVal === 1) {
            // Collected item: toggle tier pick only (green ↔ unselected), don't touch T1 state
            if (!d.tierPicks)                  d.tierPicks = {};
            if (!d.tierPicks[curTier])         d.tierPicks[curTier] = {};
            if (!d.tierPicks[curTier][orb])    d.tierPicks[curTier][orb] = {};
            d.tierPicks[curTier][orb][a.name] = d.tierPicks[curTier][orb][a.name] ? 0 : 1;
          } else {
            // T1 view or red item: normal T1 cycle
            if (!d[orb]) d[orb] = {};
            d[orb][a.name] = (vtGet(d, orb, a.name) + 1) % 3;
          }
          vtSetData(m, d);
          vtSaveMeta(m);
          vtRender();
        });
        col.appendChild(row);
      });
      grid.appendChild(col);
    });
  }

  window._veniaTrackerOpen = function () {
    if (_vtDoc === document) document.getElementById('venia-tracker-overlay').style.display = 'flex';
    vtRender();
  };
  window._veniaTrackerClose = function () {
    if (_vtDoc === document) document.getElementById('venia-tracker-overlay').style.display = 'none';
  };
  let _veniaPopupWin = null;
  window._veniaTrackerPopout = function () {
    if (_veniaPopupWin && !_veniaPopupWin.closed) { _veniaPopupWin.location.reload(); _veniaPopupWin.focus(); return; }
    _veniaPopupWin = window.open('../html/tracker-popup.html?tracker=venia', 'alb-venia-popup', 'width=980,height=700,resizable=yes,scrollbars=yes');
    if (_veniaPopupWin) { _veniaPopupWin.focus(); window._veniaTrackerClose(); }
  };
  window._veniaOrbReset = function (orb) {
    const m = vtGetMeta();
    const d = vtGetData(m);
    d[orb] = {};
    vtSetData(m, d);
    vtSaveMeta(m);
    vtRender();
  };

  /* ── Petent Tracker ─────────────────────────────────────────────────────── */
  const PETENT_MOBS = [
    { name: 'Slime',                note: '',            t1: false },
    { name: 'Thief',                note: '',            t1: false },
    { name: 'Mushroom',             note: '',            t1: false },
    { name: 'Grass Spirit',         note: '',            t1: false },
    { name: 'Goblin',               note: '',            t1: false },
    { name: 'Gon',                  note: '',            t1: false },
    { name: 'Thanasludd',           note: '',            t1: false },
    { name: 'Desert Bandit',        note: '',            t1: false },
    { name: 'Sand Elemental',       note: '',            t1: false },
    { name: 'Stray Sandstorm',      note: '',            t1: false },
    { name: 'Sand Golem',           note: '',            t1: false },
    { name: 'Night Raider',         note: '',            t1: false },
    { name: 'Duneguard',            note: '',            t1: false },
    { name: 'Lava Golem',           note: '',            t1: false },
    { name: 'Lava Crab',            note: '',            t1: false },
    { name: 'Fog Spirit',           note: '',            t1: false },
    { name: 'Venom Shroom',         note: '',            t1: false },
    { name: 'Cursed Corpse',        note: '',            t1: false },
    { name: 'Cess Horror',          note: '',            t1: false },
    { name: 'Sentient Darkness',    note: '',            t1: false },
    { name: 'Ptoruco',              note: '',            t1: false },
    { name: 'Shadeblade',           note: 'Tier 1 only', t1: true  },
    { name: 'Star Slime',           note: '',            t1: false },
    { name: 'The Smallest Boulder', note: '',            t1: false },
  ];

  const PETENT_BOSSES = [
    { name: "Yar'thul",          note: '',            t1: false },
    { name: 'Thorian',           note: '',            t1: false },
    { name: 'Handaconda',        note: '',            t1: false },
    { name: 'King Slime',        note: '',            t1: false },
    { name: 'Gigapascha',        note: '',            t1: false },
    { name: "Metrom's Vessel",   note: 'Tier 1 only', t1: true  },
  ];

  // `count` turns a row into a counter: each click adds one, done at `count`,
  // and the click after that resets it to 0.
  const PETENT_SHADOW = [
    { name: 'Kill 3 different shadow enemies', note: '', t1: false, count: 3 },
  ];

  const PETENT_LOCATIONS = [
    { name: 'Caldera',                note: '',                         t1: false },
    { name: 'Crossing',               note: '',                         t1: false },
    { name: 'Icerift Approach',        note: '',                         t1: false },
    { name: 'Waving Sands',           note: '',                         t1: false },
    { name: 'The Old Ruins',          note: '',                         t1: false },
    { name: 'Sanctuary of the Blades',note: '',                         t1: false },
    { name: 'Mount Thul',             note: '',                         t1: false },
    { name: 'Inferno Chamber',        note: "Yar'thul Arena",           t1: false },
    { name: 'Westwood',               note: '',                         t1: false },
    { name: 'Deeproot Canopy',        note: '',                         t1: false },
    { name: 'Deeproot Depths',        note: '',                         t1: false },
    { name: 'Cessgrounds',            note: '',                         t1: false },
    { name: 'Amoran Chasm',           note: '',                         t1: false },
    { name: 'Cursed Remnants',        note: 'Thorian arena',            t1: false },
    { name: 'Forgotten Sanctum',      note: 'Lifesong',                 t1: false },
    { name: 'Temporal Jailhouse',     note: 'MV Arena · needed all tiers (bugged)', t1: false },
    { name: 'Fragmented Jailhouse',   note: 'MV Phase 2',               t1: false },
    { name: 'Spirit Realm',           note: 'Meditation',               t1: false },
    { name: 'Illustris',              note: 'Church',                   t1: false },
    { name: 'Temple of Norn',         note: 'Cult',                     t1: false },
  ];

  const PETENT_VOID_TRIALS = [
    { name: 'Zombie Mushroom', note: 'Icerift void', t1: false },
    { name: 'Sand Golem',      note: '',             t1: false },
    { name: 'Corpse',          note: '',             t1: false },
  ];

  const PETENT_QUESTS = [
    { name: 'Starter Quest (Daze)',    note: '',              t1: false },
    { name: 'Potion Help',             note: '',              t1: false },
    { name: 'Package Delivery',        note: '',              t1: false },
    { name: 'Guild Request Help',      note: '',              t1: false },
    { name: 'Spare Gold?',             note: '',              t1: false },
    { name: "Sky Man's Request",       note: '',              t1: false },
    { name: 'Looking for Help',        note: '',              t1: false },
    { name: "Bone Man's Request",      note: '',              t1: false },
    { name: 'Ingredient Help',         note: 'Chaotic',       t1: false },
    { name: 'Ingredient Help',         note: 'Orderly',       t1: false },
    { name: 'Taking in the Sights',    note: 'Push the guy',  t1: false },
    { name: 'Someone Is Going to Die', note: '',              t1: false },
    { name: 'Crylight Request',        note: '',              t1: false },
    { name: "Leaf Man's Quest",        note: '',              t1: false },
    { name: "Tor'run's Final Request", note: '',              t1: false },
  ];

  const PETENT_FINAL = [
    { name: 'Place a Void Key into the soul vault', note: '', t1: false },
  ];

  const PT_KEY = 'al-petent-tracker';

  function ptGetMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(PT_KEY));
      if (raw && Array.isArray(raw.tabs)) return raw;
      return { tabs: [{ id: 'p1', name: 'Run 1', tier: 1, data: {} }], activeTab: 'p1' };
    } catch {
      return { tabs: [{ id: 'p1', name: 'Run 1', tier: 1, data: {} }], activeTab: 'p1' };
    }
  }
  function ptSaveMeta(meta)      { localStorage.setItem(PT_KEY, JSON.stringify(meta)); }
  function ptNewId()             { return 'p' + Date.now(); }
  function ptActiveTab(meta)     {
    if (!Array.isArray(meta.tabs) || !meta.tabs.length) meta.tabs = [{ id: 'p1', name: 'Run 1', tier: 1, data: {} }];
    const tab = meta.tabs.find(t => t.id === meta.activeTab) || meta.tabs[0];
    if (!tab.data || typeof tab.data !== 'object') tab.data = {};
    return tab;
  }
  function ptGetTier(meta)       { return ptActiveTab(meta).tier || 1; }
  function ptSetTier(meta, tier) { ptActiveTab(meta).tier = tier; }
  function ptGetData(meta) {
    const d = ptActiveTab(meta).data;
    if (!d.locs) d.locs = {}; if (!d.mobs) d.mobs = {}; if (!d.bosses) d.bosses = {};
    if (!d.quests) d.quests = {}; if (!d.voidTrials) d.voidTrials = {}; if (!d.final) d.final = {};
    if (!d.shadow) d.shadow = {};
    return d;
  }
  function ptSetData(meta, d) { ptActiveTab(meta).data = d; }

  function ptRenderTabs(meta) {
    const tabsEl = _ptDoc.getElementById('petent-tracker-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    meta.tabs.forEach(tab => {
      const wrap = _ptDoc.createElement('div');
      wrap.className = 'vt-tab-wrap' + (tab.id === meta.activeTab ? ' vt-tab-active' : '');
      const nameBtn = _ptDoc.createElement('button');
      nameBtn.className = 'vt-tab-btn';
      nameBtn.textContent = tab.name;
      nameBtn.title = 'Click to switch · Double-click to rename';
      nameBtn.addEventListener('click', () => { meta.activeTab = tab.id; ptSaveMeta(meta); ptRender(); });
      nameBtn.addEventListener('dblclick', e => {
        e.stopPropagation();
        const newName = prompt('Rename tab:', tab.name);
        if (newName && newName.trim()) { tab.name = newName.trim(); ptSaveMeta(meta); ptRender(); }
      });
      wrap.appendChild(nameBtn);
      if (meta.tabs.length > 1) {
        const delBtn = _ptDoc.createElement('button');
        delBtn.className = 'vt-tab-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete tab';
        delBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!confirm(`Delete "${tab.name}"?`)) return;
          const idx = meta.tabs.findIndex(t => t.id === tab.id);
          meta.tabs.splice(idx, 1);
          if (meta.activeTab === tab.id) meta.activeTab = meta.tabs[Math.max(0, idx - 1)].id;
          ptSaveMeta(meta); ptRender();
        });
        wrap.appendChild(delBtn);
      }
      tabsEl.appendChild(wrap);
    });
    const addBtn = _ptDoc.createElement('button');
    addBtn.className = 'vt-tab-add';
    addBtn.textContent = '+ Add Tab';
    addBtn.addEventListener('click', () => {
      const name = prompt('Tab name:', `Run ${meta.tabs.length + 1}`);
      if (!name || !name.trim()) return;
      const id = ptNewId();
      meta.tabs.push({ id, name: name.trim(), tier: 1, data: {} });
      meta.activeTab = id;
      ptSaveMeta(meta); ptRender();
    });
    tabsEl.appendChild(addBtn);
  }

  function ptRenderTier() {
    const el = _ptDoc.getElementById('petent-tracker-tier');
    if (!el) return;
    const meta = ptGetMeta();
    const tier = ptGetTier(meta);
    const before = ptActiveTab(meta).legacyTop || 0;
    const top = markTierTop(ptActiveTab(meta));
    if ((ptActiveTab(meta).legacyTop || 0) !== before) ptSaveMeta(meta);
    el.innerHTML = '';
    const label = _ptDoc.createElement('span');
    label.className = 'pt-tier-label';
    label.textContent = 'Tier:';
    el.appendChild(label);
    markTierButtons(top).forEach(t => {
      const btn = _ptDoc.createElement('button');
      btn.className = 'pt-tier-btn' + (tier === t ? ' pt-tier-active' : '')
                    + (t > MARK_TIER_CAP ? ' pt-tier-legacy' : '');
      if (t > MARK_TIER_CAP) btn.title = 'Tier ' + t + ' no longer exists — kept because this run is on it';
      btn.textContent = `Tier ${t}`;
      btn.addEventListener('click', () => {
        const m = ptGetMeta(); ptSetTier(m, t); ptSaveMeta(m); ptRender();
      });
      el.appendChild(btn);
    });
  }

  function ptMakeRow(label, note, val, onClick, count) {
    const max  = count || 1;
    const done = val >= max;
    const cls  = done ? 'vt-state-green' : '';
    const icon = done ? '✓' : '○';
    if (max > 1) note = (note ? note + ' · ' : '') + `${Math.min(val, max)}/${max}`;
    const row  = _ptDoc.createElement('button');
    row.className = `vt-artifact-row ${cls}`;
    row.innerHTML = `<span class="vt-artifact-icon">${icon}</span><span class="vt-artifact-name">${label}${note ? `<span class="pt-mob-note"> (${note})</span>` : ''}</span>`;
    row.addEventListener('click', onClick);
    return row;
  }

  function ptMakeNote(text) {
    const d = _ptDoc.createElement('div');
    d.className = 'pt-info-note';
    d.textContent = text;
    return d;
  }

  function ptAddSection(grid, title, items, dataObj, sectionKey, tier, noteText, questKeys) {
    const visible = tier > 1 ? items.filter(i => !i.t1) : items;
    const hdr = _ptDoc.createElement('div');
    hdr.className = 'pt-section-hdr';
    hdr.textContent = title;
    grid.appendChild(hdr);
    if (noteText) grid.appendChild(ptMakeNote(noteText));
    if (visible.length === 0) return;
    const g = _ptDoc.createElement('div');
    g.className = 'pt-loc-grid';
    visible.forEach((item, idx) => {
      const key = questKeys ? `${idx}:${item.name}` : item.name;
      const max = item.count || 1;
      g.appendChild(ptMakeRow(item.name, item.note, (dataObj[sectionKey] || {})[key] || 0, () => {
        const m = ptGetMeta(); const d = ptGetData(m);
        d[sectionKey][key] = ((d[sectionKey][key] || 0) + 1) % (max + 1);
        ptSetData(m, d); ptSaveMeta(m); ptRender();
      }, max));
    });
    grid.appendChild(g);
  }

  function ptRender() {
    const meta = ptGetMeta();
    const data = ptGetData(meta);
    const tier = ptGetTier(meta);
    ptRenderTabs(meta);
    ptRenderTier();
    const grid = _ptDoc.getElementById('petent-tracker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    ptAddSection(grid, 'Mob Kills — You need the last hit', PETENT_MOBS,       data, 'mobs',       tier, null,  false);
    ptAddSection(grid, 'Boss Kills — Last hit not required', PETENT_BOSSES,     data, 'bosses',     tier, null,  false);
    ptAddSection(grid, 'Shadow Kills',                       PETENT_SHADOW,     data, 'shadow',     tier, null,  false);
    ptAddSection(grid, 'Locations',                          PETENT_LOCATIONS,  data, 'locs',       tier, null,  false);
    ptAddSection(grid, 'Void Trials',                        PETENT_VOID_TRIALS,data, 'voidTrials', tier,
      'Hold out a void key before jumping into a void to enter the trials.', false);
    ptAddSection(grid, 'Quests',                             PETENT_QUESTS,     data, 'quests',     tier,
      "Daze and Sky Man's Request: if you have soul tree nodes that auto-complete them, just talk to the NPC.", true);
    ptAddSection(grid, 'Final Steps',                        PETENT_FINAL,      data, 'final',      tier, null,  false);
    grid.appendChild(ptMakeNote('After completing all of the above, wipe.'));
  }

  window._petentTrackerOpen = function () {
    if (_ptDoc === document) document.getElementById('petent-tracker-overlay').style.display = 'flex';
    ptRender();
  };
  window._petentTrackerClose = function () {
    if (_ptDoc === document) document.getElementById('petent-tracker-overlay').style.display = 'none';
  };
  let _petentPopupWin = null;
  window._petentTrackerPopout = function () {
    if (_petentPopupWin && !_petentPopupWin.closed) { _petentPopupWin.location.reload(); _petentPopupWin.focus(); return; }
    _petentPopupWin = window.open('../html/tracker-popup.html?tracker=petent', 'alb-petent-popup', 'width=700,height=700,resizable=yes,scrollbars=yes');
    if (_petentPopupWin) { _petentPopupWin.focus(); window._petentTrackerClose(); }
  };

  /* ── Astra Tracker ──────────────────────────────────────────────────────── */
  const ASTRA_EMBLEM = [
    { name: '5 Astral Shards', note: '' },
    { name: 'Stellian Core',   note: '' },
    { name: '15k Gold',        note: '' },
  ];

  const ASTRA_ENEMIES = [
    { name: 'Goblin',            note: '' },
    { name: 'Thanasludd',        note: '' },
    { name: 'Gon',               note: '' },
    { name: 'Duneguard',         note: '' },
    { name: 'Night Raider',      note: '' },
    { name: 'Ptoruco',           note: '' },
    { name: 'Sentient Darkness', note: '' },
    { name: 'Star Slime',        note: '' },
    { name: 'Arkhaia',           note: '' },
  ];

  const AT_KEY = 'al-astra-tracker';

  function atGetMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(AT_KEY));
      if (raw && Array.isArray(raw.tabs)) return raw;
      return { tabs: [{ id: 'a1', name: 'Run 1', data: {} }], activeTab: 'a1' };
    } catch {
      return { tabs: [{ id: 'a1', name: 'Run 1', data: {} }], activeTab: 'a1' };
    }
  }
  function atSaveMeta(meta)   { localStorage.setItem(AT_KEY, JSON.stringify(meta)); }
  function atNewId()          { return 'a' + Date.now(); }
  function atActiveTab(meta)  {
    if (!Array.isArray(meta.tabs) || !meta.tabs.length) meta.tabs = [{ id: 'a1', name: 'Run 1', data: {} }];
    const tab = meta.tabs.find(t => t.id === meta.activeTab) || meta.tabs[0];
    if (!tab.data || typeof tab.data !== 'object') tab.data = {};
    return tab;
  }
  function atGetData(meta)    { const d = atActiveTab(meta).data; if (!d.emblem) d.emblem = {}; if (!d.enemies) d.enemies = {}; return d; }
  function atSetData(meta, d) { atActiveTab(meta).data = d; }

  function atRenderTabs(meta) {
    const tabsEl = _atDoc.getElementById('astra-tracker-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    meta.tabs.forEach(tab => {
      const wrap = _atDoc.createElement('div');
      wrap.className = 'vt-tab-wrap' + (tab.id === meta.activeTab ? ' vt-tab-active' : '');
      const nameBtn = _atDoc.createElement('button');
      nameBtn.className = 'vt-tab-btn';
      nameBtn.textContent = tab.name;
      nameBtn.title = 'Click to switch · Double-click to rename';
      nameBtn.addEventListener('click', () => { meta.activeTab = tab.id; atSaveMeta(meta); atRender(); });
      nameBtn.addEventListener('dblclick', e => {
        e.stopPropagation();
        const newName = prompt('Rename tab:', tab.name);
        if (newName && newName.trim()) { tab.name = newName.trim(); atSaveMeta(meta); atRender(); }
      });
      wrap.appendChild(nameBtn);
      if (meta.tabs.length > 1) {
        const delBtn = _atDoc.createElement('button');
        delBtn.className = 'vt-tab-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete tab';
        delBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!confirm(`Delete "${tab.name}"?`)) return;
          const idx = meta.tabs.findIndex(t => t.id === tab.id);
          meta.tabs.splice(idx, 1);
          if (meta.activeTab === tab.id) meta.activeTab = meta.tabs[Math.max(0, idx - 1)].id;
          atSaveMeta(meta); atRender();
        });
        wrap.appendChild(delBtn);
      }
      tabsEl.appendChild(wrap);
    });
    const addBtn = _atDoc.createElement('button');
    addBtn.className = 'vt-tab-add';
    addBtn.textContent = '+ Add Tab';
    addBtn.addEventListener('click', () => {
      const name = prompt('Tab name:', `Run ${meta.tabs.length + 1}`);
      if (!name || !name.trim()) return;
      const id = atNewId();
      meta.tabs.push({ id, name: name.trim(), data: {} });
      meta.activeTab = id;
      atSaveMeta(meta); atRender();
    });
    tabsEl.appendChild(addBtn);
  }

  function atMakeRow(label, note, val, onClick) {
    const cls  = val === 1 ? 'vt-state-green' : '';
    const icon = val === 1 ? '✓' : '○';
    const row  = _atDoc.createElement('button');
    row.className = `vt-artifact-row ${cls}`;
    row.innerHTML = `<span class="vt-artifact-icon">${icon}</span><span class="vt-artifact-name">${label}${note ? `<span class="pt-mob-note"> (${note})</span>` : ''}</span>`;
    row.addEventListener('click', onClick);
    return row;
  }

  function atRender() {
    const meta = atGetMeta();
    const data = atGetData(meta);
    atRenderTabs(meta);
    const grid = _atDoc.getElementById('astra-tracker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    // Celestial Emblem section
    const emblemHdr = _atDoc.createElement('div');
    emblemHdr.className = 'pt-section-hdr';
    emblemHdr.textContent = 'Celestial Emblem';
    grid.appendChild(emblemHdr);
    const emblemGrid = _atDoc.createElement('div');
    emblemGrid.className = 'pt-loc-grid';
    ASTRA_EMBLEM.forEach(({ name, note }) => {
      emblemGrid.appendChild(atMakeRow(name, note, data.emblem[name] || 0, () => {
        const m = atGetMeta(); const d = atGetData(m);
        d.emblem[name] = ((d.emblem[name] || 0) + 1) % 2;
        atSetData(m, d); atSaveMeta(m); atRender();
      }));
    });
    grid.appendChild(emblemGrid);
    const wipeNote = _atDoc.createElement('div');
    wipeNote.className = 'pt-info-note';
    wipeNote.textContent = 'Make sure to wipe while having the Celestial Emblem equipped.';
    grid.appendChild(wipeNote);

    // Celestial Enemies section
    const enemyHdr = _atDoc.createElement('div');
    enemyHdr.className = 'pt-section-hdr';
    enemyHdr.textContent = 'Celestial Enemies';
    grid.appendChild(enemyHdr);
    const enemyGrid = _atDoc.createElement('div');
    enemyGrid.className = 'pt-loc-grid';
    ASTRA_ENEMIES.forEach(({ name, note }) => {
      enemyGrid.appendChild(atMakeRow(name, note, data.enemies[name] || 0, () => {
        const m = atGetMeta(); const d = atGetData(m);
        d.enemies[name] = ((d.enemies[name] || 0) + 1) % 2;
        atSetData(m, d); atSaveMeta(m); atRender();
      }));
    });
    grid.appendChild(enemyGrid);
  }

  window._astraTrackerOpen = function () {
    if (_atDoc === document) document.getElementById('astra-tracker-overlay').style.display = 'flex';
    atRender();
  };
  window._astraTrackerClose = function () {
    if (_atDoc === document) document.getElementById('astra-tracker-overlay').style.display = 'none';
  };
  let _astraPopupWin = null;
  window._astraTrackerPopout = function () {
    if (_astraPopupWin && !_astraPopupWin.closed) { _astraPopupWin.location.reload(); _astraPopupWin.focus(); return; }
    _astraPopupWin = window.open('../html/tracker-popup.html?tracker=astra', 'alb-astra-popup', 'width=600,height=600,resizable=yes,scrollbars=yes');
    if (_astraPopupWin) { _astraPopupWin.focus(); window._astraTrackerClose(); }
  };

  /* ── Amorus Obtainment Tracker ──────────────────────────────────────────── */
  const AMORUS_ITEMS = [
    { name: 'Phoenix Tear',        category: 'Lesser Artifact',   points: 1 },
    { name: 'Lineage Shard',       category: 'Lesser Artifact',   points: 1 },
    { name: 'Memory Fragment',     category: 'Lesser Artifact',   points: 1 },
    { name: 'Soul Dust',           category: 'Lesser Artifact',   points: 1 },
    { name: 'Void Key',            category: 'Lesser Artifact',   points: 2 },
    { name: 'Reality Watch',       category: "Yar'thul Drop",     points: 2 },
    { name: "Narthana's Sigil",    category: "Yar'thul Drop",     points: 2 },
    { name: 'Shifting Hourglass',  category: "Yar'thul Drop",     points: 2 },
    { name: 'Dark Sigil',          category: 'Thorian Drop',      points: 2 },
    { name: "Metrom's Amulet",     category: 'Thorian Drop',      points: 2 },
    { name: 'Stellian Core',       category: 'Thorian Drop',      points: 2 },
    { name: 'Chaos Orb',           category: "Metrom's / Other",  points: 2 },
    { name: "Arkahia's Visage",    category: "Metrom's / Other",  points: 2 },
    { name: "Heaven's Authority",  category: "Metrom's / Other",  points: 2 },
    { name: 'Paranoxian Crux',     category: "Metrom's / Other",  points: 2 },
  ];

  const AM_KEY = 'al-amorus-tracker';

  function amGetMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(AM_KEY));
      if (raw && Array.isArray(raw.tabs)) return raw;
      return { tabs: [{ id: 'am1', name: 'Run 1', data: {} }], activeTab: 'am1' };
    } catch {
      return { tabs: [{ id: 'am1', name: 'Run 1', data: {} }], activeTab: 'am1' };
    }
  }
  function amSaveMeta(meta)   { localStorage.setItem(AM_KEY, JSON.stringify(meta)); }
  function amNewId()          { return 'am' + Date.now(); }
  function amActiveTab(meta)  {
    if (!Array.isArray(meta.tabs) || !meta.tabs.length) meta.tabs = [{ id: 'am1', name: 'Run 1', data: {} }];
    const tab = meta.tabs.find(t => t.id === meta.activeTab) || meta.tabs[0];
    if (!tab.data || typeof tab.data !== 'object') tab.data = {};
    return tab;
  }
  function amGetData(meta)    { const d = amActiveTab(meta).data; if (!d.items) d.items = {}; return d; }
  function amSetData(meta, d) { amActiveTab(meta).data = d; }

  function amRenderTabs(meta) {
    const tabsEl = _amDoc.getElementById('amorus-tracker-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    meta.tabs.forEach(tab => {
      const wrap = _amDoc.createElement('div');
      wrap.className = 'vt-tab-wrap' + (tab.id === meta.activeTab ? ' vt-tab-active' : '');
      const nameBtn = _amDoc.createElement('button');
      nameBtn.className = 'vt-tab-btn';
      nameBtn.textContent = tab.name;
      nameBtn.title = 'Click to switch · Double-click to rename';
      nameBtn.addEventListener('click', () => { meta.activeTab = tab.id; amSaveMeta(meta); amRender(); });
      nameBtn.addEventListener('dblclick', e => {
        e.stopPropagation();
        const newName = prompt('Rename tab:', tab.name);
        if (newName && newName.trim()) { tab.name = newName.trim(); amSaveMeta(meta); amRender(); }
      });
      wrap.appendChild(nameBtn);
      if (meta.tabs.length > 1) {
        const delBtn = _amDoc.createElement('button');
        delBtn.className = 'vt-tab-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete tab';
        delBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!confirm(`Delete "${tab.name}"?`)) return;
          const idx = meta.tabs.findIndex(t => t.id === tab.id);
          meta.tabs.splice(idx, 1);
          if (meta.activeTab === tab.id) meta.activeTab = meta.tabs[Math.max(0, idx - 1)].id;
          amSaveMeta(meta); amRender();
        });
        wrap.appendChild(delBtn);
      }
      tabsEl.appendChild(wrap);
    });
    const addBtn = _amDoc.createElement('button');
    addBtn.className = 'vt-tab-add';
    addBtn.textContent = '+ Add Tab';
    addBtn.addEventListener('click', () => {
      const name = prompt('Tab name:', `Run ${meta.tabs.length + 1}`);
      if (!name || !name.trim()) return;
      const id = amNewId();
      meta.tabs.push({ id, name: name.trim(), data: {} });
      meta.activeTab = id;
      amSaveMeta(meta); amRender();
    });
    tabsEl.appendChild(addBtn);
  }

  function amMakeRow(label, val, onClick) {
    const cls  = val === 1 ? 'vt-state-green' : '';
    const icon = val === 1 ? '✓' : '○';
    const row  = _amDoc.createElement('button');
    row.className = `vt-artifact-row ${cls}`;
    row.innerHTML = `<span class="vt-artifact-icon">${icon}</span><span class="vt-artifact-name">${label}</span>`;
    row.addEventListener('click', onClick);
    return row;
  }

  function amRender() {
    const meta = amGetMeta();
    const data = amGetData(meta);
    amRenderTabs(meta);
    const grid = _amDoc.getElementById('amorus-tracker-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const categories = [];
    const catMap = {};
    AMORUS_ITEMS.forEach(({ name, category }) => {
      if (!catMap[category]) { catMap[category] = []; categories.push(category); }
      catMap[category].push(name);
    });

    categories.forEach(cat => {
      const hdr = _amDoc.createElement('div');
      hdr.className = 'pt-section-hdr';
      hdr.textContent = cat;
      grid.appendChild(hdr);
      const catGrid = _amDoc.createElement('div');
      catGrid.className = 'pt-loc-grid';
      catMap[cat].forEach(name => {
        catGrid.appendChild(amMakeRow(name, data.items[name] || 0, () => {
          const m = amGetMeta(); const d = amGetData(m);
          d.items[name] = ((d.items[name] || 0) + 1) % 2;
          amSetData(m, d); amSaveMeta(m); amRender();
        }));
      });
      grid.appendChild(catGrid);
    });

    const points = AMORUS_ITEMS.reduce((sum, item) => sum + (data.items[item.name] === 1 ? item.points : 0), 0);
    const progressNote = _amDoc.createElement('div');
    progressNote.className = 'pt-info-note';
    progressNote.textContent = `${points} / 20 points — ${Math.max(0, 20 - points)} remaining`;
    grid.appendChild(progressNote);
  }

  window._amorusTrackerOpen = function () {
    if (_amDoc === document) document.getElementById('amorus-tracker-overlay').style.display = 'flex';
    amRender();
  };
  window._amorusTrackerClose = function () {
    if (_amDoc === document) document.getElementById('amorus-tracker-overlay').style.display = 'none';
  };
  let _amorusPopupWin = null;
  window._amorusTrackerPopout = function () {
    if (_amorusPopupWin && !_amorusPopupWin.closed) { _amorusPopupWin.location.reload(); _amorusPopupWin.focus(); return; }
    _amorusPopupWin = window.open('../html/tracker-popup.html?tracker=amorus', 'alb-amorus-popup', 'width=560,height=600,resizable=yes,scrollbars=yes');
    if (_amorusPopupWin) { _amorusPopupWin.focus(); window._amorusTrackerClose(); }
  };

  // Re-render open trackers when popup saves changes back to localStorage
  window.addEventListener('storage', e => {
    if (e.key === VT_KEY && (_vtDoc !== document || document.getElementById('venia-tracker-overlay')?.style.display !== 'none')) vtRender();
    if (e.key === PT_KEY && (_ptDoc !== document || document.getElementById('petent-tracker-overlay')?.style.display !== 'none')) ptRender();
    if (e.key === AT_KEY && (_atDoc !== document || document.getElementById('astra-tracker-overlay')?.style.display !== 'none')) atRender();
    if (e.key === AM_KEY && (_amDoc !== document || document.getElementById('amorus-tracker-overlay')?.style.display !== 'none')) amRender();
  });

  window._vtSetDoc = d => { _vtDoc = d || document; };
  window._ptSetDoc = d => { _ptDoc = d || document; };
  window._atSetDoc = d => { _atDoc = d || document; };
  window._amSetDoc = d => { _amDoc = d || document; };
  window._vtRender = () => vtRender();
  window._ptRender = () => ptRender();
  window._atRender = () => atRender();
  window._amRender = () => amRender();

  /* ── Init ───────────────────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
