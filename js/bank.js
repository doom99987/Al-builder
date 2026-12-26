/* ============================================================================
   bank.js — Bank feature (profile menu → Bank)

   Tracker-style modal with nameable tabs ("slots"). Each slot stores a list of
   { name, qty } entries. The item pool is the bank's own static BANK_ITEMS
   list below — a de-duplicated combination of the trades pool, builder item
   collections, and encyclopedia items, kept independent of those sources.

   Persistence: localStorage 'al-bank' — { tabs:[{id,name,data}], activeTab }
   (same shape as the trackers). A pool snapshot is written to 'al-bank-pool'
   so the standalone popout (html/bank-popup.html) can render without loading
   builder.js/trades.js. Windows sync via 'storage' events. Logged-in users
   additionally sync ALL slots to Supabase (player_vaults_full) so the bank
   follows the account across devices; public slots are also projected into
   the world-readable player_vaults row for the Banks browser.

   Exposes: _bankOpen/_bankClose/_bankPopout/_bankAdd/_bankCopy
   ============================================================================ */
(function () {
  'use strict';

  const BK_KEY      = 'al-bank';
  const BK_POOL_KEY = 'al-bank-pool';
  let _bkDoc = document;      // kept as indirection for future PiP/overlay support
  let bkFilter = 'all';       // 'all' | 'tradable' — per-window, not persisted
  let _bkPool = null;

  /* ── storage helpers (same pattern as the trackers) ─────────────────────── */
  // Items the game renamed. Read-time only: a stored bank keeps working and is
  // written back under the new name the next time it is saved.
  const BK_RENAMED = { 'Lethal Blackjack': 'Natural 21', 'Unopened Present (unobtainable)': 'Unopened Present' };
  function bkRenameItems(meta) {
    meta.tabs.forEach(t => {
      if (Array.isArray(t?.data?.items)) t.data.items.forEach(it => {
        if (it && Object.hasOwn(BK_RENAMED, it.name)) it.name = BK_RENAMED[it.name];
      });
    });
    return meta;
  }
  function bkGetMeta() {
    try {
      const raw = JSON.parse(localStorage.getItem(BK_KEY));
      if (raw && Array.isArray(raw.tabs)) return bkRenameItems(raw);
      return { tabs: [{ id: 'bk1', name: 'Slot 1', data: {} }], activeTab: 'bk1' };
    } catch {
      return { tabs: [{ id: 'bk1', name: 'Slot 1', data: {} }], activeTab: 'bk1' };
    }
  }
  function bkSaveMeta(meta)  {
    localStorage.setItem(BK_KEY, JSON.stringify(meta));
    localStorage.setItem('al-bank-dirty', '1');
    bkScheduleSync();
  }
  function bkNewId()         { return 'bk' + Date.now(); }
  function bkActiveTab(meta) {
    if (!Array.isArray(meta.tabs) || !meta.tabs.length) meta.tabs = [{ id: 'bk1', name: 'Slot 1', data: {} }];
    const tab = meta.tabs.find(t => t.id === meta.activeTab) || meta.tabs[0];
    if (!tab.data || typeof tab.data !== 'object') tab.data = {};
    return tab;
  }
  function bkGetData(meta)   { const d = bkActiveTab(meta).data; if (!Array.isArray(d.items)) d.items = []; return d; }
  function bkSetData(meta, d){ bkActiveTab(meta).data = d; }

  /* ── item pool ──────────────────────────────────────────────────────────── */
  // Bank-specific combined item list: [name, category, tradable].
  // Generated once from the trades pool + builder collections + encyclopedia
  // items, then de-duplicated and curated by hand. Deliberately independent of
  // those sources so the Bank never affects (or is broken by) the other lists.
  const BANK_ITEMS = [
    // ── Lesser Artifacts ──
    ['Skyward Totem', 'Lesser Artifacts', 1],
    ['Soul Dust', 'Lesser Artifacts', 1],
    ['Memory Fragment', 'Lesser Artifacts', 1],
    ['Phoenix Tear', 'Lesser Artifacts', 1],
    ['Lineage Shard', 'Lesser Artifacts', 1],
    ['Resplendent Essence', 'Lesser Artifacts', 1],
    ['Void Key', 'Lesser Artifacts', 1],
    ['Echo Shard', 'Lesser Artifacts', 1],
    ['Ancestral Lineage Shard', 'Lesser Artifacts', 1],
    ['Darkened Totem', 'Lesser Artifacts', 1],
    ['Starpoint Charm', 'Lesser Artifacts', 1],
    ['Moonlit Charm', 'Lesser Artifacts', 1],
    // ── Gear Trait Orbs ──
    ['Strength Orb 1', 'Trait Orbs', 1],
    ['Strength Orb 2', 'Trait Orbs', 1],
    ['Endurance Orb 1', 'Trait Orbs', 1],
    ['Endurance Orb 2', 'Trait Orbs', 1],
    ['Arcane Orb 1', 'Trait Orbs', 1],
    ['Arcane Orb 2', 'Trait Orbs', 1],
    ['Speed Orb 1', 'Trait Orbs', 1],
    ['Speed Orb 2', 'Trait Orbs', 1],
    ['Luck Orb 1', 'Trait Orbs', 1],
    ['Luck Orb 2', 'Trait Orbs', 1],
    // ── Artifacts ──
    ['Reality Watch', 'Artifacts', 1],
    ["Narthana's Sigil", 'Artifacts', 1],
    ['Shifting Hourglass', 'Artifacts', 1],
    ["Metrom's Amulet", 'Artifacts', 1],
    ["Heaven's Authority", 'Artifacts', 1],
    ['Darksigil', 'Artifacts', 1],
    ['Stellian Core', 'Artifacts', 1],
    ['Chaos Orb', 'Artifacts', 1],
    ["Arkhaia's Visage", 'Artifacts', 1],
    ['Paranoxian Crux', 'Artifacts', 1],
    ['Ancient Insignia', 'Artifacts', 1],
    ['Celestial Emblem', 'Artifacts', 0],
    // ── Weapon Modifiers ──
    ['Arcanium Crystal', 'Weapon Modifiers', 1],
    ['Tempurus Gem', 'Weapon Modifiers', 1],
    // ── Shards ──
    ['Striking (R)', 'Shards', 1],
    ['Striking (P)', 'Shards', 1],
    ['Shattering (R)', 'Shards', 1],
    ['Shattering (P)', 'Shards', 1],
    ['Regenerative (R)', 'Shards', 1],
    ['Regenerative (P)', 'Shards', 1],
    ['Voltaic (R)', 'Shards', 1],
    ['Voltaic (P)', 'Shards', 1],
    ['Executing (R)', 'Shards', 1],
    ['Executing (P)', 'Shards', 1],
    ['Reversing (R)', 'Shards', 1],
    ['Reversing (P)', 'Shards', 1],
    ['Empowering (R)', 'Shards', 1],
    ['Empowering (P)', 'Shards', 1],
    ['Striking Shard', 'Shards', 0],
    ['Shattering Shard', 'Shards', 0],
    ['Regenerative Shard', 'Shards', 0],
    ['Voltaic Shard', 'Shards', 0],
    ['Executing Shard', 'Shards', 0],
    ['Reversing Shard', 'Shards', 0],
    ['Empowering Shard', 'Shards', 0],
    // ── Weapons ──
    ['Ferrus Sword', 'Weapons', 1],
    ['Old Staff', 'Weapons', 1],
    ['Ferrus Dagger', 'Weapons', 1],
    ['Ferrus Cestus', 'Weapons', 1],
    ['Ferrus Spear', 'Weapons', 1],
    ['Ferrus Axe', 'Weapons', 1],
    ['Ferrus Tenderizer', 'Weapons', 1],
    ['Blacksteel Sabre', 'Weapons', 1],
    ['Blacksteel Staff', 'Weapons', 1],
    ['Blacksteel Knife', 'Weapons', 1],
    ['Blacksteel Claws', 'Weapons', 1],
    ['Blacksteel Spear', 'Weapons', 1],
    ['Blacksteel Axe', 'Weapons', 1],
    ['Greatsword', 'Weapons', 1],
    ['Jade Broadsword', 'Weapons', 1],
    ['Jade Prayerstaff', 'Weapons', 1],
    ['Corealloy Manadagger', 'Weapons', 1],
    ['Corealloy Manaclaws', 'Weapons', 1],
    ['Corealloy Manablade', 'Weapons', 1],
    ['Dragontooth Blade', 'Weapons', 1],
    ['Dragontooth Staff', 'Weapons', 1],
    ['Dragontooth Dagger', 'Weapons', 1],
    ['Dragonbone Gauntlets', 'Weapons', 1],
    ['Dragonbone Spear', 'Weapons', 1],
    ['Dragonpyre Axe', 'Weapons', 1],
    ['Dragonbone Hammer', 'Weapons', 1],
    ['Blightrock Sword', 'Weapons', 1],
    ['Blightwood Staff', 'Weapons', 1],
    ['Blightrock Dagger', 'Weapons', 1],
    ['Blightrock Gauntlets', 'Weapons', 1],
    ['Blightrock Spear', 'Weapons', 1],
    ['Sun Sword', 'Weapons', 1],
    ['Sun Staff', 'Weapons', 1],
    ['Sun Dagger', 'Weapons', 1],
    ['Sun Spear', 'Weapons', 1],
    ['Sun Greatsword', 'Weapons', 1],
    ['Sun Hammer (visage)', 'Weapons', 0],
    ['Darkblood Sword', 'Weapons', 1],
    ['Darkblood Staff', 'Weapons', 1],
    ['Darkblood Dagger', 'Weapons', 1],
    ['Darkblood Cestus', 'Weapons', 1],
    ['Darkblood Spear', 'Weapons', 1],
    ['Darkblood Hexer', 'Weapons', 1],
    ['Darkblood Greatsword', 'Weapons', 0],
    ['Sandstone Staff', 'Weapons', 1],
    ['Sandstone Dagger', 'Weapons', 1],
    ['Sandstone Gauntlets', 'Weapons', 1],
    ['Sandstone Spear', 'Weapons', 1],
    ['Sandstone Axe', 'Weapons', 1],
    ['Sandstone Hammer', 'Weapons', 1],
    ['Sandstone Cestus', 'Weapons', 1],
    ['Primordial Sword', 'Weapons', 1],
    ['Primordial Staff', 'Weapons', 1],
    ['Primordial Dagger', 'Weapons', 1],
    ['Primordial Gauntlets', 'Weapons', 1],
    ['Primordial Spear', 'Weapons', 1],
    ['Primordial Axe', 'Weapons', 1],
    ['Primordial Hammer', 'Weapons', 1],
    ['Primordial Greatsword', 'Weapons', 1],
    ['Primordial Cestus', 'Weapons', 1],
    ['Icerind Sword', 'Weapons', 1],
    ['Icerind Staff', 'Weapons', 1],
    ['Icerind Sai', 'Weapons', 1],
    ['Icerind Cestus', 'Weapons', 1],
    ['Icerind Spear', 'Weapons', 1],
    ['Icerind Greatsword', 'Weapons', 1],
    ['Icerind Dagger', 'Weapons', 0],
    ['Ivory Sword', 'Weapons', 1],
    ['Ivory Dagger', 'Weapons', 1],
    ['Ivory Spear', 'Weapons', 1],
    ['Ivory Axe', 'Weapons', 1],
    ['Ivory Hammer', 'Weapons', 1],
    ['Ivory Greatsword', 'Weapons', 1],
    ['Ivory Cestus', 'Weapons', 0],
    ['Ivory Staff', 'Weapons', 0],
    ['Vastic Glaive', 'Weapons', 1],
    ['Star-Seeing Hammer', 'Weapons', 1],
    ['Candy Corn Sword', 'Weapons', 1],
    ['Pop Greatsword', 'Weapons', 1],
    ['Smarties Spear', 'Weapons', 1],
    ['Lollistaff', 'Weapons', 1],
    ['Jolly Dagger', 'Weapons', 1],
    ['Choco Axe', 'Weapons', 1],
    ['Rock Candy Hammer', 'Weapons', 1],
    ['Caramel Fists', 'Weapons', 1],
    ['Ghostgrave Sword', 'Weapons', 1],
    ['Ghostgrave Greatsword', 'Weapons', 1],
    ['Ghostgrave Spear', 'Weapons', 1],
    ['Ghostgrave Staff', 'Weapons', 1],
    ['Ghostgrave Dagger', 'Weapons', 1],
    ['Ghostgrave Scythe', 'Weapons', 1],
    ['Ghostgrave War Scythe', 'Weapons', 1],
    ['Ghostgrave Gauntlets', 'Weapons', 1],
    ['Timelocked Steel', 'Weapons', 1],
    ['Timelocked Sanctuary', 'Weapons', 1],
    ['Timelocked Fragment', 'Weapons', 1],
    ['Timelocked Crater', 'Weapons', 1],
    ['Timelocked Sky', 'Weapons', 1],
    ['Timelocked Moon', 'Weapons', 1],
    ['Timelocked Epoch', 'Weapons', 1],
    ['Timelocked Monolith', 'Weapons', 1],
    ['Snowchime Weapon', 'Weapons', 1],
    ['Emberwrought Weapon', 'Weapons', 1],
    ['Ashreaped Weapon', 'Weapons', 1],
    ['Cinderscorn Weapon', 'Weapons', 1],
    ['Wildcard Weapon', 'Weapons', 1],
    ['Deathbloom Weapon', 'Weapons', 1],
    ['Shadow Deathbloom Weapon', 'Weapons', 1],
    // ── Shields ──
    ['Targe', 'Shields', 1],
    ['Ferrus Towershield', 'Shields', 1],
    ['Dragonflame Shield', 'Shields', 1],
    ['Slimy Buckler', 'Shields', 1],
    ['Icerind Shield', 'Shields', 1],
    ['Sandstone Shield', 'Shields', 1],
    ['Primordial Shield', 'Shields', 1],
    ['Ivory Shield', 'Shields', 1],
    ['Thoreo', 'Shields', 1],
    ['Ghostgrave Shield', 'Shields', 1],
    // ── Bows ──
    ['Ferrus Bow', 'Weapons', 1],
    ['Blacksteel Bow', 'Weapons', 1],
    ['Corealloy Bow', 'Weapons', 1],
    ['Dragonbone Bow', 'Weapons', 1],
    ['Blightwood Bow', 'Weapons', 1],
    ['Sun Bow', 'Weapons', 1],
    ['Darkblood Bow', 'Weapons', 1],
    ['Sandstone Bow', 'Weapons', 1],
    ['Primordial Bow', 'Weapons', 1],
    ['Icerind Bow', 'Weapons', 1],
    ['Ivory Bow', 'Weapons', 1],
    ['Candykiller Bow', 'Weapons', 1],
    ['Ghostgrave Bow', 'Weapons', 1],
    ['Timelocked Bow', 'Weapons', 1],
    ['Wildcard Bow', 'Weapons', 1],
    ['Deathbloom Bow', 'Weapons', 1],
    ['Snowchime Bow', 'Weapons', 1],
    ['Ashreaped Bow', 'Weapons', 1],
    ['Cinderscorn Bow', 'Weapons', 1],
    ['Emberwrought Bow', 'Weapons', 1],
    ['Shadow Deathbloom Bow', 'Weapons', 1],
    // ── Arrows ──
    ['Ferrus Arrow', 'Weapons', 1],
    ['Blacksteel Arrow', 'Weapons', 1],
    ['Corealloy Arrow', 'Weapons', 1],
    ['Dragonbone Arrow', 'Weapons', 1],
    ['Blightwood Arrow', 'Weapons', 1],
    ['Sun Arrow', 'Weapons', 1],
    ['Darkblood Arrow', 'Weapons', 1],
    ['Sandstone Arrow', 'Weapons', 1],
    ['Primordial Arrow', 'Weapons', 1],
    ['Icerind Arrow', 'Weapons', 1],
    ['Ivory Arrow', 'Weapons', 1],
    ['Candykiller Arrow', 'Weapons', 1],
    ['Ghostgrave Arrow', 'Weapons', 1],
    ['Timelocked Arrow', 'Weapons', 1],
    ['Wildcard Arrow', 'Weapons', 1],
    ['Deathbloom Arrow', 'Weapons', 1],
    ['Snowchime Arrow', 'Weapons', 1],
    ['Ashreaped Arrow', 'Weapons', 1],
    ['Cinderscorn Arrow', 'Weapons', 1],
    ['Emberwrought Arrow', 'Weapons', 1],
    ['Shadow Deathbloom Arrow', 'Weapons', 1],
    // ── Gear ──
    ['Gelat Band', 'Gear', 1],
    ['Tear Blood Crystal', 'Gear', 1],
    ["Ptera's Heart", 'Gear', 1],
    ['DeathBeak Dagger', 'Gear', 1],
    ['Blazing Perforator', 'Gear', 1],
    ["Yar'thul's Wrath", 'Gear', 1],
    ['Frostburned Rune', 'Gear', 1],
    ['Vow of Ruin', 'Gear', 1],
    ['Frozen Diadem', 'Gear', 1],
    ['Imbuement Reliquary', 'Gear', 1],
    ['Divine Promise', 'Gear', 1],
    ['Focused Mind', 'Gear', 1],
    ['Aspect of Maladaptation', 'Gear', 1],
    ['Tainted Quiver', 'Gear', 1],
    ['Vainglorious Locket', 'Gear', 1],
    ['The Smallest Boulder', 'Gear', 1],
    ['Eroded Blade', 'Gear', 1],
    ["Dust Devil's Eye", 'Gear', 1],
    ['Open Hand', 'Gear', 1],
    ['7 Leafed Everthistle', 'Gear', 1],
    ['Shattered Clock Hand', 'Gear', 1],
    ['The Biggest Pebble', 'Gear', 1],
    ['Arbusta Tear', 'Gear', 1],
    ['Parasitic Leech', 'Gear', 1],
    ['Spore Root', 'Gear', 1],
    ['Forest Charm', 'Gear', 1],
    ['Elemental Infuser', 'Gear', 1],
    ['Crystalized Star', 'Gear', 1],
    ['Pathfinder Mark', 'Gear', 1],
    ['Gilded Pouch', 'Gear', 1],
    ['Crystal Sphere', 'Gear', 1],
    ['Dust Storm', 'Gear', 1],
    ['Golem Rune Core', 'Gear', 1],
    ['Spiked Steel Ball', 'Gear', 1],
    ['Stone Brand', 'Gear', 1],
    ['Ramizcan Idol', 'Gear', 1],
    ['Band of Crushing Force', 'Gear', 1],
    ['Grain Of Balance', 'Gear', 1],
    ["Madseer's Codex", 'Gear', 1],
    ['Impure Crown', 'Gear', 1],
    ['The Last Straw', 'Gear', 1],
    ['Imbued Chains', 'Gear', 1],
    ['Delicate Purse', 'Gear', 1],
    ['Desert Escutcheon', 'Gear', 1],
    ['Cursed Brand', 'Gear', 1],
    ["Narthana's Leaf", 'Gear', 1],
    ['Wicked Crown', 'Gear', 1],
    ['Sanguine Fang', 'Gear', 1],
    ['Coagulated Finger Nail', 'Gear', 1],
    ['Shard of Blight', 'Gear', 1],
    ["Traveler's Lamp", 'Gear', 1],
    ['Expedite Anklet', 'Gear', 1],
    ['Phantom Ooze', 'Gear', 1],
    ['Imperial Headband', 'Gear', 1],
    ['Magma Charm', 'Gear', 1],
    ['Vulcan Knuckle', 'Gear', 1],
    ['Dragon Memoir', 'Gear', 1],
    ['Blazing Brand', 'Gear', 1],
    ['Molten Carapace', 'Gear', 1],
    ['Rabbit Pelt', 'Gear', 1],
    ['Egg Shelmet', 'Gear', 1],
    ['Chocolate Egg', 'Gear', 1],
    ['Party Egg', 'Gear', 1],
    ['Gleaming Carrot', 'Gear', 1],
    ["Rabbit's Foot", 'Gear', 1],
    ['Snorb', 'Gear', 1],
    ['Elementary Resonance', 'Gear', 1],
    ['Frosty Topper', 'Gear', 1],
    ['Natural 21', 'Gear', 1],
    ['Everbeating Drums', 'Gear', 1],
    ['Dread Fang', 'Gear', 1],
    ['Empty Blade', 'Gear', 1],
    ['Faded Heirloom', 'Gear', 1],
    ['Ring of Heroism', 'Gear', 1],
    // Withered Grove — Corrupt Power gears
    ['Ages Pages', 'Gear', 1],
    ['Blooming Eye', 'Gear', 1],
    ['Crystalline Spike', 'Gear', 1],
    ['Shadow Gauntlets', 'Gear', 1],
    ['Infected Skin', 'Gear', 1],
    ['Lucky Horns', 'Gear', 1],
    // Halloween Gears
    ['Witch Broom', 'Gear', 1],
    ['Witch Cap', 'Gear', 1],
    ['Stained Mask', 'Gear', 1],
    ['Haunted Cloth', 'Gear', 1],
    ['Spider Hairclip', 'Gear', 1],
    ['Pumpkin Guts', 'Gear', 1],
    ['Ectoplasmic Gel', 'Gear', 1],
    ['Tooth and Nail', 'Gear', 1],
    ['Coiled Cobwebs', 'Gear', 1],
    ['Broken Compass', 'Gear', 1],
    ['Dark Diary', 'Gear', 1],
    ["Nameless King's Coffin", 'Gear', 1],
    ['Soul Collector', 'Gear', 1],
    // Winter update gears
    ['Everfrost Horn', 'Gear', 1],
    ["Vela's Scarf", 'Gear', 1],
    ["Rurik's Whistle", 'Gear', 1],
    ['The Faceless', 'Gear', 1],
    ['Lost Light', 'Gear', 1],
    ['Snowspark Scarf', 'Gear', 1],
    ['Elven Tidings', 'Gear', 1],
    ["Santa's Machinegun", 'Gear', 1],
    ['Snowflake Charm', 'Gear', 1],
    ['Gingerbread Talisman', 'Gear', 1],
    ['Sack of Gifts', 'Gear', 1],
    ['Woven Mistletoe', 'Gear', 1],
    ['Icicle Spine', 'Gear', 1],
    ['Ulfhednar', 'Gear', 1],
    ['Freeze Ring', 'Gear', 1],
    ['Crystalized Moon', 'Gear', 1],
    ['Frigid Stave', 'Gear', 1],
    ['Alpha Claws', 'Gear', 1],
    ['Mark of the Pack', 'Gear', 1],
    ["Yeti's Paw", 'Gear', 1],
    ['Static Frost', 'Gear', 1],
    ['Blizzard in a Bottle', 'Gear', 1],
    ['Frozen Remains', 'Gear', 1],
    ['Revenant Glacier', 'Gear', 1],
    ['Frosted Slush', 'Gear', 1],
    ['Leaking Core', 'Gear', 1],
    ['Poker Face', 'Gear', 1],
    ['Double or Nothing', 'Gear', 1],
    ['Snake Eyes', 'Gear', 1],
    ['Loaded Die', 'Gear', 1],
    ['Arcane Slots', 'Gear', 1],
    ['Rekindled Coal', 'Gear', 1],
    ['Embernest', 'Gear', 1],
    ['Scorched Wreath', 'Gear', 1],
    ['Pyre Bellows', 'Gear', 1],
    ['Cinder Maw', 'Gear', 1],
    ['Ashen Halo', 'Gear', 1],
    ["Phoenix's Witness", 'Gear', 1],
    ['Undying Charm', 'Gear', 1],
    ['Everlasting Flame', 'Gear', 1],
    ['Blazing Sycophant', 'Gear', 1],
    ["Phoenix's Fury", 'Gear', 1],
    ['Overscorch Rune', 'Gear', 1],
    // ── Armour ──
    ['Paladin Cuirass', 'Armour', 0],
    ['Adept Warrior', 'Armour', 0],
    ['Raging Warrior', 'Armour', 0],
    ['Arcane Robes', 'Armour', 0],
    ['Magister Apprentice', 'Armour', 0],
    ['Corrupt Caster', 'Armour', 0],
    ['Lifebound Archer', 'Armour', 0],
    ['Rogue Hunter', 'Armour', 0],
    ['Shadow Cloak', 'Armour', 0],
    ['Traveling Pasmark', 'Armour', 0],
    ['Wandering Practitioner', 'Armour', 0],
    ['Shade Walker', 'Armour', 0],
    ['Pathfinder Martyr', 'Armour', 0],
    ['Armored Lancer', 'Armour', 0],
    ['Bloody Menace', 'Armour', 0],
    ['Venerated Legionnaire', 'Armour', 0],
    ['Fortified Seer', 'Armour', 0],
    ['Deathmantle', 'Armour', 0],
    ['Shadowy Crook', 'Armour', 0],
    ['Budding Mage', 'Armour', 0],
    ['Chainmail Guard', 'Armour', 0],
    ['Explorer', 'Armour', 0],
    ['Nobleman', 'Armour', 0],
    ['Trapper', 'Armour', 0],
    ['Wandering Scoundrel', 'Armour', 0],
    ['Wayfarer', 'Armour', 0],
    // ── Enchants ──
    ['Cursed', 'Enchants', 0],
    ['Blessed', 'Enchants', 0],
    ['Inferno', 'Enchants', 0],
    ['Midas', 'Enchants', 0],
    ['Reaper', 'Enchants', 0],
    ['Lifesong', 'Enchants', 0],
    ['Spectral', 'Enchants', 0],
    ['Hiemal', 'Enchants', 0],
    ['Frosted', 'Enchants', 0],
    ['Ivory', 'Enchants', 0],
    ['Storm (mod)', 'Enchants', 0],
    ['Frost Burn (mod)', 'Enchants', 0],
    ['Ignition', 'Enchants', 0],
    ['Jolly', 'Enchants', 0],
    ['Fervor', 'Enchants', 0],
    ['Ardour', 'Enchants', 0],
    // ── Marks ──
    ['Venia', 'Marks', 0],
    ['Astra', 'Marks', 0],
    ['Petent', 'Marks', 0],
    ['Tempurus', 'Marks', 0],
    ['Ferrea', 'Marks', 0],
    // ── Scrolls ──
    ['Lights Out', 'Scrolls', 0],
    ['Bulk Up', 'Scrolls', 0],
    ['Immolation', 'Scrolls', 0],
    ['Steel Body', 'Scrolls', 0],
    ['Self Cure', 'Scrolls', 0],
    ['Lesser Absorb', 'Scrolls', 0],
    ['Lesser Empower', 'Scrolls', 0],
    ['Torching Soul', 'Scrolls', 0],
    ['Surprise Package', 'Scrolls', 0],
    ['Simple Curse', 'Scrolls', 0],
    ['Ice Shards', 'Scrolls', 0],
    ['Wind Reflect', 'Scrolls', 0],
    ['Dark Slash', 'Scrolls', 0],
    ['Fireball', 'Scrolls', 0],
    ['Blizzard', 'Scrolls', 0],
    ['Battleworn', 'Scrolls', 0],
    // ── Lost Scrolls ──
    ["Metrom's Grasp", 'Lost Scrolls', 1],
    ['Absolute Radiance', 'Lost Scrolls', 0],
    ['Heavenly Prayer', 'Lost Scrolls', 0],
    ['Breath of Fungyir', 'Lost Scrolls', 0],
    ['Permafrost Curse', 'Lost Scrolls', 0],
    ['Wild Impulse', 'Lost Scrolls', 0],
    // ── Ore ──
    ['Aestic Ore', 'Ore', 1],
    ['Ferrus Ore', 'Ore', 1],
    ['Laneus Ore', 'Ore', 1],
    // ── Ingredients ──
    ['Everthistle', 'Ingredients', 1],
    ['Carnastool', 'Ingredients', 1],
    ['Cryastem', 'Ingredients', 1],
    ['Hightail', 'Ingredients', 1],
    ['Driproot', 'Ingredients', 1],
    ['Crylight', 'Ingredients', 1],
    ['Slime Chunk', 'Ingredients', 1],
    ['Mushroom Cap', 'Ingredients', 1],
    ['Sand Core', 'Ingredients', 1],
    ['Restless Fragment', 'Ingredients', 1],
    ['Haze Chunk', 'Ingredients', 1],
    ['Rot Core', 'Ingredients', 1],
    // ── Potions ──
    ['Small Healing Potion', 'Potions', 0],
    ['Medium Healing Potion', 'Potions', 0],
    ['Minor Absorbing Potion', 'Potions', 0],
    ['Ferrus Skin Potion', 'Potions', 0],
    ['Minor Empowering Elixir', 'Potions', 0],
    ['Minor Energy Elixir', 'Potions', 0],
    ['Average Energy Elixir', 'Potions', 0],
    ['Stimulating Brew', 'Potions', 0],
    ['Energetic SoulBrew', 'Potions', 0],
    ['Invisibility Potion', 'Potions', 0],
    ['Rejuvenating Elixir', 'Potions', 0],
    ['Stoneskin Potion', 'Potions', 0],
    ['Light of Grace', 'Potions', 1],
    ['Abhorrent Elixir', 'Potions', 0],
    ['Alluring Elixir', 'Potions', 0],
    ['Heartbreaking Elixir', 'Potions', 0],
    ['Heartsoothing Remedy', 'Potions', 0],
    ['Radiance Elixir', 'Potions', 0],
    // ── Misc ──
    ['Pickaxe', 'Misc', 0],
    ['Starslime Chunk', 'Misc', 0],
    ['Astral Shards', 'Misc', 0],
    ['Old Runic Bolt', 'Misc', 0],
    ['Mossy Rune', 'Misc', 0],
    ["Arkhaia's Curse", 'Misc', 0],
    ["Raphion's Blessing", 'Misc', 0],
    ['Forgotten Relic', 'Misc', 0],
    ['Warbing Whistle', 'Misc', 0],
    ['Unopened Present', 'Misc', 0],
    ['Egg Basket', 'Misc', 0],
  ];

  function bkBuildPool() {
    if (_bkPool) return _bkPool;
    const items = BANK_ITEMS.map(([name, category, tradable]) => ({ name, category, tradable: !!tradable }));
    const categories = [];
    const seen = new Set();
    items.forEach(i => { if (!seen.has(i.category)) { seen.add(i.category); categories.push(i.category); } });
    _bkPool = { items, categories };
    return _bkPool;
  }

  let _bkLookup = null;
  function bkPoolLookup() {
    if (!_bkLookup) _bkLookup = new Map(bkBuildPool().items.map(i => [i.name, i]));
    return _bkLookup;
  }

  /* ── account cloud sync ─────────────────────────────────────────────────────
     ALL slots (private included) live in `player_vaults_full` — one owner-
     only row per user (see supabase/banks.sql) that is the cross-device source
     of truth. `player_vaults` remains the world-readable projection holding
     just the public slots for the Banks browser.
     Reconciliation (last writer wins):
     - meta.syncedAt records the server timestamp this browser last agreed
       with. A pull adopts the server bank only when the server row is newer.
     - Local unpushed edits (dirty flag) skip the pull and push instead.
     - meta.owner records which account this browser's data belongs to; a
       different login drops the previous user's public flags and adopts the
       new account's server bank outright. */
  const BK_DIRTY_KEY = 'al-bank-dirty';
  let _bkSyncTimer  = null;
  let _bkLastSynced = null;   // JSON of the last successfully-uploaded slots
  let _bkPulledUid  = null;   // uid we've already reconciled with the server

  function bkScheduleSync() {
    if (!window._sbGetUserId?.()) return;
    clearTimeout(_bkSyncTimer);
    _bkSyncTimer = setTimeout(bkSync, 1200);
  }

  function bkAllSlots(meta) {
    return meta.tabs.map(t => ({
      name: t.name,
      items: Array.isArray(t.data?.items) ? t.data.items : [],
      public: !!t.public,
    }));
  }

  // Legacy fallback: accounts that synced before player_vaults_full existed
  // only have a public-slots row. Restore those once so they aren't wiped.
  async function bkPullPublicLegacy(client, uid) {
    const { data, error } = await client.from('player_vaults')
      .select('slots').eq('user_id', uid).maybeSingle();
    if (error) { console.warn('Bank pull failed:', error.message); return; }
    const serverSlots = (Array.isArray(data?.slots) ? data.slots : [])
      .filter(s => s && typeof s.name === 'string' && Array.isArray(s.items));
    if (!serverSlots.length) return;
    const meta = bkGetMeta();
    if (meta.tabs.some(t => t.public)) return; // local public slots exist — local wins
    serverSlots.forEach((s, i) => {
      const existing = meta.tabs.find(t => t.name === s.name);
      if (existing) { existing.public = true; return; }
      meta.tabs.push({ id: 'bk' + Date.now() + '_' + i, name: s.name, data: { items: s.items }, public: true });
    });
    localStorage.setItem(BK_KEY, JSON.stringify(meta));
    bkRender();
  }

  // Replace this browser's tabs with the account's. Keeps the active tab
  // selected by NAME, since the ids are regenerated on every pull.
  function bkApplyServerSlots(meta, serverSlots, uid, updatedAt) {
    const prevActiveName = bkActiveTab(meta).name;
    meta.tabs = serverSlots.map((s, i) => ({
      id: 'bk' + Date.now() + '_' + i,
      name: s.name,
      data: { items: s.items },
      public: !!s.public,
    }));
    // An account with no slots is a real state now (see mode 'swap' and the
    // deletion case below), and the old code would have thrown on meta.tabs[0].
    if (!meta.tabs.length) meta.tabs = [{ id: 'bk1', name: 'Slot 1', data: { items: [] } }];
    meta.activeTab = (meta.tabs.find(t => t.name === prevActiveName) || meta.tabs[0]).id;
    meta.owner = uid;
    meta.syncedAt = updatedAt;
    localStorage.setItem(BK_KEY, JSON.stringify(meta));
    _bkLastSynced = JSON.stringify(bkAllSlots(meta));
    bkRender();
  }

  // Signing in to a different account must not carry the previous account's
  // slots across - not into the UI, and above all not into the upload below.
  function bkResetLocal(uid) {
    const meta = { tabs: [{ id: 'bk1', name: 'Slot 1', data: { items: [] } }],
                   activeTab: 'bk1', owner: uid };
    localStorage.setItem(BK_KEY, JSON.stringify(meta));
    _bkLastSynced = JSON.stringify(bkAllSlots(meta));
    localStorage.removeItem(BK_DIRTY_KEY);
    bkRender();
  }

  // Reconcile this browser's bank with the account's.
  //   'normal' - same account as last time; adopt only a strictly newer server copy
  //   'claim'  - first account to claim this browser's bank; never lose local work
  //   'swap'   - different account; local belongs to the previous user, drop it
  // Returns true when the server copy replaced local data (caller must not push).
  async function bkPull(client, uid, mode) {
    const { data, error } = await client.from('player_vaults_full')
      .select('slots, updated_at').eq('user_id', uid).maybeSingle();
    if (error) { console.warn('Bank pull failed:', error.message); return false; }

    if (!data) {
      // No row for this account at all.
      if (mode === 'swap') { bkResetLocal(uid); return true; }
      await bkPullPublicLegacy(client, uid);
      return false;
    }

    const serverSlots = (Array.isArray(data.slots) ? data.slots : [])
      .filter(s => s && typeof s.name === 'string' && Array.isArray(s.items));
    const meta = bkGetMeta();

    if (mode === 'claim') {
      // The local tabs are the user's own work from before they signed in.
      // If they never touched the bank, take the account's copy outright;
      // otherwise keep everything local and adopt any slot name they lack, then
      // return false so the merged result gets pushed back up.
      const untouched = meta.tabs.length === 1 && !(meta.tabs[0].data?.items || []).length;
      if (untouched) { bkApplyServerSlots(meta, serverSlots, uid, data.updated_at); return true; }
      const have = new Set(meta.tabs.map(t => t.name));
      serverSlots.forEach((sl, i) => {
        if (have.has(sl.name)) return;   // same name twice is unusable in the tab bar
        meta.tabs.push({ id: 'bk' + Date.now() + '_m' + i, name: sl.name,
                         data: { items: sl.items }, public: !!sl.public });
      });
      meta.owner = uid;
      delete meta.syncedAt;              // local now differs from the server
      localStorage.setItem(BK_KEY, JSON.stringify(meta));
      _bkLastSynced = null;
      bkRender();
      return false;
    }

    // 'normal': only a strictly newer server copy wins. An empty server bank is
    // no longer short-circuited here, so deleting every slot on one device now
    // reaches the others instead of being overwritten by their stale copy.
    if (mode !== 'swap' && meta.syncedAt &&
        new Date(data.updated_at) <= new Date(meta.syncedAt)) return false;

    bkApplyServerSlots(meta, serverSlots, uid, data.updated_at);
    return true;
  }

  async function bkSync() {
    const client = window._sbClient;
    const uid = window._sbGetUserId?.();
    if (!client || !uid) return;
    try {
      let meta = bkGetMeta();
      const isNewOwner  = meta.owner !== uid;
      // A browser that has never been claimed is NOT the same thing as one
      // switching accounts, and conflating them is what lost people's banks.
      const accountSwap = isNewOwner && !!meta.owner;
      const mode = !isNewOwner ? 'normal' : (accountSwap ? 'swap' : 'claim');
      if (meta.owner && isNewOwner) {
        // Different account than the one this data belongs to: never publish
        // or upload the previous user's slots under the new login.
        meta.tabs.forEach(t => { t.public = false; });
        delete meta.syncedAt;
        localStorage.removeItem(BK_DIRTY_KEY);
      }
      if (isNewOwner) {
        meta.owner = uid;
        localStorage.setItem(BK_KEY, JSON.stringify(meta));
        _bkLastSynced = null;
      }
      // Pull first unless this browser holds unpushed edits (dirty → push wins).
      const dirty = !!localStorage.getItem(BK_DIRTY_KEY);
      if (isNewOwner || _bkPulledUid !== uid || !dirty) {
        const adopted = await bkPull(client, uid, mode);
        _bkPulledUid = uid;
        if (adopted) { localStorage.removeItem(BK_DIRTY_KEY); return; }
        meta = bkGetMeta();
      }
      const slots = bkAllSlots(meta);
      const payload = JSON.stringify(slots);
      if (payload === _bkLastSynced) { localStorage.removeItem(BK_DIRTY_KEY); return; }
      const ts = new Date().toISOString();
      const { error } = await client.from('player_vaults_full')
        .upsert({ user_id: uid, slots, updated_at: ts });
      if (error) { console.warn('Bank sync failed:', error.message); return; }
      const pub = slots.filter(s => s.public).map(s => ({ name: s.name, items: s.items }));
      const { error: pubErr } = pub.length
        ? await client.from('player_vaults').upsert({ user_id: uid, slots: pub, updated_at: ts })
        : await client.from('player_vaults').delete().eq('user_id', uid);
      if (pubErr) console.warn('Bank public sync failed:', pubErr.message);
      _bkLastSynced = payload;
      meta = bkGetMeta();
      meta.syncedAt = ts;
      localStorage.setItem(BK_KEY, JSON.stringify(meta));
      localStorage.removeItem(BK_DIRTY_KEY);
    } catch (e) {
      console.warn('Bank sync failed:', e?.message || e);
    }
  }

  function bkWritePoolSnapshot() {
    try { localStorage.setItem(BK_POOL_KEY, JSON.stringify(bkBuildPool())); } catch {}
  }

  /* ── tabs (copy of the tracker tab bar) ─────────────────────────────────── */
  function bkRenderTabs(meta) {
    const tabsEl = _bkDoc.getElementById('bank-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    meta.tabs.forEach(tab => {
      const wrap = _bkDoc.createElement('div');
      wrap.className = 'vt-tab-wrap' + (tab.id === meta.activeTab ? ' vt-tab-active' : '');
      const nameBtn = _bkDoc.createElement('button');
      nameBtn.className = 'vt-tab-btn';
      nameBtn.textContent = tab.name;
      nameBtn.title = 'Click to switch · Double-click to rename';
      // Handlers re-read meta at click time — the render-time copy can be
      // stale (blocking prompt/confirm, or edits from the popout window).
      nameBtn.addEventListener('click', () => {
        const m = bkGetMeta();
        m.activeTab = tab.id;
        bkSaveMeta(m); bkRender();
      });
      nameBtn.addEventListener('dblclick', e => {
        e.stopPropagation();
        const newName = prompt('Rename slot:', tab.name);
        if (!newName || !newName.trim()) return;
        const m = bkGetMeta();
        const t = m.tabs.find(x => x.id === tab.id);
        if (t) { t.name = newName.trim(); bkSaveMeta(m); }
        bkRender();
      });
      wrap.appendChild(nameBtn);
      if (meta.tabs.length > 1) {
        const delBtn = _bkDoc.createElement('button');
        delBtn.className = 'vt-tab-del';
        delBtn.textContent = '×';
        delBtn.title = 'Delete slot';
        delBtn.addEventListener('click', e => {
          e.stopPropagation();
          if (!confirm(`Delete "${tab.name}"?`)) return;
          const m = bkGetMeta();
          const idx = m.tabs.findIndex(t => t.id === tab.id);
          if (idx !== -1) {
            m.tabs.splice(idx, 1);
            if (m.tabs.length && m.activeTab === tab.id) m.activeTab = m.tabs[Math.max(0, idx - 1)].id;
            bkSaveMeta(m);
          }
          bkRender();
        });
        wrap.appendChild(delBtn);
      }
      tabsEl.appendChild(wrap);
    });
    const addBtn = _bkDoc.createElement('button');
    addBtn.className = 'vt-tab-add';
    addBtn.textContent = '+ Add Slot';
    addBtn.addEventListener('click', () => {
      const name = prompt('Slot name:', `Slot ${meta.tabs.length + 1}`);
      if (!name || !name.trim()) return;
      const m = bkGetMeta();
      const id = bkNewId();
      m.tabs.push({ id, name: name.trim(), data: {} });
      m.activeTab = id;
      bkSaveMeta(m); bkRender();
    });
    tabsEl.appendChild(addBtn);
  }

  /* ── filter bar ─────────────────────────────────────────────────────────── */
  function bkRenderFilter() {
    const bar = _bkDoc.getElementById('bank-filter-bar');
    if (!bar) return;
    bar.innerHTML = '';
    const label = _bkDoc.createElement('span');
    label.className = 'pt-tier-label';
    label.textContent = 'Show:';
    bar.appendChild(label);
    [['all', 'All'], ['tradable', 'Tradable']].forEach(([key, text]) => {
      const btn = _bkDoc.createElement('button');
      btn.className = 'pt-tier-btn' + (bkFilter === key ? ' pt-tier-active' : '');
      btn.textContent = text;
      btn.addEventListener('click', () => { bkFilter = key; bkRender(); });
      bar.appendChild(btn);
    });
  }

  /* ── end-of-message note (appended to copied lists, e.g. "LF: ...") ─────── */
  function bkInitNote() {
    const el = _bkDoc.getElementById('bank-note');
    if (!el || el.dataset.bkBound) return;
    el.dataset.bkBound = '1';
    el.addEventListener('change', () => {
      const meta = bkGetMeta(); const d = bkGetData(meta);
      d.note = el.value.trim();
      bkSetData(meta, d); bkSaveMeta(meta);
    });
  }
  function bkRenderNote(data) {
    bkInitNote();
    const el = _bkDoc.getElementById('bank-note');
    if (el && _bkDoc.activeElement !== el) el.value = data.note || '';
  }

  /* ── search through stored items ────────────────────────────────────────── */
  function bkInitSearch() {
    const el = _bkDoc.getElementById('bank-search');
    if (!el || el.dataset.bkBound) return;
    el.dataset.bkBound = '1';
    let t = null;
    el.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => bkRender(), 150);
    });
  }
  function bkSearchQuery() {
    bkInitSearch();
    return (_bkDoc.getElementById('bank-search')?.value || '').trim();
  }

  /* ── active-slot privacy toggle ─────────────────────────────────────────── */
  function bkRenderPrivacy() {
    const btn = _bkDoc.getElementById('bank-priv-btn');
    if (!btn) return;
    const tab = bkActiveTab(bkGetMeta());
    const pub = !!tab.public;
    btn.innerHTML = pub ? '&#127760;&nbsp;Public' : '&#128274;&nbsp;Private';
    btn.classList.toggle('bank-priv-public', pub);
    btn.title = pub
      ? 'This slot is visible on your profile — click to make it private'
      : 'This slot is private — click to show it on your profile';
  }
  window._bankTogglePrivacy = function () {
    const meta = bkGetMeta();
    const tab = bkActiveTab(meta);
    tab.public = !tab.public;
    bkSaveMeta(meta);
    bkRender();
  };

  /* ── entry grouping (shared by render + copy) ───────────────────────────── */
  function bkGroupEntries(data, query) {
    const lookup = bkPoolLookup();
    const groups = new Map();
    const q = (query || '').toLowerCase();
    data.items.forEach(entry => {
      if (q && !entry.name.toLowerCase().includes(q)) return;
      const info = lookup.get(entry.name) || { category: 'Other', tradable: false };
      if (bkFilter === 'tradable' && !info.tradable) return;
      if (!groups.has(info.category)) groups.set(info.category, []);
      groups.get(info.category).push({ entry, info });
    });
    const order = bkBuildPool().categories.concat('Other').filter(c => groups.has(c));
    return { groups, order };
  }

  /* ── main render ────────────────────────────────────────────────────────── */
  function bkRender() {
    const meta = bkGetMeta();
    const data = bkGetData(meta);
    bkRenderTabs(meta);
    bkRenderFilter();
    bkRenderPrivacy();
    bkRenderNote(data);
    const list = _bkDoc.getElementById('bank-list');
    if (!list) return;
    list.innerHTML = '';

    const query = bkSearchQuery();
    const { groups, order } = bkGroupEntries(data, query);
    order.forEach(cat => {
      const hdr = _bkDoc.createElement('div');
      hdr.className = 'pt-section-hdr';
      hdr.textContent = cat;
      list.appendChild(hdr);
      groups.get(cat).forEach(({ entry, info }) => list.appendChild(bkMakeRow(entry, info)));
    });

    if (!list.children.length) {
      const note = _bkDoc.createElement('div');
      note.className = 'pt-info-note';
      note.textContent = query
        ? 'No items match your search.'
        : bkFilter === 'tradable'
          ? 'No tradable items in this slot.'
          : 'Empty slot — pick an item above and hit Add.';
      list.appendChild(note);
    }
  }

  function bkShardLabel(entry) {
    if (!entry.sharded) return '';
    const s = entry.shards || {};
    const parts = ['Vol', 'Str', 'Reg', 'E', 'Rev', 'Sha', 'Emp']
      .filter(k => s[k] > 0).map(k => `${k} ${s[k]}`);
    return parts.length ? ` (${parts.join(', ')})` : ' (Sharded)';
  }

  /* ── gear instances ─────────────────────────────────────────────────────────
     Gear now carries a tier, a stat allocation and traits, so two copies of the
     same gear are different items. Gear entries are therefore per-instance:
     each Add makes its own row, quantity is always 1, and rows are addressed by
     a `uid` rather than by deep-comparing their fields — the shard approach
     would fold two genuinely separate but identically-specced gears into one
     row, which is exactly what per-instance tracking exists to prevent.

     Label formatting is deliberately self-contained: the standalone bank popout
     renders without builder.js, and a stored gear must still read correctly
     there even when the shared spec editor is unavailable. */
  const BK_GEAR_STATS = ['str', 'arc', 'end', 'spd', 'lck'];

  function bkIsGear(info)   { return info && info.category === 'Gear'; }
  function bkIsGearEntry(e) { return !!(e && e.uid); }
  function bkNewUid() {
    return 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Tier shapes, mirrored from builder.js. Duplicated deliberately: the
  // standalone bank popout renders without builder.js, and a stored gear must
  // still read correctly there. Keep in step with GEAR_TIER_SHAPES.
  const BK_TIER_SHAPES = [
    [[]], [[2]], [[3], [1, 1]], [[4], [2, 1]],
    [[5], [2, 2]], [[6], [3, 2]], [[9], [5, 3], [2, 2, 2, 2]],
  ];

  // Fixed gears grant their base stats and nothing else — no tier, no traits.
  // Mirrored from builder.js FIXED_GEAR for the same reason as BK_TIER_SHAPES:
  // the standalone popout runs without builder.js.
  const BK_FIXED_GEAR = ["Narthana's Leaf"];
  function bkGearFixed(name) { return BK_FIXED_GEAR.indexOf(name) >= 0; }

  function bkGearLabel(entry) {
    const spec = entry.spec;
    if (!spec) return '';
    // A fixed gear has no tier or traits to show, so its row is just the name.
    if (bkGearFixed(entry.name)) return '';
    const bits = ['T' + (spec.tier || 0)];
    const shapes = BK_TIER_SHAPES[spec.tier | 0] || [[]];
    const vals   = shapes[spec.shape | 0] || shapes[0] || [];
    const picks  = Array.isArray(spec.stats) ? spec.stats : [];
    const seen   = new Set();
    const pts    = [];
    vals.forEach((v, i) => {
      const s = picks[i];
      if (!s || seen.has(s) || BK_GEAR_STATS.indexOf(s) < 0) return;
      seen.add(s);
      pts.push('+' + v + ' ' + s.toUpperCase());
    });
    if (pts.length) bits.push(pts.join(' '));
    const traits = (spec.traits || []).filter(Boolean)
      .map(t => (t.name || t.id) + ' T' + (t.tier || 1));
    if (traits.length) bits.push(traits.join(', '));
    // A fixed gear with no traits yet has nothing to say — don't leave a bare
    // separator hanging off the name.
    if (!bits.length) return '';
    return ' · ' + bits.join(' · ');
  }

  function bkMakeRow(entry, info) {
    // Gear rows are identified by uid; everything else keeps the original
    // name+shard identity so existing banks are untouched.
    const sameEntry = bkIsGearEntry(entry)
      ? i => i.uid === entry.uid
      : i => i.name === entry.name && !i.uid && !!i.sharded === !!entry.sharded
        && JSON.stringify(i.shards || {}) === JSON.stringify(entry.shards || {});
    const row = _bkDoc.createElement('div');
    row.className = 'bank-item-row';

    const name = _bkDoc.createElement('span');
    name.className = 'bank-item-name';
    name.textContent = entry.name + bkShardLabel(entry) + bkGearLabel(entry);
    row.appendChild(name);

    if (!info.tradable) {
      const badge = _bkDoc.createElement('span');
      badge.className = 'bank-untradable-badge';
      badge.textContent = 'untradable';
      row.appendChild(badge);
    }

    // A gear entry is one physical item, so it has no quantity to step. It gets
    // an Edit toggle instead, opening the same spec editor the builder uses —
    // except a fixed gear, which has nothing to edit and so gets no button.
    if (bkIsGearEntry(entry)) {
      // The editor panel occupies its own line below the row's controls, which
      // needs the row to wrap — it doesn't by default.
      row.classList.add('bank-gear-row');
      const editWrap = _bkDoc.createElement('div');
      editWrap.className = 'bank-gear-edit';
      editWrap.style.display = 'none';
      // A fixed gear still gets a per-instance row and a delete button; it just
      // has nothing to edit, so the toggle is left off entirely.
      const editable = !bkGearFixed(entry.name);

      const edit = _bkDoc.createElement('button');
      edit.className = 'bank-step-btn bank-gear-edit-btn';
      edit.textContent = 'Edit';
      edit.title = 'Tier, stat points and traits';
      edit.addEventListener('click', () => {
        const open = editWrap.style.display !== 'none';
        editWrap.style.display = open ? 'none' : 'block';
        if (open) return;
        if (typeof window._gearSpecRender !== 'function') {
          // The standalone popout has no builder.js. The row still reads
          // correctly; it just cannot be edited from here.
          editWrap.textContent = 'Open the bank from the main site to edit gear.';
          return;
        }
        const fixed = (typeof window._gearSpecFor === 'function')
          ? window._gearSpecFor(entry.name) : undefined;
        const spec = window._gearSpecClamp(entry.spec, fixed);
        window._gearSpecRender(editWrap, spec, () => {
          const meta = bkGetMeta(); const d = bkGetData(meta);
          const it = d.items.find(sameEntry);
          if (!it) return;
          it.spec = spec;
          bkSetData(meta, d); bkSaveMeta(meta);
          name.textContent = entry.name + bkGearLabel(it);
          entry.spec = spec;
        }, fixed);
      });
      if (editable) row.appendChild(edit);

      const del = _bkDoc.createElement('button');
      del.className = 'bank-row-del';
      del.textContent = '×';
      del.title = 'Remove';
      del.addEventListener('click', () => {
        const meta = bkGetMeta(); const d = bkGetData(meta);
        const idx = d.items.findIndex(sameEntry);
        if (idx !== -1) d.items.splice(idx, 1);
        bkSetData(meta, d); bkSaveMeta(meta); bkRender();
      });
      row.appendChild(del);
      if (editable) row.appendChild(editWrap);
      return row;
    }

    // Qty updates mutate the row in place (no full re-render) so the list
    // keeps its scroll position during repeated ±1 clicks.
    const step = delta => {
      const meta = bkGetMeta(); const d = bkGetData(meta);
      const it = d.items.find(sameEntry);
      if (!it) return;
      it.qty = Math.min(999999, Math.max(1, (parseInt(it.qty, 10) || 1) + delta));
      bkSetData(meta, d); bkSaveMeta(meta);
      qty.value = it.qty;
    };
    const minus = _bkDoc.createElement('button');
    minus.className = 'bank-step-btn';
    minus.textContent = '−1';
    minus.title = 'Remove one';
    minus.addEventListener('click', () => step(-1));
    row.appendChild(minus);

    const qty = _bkDoc.createElement('input');
    qty.type = 'number';
    qty.min = '1';
    qty.max = '999999';
    qty.value = entry.qty;
    qty.className = 'bank-qty-input bank-row-qty';
    qty.title = 'Amount';
    qty.addEventListener('change', () => {
      const v = parseInt(qty.value, 10);
      const meta = bkGetMeta(); const d = bkGetData(meta);
      const it = d.items.find(sameEntry);
      if (!it) return;
      if (isFinite(v) && v >= 1) it.qty = Math.min(999999, v);
      qty.value = it.qty;
      bkSetData(meta, d); bkSaveMeta(meta);
    });
    row.appendChild(qty);

    const plus = _bkDoc.createElement('button');
    plus.className = 'bank-step-btn';
    plus.textContent = '+1';
    plus.title = 'Add one';
    plus.addEventListener('click', () => step(1));
    row.appendChild(plus);

    const del = _bkDoc.createElement('button');
    del.className = 'bank-row-del';
    del.textContent = '×';
    del.title = 'Remove';
    del.addEventListener('click', () => {
      const meta = bkGetMeta(); const d = bkGetData(meta);
      const idx = d.items.findIndex(sameEntry);
      if (idx !== -1) d.items.splice(idx, 1);
      bkSetData(meta, d); bkSaveMeta(meta); bkRender();
    });
    row.appendChild(del);

    return row;
  }

  /* ── item picker (modeled on trades.js buildTrdItemPicker) ──────────────── */
  function bkShardToggle(show) {
    const wrap = _bkDoc.getElementById('bank-shard-wrap');
    const chk  = _bkDoc.getElementById('bank-shard-chk');
    if (!wrap) return;
    bkInitShardStats();
    wrap.style.display = show ? 'flex' : 'none';
    if (!show && chk) chk.checked = false;
    bkShardStatsToggle(show && !!chk?.checked);
  }

  function bkShardStatsToggle(show) {
    const box = _bkDoc.getElementById('bank-add-shards');
    if (!box) return;
    box.style.display = show ? 'flex' : 'none';
    if (!show) box.querySelectorAll('input').forEach(i => { i.value = ''; });
  }

  function bkInitShardStats() {
    const box = _bkDoc.getElementById('bank-add-shards');
    const chk = _bkDoc.getElementById('bank-shard-chk');
    if (!box || box.dataset.bkBound) return;
    box.dataset.bkBound = '1';
    if (chk) chk.addEventListener('change', () => bkShardStatsToggle(chk.checked));
    // Combined total across all seven shard inputs is capped at 7.
    box.addEventListener('input', e => {
      let total = 0;
      box.querySelectorAll('input').forEach(i => {
        const v = parseInt(i.value, 10);
        if (v > 0) total += v;
      });
      if (total > 7) {
        const v = parseInt(e.target.value, 10) || 0;
        e.target.value = Math.max(0, v - (total - 7)) || '';
      }
    });
  }

  function bkInitPicker() {
    const wrap = _bkDoc.getElementById('bank-pick-wrap');
    if (!wrap || wrap.dataset.bkBound) return;
    wrap.dataset.bkBound = '1';
    const hidden  = _bkDoc.getElementById('bank-pick-name');
    const display = _bkDoc.getElementById('bank-pick-display');
    const panel   = _bkDoc.getElementById('bank-pick-panel');
    const search  = _bkDoc.getElementById('bank-pick-search');
    const list    = _bkDoc.getElementById('bank-pick-list');

    function makeItem(item) {
      const el = _bkDoc.createElement('div');
      el.className = 'trd-pick-item' + (hidden.value === item.name ? ' trd-pick-selected' : '');
      el.textContent = item.name;
      el.addEventListener('mousedown', e => {
        e.preventDefault();
        hidden.value = item.name;
        display.textContent = item.name;
        display.classList.add('trd-pick-has-value');
        panel.style.display = 'none';
        search.value = '';
        bkShardToggle(item.category === 'Weapons');
      });
      return el;
    }

    function buildList(q) {
      list.innerHTML = '';
      const pool = bkBuildPool();
      const visible = pool.items.filter(i => bkFilter !== 'tradable' || i.tradable);
      if (q) {
        const lq = q.toLowerCase();
        visible.filter(i => i.name.toLowerCase().includes(lq))
               .forEach(i => list.appendChild(makeItem(i)));
      } else {
        pool.categories.forEach(cat => {
          const items = visible.filter(i => i.category === cat);
          if (!items.length) return;
          const hdr = _bkDoc.createElement('div');
          hdr.className = 'trd-pick-group';
          hdr.textContent = cat;
          list.appendChild(hdr);
          items.forEach(i => list.appendChild(makeItem(i)));
        });
      }
    }

    display.addEventListener('click', () => {
      const isOpen = panel.style.display !== 'none';
      if (!isOpen) {
        panel.style.display = 'block';
        search.value = '';
        buildList('');
        search.focus();
      } else {
        panel.style.display = 'none';
      }
    });
    search.addEventListener('input', () => buildList(search.value));
    // One outside-click listener per document (the PiP overlay recreates the
    // picker elements on every tab visit, so binding per-element would stack
    // listeners on the PiP document). Resolve elements at event time.
    const docRef = _bkDoc;
    if (!docRef.__bkPickerOutside) {
      docRef.__bkPickerOutside = true;
      docRef.addEventListener('mousedown', e => {
        const w = docRef.getElementById('bank-pick-wrap');
        const p = docRef.getElementById('bank-pick-panel');
        if (w && p && !w.contains(e.target)) p.style.display = 'none';
      });
    }
  }

  /* ── actions ────────────────────────────────────────────────────────────── */
  window._bankAdd = function () {
    const hidden = _bkDoc.getElementById('bank-pick-name');
    const qtyEl  = _bkDoc.getElementById('bank-add-qty');
    const name = hidden?.value;
    if (!name) return;
    let qty = parseInt(qtyEl?.value, 10);
    if (!isFinite(qty) || qty < 1) qty = 1;
    const sharded = !!_bkDoc.getElementById('bank-shard-chk')?.checked;
    let shards = null;
    if (sharded) {
      shards = {};
      _bkDoc.querySelectorAll('#bank-add-shards input').forEach(inp => {
        const v = parseInt(inp.value, 10);
        if (isFinite(v) && v > 0) shards[inp.dataset.shard] = v;
      });
      if (!Object.keys(shards).length) shards = null;
    }
    const meta = bkGetMeta(); const d = bkGetData(meta);
    const info = bkPoolLookup().get(name);
    if (bkIsGear(info)) {
      // Each gear is its own physical item: never stack, one row per copy, so
      // adding 3 makes three independently tierable entries.
      const blank = (typeof window._gearSpecNew === 'function')
        ? window._gearSpecNew()
        : { tier: 0, alloc: { str: 0, arc: 0, end: 0, spd: 0, lck: 0 }, traits: [null, null, null] };
      for (let n = 0; n < qty; n++) {
        d.items.push({ name, qty: 1, uid: bkNewUid(), spec: JSON.parse(JSON.stringify(blank)) });
      }
    } else {
      const existing = d.items.find(i => i.name === name && !i.uid && !!i.sharded === sharded
        && JSON.stringify(i.shards || {}) === JSON.stringify(shards || {}));
      if (existing) existing.qty += qty;
      else if (sharded) d.items.push(shards ? { name, qty, sharded: true, shards } : { name, qty, sharded: true });
      else d.items.push({ name, qty });
    }
    bkSetData(meta, d); bkSaveMeta(meta);
    hidden.value = '';
    const display = _bkDoc.getElementById('bank-pick-display');
    if (display) { display.textContent = '— Select item —'; display.classList.remove('trd-pick-has-value'); }
    if (qtyEl) qtyEl.value = '1';
    bkShardToggle(false);
    bkRender();
  };

  window._bankCopy = function () {
    const meta = bkGetMeta(); const d = bkGetData(meta);
    const { groups, order } = bkGroupEntries(d);
    // Copy output only: shields are listed under the Weapons heading.
    if (groups.has('Shields')) {
      if (groups.has('Weapons')) {
        groups.get('Weapons').push(...groups.get('Shields'));
      } else {
        groups.set('Weapons', groups.get('Shields'));
        order.splice(order.indexOf('Shields'), 0, 'Weapons');
      }
      groups.delete('Shields');
      order.splice(order.indexOf('Shields'), 1);
    }
    const lines = [];
    order.forEach(cat => {
      lines.push(`${cat}:`);
      groups.get(cat).forEach(({ entry, info }) => {
        const mark = (bkFilter === 'all' && !info.tradable) ? ' (untradable)' : '';
        // Gear is per-instance, so "x1" on every line is noise — the spec is
        // what distinguishes one copy from another.
        const count = bkIsGearEntry(entry) ? '' : ` x${entry.qty}`;
        lines.push(`- ${entry.name}${bkShardLabel(entry)}${bkGearLabel(entry)}${count}${mark}`);
      });
      lines.push('');
    });
    let text = lines.join('\n').trim();
    if (!text) return;
    const note = (d.note || '').trim();
    if (note) text += '\n\n' + note;
    text += '\n\n- made by Arcane Lineage Builder';

    const btn = _bkDoc.getElementById('bank-copy-btn');
    const flash = () => {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = old; }, 1200);
    };
    const fallback = () => {
      const ta = _bkDoc.createElement('textarea');
      ta.value = text;
      _bkDoc.body.appendChild(ta);
      ta.select();
      try { _bkDoc.execCommand('copy'); flash(); } catch {}
      ta.remove();
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(flash).catch(fallback);
    } else {
      fallback();
    }
  };

  /* ── open / close / popout ──────────────────────────────────────────────── */
  window._bankOpen = function () {
    bkWritePoolSnapshot();
    bkScheduleSync();
    // Same guard as the trackers: while the PiP overlay's Bank tab is active
    // (_bkDoc !== document), render there instead of opening a modal that
    // would stay blank because all output targets the PiP document.
    if (_bkDoc === document) {
      const ov = document.getElementById('bank-overlay');
      if (ov) ov.style.display = 'flex';
    }
    bkInitPicker();
    bkRender();
  };
  window._bankClose = function () {
    const ov = document.getElementById('bank-overlay');
    if (ov) ov.style.display = 'none';
  };
  let _bankPopupWin = null;
  window._bankPopout = function () {
    bkWritePoolSnapshot();
    if (_bankPopupWin && !_bankPopupWin.closed) { _bankPopupWin.location.reload(); _bankPopupWin.focus(); return; }
    _bankPopupWin = window.open('../html/bank-popup.html', 'alb-bank-popup', 'width=640,height=720,resizable=yes,scrollbars=yes');
    if (_bankPopupWin) { _bankPopupWin.focus(); window._bankClose(); }
  };

  /* ── read-only viewer for another user's public bank slots ──────────────── */
  window._bankViewUser = async function (userId, username) {
    if (!userId) return;
    document.getElementById('bank-view-overlay')?.remove();

    const o = document.createElement('div');
    o.id = 'bank-view-overlay';
    o.addEventListener('mousedown', e => { if (e.target === o) o.remove(); });

    const modal = document.createElement('div');
    modal.id = 'bank-view-modal';

    const hdr = document.createElement('div');
    hdr.className = 'vt-modal-hdr';
    const title = document.createElement('span');
    title.className = 'vt-modal-title';
    title.textContent = `${username || 'Player'}'s Bank`;
    hdr.appendChild(title);
    const closeBtn = document.createElement('button');
    closeBtn.className = 'vt-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => o.remove());
    hdr.appendChild(closeBtn);
    modal.appendChild(hdr);

    const body = document.createElement('div');
    body.className = 'bank-view-body';
    const note = document.createElement('div');
    note.className = 'pt-info-note';
    note.textContent = 'Loading…';
    body.appendChild(note);
    modal.appendChild(body);

    o.appendChild(modal);
    document.body.appendChild(o);

    let slots = null;
    let failed = false;
    try {
      const client = window._sbClient;
      if (!client) failed = true;
      else {
        const { data, error } = await client.from('player_vaults').select('slots').eq('user_id', userId).maybeSingle();
        if (error) { console.warn('Bank view failed:', error.message); failed = true; }
        else if (data && Array.isArray(data.slots)) slots = data.slots;
      }
    } catch (e) { console.warn('Bank view failed:', e?.message || e); failed = true; }

    body.innerHTML = '';
    if (failed) {
      const err = document.createElement('div');
      err.className = 'pt-info-note';
      err.textContent = "Couldn't load this bank — try again in a moment.";
      body.appendChild(err);
      return;
    }
    slots = (slots || []).filter(s => s && typeof s.name === 'string' && Array.isArray(s.items));
    if (!slots.length) {
      const empty = document.createElement('div');
      empty.className = 'pt-info-note';
      empty.textContent = `${username || 'This player'} has no public bank slots.`;
      body.appendChild(empty);
      return;
    }

    const tabsBar = document.createElement('div');
    tabsBar.className = 'pt-tier-bar';
    tabsBar.style.flexWrap = 'wrap';
    body.appendChild(tabsBar);
    const list = document.createElement('div');
    list.className = 'bank-view-list';
    body.appendChild(list);

    const lookup = bkPoolLookup();
    function showSlot(idx) {
      [...tabsBar.children].forEach((b, i) => b.classList.toggle('pt-tier-active', i === idx));
      list.innerHTML = '';
      const items = slots[idx].items;
      if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'pt-info-note';
        empty.textContent = 'This slot is empty.';
        list.appendChild(empty);
        return;
      }
      const groups = new Map();
      items.forEach(entry => {
        if (!entry || typeof entry.name !== 'string') return;
        const info = lookup.get(entry.name) || { category: 'Other', tradable: false };
        if (!groups.has(info.category)) groups.set(info.category, []);
        groups.get(info.category).push({ entry, info });
      });
      bkBuildPool().categories.concat('Other').filter(c => groups.has(c)).forEach(cat => {
        const hdrEl = document.createElement('div');
        hdrEl.className = 'pt-section-hdr';
        hdrEl.textContent = cat;
        list.appendChild(hdrEl);
        groups.get(cat).forEach(({ entry, info }) => {
          const row = document.createElement('div');
          row.className = 'bank-item-row';
          const name = document.createElement('span');
          name.className = 'bank-item-name';
          name.textContent = entry.name + bkShardLabel(entry);
          row.appendChild(name);
          if (!info.tradable) {
            const badge = document.createElement('span');
            badge.className = 'bank-untradable-badge';
            badge.textContent = 'untradable';
            row.appendChild(badge);
          }
          const qty = document.createElement('span');
          qty.className = 'bank-view-qty';
          qty.textContent = 'x' + (parseInt(entry.qty, 10) || 1);
          row.appendChild(qty);
          list.appendChild(row);
        });
      });
    }

    slots.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.className = 'pt-tier-btn';
      btn.textContent = s.name;
      btn.addEventListener('click', () => showSlot(i));
      tabsBar.appendChild(btn);
    });
    showSlot(0);
  };

  /* ── Banks page (main nav): browse all public banks + username search ───── */
  let _banksCache = null;

  window._banksLoad = async function () {
    const listEl = document.getElementById('banks-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    const loading = document.createElement('div');
    loading.className = 'pt-info-note';
    loading.textContent = 'Loading…';
    listEl.appendChild(loading);

    const client = window._sbClient;
    if (!client) {
      loading.textContent = 'Banks are unavailable right now — try again in a moment.';
      return;
    }
    let loadedList = null;
    try {
      const { data: rows, error } = await client.from('player_vaults')
        .select('user_id, slots, updated_at')
        .order('updated_at', { ascending: false })
        .limit(200);
      if (error) throw error;
      // Keep only well-formed, non-empty public slots; hide banks with no items.
      const open = (rows || []).map(r => ({
        user_id: r.user_id,
        slots: (Array.isArray(r.slots) ? r.slots : []).filter(s =>
          s && typeof s.name === 'string' && Array.isArray(s.items) && s.items.length),
      })).filter(r => r.slots.length);
      let pmap = new Map();
      if (open.length) {
        const { data: profs, error: pErr } = await client.from('profiles')
          .select('id, username, avatar_url')
          .in('id', open.map(r => r.user_id));
        if (pErr) throw pErr;
        pmap = new Map((profs || []).map(p => [p.id, p]));
      }
      loadedList = open.map(r => {
        const p = pmap.get(r.user_id);
        return {
          userId: r.user_id,
          username: p?.username || 'Unknown',
          avatarUrl: p?.avatar_url || null,
          slots: r.slots,
        };
      });
    } catch (e) {
      console.warn('Banks load failed:', e?.message || e);
    }
    // On failure keep the previous cache (if any) instead of blanking the list.
    if (loadedList) _banksCache = loadedList;
    if (!loadedList && !_banksCache) {
      listEl.innerHTML = '';
      const err = document.createElement('div');
      err.className = 'pt-info-note';
      err.textContent = "Couldn't load banks — check your connection and try again.";
      listEl.appendChild(err);
      return;
    }
    bkRenderBanksList();
  };

  window._banksFilter = function () { bkRenderBanksList(); };

  function bkBankMatchedItems(b, q) {
    const hits = [];
    b.slots.forEach(sl => (Array.isArray(sl.items) ? sl.items : []).forEach(it => {
      if (it && typeof it.name === 'string' && it.name.toLowerCase().includes(q) && !hits.includes(it.name)) hits.push(it.name);
    }));
    return hits;
  }

  function bkRenderBanksList() {
    const listEl = document.getElementById('banks-list');
    if (!listEl) return;
    const qUser = (document.getElementById('banks-search')?.value || '').trim().toLowerCase();
    const qItem = (document.getElementById('banks-item-search')?.value || '').trim().toLowerCase();
    listEl.innerHTML = '';
    // Username bar filters players; item bar filters banks holding that item.
    const rows = (_banksCache || [])
      .map(b => ({ ...b, matchedItems: qItem ? bkBankMatchedItems(b, qItem) : [] }))
      .filter(b => (!qUser || b.username.toLowerCase().includes(qUser)) && (!qItem || b.matchedItems.length));

    if (!rows.length) {
      const note = document.createElement('div');
      note.className = 'pt-info-note';
      note.textContent = (qUser || qItem)
        ? 'No public banks match your search.'
        : 'No public banks yet — be the first: open your Bank and set a slot to Public.';
      listEl.appendChild(note);
      return;
    }

    rows.forEach(b => {
      const card = document.createElement('button');
      card.className = 'bank-user-card';
      card.addEventListener('click', () => window._bankViewUser?.(b.userId, b.username));

      const av = document.createElement('span');
      av.className = 'bank-user-av';
      if (window._sbAvatar) av.innerHTML = window._sbAvatar(b.username, b.avatarUrl, 40);
      card.appendChild(av);

      const info = document.createElement('span');
      info.className = 'bank-user-info';
      const name = document.createElement('span');
      name.className = 'bank-user-name';
      name.textContent = b.username;
      info.appendChild(name);
      const meta = document.createElement('span');
      meta.className = 'bank-user-meta';
      const nItems = b.slots.reduce((s, sl) => s + (Array.isArray(sl.items) ? sl.items.length : 0), 0);
      meta.textContent = `${b.slots.length} public slot${b.slots.length === 1 ? '' : 's'} · ${nItems} item${nItems === 1 ? '' : 's'}`;
      info.appendChild(meta);
      if (b.matchedItems && b.matchedItems.length) {
        const has = document.createElement('span');
        has.className = 'bank-user-has';
        const shown = b.matchedItems.slice(0, 3).join(', ');
        const more = b.matchedItems.length - 3;
        has.textContent = `has: ${shown}${more > 0 ? ` +${more} more` : ''}`;
        info.appendChild(has);
      }
      card.appendChild(info);

      listEl.appendChild(card);
    });
  }

  // PiP/overlay support (overlay.js retargets renders into the PiP window)
  window._bkSetDoc = d => { _bkDoc = d || document; };
  window._bkRender = () => { bkInitPicker(); bkRender(); };

  // Re-render (and re-sync public slots) when the popout saves changes back
  window.addEventListener('storage', e => {
    if (e.key !== BK_KEY) return;
    bkScheduleSync();
    if (_bkDoc !== document || document.getElementById('bank-overlay')?.style.display !== 'none') bkRender();
  });

  // Sync whenever auth settles (session restore on load, login, account
  // switch) so changes made on other devices are pulled in, plus a fallback
  // timer in case the auth event fired before this script loaded.
  window.addEventListener('alb-auth-changed', bkScheduleSync);
  setTimeout(bkScheduleSync, 4000);
})();

