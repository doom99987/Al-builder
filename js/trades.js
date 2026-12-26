// ============================================================
//  AL Builder — Trades, Direct Messages, and Notifications
// ============================================================
(function () {
  'use strict';

  const SUPABASE_URL      = 'https://mpqohagljmvwftwqumnh.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1wcW9oYWdsam12d2Z0d3F1bW5oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgwMzg1NzEsImV4cCI6MjA5MzYxNDU3MX0.WfU88Ell1Q6jCcef2YiohxIeTHBNfruIxYWoa1QRCUc';

  // Reuse sb.js's authenticated client so RLS sees the correct JWT.
  // Fall back to creating a new one only if sb.js hasn't loaded yet.
  if (!window.supabase && !window._sbClient) { console.warn('trades.js: Supabase not loaded'); return; }
  const sb = window._sbClient || window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { flowType: 'implicit' }
  });

  // ---- chat word filter ----
  const _BANNED = [
    // profanity — f-word family
    'fuck','fucking','fucked','fucker','fucks',
    'fuckhead','fuckface','fuckwit','fuckoff',
    'motherfucker','motherfucking','clusterfuck','dumbfuck',
    // profanity — s-word family
    'shit','shitting','shithead','shitstain','shitface',
    'bullshit','horseshit','dipshit',
    // profanity — b-words
    'bitch','bitches','bitching','bitchass',
    'bastard',
    // profanity — c-words
    'cunt','cunting','cocksucker',
    'cock','cockhead',
    // profanity — d-word
    'dick','dickhead','dickface',
    // profanity — a-words
    'ass','asshole','assholes','arsehole','arseholes',
    'asshat','asswipe','assfuck','assclown','assface',
    'jackass','dumbass','smartass',
    // profanity — other
    'pussy','pussies',
    'prick',
    'whore','whorish',
    'slut','slutty','slutting','slutshaming',
    'skank',
    'thot',
    'twat','twatface',
    'wanker','wanking',
    'piss','pissing','pisser','pisshead',
    // sexual body parts / acts
    'cum','cumshot','cumming','cumslut',
    'jizz','jizzing',
    'tit','tits','titties','titty',
    'boob','boobs',
    'boner',
    'blowjob','handjob','rimjob',
    'ballsack','nutsack','ballsacking',
    // racial / ethnic slurs — anti-Black
    'nigger','nigga','nigg',
    'coon','darkie','blackie',
    'jigaboo','sambo','pickaninny',
    'porch monkey','moon cricket','jungle bunny',
    'spook',
    // racial / ethnic slurs — anti-Latino
    'spic','beaner','wetback',
    // racial / ethnic slurs — anti-Asian
    'chink','gook','zipperhead','slope',
    // racial / ethnic slurs — anti-Arab/Muslim
    'towelhead','raghead','sandnigger','camel jockey',
    // racial / ethnic slurs — anti-South Asian
    'paki',
    // racial / ethnic slurs — anti-Indigenous
    'redskin','injun','squaw',
    // racial / ethnic slurs — anti-Jewish
    'kike','heeb','hymie','jewboy','sheeny',
    // racial / ethnic slurs — other
    'polack','polak',
    'gypo','gyp',
    'wop','dago',
    // gender / sexuality slurs
    'faggot','fag',
    'tranny','trannies','shemale','ladyboy','troon',
    'homo',
    'dyke',
    'lesbo',
    'poofter','poof',
    'fudgepacker',
    // disability slurs
    'retard','retarded',
    'spaz','spastic',
    'mongoloid',
    'cripple',
    // self-harm / threats
    'kys','kms',
    'kill yourself',
    'hang yourself',
    'shoot yourself',
    'slit your wrists',
    'end yourself',
    'noose',
    // extremist / hate group
    'sieg heil','heil hitler',
    'white power','white pride','white supremacy',
    '1488','14 words',
    // csam-adjacent
    'loli','lolita',
    'jailbait',
    'pedo','pedophile','paedophile',
    // nsfw
    'porn','porno','pornography',
    'hentai',
    'nude','nudes','nudepic',
    'sexting',
    'rape','raping','raped','rapist',
    'anal',
    'masturbate','masturbating','masturbation',
    'horny',
    'dildo',
    'bdsm',
    'xxx',
    // abuse
    'abuser','_abuser','abuse','abusing','abused','abuses','abusive',
    'childabuser','animalabuser',
    // specific abuse / harmful terms
    'childabuser',
    'child abuser',
    'your6foot9daddy',
    '6foot9daddy',
    'childabuserYour6Foot9_Daddy',
  ];

  // Terms severe enough to block the message from sending entirely (not just censor)
  const _BLOCK_LIST = [
    'childporn',
    'child porn',
    'cp',
    'csam',
    'childabuser','child abuser',
    'animalabuser','animal abuser',
    'childmolester',
    'child molester',
    'childrapist',
    'child rapist',
    'kiddyfiddler',
    'kiddy fiddler',
    'pedo',
    'pedophile',
    'pedophilia',
    'paedo',
    'paedophile',
    'paedophilia',
    'nonce',
    'grooming',
    'groomers',
    'groomed',
    'child grooming',
    'minorsexual',
    'minor sexual',
    'underage sex',
    'sexualizeminors',
    'sexualize minors',
    'loli',
    'shota',
    'hebe',
    'hebephile',
    'ephebophile',
    'map',
    'nomap',
    'childlover',
    'child lover',
  ];
  // Normalise leet-speak / symbol substitutions character-for-character
  // (preserves string length so positions map 1:1 back to the original)
  function normalizeLeet(s) {
    return s
      .replace(/0/g,  'o')
      .replace(/1/g,  'i')
      .replace(/3/g,  'e')
      .replace(/4/g,  'a')
      .replace(/5/g,  's')
      .replace(/6/g,  'g')
      .replace(/7/g,  't')
      .replace(/8/g,  'b')
      .replace(/9/g,  'g')
      .replace(/@/g,  'a')
      .replace(/\$/g, 's')
      .replace(/!/g,  'i')
      .replace(/\|/g, 'i')
      .replace(/\+/g, 't')
      .replace(/\(/g, 'c')
      .replace(/\)/g, 'o');
  }

  // Merge trades-specific list with the shared master list from sb.js at call-time
  // so any update to PROFANITY_LIST in sb.js is automatically reflected here
  function _getBanned() {
    const master = window._sbProfanityList;
    if (!master) return _BANNED;
    // Deduplicate: master first (it's the source of truth), then any trades-only extras
    const set = new Set(master.map(w => w.toLowerCase()));
    _BANNED.forEach(w => set.add(w.toLowerCase()));
    return Array.from(set);
  }

  // Unicode look-alikes (fullwidth ｎ, Cyrillic о, accented ñ, styled 𝐧) fold
  // to plain letters through sb.js's table. One character in, one character
  // out, so a match in the folded copy masks the same positions of the
  // original; a character with no one-letter fold (an emoji) becomes '#'.
  const _foldOne = c => {
    const f = typeof window._sbFoldChar === 'function' ? window._sbFoldChar(c) : c;
    return f.length === 1 ? f : (c.length === 1 ? c : '#');
  };
  // Invisible characters (zero-width, bidi controls, soft hyphen) are how a
  // word hides from a filter while reading the same; they carry no text, so
  // they are dropped from what is checked, sent and shown.
  // Only the characters that hide a word: soft hyphen, Mongolian vowel
  // separator, zero-width space, word joiners, BOM and the bidi controls. ZWJ
  // and ZWNJ stay (emoji sequences and Persian/Arabic need them); they are
  // skipped in the CHECKED copies instead (see _variants).
  const _stripInvisible = s => String(s).replace(/[\u00AD\u180E\u200B\u2060-\u2064\uFEFF\u202A-\u202E\u2066-\u2069]/g, '');
  // The copies a word is looked for in: as typed, and folded + de-leeted. A
  // stacked combining mark (f u + U+0301 c k) is left out of the folded copy -
  // it would split the word - and idx maps each position of a copy back to
  // the character of the original it came from.
  const _isMark = c => /^\p{M}$/u.test(c);
  const _isFormat = c => /^\p{Cf}$/u.test(c);   // ZWJ, ZWNJ, tags: kept in the text, skipped when checking
  function _variants(txt) {
    const chars = Array.from(_stripInvisible(txt));
    let literal = '', folded = '';
    const litIdx = [], foldIdx = [];
    chars.forEach((c, i) => {
      if (_isFormat(c)) return;
      literal += c.length === 1 ? c : '#'; litIdx.push(i);
      if (_isMark(c)) return;
      folded += _foldOne(c); foldIdx.push(i);
    });
    return { chars, literal, litIdx, folded: normalizeLeet(folded), foldIdx };
  }

  function filterMsg(txt) {
    const banned = _getBanned();
    const v = _variants(txt);
    const hit = new Array(v.chars.length).fill(false);
    for (const [str, idx] of [[v.literal, v.litIdx], [v.folded, v.foldIdx]]) {
      for (const w of banned) {
        const rx = new RegExp(`\\b${w}s?\\b`, 'gi');
        let m;
        while ((m = rx.exec(str))) {
          for (let k = m.index; k < m.index + m[0].length; k++) hit[idx[k]] = true;
          if (!m[0].length) rx.lastIndex++;
        }
      }
    }
    // A mark stacked on a masked letter goes with it, and so does a joiner
    // sitting inside a masked word.
    for (let i = 1; i < v.chars.length; i++) {
      if (hit[i] || !hit[i - 1]) continue;
      if (_isMark(v.chars[i])) hit[i] = true;
      else if (_isFormat(v.chars[i])) {
        let j = i; while (j < v.chars.length && _isFormat(v.chars[j])) j++;
        if (j < v.chars.length && hit[j]) for (let k = i; k < j; k++) hit[k] = true;
      }
    }
    return v.chars.map((c, i) => (hit[i] ? '*' : c)).join('');
  }

  function containsBlocked(txt) {
    const v = _variants(txt);
    return _BLOCK_LIST.some(w => {
      const rx = new RegExp(`\\b${w}s?\\b`, 'i');
      return rx.test(v.literal) || rx.test(v.folded);
    });
  }

  // Exposed so party.js (and others) can block a message outright if it contains profanity
  window._containsProfanity = function (txt) {
    const banned = _getBanned();
    const v = _variants(txt);
    const check = s => banned.some(w => new RegExp(`\\b${w}s?\\b`, 'i').test(s))
                    || _BLOCK_LIST.some(w => new RegExp(`\\b${w}s?\\b`, 'i').test(s));
    return check(v.literal) || check(v.folded);
  };

  // ---- tradeable items ----
  const TRADEABLE_GROUPS = [
    { group: 'Lesser Artifacts', items: [
      'Skyward Totem', 'Soul Dust', 'Memory Fragment', 'Phoenix Tear',
      'Lineage Shard', 'Resplendent Essence', 'Void Key', 'Echo Shard',
    ]},
    { group: 'Artifacts', items: [
      'Reality Watch', "Narthana's Sigil", 'Shifting Hourglass', "Metrom's Amulet",
      "Heaven's Authority", 'Darksigil', 'Stellian Core', 'Chaos Orb',
      "Arkhaia's Visage", 'Paranoxian Crux', 'Ancient Insignia',
    ]},
    { group: 'Weapon Modifiers', items: [
      'Arcanium Crystal', 'Tempurus Gem',
    ]},
    { group: 'Shards', items: [
      'Striking (R)', 'Striking (P)',
      'Shattering (R)', 'Shattering (P)',
      'Regenerative (R)', 'Regenerative (P)',
      'Voltaic (R)', 'Voltaic (P)',
      'Executing (R)', 'Executing (P)',
      'Reversing (R)', 'Reversing (P)',
      'Empowering (R)', 'Empowering (P)',
    ]},
    { group: 'Weapons — Ferrus', items: [
      'Ferrus Sword', 'Old Staff', 'Ferrus Dagger', 'Ferrus Cestus',
      'Ferrus Spear', 'Ferrus Axe', 'Ferrus Tenderizer',
    ]},
    { group: 'Weapons — Blacksteel', items: [
      'Blacksteel Sabre', 'Blacksteel Staff', 'Blacksteel Knife',
      'Blacksteel Claws', 'Blacksteel Spear', 'Blacksteel Axe', 'Greatsword',
    ]},
    { group: 'Weapons — Jade', items: [
      'Jade Broadsword', 'Jade Prayerstaff',
    ]},
    { group: 'Weapons — Corealloy', items: [
      'Corealloy Manadagger', 'Corealloy Manaclaws', 'Corealloy Manablade',
    ]},
    { group: 'Weapons — Dragon', items: [
      'Dragontooth Blade', 'Dragontooth Staff', 'Dragontooth Dagger',
      'Dragonbone Gauntlets', 'Dragonbone Spear', 'Dragonpyre Axe', 'Dragonbone Hammer',
    ]},
    { group: 'Weapons — Blight', items: [
      'Blightrock Sword', 'Blightwood Staff', 'Blightrock Dagger',
      'Blightrock Gauntlets', 'Blightrock Spear',
    ]},
    { group: 'Weapons — Sun', items: [
      'Sun Sword', 'Sun Staff', 'Sun Dagger', 'Sun Spear', 'Sun Greatsword',
    ]},
    { group: 'Weapons — Darkblood', items: [
      'Darkblood Sword', 'Darkblood Staff', 'Darkblood Dagger',
      'Darkblood Cestus', 'Darkblood Spear', 'Darkblood Hexer',
    ]},
    { group: 'Weapons — Sandstone', items: [
      'Sandstone Staff', 'Sandstone Dagger', 'Sandstone Gauntlets',
      'Sandstone Spear', 'Sandstone Hammer',
    ]},
    { group: 'Weapons — Primordial', items: [
      'Primordial Sword', 'Primordial Staff', 'Primordial Dagger',
      'Primordial Gauntlets', 'Primordial Spear', 'Primordial Axe', 'Primordial Hammer',
    ]},
    { group: 'Weapons — Icerind', items: [
      'Icerind Sword', 'Icerind Staff', 'Icerind Sai',
      'Icerind Cestus', 'Icerind Spear', 'Icerind Greatsword',
    ]},
    { group: 'Weapons — Ivory', items: [
      'Ivory Sword', 'Ivory Dagger', 'Ivory Spear',
      'Ivory Axe', 'Ivory Hammer', 'Ivory Greatsword',
    ]},
    { group: 'Weapons — Candy', items: [
      'Candy Corn Sword', 'Pop Greatsword', 'Smarties Spear', 'Lollistaff',
      'Jolly Dagger', 'Choco Axe', 'Rock Candy Hammer', 'Caramel Fists',
    ]},
    { group: 'Weapons — Ghostgrave', items: [
      'Ghostgrave Sword', 'Ghostgrave Greatsword', 'Ghostgrave Spear', 'Ghostgrave Staff',
      'Ghostgrave Dagger', 'Ghostgrave Scythe', 'Ghostgrave War Scythe', 'Ghostgrave Gauntlets',
    ]},
    { group: 'Weapons — Timelocked', items: [
      'Timelocked Steel', 'Timelocked Sanctuary', 'Timelocked Fragment', 'Timelocked Crater',
      'Timelocked Sky', 'Timelocked Moon', 'Timelocked Epoch', 'Timelocked Monolith',
    ]},
    { group: 'Weapons — Winter Update', items: [
      'Snowchime Weapon', 'Emberwrought Weapon', 'Ashreaped Weapon', 'Cinderscorn Weapon',
      'Wildcard Weapon', 'Deathbloom Weapon', 'Shadow Deathbloom Weapon',
    ]},
    { group: 'Weapons — Unique', items: [
      'Vastic Glaive', 'Star-Seeing Hammer',
    ]},
    { group: 'Shields', items: [
      'Targe', 'Ferrus Towershield', 'Dragonflame Shield', 'Slimy Buckler',
      'Icerind Shield', 'Sandstone Shield', 'Primordial Shield', 'Ivory Shield',
      'Thoreo', 'Ghostgrave Shield',
    ]},
    { group: 'Bows', items: [
      'Ferrus Bow', 'Blacksteel Bow', 'Corealloy Bow', 'Dragonbone Bow',
      'Blightwood Bow', 'Sun Bow', 'Darkblood Bow', 'Sandstone Bow',
      'Primordial Bow', 'Icerind Bow', 'Ivory Bow', 'Candykiller Bow',
      'Ghostgrave Bow', 'Timelocked Bow', 'Wildcard Bow', 'Deathbloom Bow',
      'Snowchime Bow', 'Ashreaped Bow', 'Cinderscorn Bow', 'Emberwrought Bow',
      'Shadow Deathbloom Bow',
    ]},
    { group: 'Arrows', items: [
      'Ferrus Arrow', 'Blacksteel Arrow', 'Corealloy Arrow', 'Dragonbone Arrow',
      'Blightwood Arrow', 'Sun Arrow', 'Darkblood Arrow', 'Sandstone Arrow',
      'Primordial Arrow', 'Icerind Arrow', 'Ivory Arrow', 'Candykiller Arrow',
      'Ghostgrave Arrow', 'Timelocked Arrow', 'Wildcard Arrow', 'Deathbloom Arrow',
      'Snowchime Arrow', 'Ashreaped Arrow', 'Cinderscorn Arrow', 'Emberwrought Arrow',
      'Shadow Deathbloom Arrow',
    ]},
    { group: 'Gear — Boss Drops', items: [
      'Gelat Band', 'Tear Blood Crystal', "Ptera's Heart", 'DeathBeak Dagger',
      'Blazing Perforator', "Yar'thul's Wrath", 'Frostburned Rune', 'Vow of Ruin',
      'Frozen Diadem', 'Imbuement Reliquary', 'Divine Promise', 'Focused Mind',
      'Aspect of Maladaptation', 'Tainted Quiver', 'Vainglorious Locket',
      'The Smallest Boulder', 'Eroded Blade', "Dust Devil's Eye", 'Open Hand',
    ]},
    { group: 'Gear — Forest', items: [
      '7 Leafed Everthistle', 'Shattered Clock Hand', 'The Biggest Pebble',
      'Arbusta Tear', 'Parasitic Leech', 'Spore Root', 'Forest Charm',
      'Elemental Infuser', 'Crystalized Star', 'Pathfinder Mark', 'Gilded Pouch',
    ]},
    { group: 'Gear — Desert', items: [
      'Crystal Sphere', 'Dust Storm', 'Golem Rune Core', 'Spiked Steel Ball',
      'Stone Brand', 'Ramizcan Idol', 'Band of Crushing Force', 'Grain Of Balance',
      "Madseer's Codex", 'Impure Crown', 'The Last Straw', 'Imbued Chains',
      'Delicate Purse', 'Desert Escutcheon',
    ]},
    { group: 'Gear — Deeproot', items: [
      'Cursed Brand', "Narthana's Leaf", 'Wicked Crown', 'Sanguine Fang',
      'Coagulated Finger Nail', 'Shard of Blight', "Traveler's Lamp",
      'Expedite Anklet', 'Phantom Ooze',
    ]},
    { group: 'Gear — Volcano', items: [
      'Imperial Headband', 'Magma Charm', 'Vulcan Knuckle',
      'Dragon Memoir', 'Blazing Brand', 'Molten Carapace',
    ]},
    { group: 'Gear — Easter', items: [
      'Rabbit Pelt', 'Egg Shelmet', 'Chocolate Egg',
      'Party Egg', 'Gleaming Carrot', "Rabbit's Foot",
    ]},
    { group: 'Gear — Winter Solstice', items: [
      'Snorb', 'Elementary Resonance', 'Frosty Topper',
    ]},
    { group: 'Gear — Withered Grove', items: [
      'Ages Pages', 'Blooming Eye', 'Crystalline Spike', 'Dread Fang', 'Empty Blade',
      'Faded Heirloom', 'Infected Skin', 'Lucky Horns', 'Ring of Heroism', 'Shadow Gauntlets',
    ]},
    { group: 'Gear — Halloween', items: [
      'Witch Broom', 'Witch Cap', 'Stained Mask', 'Haunted Cloth', 'Spider Hairclip',
      'Pumpkin Guts', 'Ectoplasmic Gel', 'Tooth and Nail', 'Coiled Cobwebs',
    ]},
    { group: 'Gear — Shade Bosses', items: [
      'Broken Compass', 'Dark Diary', "Nameless King's Coffin", 'Soul Collector',
    ]},
    { group: 'Gear — Winter Event 2026', items: [
      'Everfrost Horn', "Vela's Scarf", "Rurik's Whistle", 'The Faceless', 'Lost Light',
      'Snowspark Scarf', 'Elven Tidings', "Santa's Machinegun", 'Snowflake Charm',
      'Gingerbread Talisman', 'Sack of Gifts', 'Woven Mistletoe', 'Icicle Spine', 'Ulfhednar',
    ]},
    { group: 'Gear — Tundra Outskirts', items: [
      'Freeze Ring', 'Crystalized Moon', 'Frigid Stave', 'Alpha Claws', 'Mark of the Pack',
      "Yeti's Paw", 'Static Frost', 'Blizzard in a Bottle', 'Frozen Remains',
      'Revenant Glacier', 'Frosted Slush', 'Leaking Core',
    ]},
    { group: 'Gear — Judge No.42', items: [
      'Natural 21', 'Poker Face', 'Double or Nothing', 'Snake Eyes', 'Loaded Die',
      'Arcane Slots',
    ]},
    { group: 'Gear — Phoenix', items: [
      'Rekindled Coal', 'Embernest', 'Scorched Wreath', 'Pyre Bellows', 'Cinder Maw',
      'Ashen Halo', "Phoenix's Witness", 'Undying Charm', 'Everlasting Flame',
      'Blazing Sycophant', "Phoenix's Fury", 'Overscorch Rune',
    ]},
    { group: 'Gear — Other', items: [
      'Everbeating Drums',
    ]},
    { group: 'Ore', items: [
      'Aestic Ore', 'Ferrus Ore', 'Laneus Ore',
    ]},
    { group: 'Ingredients', items: [
      'Everthistle', 'Carnastool', 'Cryastem', 'Hightail', 'Driproot', 'Crylight',
      'Slime Chunk', 'Mushroom Cap', 'Sand Core', 'Restless Fragment', 'Haze Chunk', 'Rot Core',
    ]},
  ];
  // Flat list derived from groups (used for search filtering)
  const TRADEABLE_ITEMS = TRADEABLE_GROUPS.flatMap(g => g.items);

  // ---- state ----
  let _tradeTab      = 'selling';
  let _notifications = [];
  let _notifSub      = null;
  let _notifOpen     = false;
  let _cachedAvatar  = null;
  let _prevUid       = null;

  // Bump this to force every user (logged in or not) to re-accept the policy.
  // 2.1 (2026-09-14): privacy policy updated for Stripe donations and the public
  // supporters list, so everyone is shown the notice once more.
  const CHAT_CONSENT_VERSION = '2.1';
  const CONSENT_LS_KEY = 'alb_consent_version';

  const hasLocalConsent = () => {
    try { return localStorage.getItem(CONSENT_LS_KEY) === CHAT_CONSENT_VERSION; }
    catch (_) { return false; }
  };
  const setLocalConsent = () => {
    try { localStorage.setItem(CONSENT_LS_KEY, CHAT_CONSENT_VERSION); } catch (_) {}
  };
  const clearLocalConsent = () => {
    try { localStorage.removeItem(CONSENT_LS_KEY); } catch (_) {}
  };

  // Owner, 2026-09-24: direct messages are off. The Messages button and panel
  // are commented out in index.html ("Messages are disabled"); with this false
  // nothing here opens, subscribes to or counts messages. Set true to restore.
  const DM_ENABLED = false;

  // DM state
  let _dmOpen     = false;
  let _dmView     = 'list'; // 'list' | 'thread'
  let _dmConvs    = [];
  let _dmThread   = [];
  let _dmWithId   = null;
  let _dmWithName = null;
  let _dmSub      = null;
  let _lastDmSend = 0; // rate limit: timestamp of last sent message

  // ---- helpers ----
  const _E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  // Bidi controls dropped: one U+202E flips the rest of a line (see sb.js esc).
  function esc(s) { return String(s).replace(/[\u202A-\u202E\u2066-\u2069]/g, '').replace(/[&<>"']/g, c => _E[c]); }
  // esc maps ' to &#39;, which is right for text and ordinary attributes but
  // useless inside a JS string in an inline handler: the HTML parser decodes the
  // entity back to a quote before the JS parser runs. Strip, then escape.
  function escAttrJs(s) { return esc(String(s == null ? '' : s).replace(/['"\\]/g, '')); }

  function avatarColor(name) {
    const p = ['#5544cc','#2266bb','#1e8c6e','#b05a10','#aa2266','#993333','#1a6699'];
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
    return p[Math.abs(h) % p.length];
  }

  function mkAvatar(name, url, size, extraAttrs) {
    const c  = avatarColor(name);
    const fs = Math.round(size * 0.44);
    // Only our own bucket is drawn (see safeAvatarUrl in sb.js); fails closed
    // to the initial if sb.js is not there to say.
    url = typeof window._sbSafeAvatarUrl === 'function' ? window._sbSafeAvatarUrl(url) : null;
    const inner = url
      ? `<img src="${esc(url)}" class="sb-avatar-img" alt="" onerror="this.style.display='none'">${name.charAt(0).toUpperCase()}`
      : name.charAt(0).toUpperCase();
    return `<div class="sb-avatar" ${extraAttrs || ''} style="background:${c};width:${size}px;height:${size}px;font-size:${fs}px">${inner}</div>`;
  }
  // Click attributes that open a player's profile/report popup (omit if no id).
  function orbAttrs(userId, name) {
    if (!userId || !window._openUserProfile) return '';
    // Both values land in a JS string inside an HTML attribute. Stripping the
    // quotes was half of it; the value was then never HTML-escaped, and userId
    // was interpolated raw. escAttrJs does both halves in the right order.
    return `data-orb="1" title="View profile" onclick="window._openUserProfile({userId:'${escAttrJs(userId)}',username:'${escAttrJs(name)}'})"`;
  }

  function timeAgo(d) {
    const s = Math.floor((Date.now() - new Date(d)) / 1000);
    if (s < 60)  return 'just now';
    const m = Math.floor(s / 60);  if (m < 60)  return m + 'm ago';
    const h = Math.floor(m / 60);  if (h < 24)  return h + 'h ago';
    return Math.floor(h / 24) + 'd ago';
  }

  const uid    = () => window._sbGetUserId?.()  ?? null;
  const uname  = () => window._sbGetUsername?.() ?? null;
  const authed = () => !!uid();

  async function myAvatar() {
    if (_cachedAvatar !== null) return _cachedAvatar || null;
    const id = uid(); if (!id) return null;
    try {
      const { data } = await sb.from('profiles').select('avatar_url').eq('id', id).maybeSingle();
      _cachedAvatar = data?.avatar_url || '';
    } catch (_) { _cachedAvatar = ''; }
    return _cachedAvatar || null;
  }

  // ============================================================
  //  TRADES
  // ============================================================

  let _allListings = [];

  function getSearchQuery() {
    const el = document.getElementById('trd-search');
    return el ? el.value.trim().toLowerCase() : '';
  }

  function applySearch() {
    const q = getSearchQuery();
    const hasAdv = _advFilters.items.length || _advFilters.lf_items.length;

    const filtered = _allListings.filter(l => {
      const itemNames = Array.isArray(l.items)    ? l.items.map(i => i.item)    : (l.item    ? [l.item]    : []);
      const lfNames   = Array.isArray(l.lf_items) ? l.lf_items.map(i => i.item) : (l.lf      ? [l.lf]      : []);

      // Text search
      if (q) {
        const goldAmounts = [
          ...(Array.isArray(l.items)    ? l.items.filter(i => i.item === 'Gold').map(i => String(i.quantity)) : []),
          ...(Array.isArray(l.lf_items) ? l.lf_items.filter(i => i.item === 'Gold').map(i => String(i.quantity)) : [])
        ];
        const haystack = [...itemNames, ...lfNames, ...goldAmounts, l.username || '', l.description || ''].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      // Advanced item filters (OR within each side, AND between sides)
      if (_advFilters.items.length) {
        const match = _advFilters.items.some(f => itemNames.some(n => n.toLowerCase() === f.toLowerCase()));
        if (!match) return false;
      }
      if (_advFilters.lf_items.length) {
        const match = _advFilters.lf_items.some(f => lfNames.some(n => n.toLowerCase() === f.toLowerCase()));
        if (!match) return false;
      }

      // Gold range filters
      const goldOffered = Array.isArray(l.items)    ? (l.items.find(i => i.item === 'Gold')?.quantity ?? 0)    : 0;
      const goldWanted  = Array.isArray(l.lf_items) ? (l.lf_items.find(i => i.item === 'Gold')?.quantity ?? 0) : 0;
      const _gmin = parseInt(_advFilters.gold_min, 10);
      const _gmax = parseInt(_advFilters.gold_max, 10);
      const _lgmin = parseInt(_advFilters.lf_gold_min, 10);
      const _lgmax = parseInt(_advFilters.lf_gold_max, 10);
      if (!isNaN(_gmin)  && goldOffered < _gmin)  return false;
      if (!isNaN(_gmax)  && goldOffered > _gmax)  return false;
      if (!isNaN(_lgmin) && goldWanted  < _lgmin) return false;
      if (!isNaN(_lgmax) && goldWanted  > _lgmax) return false;

      return true;
    });

    const label = [q, ..._advFilters.items, ..._advFilters.lf_items].filter(Boolean).join(', ');
    renderListings(filtered, label || null);
  }

  async function loadListings() {
    const el = document.getElementById('trades-list');
    if (!el) return;
    el.innerHTML = '<div class="trd-state">Loading...</div>';


    try {
      const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await sb
        .from('trade_listings')
        .select('*')
        .eq('type',   _tradeTab)
        .eq('status', 'active')
        .gt('created_at', twoDaysAgo)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      _allListings = data || [];
      applySearch();
    } catch (_) {
      el.innerHTML = '<div class="trd-state">Could not load listings — the trades table may not be set up yet.</div>';
    }
  }

  function renderListings(list, searchQuery) {
    const el = document.getElementById('trades-list');
    if (!el) return;
    const myId = uid();
    if (!list.length) {
      el.innerHTML = searchQuery
        ? `<div class="trd-state">No listings match "<strong>${esc(searchQuery)}</strong>".</div>`
        : `<div class="trd-state">No ${_tradeTab} listings yet. Be the first!</div>`;
      return;
    }
    const itemList = arr =>
      (Array.isArray(arr) && arr.length)
        ? arr.map(i => {
            const qty = i.quantity ?? 1;
            return i.item === 'Gold'
              ? `<div class="trd-card-item">🪙 <span class="trd-card-gold">${qty.toLocaleString()} Gold</span></div>`
              : `<div class="trd-card-item">${esc(i.item || '')}${qty > 1 ? ` <span class="trd-card-qty">×${qty}</span>` : ''}</div>`;
          }).join('')
        : '';

    const isAdmin = typeof window._sbIsAdmin === 'function' && window._sbIsAdmin();
    el.innerHTML = list.map(l => {
      const own      = l.user_id === myId;
      const itemsHtml = itemList(l.items) || (l.item ? `<div class="trd-card-item">${esc(l.item)}${l.quantity > 1 ? ` <span class="trd-card-qty">×${l.quantity}</span>` : ''}</div>` : '');
      const lfHtml    = itemList(l.lf_items) || (l.lf ? `<div class="trd-card-item">${esc(l.lf)}</div>` : '');
      return `<div class="trd-card">
        <div class="trd-card-top">
          <div class="trd-card-user">
            ${mkAvatar(l.username, l.avatar_url, 34, orbAttrs(l.user_id, l.username))}
            <div class="trd-card-meta">
              <span class="trd-card-uname">${esc(l.username)}</span>
              <span class="trd-card-age">${timeAgo(l.created_at)}</span>
            </div>
          </div>
          ${own ? `<div class="trd-own-actions">
            <button class="trd-edit-btn" onclick="window._trdEdit('${escAttrJs(l.id)}')" title="Edit">✎</button>
            <button class="trd-del-btn"  onclick="window._trdDelete('${escAttrJs(l.id)}')" title="Delete">✕</button>
          </div>` : isAdmin ? `<div class="trd-own-actions">
            <button class="trd-del-btn trd-del-btn--admin" onclick="window._trdAdminDelete('${escAttrJs(l.id)}')" title="Remove (admin)">✕</button>
          </div>` : ''}
        </div>
        <div class="trd-card-items">${itemsHtml}</div>
        ${lfHtml ? `<div class="trd-card-lf-block"><span class="${l.type === 'buying' ? 'trd-gv-label' : 'trd-lf-label'}">${l.type === 'buying' ? 'GV' : 'LF'}</span><div class="trd-card-items">${lfHtml}</div></div>` : ''}
        ${l.description?.trim() ? `<div class="trd-card-desc">${esc(l.description)}</div>` : ''}
        ${!own ? `<button class="trd-msg-btn" onclick="window._trdMessage('${escAttrJs(l.user_id)}','${escAttrJs(l.username)}','${escAttrJs(l.id)}')">💬 Accept Offer</button>` : ''}
      </div>`;
    }).join('');
  }

  async function deleteListing(id) {
    if (!authed() || !confirm('Delete this listing?')) return;
    try { await sb.from('trade_listings').update({ status: 'cancelled' }).eq('id', id).eq('user_id', uid()); loadListings(); }
    catch (e) { console.error('[trades] delete error', e); }
  }

  async function adminDeleteListing(id) {
    if (typeof window._sbIsAdmin !== 'function' || !window._sbIsAdmin()) return;
    if (!confirm('Remove this trade listing as admin? This cannot be undone.')) return;
    // Remove from local list immediately so it vanishes without waiting for reload
    _allListings = _allListings.filter(l => l.id !== id);
    applySearch();
    try { await sb.from('trade_listings').delete().eq('id', id); }
    catch (e) { console.error('[trades] admin delete error', e); }
  }

  // ---- edit listing ----
  function openEditModal(listingId) {
    if (!authed()) { window._openAuthModal?.('login'); return; }
    const listing = _allListings.find(l => l.id === listingId);
    if (!listing) return;
    if (document.getElementById('trd-post-modal')) return;
    const m = document.createElement('div');
    m.id        = 'trd-post-modal';
    m.className = 'trd-modal-overlay';
    m.innerHTML = `
      <div class="trd-modal" role="dialog" aria-modal="true">
        <div class="trd-modal-hdr">
          <span>Edit Listing</span>
          <button class="trd-modal-x" onclick="window._trdClosePost()">✕</button>
        </div>
        <div class="trd-modal-body">
          <div class="trd-form-row">
            <label class="trd-label">Type</label>
            <div class="trd-type-row">
              <button class="trd-type-btn active" data-ttype="selling" onclick="window._trdTypeSelect(this)">Selling</button>
              <button class="trd-type-btn"        data-ttype="buying"  onclick="window._trdTypeSelect(this)">Buying</button>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label">Items <span class="trd-req">*</span></label>
            <div id="trd-items-container">${itemRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAddItem('trd-items-container')">+ Add item</button>
            <div class="trd-gold-row">
              <span class="trd-gold-label">🪙 Gold</span>
              <input id="trd-gold-offer" class="trd-input trd-gold-input" type="number" min="0" max="50000" value="0" placeholder="0">
              <span class="trd-gold-hint">max 50,000</span>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label" id="trd-lf-section-label">Looking For <span class="trd-req">*</span></label>
            <div id="trd-lf-container">${itemRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAddItem('trd-lf-container')">+ Add item</button>
            <div class="trd-gold-row">
              <span class="trd-gold-label">🪙 Gold</span>
              <input id="trd-gold-lf" class="trd-input trd-gold-input" type="number" min="0" max="50000" value="0" placeholder="0">
              <span class="trd-gold-hint">max 50,000</span>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label">Notes</label>
            <textarea id="trd-post-desc" class="trd-input trd-textarea" placeholder="Optional details..." maxlength="300"></textarea>
          </div>
          <div id="trd-post-err" class="trd-form-err"></div>
          <button class="trd-submit-btn" onclick="window._trdSubmitEdit('${escAttrJs(listingId)}')">Save Changes</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('mousedown', e => { if (e.target === m) window._trdClosePost(); });
    m.querySelectorAll('.trd-pick-wrap').forEach(w => buildTrdItemPicker(w));
    _prefillEditModal(listing);
  }

  function _prefillEditModal(listing) {
    // Type
    const typeBtn = document.querySelector(`.trd-type-btn[data-ttype="${listing.type}"]`);
    if (typeBtn) typeSelect(typeBtn);

    const nonGoldItems = (listing.items    || []).filter(i => i.item !== 'Gold');
    const goldOffer    = (listing.items    || []).find(i => i.item === 'Gold')?.quantity || 0;
    const nonGoldLf    = (listing.lf_items || []).filter(i => i.item !== 'Gold');
    const goldLf       = (listing.lf_items || []).find(i => i.item === 'Gold')?.quantity || 0;

    function fillContainer(containerId, arr) {
      const container = document.getElementById(containerId);
      if (!container) return;
      arr.forEach((item, i) => {
        if (i > 0) {
          container.insertAdjacentHTML('beforeend', itemRowHtml());
          buildTrdItemPicker(container.lastElementChild.querySelector('.trd-pick-wrap'));
        }
        const row     = container.children[i];
        if (!row) return;
        const hidden  = row.querySelector('.trd-item-name');
        const display = row.querySelector('.trd-pick-display');
        const qty     = row.querySelector('.trd-item-qty');
        if (hidden)  hidden.value = item.item;
        if (display) { display.textContent = item.item; display.classList.add('trd-pick-has-value'); }
        if (qty)     qty.value = item.quantity || 1;
      });
    }

    fillContainer('trd-items-container', nonGoldItems);
    fillContainer('trd-lf-container', nonGoldLf);

    const goEl = document.getElementById('trd-gold-offer');
    if (goEl) goEl.value = goldOffer;
    const glEl = document.getElementById('trd-gold-lf');
    if (glEl) glEl.value = goldLf;

    const descEl = document.getElementById('trd-post-desc');
    if (descEl) descEl.value = listing.description || '';
  }

  async function submitEdit(listingId) {
    const desc   = document.getElementById('trd-post-desc')?.value.trim();
    const ttype  = document.querySelector('.trd-type-btn.active')?.dataset.ttype || 'selling';
    const errEl  = document.getElementById('trd-post-err');
    const goldOffer = Math.min(50000, Math.max(0, parseInt(document.getElementById('trd-gold-offer')?.value) || 0));
    const goldLf    = Math.min(50000, Math.max(0, parseInt(document.getElementById('trd-gold-lf')?.value)    || 0));
    const items    = collectRows('trd-items-container');
    const lf_items = collectRows('trd-lf-container');
    if (goldOffer > 0) items.unshift({ item: 'Gold', quantity: goldOffer });
    if (goldLf    > 0) lf_items.unshift({ item: 'Gold', quantity: goldLf });
    if (!items.length)    { if (errEl) errEl.textContent = 'Add at least one item or gold amount.'; return; }
    if (!lf_items.length) { if (errEl) errEl.textContent = 'Add at least one Looking For item or gold amount.'; return; }
    const bad = [...items, ...lf_items].find(i => i.item !== 'Gold' && !TRADEABLE_ITEMS.includes(i.item));
    if (bad) { if (errEl) errEl.textContent = `Invalid item: "${bad.item}"`; return; }
    if (desc && desc.length > 300) { if (errEl) errEl.textContent = 'Description must be 300 characters or fewer.'; return; }
    if (errEl) errEl.textContent = '';
    const btn = document.querySelector('.trd-submit-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    try {
      const { error } = await sb.from('trade_listings')
        .update({ type: ttype, items, lf_items, description: desc || '' })
        .eq('id', listingId).eq('user_id', uid());
      if (error) throw error;
      closePostModal();
      loadListings();
    } catch (e) {
      if (errEl) errEl.textContent = e.message || 'Failed to save.';
      if (btn) { btn.disabled = false; btn.textContent = 'Save Changes'; }
    }
  }

  // ---- post listing modal ----
  function itemRowHtml() {
    return `<div class="trd-item-row">
      <div class="trd-pick-wrap">
        <input class="trd-item-name" type="hidden" value="">
        <div class="trd-pick-display">— Select item —</div>
        <div class="trd-pick-panel" style="display:none">
          <input class="trd-pick-search" type="text" placeholder="Search items..." autocomplete="off">
          <div class="trd-pick-list"></div>
        </div>
      </div>
      <input class="trd-input trd-item-qty" type="number" min="1" max="9999" value="1" title="Quantity">
      <button class="trd-item-row-del" type="button" onclick="window._trdRemoveItem(this)" title="Remove">×</button>
    </div>`;
  }

  function buildTrdItemPicker(wrap, modalId) {
    modalId = modalId || 'trd-post-modal';
    const hidden  = wrap.querySelector('.trd-item-name');
    const display = wrap.querySelector('.trd-pick-display');
    const panel   = wrap.querySelector('.trd-pick-panel');
    const search  = wrap.querySelector('.trd-pick-search');
    const list    = wrap.querySelector('.trd-pick-list');

    function makeItem(name) {
      const item = document.createElement('div');
      item.className = 'trd-pick-item' + (hidden.value === name ? ' trd-pick-selected' : '');
      item.textContent = name;
      item.addEventListener('mousedown', e => {
        e.preventDefault();
        hidden.value = name;
        display.textContent = name;
        display.classList.add('trd-pick-has-value');
        panel.style.display = 'none';
        search.value = '';
      });
      return item;
    }

    function buildList(q) {
      list.innerHTML = '';
      if (q) {
        const lq = q.toLowerCase();
        TRADEABLE_ITEMS
          .filter(name => name.toLowerCase().includes(lq))
          .forEach(name => list.appendChild(makeItem(name)));
      } else {
        TRADEABLE_GROUPS.forEach(({ group, items }) => {
          const hdr = document.createElement('div');
          hdr.className = 'trd-pick-group';
          hdr.textContent = group;
          list.appendChild(hdr);
          items.forEach(name => list.appendChild(makeItem(name)));
        });
      }
    }

    display.addEventListener('click', () => {
      const isOpen = panel.style.display !== 'none';
      document.querySelectorAll(`#${modalId} .trd-pick-panel`).forEach(p => { p.style.display = 'none'; });
      if (!isOpen) {
        panel.style.display = 'block';
        search.value = '';
        buildList('');
        search.focus();
      }
    });

    search.addEventListener('input', () => buildList(search.value));

    document.addEventListener('mousedown', function handler(e) {
      if (!wrap.contains(e.target)) panel.style.display = 'none';
      if (!document.getElementById(modalId)) document.removeEventListener('mousedown', handler);
    });
  }

  function addItemRow(containerId) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.insertAdjacentHTML('beforeend', itemRowHtml());
    buildTrdItemPicker(c.lastElementChild.querySelector('.trd-pick-wrap'));
  }

  function removeItemRow(btn) {
    const row = btn.closest('.trd-item-row');
    const c   = row?.parentElement;
    if (!c || c.children.length <= 1) return; // always keep at least one row
    row.remove();
  }

  function openPostModal() {
    if (!authed()) { window._openAuthModal?.('login'); return; }
    if (document.getElementById('trd-post-modal')) return;
    const m = document.createElement('div');
    m.id        = 'trd-post-modal';
    m.className = 'trd-modal-overlay';
    m.innerHTML = `
      <div class="trd-modal" role="dialog" aria-modal="true">
        <div class="trd-modal-hdr">
          <span>Post a Trade</span>
          <button class="trd-modal-x" onclick="window._trdClosePost()">✕</button>
        </div>
        <div class="trd-modal-body">
          <div class="trd-form-row">
            <label class="trd-label">Type</label>
            <div class="trd-type-row">
              <button class="trd-type-btn active" data-ttype="selling" onclick="window._trdTypeSelect(this)">Selling</button>
              <button class="trd-type-btn"        data-ttype="buying"  onclick="window._trdTypeSelect(this)">Buying</button>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label">Items <span class="trd-req">*</span></label>
            <div id="trd-items-container">${itemRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAddItem('trd-items-container')">+ Add item</button>
            <div class="trd-gold-row">
              <span class="trd-gold-label">🪙 Gold</span>
              <input id="trd-gold-offer" class="trd-input trd-gold-input" type="number" min="0" max="50000" value="0" placeholder="0">
              <span class="trd-gold-hint">max 50,000</span>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label" id="trd-lf-section-label">Looking For <span class="trd-req">*</span></label>
            <div id="trd-lf-container">${itemRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAddItem('trd-lf-container')">+ Add item</button>
            <div class="trd-gold-row">
              <span class="trd-gold-label">🪙 Gold</span>
              <input id="trd-gold-lf" class="trd-input trd-gold-input" type="number" min="0" max="50000" value="0" placeholder="0">
              <span class="trd-gold-hint">max 50,000</span>
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label">Notes</label>
            <textarea id="trd-post-desc" class="trd-input trd-textarea" placeholder="Optional details..." maxlength="300"></textarea>
          </div>
          <div id="trd-post-err" class="trd-form-err"></div>
          <button class="trd-submit-btn" onclick="window._trdSubmit()">Post Listing</button>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('mousedown', e => { if (e.target === m) window._trdClosePost(); });
    m.querySelectorAll('.trd-pick-wrap').forEach(w => buildTrdItemPicker(w));
  }

  function closePostModal() { document.getElementById('trd-post-modal')?.remove(); }

  // ---- advanced search modal ----
  let _advFilters = { items: [], lf_items: [], gold_min: '', gold_max: '', lf_gold_min: '', lf_gold_max: '' };

  function advSearchRowHtml() {
    return `<div class="trd-item-row trd-adv-row">
      <div class="trd-pick-wrap">
        <input class="trd-item-name" type="hidden" value="">
        <div class="trd-pick-display">— Select item —</div>
        <div class="trd-pick-panel" style="display:none">
          <input class="trd-pick-search" type="text" placeholder="Search items..." autocomplete="off">
          <div class="trd-pick-list"></div>
        </div>
      </div>
      <button class="trd-item-row-del" type="button" onclick="window._trdAdvRemoveRow(this)" title="Remove">×</button>
    </div>`;
  }

  function addAdvSearchRow(containerId) {
    const c = document.getElementById(containerId);
    if (!c) return;
    c.insertAdjacentHTML('beforeend', advSearchRowHtml());
    buildTrdItemPicker(c.lastElementChild.querySelector('.trd-pick-wrap'), 'trd-advsearch-modal');
  }

  function removeAdvRow(btn) {
    const row = btn.closest('.trd-adv-row');
    const c   = row?.parentElement;
    if (!c) return;
    if (c.children.length <= 1) {
      // clear the selection instead of removing the last row
      const hidden  = row.querySelector('.trd-item-name');
      const display = row.querySelector('.trd-pick-display');
      if (hidden)  hidden.value = '';
      if (display) { display.textContent = '— Select item —'; display.classList.remove('trd-pick-has-value'); }
      return;
    }
    row.remove();
  }

  function collectAdvRows(containerId) {
    const out = [];
    document.querySelectorAll(`#${containerId} .trd-item-name`).forEach(el => {
      const v = el.value.trim();
      if (v) out.push(v);
    });
    return out;
  }

  function openAdvSearchModal() {
    if (document.getElementById('trd-advsearch-modal')) return;
    const m = document.createElement('div');
    m.id        = 'trd-advsearch-modal';
    m.className = 'trd-modal-overlay';
    m.innerHTML = `
      <div class="trd-modal" role="dialog" aria-modal="true">
        <div class="trd-modal-hdr">
          <span>Advanced Search</span>
          <button class="trd-modal-x" onclick="window._trdCloseAdvSearch()">✕</button>
        </div>
        <div class="trd-modal-body">
          <div class="trd-form-row">
            <label class="trd-label">Offering (items seller has)</label>
            <div id="trd-adv-items-container">${advSearchRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAdvAddRow('trd-adv-items-container')">+ Add item</button>
            <div class="trd-adv-gold-row">
              <span class="trd-gold-label">🪙 Gold offered</span>
              <input id="trd-adv-gold-min" class="trd-input trd-adv-gold-input" type="number" min="0" max="50000" placeholder="Min">
              <span class="trd-adv-gold-sep">–</span>
              <input id="trd-adv-gold-max" class="trd-input trd-adv-gold-input" type="number" min="0" max="50000" placeholder="Max">
            </div>
          </div>
          <div class="trd-form-row">
            <label class="trd-label">Looking For (items seller wants)</label>
            <div id="trd-adv-lf-container">${advSearchRowHtml()}</div>
            <button class="trd-add-item-btn" type="button" onclick="window._trdAdvAddRow('trd-adv-lf-container')">+ Add item</button>
            <div class="trd-adv-gold-row">
              <span class="trd-gold-label">🪙 Gold wanted</span>
              <input id="trd-adv-lf-gold-min" class="trd-input trd-adv-gold-input" type="number" min="0" max="50000" placeholder="Min">
              <span class="trd-adv-gold-sep">–</span>
              <input id="trd-adv-lf-gold-max" class="trd-input trd-adv-gold-input" type="number" min="0" max="50000" placeholder="Max">
            </div>
          </div>
          <div class="trd-adv-actions">
            <button class="trd-adv-clear-btn" onclick="window._trdAdvClear()">Clear</button>
            <button class="trd-submit-btn" onclick="window._trdAdvApply()">Apply Filter</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);
    m.addEventListener('mousedown', e => { if (e.target === m) window._trdCloseAdvSearch(); });
    m.querySelectorAll('.trd-pick-wrap').forEach(w => buildTrdItemPicker(w, 'trd-advsearch-modal'));
    // Pre-fill with existing filters
    if (_advFilters.items.length) {
      const ic = document.getElementById('trd-adv-items-container');
      _advFilters.items.forEach((name, i) => {
        if (i > 0) { ic.insertAdjacentHTML('beforeend', advSearchRowHtml()); buildTrdItemPicker(ic.lastElementChild.querySelector('.trd-pick-wrap'), 'trd-advsearch-modal'); }
        const row = ic.children[i];
        if (row) { row.querySelector('.trd-item-name').value = name; const d = row.querySelector('.trd-pick-display'); d.textContent = name; d.classList.add('trd-pick-has-value'); }
      });
    }
    if (_advFilters.lf_items.length) {
      const lc = document.getElementById('trd-adv-lf-container');
      _advFilters.lf_items.forEach((name, i) => {
        if (i > 0) { lc.insertAdjacentHTML('beforeend', advSearchRowHtml()); buildTrdItemPicker(lc.lastElementChild.querySelector('.trd-pick-wrap'), 'trd-advsearch-modal'); }
        const row = lc.children[i];
        if (row) { row.querySelector('.trd-item-name').value = name; const d = row.querySelector('.trd-pick-display'); d.textContent = name; d.classList.add('trd-pick-has-value'); }
      });
    }
    // Pre-fill gold ranges
    if (_advFilters.gold_min)    document.getElementById('trd-adv-gold-min').value    = _advFilters.gold_min;
    if (_advFilters.gold_max)    document.getElementById('trd-adv-gold-max').value    = _advFilters.gold_max;
    if (_advFilters.lf_gold_min) document.getElementById('trd-adv-lf-gold-min').value = _advFilters.lf_gold_min;
    if (_advFilters.lf_gold_max) document.getElementById('trd-adv-lf-gold-max').value = _advFilters.lf_gold_max;
  }

  function closeAdvSearchModal() { document.getElementById('trd-advsearch-modal')?.remove(); }

  function applyAdvFilter() {
    _advFilters.items       = collectAdvRows('trd-adv-items-container');
    _advFilters.lf_items    = collectAdvRows('trd-adv-lf-container');
    _advFilters.gold_min    = document.getElementById('trd-adv-gold-min')?.value.trim()    || '';
    _advFilters.gold_max    = document.getElementById('trd-adv-gold-max')?.value.trim()    || '';
    _advFilters.lf_gold_min = document.getElementById('trd-adv-lf-gold-min')?.value.trim() || '';
    _advFilters.lf_gold_max = document.getElementById('trd-adv-lf-gold-max')?.value.trim() || '';
    closeAdvSearchModal();
    applySearch();
    updateAdvSearchBtn();
  }

  function clearAdvFilter() {
    _advFilters = { items: [], lf_items: [], gold_min: '', gold_max: '', lf_gold_min: '', lf_gold_max: '' };
    closeAdvSearchModal();
    applySearch();
    updateAdvSearchBtn();
  }

  function updateAdvSearchBtn() {
    const btn = document.getElementById('trd-advsearch-btn');
    if (!btn) return;
    const active = _advFilters.items.length || _advFilters.lf_items.length || _advFilters.gold_min || _advFilters.gold_max || _advFilters.lf_gold_min || _advFilters.lf_gold_max;
    btn.classList.toggle('trd-advsearch-active', !!active);
    btn.title = active ? 'Advanced filter active — click to edit' : 'Advanced search';
  }

  function typeSelect(btn) {
    document.querySelectorAll('.trd-type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const isBuying = btn.dataset.ttype === 'buying';
    const lbl = document.getElementById('trd-lf-section-label');
    if (lbl) lbl.innerHTML = (isBuying ? 'Giving' : 'Looking For') + ' <span class="trd-req">*</span>';
  }

  function collectRows(containerId) {
    const out = [];
    document.querySelectorAll(`#${containerId} .trd-item-row`).forEach(row => {
      const name = row.querySelector('.trd-item-name')?.value.trim();
      const qty  = Math.max(1, parseInt(row.querySelector('.trd-item-qty')?.value) || 1);
      if (name) out.push({ item: name, quantity: qty });
    });
    return out;
  }

  async function submitPost() {
    const desc  = document.getElementById('trd-post-desc')?.value.trim();
    const ttype = document.querySelector('.trd-type-btn.active')?.dataset.ttype || 'selling';
    const errEl = document.getElementById('trd-post-err');

    const goldOffer = Math.min(50000, Math.max(0, parseInt(document.getElementById('trd-gold-offer')?.value) || 0));
    const goldLf    = Math.min(50000, Math.max(0, parseInt(document.getElementById('trd-gold-lf')?.value)    || 0));

    const items    = collectRows('trd-items-container');
    const lf_items = collectRows('trd-lf-container');

    if (goldOffer > 0) items.unshift({ item: 'Gold', quantity: goldOffer });
    if (goldLf    > 0) lf_items.unshift({ item: 'Gold', quantity: goldLf });

    if (!items.length)    { if (errEl) errEl.textContent = 'Add at least one item or gold amount.'; return; }
    if (!lf_items.length) { if (errEl) errEl.textContent = 'Add at least one Looking For item or gold amount.'; return; }
    const _invalidItem = [...items, ...lf_items].find(i => i.item !== 'Gold' && !TRADEABLE_ITEMS.includes(i.item));
    if (_invalidItem) { if (errEl) errEl.textContent = `Invalid item: "${_invalidItem.item}"`; return; }
    if (desc && desc.length > 300) { if (errEl) errEl.textContent = 'Description must be 300 characters or fewer.'; return; }
    if (errEl) errEl.textContent = '';

    const id = uid(), name = uname();
    if (!id || !name) return;
    const avatar_url = await myAvatar();

    const btn = document.querySelector('.trd-submit-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Posting...'; }

    try {
      const { error } = await sb.from('trade_listings').insert({
        user_id: id, username: name, avatar_url,
        type: ttype, items, lf_items, description: desc || '',
      });
      if (error) throw error;
      closePostModal();
      if (ttype !== _tradeTab) switchTab(ttype);
      else loadListings();
    } catch (e) {
      if (errEl) errEl.textContent = e.message || 'Failed to post. Check Supabase setup.';
      if (btn) { btn.disabled = false; btn.textContent = 'Post Listing'; }
    }
  }

  // ============================================================
  //  DIRECT MESSAGES
  // ============================================================

  // Shown on site load to every visitor (logged in or not). Acceptance is
  // remembered in localStorage; for logged-in users it is also synced to the DB.
  function checkSiteConsent() {
    if (hasLocalConsent()) return;
    showChatConsentModal(null);
  }

  // Gate for the messaging feature. Messaging still requires an account, but
  // consent itself is now site-wide, so we only re-prompt if not yet accepted.
  async function checkChatConsent(onConsented) {
    if (!authed()) { window._openAuthModal?.('login'); return; }
    if (hasLocalConsent()) { onConsented(); return; }
    showChatConsentModal(onConsented);
  }

  // Keep localStorage and the DB record in agreement once we know who is logged in.
  async function reconcileConsent() {
    if (!authed()) return;
    try {
      const { data } = await sb.from('profiles').select('chat_consent_version').eq('id', uid()).maybeSingle();
      const dbOk = data?.chat_consent_version === CHAT_CONSENT_VERSION;
      const lsOk = hasLocalConsent();
      if (lsOk && !dbOk) {
        // Accepted in this browser (possibly while logged out) — record it on the account.
        await sb.from('profiles').update({
          chat_consent_at: new Date().toISOString(),
          chat_consent_version: CHAT_CONSENT_VERSION,
        }).eq('id', uid());
      } else if (dbOk && !lsOk) {
        // Already accepted on another device — trust it and dismiss any open prompt.
        setLocalConsent();
        document.getElementById('chat-consent-modal')?.remove();
        window._pendingConsentCallback?.();
        window._pendingConsentCallback = null;
      }
    } catch (_) {}
  }

  function showChatConsentModal(onConsented) {
    if (document.getElementById('chat-consent-modal')) return;
    const el = document.createElement('div');
    el.id = 'chat-consent-modal';
    el.className = 'sb-delete-confirm-overlay';
    el.innerHTML = `
      <div class="sb-delete-confirm-box" style="max-width:440px">
        <h3 class="sb-delete-confirm-title" style="color:#aaaaee">Privacy &amp; Terms</h3>
        <p class="trd-disc-text" style="color:#999;font-size:13px;line-height:1.6;margin-bottom:10px">
          Welcome to AL Builder. Before continuing, please review how we handle your data:
        </p>
        <ul style="color:#888;font-size:12px;line-height:1.8;margin:0 0 12px;padding-left:18px">
          <li>We use cookies and similar technologies for core site functionality.</li>
          <li>We show ads via <strong style="color:#ccc">Google AdSense</strong>, which may use cookies to personalize the ads you see.</li>
          <!-- Messages are disabled (2026-09-24)
          <li>If you use messaging: messages are monitored for safety; harassment, spam, or abuse will result in account termination; message history is retained for moderation and deleted <strong style="color:#ccc">12 months</strong> after account termination.</li> -->
          <!-- Donations are disabled (2026-09-22)
          <li>If you donate: payments are processed by <strong style="color:#ccc">Stripe</strong>, and your donor name and amount appear on the public supporters list.</li> -->
          <li>You can withdraw consent at any time in your account settings.</li>
        </ul>
        <p style="font-size:11px;color:#555;margin-bottom:4px">
          By clicking "Accept" you acknowledge you have read our
          <a href="html/privacy.html" target="_blank" rel="noopener" style="color:#7777cc">Privacy Policy</a> and
          <a href="html/terms.html" target="_blank" rel="noopener" style="color:#7777cc">Terms and Conditions</a>.
        </p>
        <div id="chat-consent-err" style="color:#ff8888;font-size:12px;min-height:14px"></div>
        <div class="sb-delete-confirm-actions" style="margin-top:10px">
          <button class="auth-btn" style="flex:1" onclick="window._grantChatConsent()">Accept</button>
          <button class="auth-btn auth-btn-reject" style="flex:1" onclick="document.getElementById('chat-consent-modal').remove()">Decline</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    window._pendingConsentCallback = onConsented;
  }

  async function grantChatConsent() {
    setLocalConsent();
    if (authed()) {
      const { error } = await sb.from('profiles').update({
        chat_consent_at: new Date().toISOString(),
        chat_consent_version: CHAT_CONSENT_VERSION,
      }).eq('id', uid());
      if (error) console.warn('[consent] save failed:', error.message);
    }
    document.getElementById('chat-consent-modal')?.remove();
    window._pendingConsentCallback?.();
    window._pendingConsentCallback = null;
  }

  async function withdrawChatConsent() {
    clearLocalConsent();
    if (authed()) {
      const { error } = await sb.from('profiles').update({
        chat_consent_at: null,
        chat_consent_version: null,
      }).eq('id', uid());
      if (error) { console.warn('[consent] withdraw failed:', error.message); return; }
    }
    const statusEl = document.getElementById('sb-consent-status');
    if (statusEl) statusEl.innerHTML = `<span style="color:#888">Not consented — messaging disabled.</span>
      <button class="sb-consent-grant-btn" onclick="window._showConsentFromSettings()">Give Consent</button>`;
  }

  function toggleDm() {
    if (!DM_ENABLED) return;
    if (!authed()) { window._openAuthModal?.('login'); return; }
    checkChatConsent(() => {
      _dmOpen = !_dmOpen;
      const panel = document.getElementById('dm-panel');
      if (!panel) return;
      if (_dmOpen) {
        panel.style.display = 'flex';
        if (_dmView === 'list') loadConvList();
        else renderThread();
      } else {
        panel.style.display = 'none';
      }
    });
  }

  async function loadConvList() {
    const body = document.getElementById('dm-body');
    if (!body) return;
    body.innerHTML = '<div class="dm-state">Loading...</div>';
    const id = uid(); if (!id) return;
    try {
      const [{ data: sent }, { data: recv }] = await Promise.all([
        sb.from('direct_messages').select('*').eq('sender_id', id).not('deleted_for', 'cs', `["${id}"]`).order('created_at', { ascending: false }).limit(100),
        sb.from('direct_messages').select('*').eq('recipient_id', id).not('deleted_for', 'cs', `["${id}"]`).order('created_at', { ascending: false }).limit(100),
      ]);

      // Merge and group by other user, keeping only the most recent message per convo
      const convMap = new Map();
      const all = [...(sent || []), ...(recv || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      for (const m of all) {
        const isMe      = m.sender_id === id;
        const otherId   = isMe ? m.recipient_id   : m.sender_id;
        const otherName = isMe ? m.recipient_name : m.sender_name;
        const otherAvatar = isMe ? null : m.sender_avatar;
        if (!convMap.has(otherId)) {
          convMap.set(otherId, { other_id: otherId, other_name: otherName, other_avatar: otherAvatar, last_msg: m.content || '', last_time: m.created_at, unread: 0 });
        }
        if (!isMe && !m.read) convMap.get(otherId).unread++;
      }
      _dmConvs = [...convMap.values()];
      renderConvList();
    } catch (_) {
      if (body) body.innerHTML = '<div class="dm-state">Could not load messages.</div>';
    }
  }

  async function deleteConversation(otherId) {
    if (!authed()) return;
    const me = uid();
    if (!confirm('Delete this conversation? It will be hidden from your view.')) return;
    // Soft-delete: append this user's ID to deleted_for on every message in the conversation.
    // Messages remain in the DB for moderation; they just won't appear for this user.
    const { error } = await sb.rpc('soft_delete_conversation', { p_me: me, p_other: otherId });
    if (error) { console.warn('[dm] soft delete error:', error.message); return; }
    _dmConvs = _dmConvs.filter(c => c.other_id !== otherId);
    renderConvList();
    syncMsgBadge();
  }

  function renderConvList() {
    const body = document.getElementById('dm-body');
    if (!body) return;
    const title = document.getElementById('dm-panel-title');
    if (title) title.textContent = 'Messages';
    const backBtn = document.getElementById('dm-back-btn');
    if (backBtn) backBtn.style.display = 'none';
    const footer = document.getElementById('dm-footer');
    if (footer) footer.style.display = 'none';

    const partyEntry = window._partyGetConvEntry?.();
    const partyHtml = partyEntry ? `
      <div class="dm-conv-item dm-conv-party" onclick="window._partyOpenFromMessages?.()">
        <div class="dm-party-icon">⚔️</div>
        <div class="dm-conv-info">
          <div class="dm-conv-name">Party Chat</div>
          <div class="dm-conv-preview">${esc(partyEntry.boss)}</div>
        </div>
        <div class="dm-conv-right">
          <div class="dm-conv-time" style="color:#66bb6a">active</div>
        </div>
      </div>` : '';

    if (!_dmConvs.length && !partyHtml) {
      body.innerHTML = '<div class="dm-state">No messages yet.<br>Message someone from a trade listing.</div>';
      return;
    }
    body.innerHTML = partyHtml + _dmConvs.map(c => `
      <div class="dm-conv-item" onclick="window._dmOpenThread('${escAttrJs(c.other_id)}','${escAttrJs(c.other_name)}')">
        ${mkAvatar(c.other_name, c.other_avatar, 36, orbAttrs(c.other_id, c.other_name))}
        <div class="dm-conv-info">
          <div class="dm-conv-name">${esc(c.other_name)}</div>
          <div class="dm-conv-preview">${esc(c.last_msg.slice(0, 55))}${c.last_msg.length > 55 ? '…' : ''}</div>
        </div>
        <div class="dm-conv-right">
          <div class="dm-conv-time">${timeAgo(c.last_time)}</div>
          ${c.unread > 0 ? `<div class="dm-conv-unread">${c.unread}</div>` : ''}
          <button class="dm-conv-del" title="Delete conversation" onclick="event.stopPropagation();window._dmDeleteConv('${escAttrJs(c.other_id)}')">&#128465;</button>
        </div>
      </div>`).join('');
  }

  async function openThread(otherId, otherName) {
    if (!authed()) { window._openAuthModal?.('login'); return; }
    if (!hasLocalConsent()) { showChatConsentModal(null); return; } // no consent = no chat
    _dmView     = 'thread';
    _dmWithId   = otherId;
    _dmWithName = otherName;

    const body = document.getElementById('dm-body');
    if (body) body.innerHTML = '<div class="dm-state">Loading...</div>';
    const title = document.getElementById('dm-panel-title');
    if (title) title.textContent = 'Messages';
    const backBtn = document.getElementById('dm-back-btn');
    if (backBtn) backBtn.style.display = '';
    const footer = document.getElementById('dm-footer');
    if (footer) footer.style.display = 'flex';

    // Context strip
    const ctx = document.getElementById('dm-thread-ctx');
    if (ctx) {
      ctx.style.display = 'flex';
      ctx.innerHTML = `${mkAvatar(otherName, null, 32)}<div class="dm-ctx-info"><span class="dm-ctx-label">Trading with</span><span class="dm-ctx-name">${esc(otherName)}</span></div>`;
    }

    await loadThread(otherId);
    subscribeDm();
    markThreadRead(otherId);
    setTimeout(() => document.getElementById('dm-input')?.focus(), 80);
  }

  function backToConvs() {
    _dmView     = 'list';
    _dmWithId   = null;
    _dmWithName = null;
    _dmThread   = [];
    const ctx = document.getElementById('dm-thread-ctx');
    if (ctx) ctx.style.display = 'none';
    loadConvList();
  }

  async function loadThread(otherId) {
    const id = uid(); if (!id) return;
    try {
      const [{ data: sent }, { data: recv }] = await Promise.all([
        sb.from('direct_messages').select('*').eq('sender_id', id).eq('recipient_id', otherId).not('deleted_for', 'cs', `["${id}"]`).order('created_at', { ascending: true }),
        sb.from('direct_messages').select('*').eq('sender_id', otherId).eq('recipient_id', id).not('deleted_for', 'cs', `["${id}"]`).order('created_at', { ascending: true }),
      ]);
      _dmThread = [...(sent || []), ...(recv || [])].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      renderThread();
    } catch (_) {}
  }

  function renderThread() {
    const body = document.getElementById('dm-body');
    if (!body) return;
    if (!_dmThread.length) {
      body.innerHTML = '<div class="dm-state">No messages yet. Say something!</div>';
      return;
    }
    const myId = uid();
    body.innerHTML = _dmThread.map(m => dmMsgHtml(m, myId)).join('');
    body.scrollTop = body.scrollHeight;
  }

  function dmMsgHtml(m, myId) {
    const mine = m.sender_id === myId;
    return `<div class="dm-msg ${mine ? 'dm-msg-mine' : 'dm-msg-theirs'}">
      ${!mine ? mkAvatar(m.sender_name, m.sender_avatar, 24, orbAttrs(m.sender_id, m.sender_name)) : ''}
      <div class="dm-bubble">${esc(filterMsg(m.content))}<span class="dm-bubble-time">${timeAgo(m.created_at)}</span></div>
    </div>`;
  }

  function appendDmMsg(m) {
    _dmThread.push(m);
    const body = document.getElementById('dm-body');
    if (!body) return;
    body.querySelector('.dm-state')?.remove();
    body.insertAdjacentHTML('beforeend', dmMsgHtml(m, uid()));
    body.scrollTop = body.scrollHeight;
  }

  const _dmPopupBc = (() => { try { return new BroadcastChannel('alb-dm-popup'); } catch(_) { return null; } })();

  function subscribeDm() {
    if (!DM_ENABLED || _dmSub) return;
    const id = uid(); if (!id) return;
    try {
      _dmSub = sb
        .channel('alb-dm-' + id)
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `recipient_id=eq.${id}` },
          p => {
            const m = p.new;
            // Forward to popup window if open
            _dmPopupBc?.postMessage({ type: 'new-msg', msg: m });
            if (_dmOpen && _dmView === 'thread' && m.sender_id === _dmWithId) {
              appendDmMsg(m);
              markThreadRead(m.sender_id);
            } else {
              syncMsgBadge();
              if (_dmOpen && _dmView === 'list') loadConvList();
            }
          })
        .subscribe();
    } catch (_) {}
  }

  async function markThreadRead(otherId) {
    const id = uid(); if (!id) return;
    try {
      await sb.from('direct_messages').update({ read: true })
        .eq('recipient_id', id).eq('sender_id', otherId).eq('read', false);
      syncMsgBadge();
    } catch (_) {}
  }

  let _dmTableMissing = false; // stop polling if table doesn't exist yet

  async function syncMsgBadge() {
    if (!DM_ENABLED || _dmTableMissing) return;
    const id = uid(); if (!id) return;
    try {
      const { count, error } = await sb
        .from('direct_messages')
        .select('id', { count: 'exact', head: true })
        .eq('recipient_id', id)
        .eq('read', false);
      if (error) { if (error.code === 'PGRST116' || error.message?.includes('does not exist') || error.status === 403) _dmTableMissing = true; return; }
      const badge = document.getElementById('msg-badge');
      if (badge) {
        const n = count || 0;
        badge.textContent   = n > 9 ? '9+' : String(n);
        badge.style.display = n > 0 ? 'flex' : 'none';
      }
    } catch (_) {}
  }

  async function sendDm() {
    if (!authed()) return;
    if (!hasLocalConsent()) { showChatConsentModal(null); return; } // no consent = no chat
    const now = Date.now();
    if (now - _lastDmSend < 1000) return; // max 1 message per second
    const inp = document.getElementById('dm-input');
    const txt = inp?.value.trim();
    if (!txt || !_dmWithId || !_dmWithName) return;
    if (txt.length > 500) { inp.value = txt.slice(0, 500); return; } // enforce cap in code too
    const id = uid(), name = uname();
    if (!id || !name) return;
    if (containsBlocked(txt)) { inp.value = ''; return; } // silently block severe terms
    _lastDmSend = now;
    const avatar_url = await myAvatar();
    const filtered = filterMsg(txt).slice(0, 500); // double-enforce before insert
    inp.value = '';
    try {
      const { error } = await sb.from('direct_messages').insert({
        sender_id: id, sender_name: name, sender_avatar: avatar_url,
        recipient_id: _dmWithId, recipient_name: _dmWithName,
        content: filtered,
      });
      if (error) { inp.value = txt; return; }
      // Optimistically render own message
      appendDmMsg({
        id: Date.now(),
        sender_id: id, sender_name: name, sender_avatar: avatar_url,
        recipient_id: _dmWithId, content: filtered, read: true,
        created_at: new Date().toISOString(),
      });
    } catch (_) { inp.value = txt; }
  }

  // ============================================================
  //  NOTIFICATIONS
  // ============================================================

  async function loadNotifs() {
    const id = uid(); if (!id) return;
    try {
      const { data } = await sb
        .from('notifications')
        .select('*')
        .eq('user_id', id)
        .order('created_at', { ascending: false })
        .limit(30);
      _notifications = data || [];
      syncBell();
    } catch (_) {}
  }

  function syncBell() {
    const unread = _notifications.filter(n => !n.read).length;
    const badge  = document.getElementById('notif-badge');
    if (badge) {
      badge.textContent   = unread > 9 ? '9+' : String(unread);
      badge.style.display = unread > 0 ? 'flex' : 'none';
    }
  }

  function subscribeNotifs() {
    const id = uid(); if (!id || _notifSub) return;
    try {
      _notifSub = sb
        .channel('alb-notifs-' + id)
        .on('postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${id}` },
          p => {
            _notifications.unshift(p.new);
            syncBell();
            if (_notifOpen) renderNotifList();
            // Auto-refresh party list when accepted into a party
            if (p.new?.meta?.type === 'party_accepted') {
              window._partyLoad?.();
            }
          })
        .subscribe();
    } catch (_) {}
  }

  function toggleNotifs() {
    if (!authed()) return;
    _notifOpen = !_notifOpen;
    const panel = document.getElementById('notif-panel');
    if (!panel) return;
    panel.style.display = _notifOpen ? 'flex' : 'none';
    if (_notifOpen) {
      renderNotifList();
      const bell = document.getElementById('notif-bell-btn');
      if (bell) {
        const r = bell.getBoundingClientRect();
        panel.style.top   = (r.bottom + 6) + 'px';
        panel.style.right = (window.innerWidth - r.right) + 'px';
      }
      markNotifRead();
    }
  }

  function renderNotifList() {
    const el = document.getElementById('notif-list');
    if (!el) return;
    if (!_notifications.length) {
      el.innerHTML = '<div class="notif-empty">No notifications yet.</div>';
      return;
    }
    el.innerHTML = _notifications.map(n => {
      const isTradeAccepted   = DM_ENABLED && n.meta?.type === 'trade_accepted' && n.meta?.sender_id && n.meta?.sender_username;
      const isClosePrompt     = n.meta?.type === 'trade_close_prompt' && n.meta?.listing_id;
      const alreadyClosed     = n.meta?._closed === true;
      const clickAttr = isTradeAccepted
        ? `onclick="window._notifOpenDm('${escAttrJs(n.meta.sender_id)}','${escAttrJs(n.meta.sender_username)}')" style="cursor:pointer"`
        : '';
      return `
        <div class="notif-item${n.read ? '' : ' notif-new'}${isTradeAccepted ? ' notif-item--clickable' : ''}" data-nid="${esc(n.id)}" ${clickAttr}>
          <button class="notif-del-btn" onclick="event.stopPropagation();window._notifDelete('${escAttrJs(n.id)}')" title="Dismiss">✕</button>
          <div class="notif-item-title">${esc(n.title)}</div>
          ${n.body ? `<div class="notif-item-body">${esc(n.body)}</div>` : ''}
          ${window._notifExtra ? window._notifExtra(n) : ''}
          ${isTradeAccepted ? `<div class="notif-item-action-hint">Tap to open chat →</div>` : ''}
          ${isClosePrompt && !alreadyClosed ? `
            <div class="notif-actions">
              <button class="notif-action-btn notif-action-btn--accept" onclick="window._trdCloseFromNotif('${escAttrJs(n.meta.listing_id)}','${escAttrJs(n.id)}',this)">Yes, close it</button>
              <button class="notif-action-btn notif-action-btn--decline" onclick="window._trdDismissClosePrompt('${escAttrJs(n.id)}',this)">Keep it open</button>
            </div>` : ''}
          ${isClosePrompt && alreadyClosed ? `<div class="notif-action-result notif-accepted">Listing closed.</div>` : ''}
          <div class="notif-item-time">${timeAgo(n.created_at)}</div>
        </div>`;
    }).join('');
  }

  async function deleteNotif(notifId) {
    const { error } = await sb.from('notifications').delete().eq('id', notifId);
    if (error) { console.error('deleteNotif:', error.message); return; }
    _notifications = _notifications.filter(n => n.id !== notifId);
    renderNotifList();
    syncBell();
  }

  async function deleteAllNotifs() {
    const id = uid(); if (!id) return;
    const { error } = await sb.from('notifications').delete().eq('user_id', id);
    if (error) { console.error('deleteAllNotifs:', error.message); return; }
    _notifications = [];
    renderNotifList();
    syncBell();
  }

  async function markNotifRead() {
    const id = uid(); if (!id) return;
    const ids = _notifications.filter(n => !n.read).map(n => n.id);
    if (!ids.length) return;
    try {
      await sb.from('notifications').update({ read: true }).in('id', ids);
      _notifications.forEach(n => { n.read = true; });
      syncBell();
    } catch (_) {}
  }


  // ============================================================
  //  AUTH SYNC
  // ============================================================

  function checkAuth() {
    const id = uid();
    if (id === _prevUid) return;
    _prevUid = id;

    if (id) {
      _cachedAvatar = null;
      reconcileConsent();
      loadNotifs();
      subscribeNotifs();
      syncMsgBadge();
      subscribeDm();
    } else {
      _notifications = [];
      _dmConvs       = [];
      _dmThread      = [];
      if (_notifSub) { try { _notifSub.unsubscribe(); } catch(_){} _notifSub = null; }
      if (_dmSub)    { try { _dmSub.unsubscribe();    } catch(_){} _dmSub    = null; }
      syncBell();
      syncMsgBadge();
    }
  }

  setInterval(checkAuth, 1500);
  setTimeout(checkAuth, 400);

  // ============================================================
  //  TRADE TABS
  // ============================================================

  function switchTab(tab) {
    document.querySelectorAll('.trd-tab').forEach(b => b.classList.toggle('active', b.dataset.ttab === tab));
    const isVL = tab === 'value-list';
    const searchWrap = document.getElementById('trd-search-wrap');
    const listEl     = document.getElementById('trades-list');
    const vlEl       = document.getElementById('trd-vl');
    if (searchWrap) searchWrap.style.display = isVL ? 'none' : '';
    if (listEl)     listEl.style.display     = isVL ? 'none' : '';
    if (vlEl)       vlEl.style.display       = isVL ? '' : 'none';
    if (isVL) return; // value list is static — nothing to fetch
    _tradeTab = tab;
    loadListings();
  }

  // ============================================================
  //  INIT
  // ============================================================

  function init() {
    document.querySelectorAll('.trd-tab[data-ttab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const searchEl = document.getElementById('trd-search');
        if (searchEl) searchEl.value = '';
        switchTab(btn.dataset.ttab);
      });
    });

    const searchEl = document.getElementById('trd-search');
    if (searchEl) searchEl.addEventListener('input', applySearch);

    document.getElementById('dm-input')?.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendDm(); }
    });

    document.addEventListener('click', e => {
      if (_notifOpen) {
        const panel = document.getElementById('notif-panel');
        const bell  = document.getElementById('notif-bell-btn');
        if (panel && !panel.contains(e.target) && !(bell && bell.contains(e.target))) {
          _notifOpen = false;
          panel.style.display = 'none';
        }
      }
    });

    // Privacy/Terms acceptance gate — shown on site load. Delayed slightly so a
    // returning logged-in user's stored consent can be reconciled first (avoids a flash).
    setTimeout(checkSiteConsent, 600);
  }

  window.addEventListener('DOMContentLoaded', init);

  // ============================================================
  //  GLOBALS
  // ============================================================
  window._trdCloseFromNotif = async function (listingId, notifId, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Closing…'; }
    try {
      await sb.from('trade_listings').update({ status: 'cancelled' }).eq('id', listingId).eq('user_id', uid());
      // Mark the notification as handled in-memory so it re-renders as "Listing closed."
      const notif = _notifications.find(n => n.id === notifId);
      if (notif) { notif.meta = { ...notif.meta, _closed: true }; }
      renderNotifList();
      _allListings = _allListings.filter(l => l.id !== listingId);
      applySearch();
    } catch (e) {
      console.error('[trades] close from notif error', e);
      if (btn) { btn.disabled = false; btn.textContent = 'Yes, close it'; }
    }
  };

  window._trdDismissClosePrompt = function (notifId, btn) {
    const notif = _notifications.find(n => n.id === notifId);
    if (notif) { notif.meta = { ...notif.meta, _closed: 'dismissed' }; }
    const row = btn?.closest('.notif-actions');
    if (row) row.remove();
  };

  window._trdLoad          = loadListings;
  window._trdShowVL        = () => switchTab('value-list');
  window._trdPost          = openPostModal;
  window._trdClosePost     = closePostModal;
  window._trdTypeSelect    = typeSelect;
  window._trdSubmit        = submitPost;
  window._trdDelete        = deleteListing;
  window._trdAdminDelete   = adminDeleteListing;
  window._trdEdit          = openEditModal;
  window._trdSubmitEdit    = submitEdit;
  window._trdAddItem       = addItemRow;
  window._trdRemoveItem    = removeItemRow;
  window._trdAdvSearch     = openAdvSearchModal;
  window._trdCloseAdvSearch= closeAdvSearchModal;
  window._trdAdvApply      = applyAdvFilter;
  window._trdAdvClear      = clearAdvFilter;
  window._trdAdvAddRow     = addAdvSearchRow;
  window._trdAdvRemoveRow  = removeAdvRow;
  window._trdMessage = function (userId, username, listingId) {
    if (!DM_ENABLED) return;
    if (!authed()) { window._openAuthModal?.('login'); return; }
    checkChatConsent(() => _trdMessageInner(userId, username, listingId));
  };
  async function _trdMessageInner(userId, username, listingId) {
    const myName = uname();

    // Look up the listing so we can show full context in the notification
    let listing = _allListings.find(l => l.id === listingId) || null;
    if (!listing && listingId) {
      const { data } = await sb.from('trade_listings').select('*').eq('id', listingId).maybeSingle();
      listing = data || null;
    }

    // Build human-readable listing label
    const itemNames  = listing
      ? (Array.isArray(listing.items) ? listing.items.map(i => `${i.qty > 1 ? i.qty + 'x ' : ''}${i.item}`) : [listing.item]).filter(Boolean)
      : [];
    const lfNames    = listing
      ? (Array.isArray(listing.lf_items) ? listing.lf_items.map(i => `${i.qty > 1 ? i.qty + 'x ' : ''}${i.item}`) : [listing.lf]).filter(Boolean)
      : [];
    const offerLabel = itemNames.length ? itemNames.join(', ') : 'your listing';
    const lfLabel    = lfNames.length   ? lfNames.join(', ')   : null;
    const bodyParts  = [`Offering: ${offerLabel}`];
    if (lfLabel) bodyParts.push(`Wants: ${lfLabel}`);
    if (listing?.gold_offer)  bodyParts.push(`+ ${listing.gold_offer.toLocaleString()}g`);
    if (listing?.gold_want)   bodyParts.push(`for ${listing.gold_want.toLocaleString()}g`);

    // Send notifications to the listing owner
    if (myName && userId && userId !== uid()) {
      const { error: nErr } = await sb.from('notifications').insert({
        user_id: userId,
        title:   `${myName} accepted your offer!`,
        body:    bodyParts.join(' · '),
        meta: {
          type:            'trade_accepted',
          listing_id:      listingId || null,
          sender_id:       uid(),
          sender_username: myName,
        }
      });
      if (nErr) console.warn('[trades] notification insert failed:', nErr.message);

      // Second notification: ask owner if they want to close the listing
      if (listingId) {
        await sb.from('notifications').insert({
          user_id: userId,
          title:   'Close your listing?',
          body:    'Would you like to remove it now that someone accepted?',
          meta: {
            type:       'trade_close_prompt',
            listing_id: listingId,
          }
        });
      }
    }

    // Open DM thread
    if (!_dmOpen) toggleDm();
    setTimeout(() => {
      openThread(userId, username);
      setTimeout(() => {
        const inp = document.getElementById('dm-input');
        if (inp) { inp.value = 'I accept your offer'; inp.focus(); }
      }, 120);
    }, _dmOpen ? 0 : 80);
  }
  // ── DM pop-out ────────────────────────────────────────
  let _dmPopupWin = null;
  function dmTogglePopout() {
    if (!DM_ENABLED) return;
    if (!authed()) { window._openAuthModal?.('login'); return; }
    if (!hasLocalConsent()) { showChatConsentModal(null); return; } // no consent = no chat
    if (_dmPopupWin && !_dmPopupWin.closed) {
      _dmPopupWin.focus();
      return;
    }
    const params = (_dmWithId && _dmWithName)
      ? '?uid=' + encodeURIComponent(_dmWithId) + '&uname=' + encodeURIComponent(_dmWithName)
      : '';
    _dmPopupWin = window.open(
      'html/dm-popup.html' + params,
      'alb-dm-popup',
      'width=380,height=600,resizable=yes,scrollbars=no'
    );
    if (_dmPopupWin) _dmPopupWin.focus();
  }

  window._grantChatConsent    = grantChatConsent;
  window._withdrawChatConsent = withdrawChatConsent;
  window._showChatConsentModal = showChatConsentModal;
  window._toggleDm      = toggleDm;
  window._dmTogglePopout = dmTogglePopout;
  window._dmOpenThread  = openThread;
  window._dmBack        = backToConvs;
  window._dmDeleteConv  = deleteConversation;
  window._dmSend        = sendDm;
  window._notifOpenDm = function (senderId, senderName) {
    if (!DM_ENABLED) return;
    toggleNotifs(); // close notif panel
    if (!_dmOpen) toggleDm();
    setTimeout(() => openThread(senderId, senderName), _dmOpen ? 0 : 80);
  };
  window._toggleNotifs  = toggleNotifs;
  window._syncNotifBell = syncBell;
  window._syncMsgBadge  = syncMsgBadge;
  window._trdGetNotifs     = () => _notifications;
  window._trdRenderNotifs  = renderNotifList;
  window._notifDelete      = deleteNotif;
  window._notifDeleteAll   = deleteAllNotifs;
  window._trdRenderConvList = renderConvList;

})();
