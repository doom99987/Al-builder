// Class evolutions (Winter update, 2026-12). Three stat evolutions per super
// class, then the final one, as the patch notes give them.
//
// Reference text only: nothing here reaches the stat rows or the DMG calculator,
// and nothing is saved in a build or a share link. The builder shows it under the
// moves of the chosen super class, the encyclopedia on the class's page.
const CLASS_EVOLUTIONS = {
  "Paladin (Or)": [
    { name: "Bursting Light", desc: "Pure Resonation also shields you. Each shield bursts when it breaks or runs out, hitting every enemy with Holy damage. Arcane raises the burst." },
    { name: "Retribution", desc: "Holy Crash adds 20% of the damage you took since your last one, for allies too, up to a cap. Endurance raises the share." },
    { name: "Dancing Blades", desc: "Sacred Call's swords strike back at anyone who attacks the ally or you, and you can cast it on yourself. Speed raises the swords' damage." },
    { name: "Holy Armament", desc: "At the end of your turn, 5% of the health you lost since your last one is given to each ally as Shield HP. What it absorbs is dealt to you. Every turn an ally has Shield HP, they deal 5% more damage, up to 25%. When it breaks they lose that bonus, and get 20 DR and 10% more damage for 2 turns." },
  ],
  "Blade Dancer (N)": [
    { name: "Spellblade", desc: "If 2 hits of Flowing Dance in a row set off neither enchant, the next hit has six times the proc chance and you land an extra hit for 1 true damage." },
    { name: "Stone Domain", desc: "Simple Domain stays up until it has answered 2 attacks, and each answer hits every enemy. While it's up, enemies have to target you and you take 35% less damage. Endurance raises the answers' damage." },
    { name: "Perfect Edge", desc: "When a hit crits, increase the enchant proc chance by 25%. Half of a hit's proc chance becomes crit chance (up to 10%) and a quarter becomes crit damage (up to 5%), up to a cap. Luck raises the cap." },
    { name: "Master of Blades", desc: "If both of your enchants go off in one turn, you can parry ranged attacks too until your next turn. Your first parry on each enemy sets off both enchants." },
  ],
  "Berserker (Ch)": [
    { name: "Juggernaut", desc: "In Rage, enemies that hit you give you Bloodlust, up to 2 a turn." },
    { name: "Blood Quake", desc: "Carnage burns all your Bloodlust, and every 4 stacks count as 1 NRG." },
    { name: "Red Mist", desc: "In Rage, each Bloodlust gives 1% crit chance, and a Head Splitter crit gives 2 Bloodlust. Luck raises the crit chance." },
    { name: "Unbridled Fury", desc: "Cast without enough NRG by paying 15% of your current health for each NRG missing. Doing so gives 10% damage and damage reduction for 3 turns." },
  ],
  "Monk (Or)": [
    { name: "Fire Preacher", desc: "Fire Sutra eats all Burning on every enemy, and every 10 eaten make it last 1 turn longer, up to 2 turns. While it's up, your allies' hits add 2 Burning and deal 5% more damage, plus 2.5% for every 10 Burning eaten, up to 20." },
    { name: "Iron Lotus", desc: "While Holy Mantra is on you, every block sends out a pulse of light that damages the attacker and heals you. Endurance raises the pulse." },
    { name: "Thousand Fists", desc: "Each Fire Sutra or Holy Mantra gives your next Blazing Barrage 1 more hit, up to 2." },
    { name: "Hearthblaze", desc: "Every 10 Burning on enemies gives the team 3% damage and 2% damage reduction, up to 15% and 10% (maxes out at 50 Burning). If Flame Drop uses up the Burning, the team keeps the bonus for 2 more turns." },
  ],
  "Brawler (N)": [
    { name: "Relentless Flurry", desc: "Party Table and Burst Combo get 1 more hit for every 3 different debuffs on the target, up to 3. Extra hits have the same base damage and scaling as a hit from the original move." },
    { name: "Counterpuncher", desc: "Blocking an attack throws a short punch back and gives 1 Vulnerable, once per enemy each turn. Endurance raises its damage. (PC 1)" },
    { name: "Knockout", desc: "A crit on a target with 4 or more debuffs Stuns it for 1 turn, once every 3 turns. Bosses get 3 Weakened instead. Luck raises your crit chance against those targets." },
    { name: "Shatterbloom Arts", desc: "Attacks have a 10% chance each to apply 2 turns of Vulnerable, Weakened, Blinded, Crippled and Bleeding. Every different negative status you apply in a turn lowers the enemy's defense by 2.5 for 3 turns, capped at 12.5%." },
  ],
  "Darkwraith (Ch)": [
    { name: "Pack Leader", desc: "When your Darkbeast crits, you gain 1 Darkcore. Luck raises your Darkbeasts' crit damage." },
    { name: "Symbiote", desc: "Call Darkbeast fuses the beast with you for 4 turns instead of sending it out. You gain its health as Shield HP and your Strikes add a Void Bite. Void Bite crits do not give Darkcores. Endurance raises the shield." },
    { name: "Rift Storm", desc: "Dark Smite gets 1 more hit for every 2 Darkcores you hold." },
    { name: "Corelocked", desc: "At 6 Darkcores, your crits get a second roll for 3 turns, then it rests for 3 turns. Every crit raises your Arcane by 2% for the fight, once per turn, up to 20%. Crits from Darkbeast count as 2 crits." },
  ],
  "Elementalist (Or)": [
    { name: "Wild Magic", desc: "Each spell has a 20% chance to also cast a copy of another of your spells at a quarter of the damage. Luck raises the chance." },
    { name: "Burnout", desc: "Lightning Crash burns health as up to 2 extra NRG, at 10% of your max health each. Endurance lowers the cost." },
    { name: "Tempest", desc: "While Gale Uplift is up, your team has 10% more crit chance, and anyone who dodges strikes the attacker with lightning, up to 3 times per turn." },
    { name: "Magus Supreme", desc: "Casting Fire, Nature or Magic attunes you to it for 5 turns. Each one held gives 7.5% damage, and your spells hit whichever held element the enemy is weakest to. Holding all three uses them up, and your next spell gets half its cooldown." },
  ],
  "Hexer (N)": [
    { name: "Lingering Curse", desc: "Debuffs you put on enemies have a 20% chance each turn not to wear off. Stuns don't count. Luck raises the chance." },
    { name: "Cursed Vessel", desc: "Dark Glare also puts its Weakened, Vulnerable, Blinded and Hex on you. Every debuff on you gives 3% damage. Endurance raises the damage." },
    { name: "Abyss Thief", desc: "Abyss Anchor gives you the NRG it drains, up to 3. What doesn't fit goes to the ally with the least. Speed lowers its cooldown." },
    { name: "Hex Ossification", desc: "Your max NRG is raised by 2. Casting a Hex or Dark skill at max NRG lowers its cooldown by 1 but increases energy cost by 1 and puts 3 turns of a random status on every enemy." },
  ],
  "Necromancer (Ch)": [
    { name: "Bliss Death and Curse", desc: "Luck. Umbral Spheres grant you and your summons 5/10/15/20/25% crit chance. When a summon crits, it generates an Umbral Sphere on itself. When it crits again, it uses the Sphere up to gain 15% crit damage." },
    { name: "Reaper's Providence", desc: "Endurance. Raise Dead summons The Guardian, which has 5x your total max health and redirects 90% of the damage your Raise Dead target receives. The Guardian does not take a summon slot.\n\n• Door Slam (0 NRG): 12 base, ARC/100 + END/80, one enemy. The ally inside heals for the damage dealt.\n• Trade Places (2 NRG, 4T CD): lets the ally out and takes in another one, or you. The 90% protection moves with them. The one it lets out keeps a shield of 20, +4 per Arcane step.\n• Rattle the Cage (3 NRG, 6T CD): taunts every enemy for 1 turn. The Guardian takes 15% less damage until its next turn, +2% per Speed step." },
    { name: "Swarm", desc: "Speed. Call Skeleton can summon 2 Miniature Skeletons instead, which carry 40% damage and health. Both count as half a summon, for the summon limit only." },
    { name: "Death Synced", desc: "Summons above 50% health can be deactivated, which cannot be undone. A deactivated summon can still be targeted but cannot act. Once it falls below 50% health it detonates, dealing its max health as damage to all enemies. You can hold up to 5, and they do not count for the summon cap.\n\nWith 5 deactivated summons, Call Skeleton calls the Death Dragon instead, which uses all five up. It has 10x a skeleton's health, counts as 10 summons and lasts 10 turns." },
  ],
  "Ranger (Or)": [
    { name: "Skirmisher", desc: "While Perennial Canopy is up, your Strikes and Stinger call down one more volley on the target. Strength raises its damage." },
    { name: "Deep Roots", desc: "Hits you take while charging Flourish add to its damage, up to 50%. Endurance lowers the damage you take while charging." },
    { name: "Endless Rain", desc: "If Perennial Canopy crits, it lasts 1 turn longer, once a turn and up to 2." },
    { name: "Everlasting Grace", desc: "Using a move on an ally or yourself marks them for 3 turns. Your crits and dodges heal them for 1% + 5 health and give them a stack of Verdant Archer, up to twice per turn." },
  ],
  "Rogue (N)": [
    { name: "Toxicologist", desc: "Poison Trap can be placed on an enemy. It goes off once for every attack your team makes on them, up to 6 times, applying 10 Poison each time." },
    { name: "Cutpurse", desc: "A Slash Barrage crit gives you a stack of Luck and Strength (10% multiplier), up to 3." },
    { name: "Returning Knives", desc: "Dagger Spread's knives fly back at the start of your next turn for half damage. If [Bleed] was not applied when you threw the knives, apply 5 stacks of [Bleed] to each enemy hit." },
    { name: "Haemorrhaging Blows", desc: "Attacks on Bleeding enemies have a 5% chance per Bleed stack of an extra blow for 20% of the damage as true damage. Every full 100% is a guaranteed blow, up to 3. This uses up 20% of the Bleed." },
  ],
  "Assassin (Ch)": [
    { name: "Plaguebringer", desc: "Stealth Strike puts Shadow Poison on every enemy, worth half the Poisoned on your target, for 2 turns. Only the biggest one counts." },
    { name: "Phantom", desc: "When Shadow phases an attack, you turn Invisible for 1 turn (3 turn cooldown). Speed raises the chance Shadow phases one." },
    { name: "Executioner", desc: "A Strike that crits while you're Invisible keeps you Invisible and gives your next other attack 10% crit damage, up to 2 times." },
    { name: "Evanescence", desc: "After using skills with 40 total base damage, turn Invisible for 2 turns at the end of your turn. Starting a turn Invisible gives 50% more proc chance that turn." },
  ],
  "Saint (Or)": [
    { name: "Battle Priest", desc: "Your Strikes scale with Arcane as well as Strength, and heal the ally with the lowest health for 40% of the damage. Alone, they heal you." },
    { name: "Martyr", desc: "Cleansing Prayer moves the target's debuffs onto you. Your next Light Burst sends every debuff on you to all enemies. Endurance lowers the damage you take while holding them." },
    { name: "Fortune's Grace", desc: "Anyone you heal gets 5% crit chance for 2 turns, or 10% if they were already at full health. Luck raises it." },
    { name: "Saving Grace", desc: "Overhealing is stored, and your next heal shares out what is stored. What still doesn't fit becomes Shield HP, up to 20% of max health." },
  ],
  "Lancer (N)": [
    { name: "Storm Caller", desc: "Every enemy Discharge hits is Charged. Your next Empowered Pierce also strikes each Charged enemy with a bolt. Speed raises the bolt's damage." },
    { name: "Stormwall", desc: "Guarding builds 1 Cell Charge. At full charge (2), the next enemy that hits you takes a free Discharge and the charge resets. Endurance raises its damage." },
    { name: "Thunderstruck", desc: "A crit with Discharge takes 1 turn off Empowered Pierce's cooldown, and the other way around, up to 1 turn off each cast. Luck raises your crit chance with both." },
    { name: "Stormguard", desc: "Buffing an ally gives them a shield for 3 turns. You take 7.5% of their damage per shield, up to 4, and always block it." },
  ],
  "Impaler (Ch)": [
    { name: "Blood Pact", desc: "Half the health you pay for Bloody Burst and Blood Eruption comes back as Shield HP at the start of your next turn." },
    { name: "Red Rush", desc: "Rending Barrage gets 1 more strike for every 5 Bleeding on the target, up to 3. Speed raises the extra strikes' damage." },
    { name: "Bloodletter", desc: "Crits on Bleeding enemies fire a shard at a random enemy, up to 3 a turn. Luck raises the shards' damage." },
    { name: "Crimson Stains", desc: "Putting Bleeding on an enemy gives you 1 Bleeding. Each stack you have, up to 10, gives 1.5% crit chance and 0.5% lifesteal, and costs 1.5% of your current health at the start of your turn. Your Bleeding fades by 20% each action. Bleeding Revelry always applies 1, with a 10% chance per stack." },
  ],
  "Citadel (Or)": [
    { name: "Echo", desc: "The damage you resist while Blinding Vow is up is stored, and your next Crucible adds it as Holy damage, up to a cap. Arcane raises the cap." },
    { name: "Last Stand", desc: "Crucible always gives its full 25% damage reduction. Below 40% health it also heals you for part of its damage. Endurance raises the heal." },
    { name: "Vanguard", desc: "When an enemy hits whoever has your Blinding Vow, you answer with a Crucible aftershock, once per enemy each turn. Speed raises its damage." },
    { name: "Unbreakable Will", desc: "Guarding lowers the cooldown of all your Holy moves by 1." },
  ],
  "Arbiter (N)": [
    { name: "Enforcer", desc: "Your Strikes trigger Karma and scale with Arcane as well as Strength. Each one that triggers Karma gives 4% damage, up to 20%. A turn without a Strike loses 4%." },
    { name: "Contempt of Court", desc: "An enemy that hits you gains 2 Karma, once a turn each. Enemies with Karma deal less damage to you, up to 15%. Endurance raises how much." },
    { name: "Retrial", desc: "When Karma triggers, it has a 25% chance to trigger again on the same hit. Luck raises the chance." },
    { name: "Final Judgement", desc: "Putting 3 different statuses on an enemy in one turn gives it 5 Karma. Using up 5 Karma lowers the enemy's defense by 2.5% for each, for 4 turns." },
  ],
  "Lionheart (N)": [
    { name: "Living Furnace", desc: "When Benumb ends, 30% of the damage it stored also hits every enemy as Fire. Endurance raises the share." },
    { name: "Sunrise", desc: "Every 10 Courage you have when you cast Daybreak takes 1 turn off its cooldown, up to 3." },
    { name: "Second Sun", desc: "Daybreak has a 1% chance per Courage to explode twice. The second explosion repeats only Daybreak's last hit on each enemy, as true damage. Luck raises the chance." },
    { name: "Fulmination", desc: "Every 2 Courage you gain gives 1 more. Being hit above 25 Courage makes you Strike back, once per attack." },
  ],
  "Apostate (Ch)": [
    { name: "Dark Choir", desc: "Anyone on your team holding Resonance adds a small Hex hit to their skills. More Resonance makes it bigger. Arcane raises its damage." },
    { name: "Penance", desc: "The health Paroxysm drains from you comes back as Shield HP for your team when the form ends. Endurance raises how much." },
    { name: "Blood Frenzy", desc: "In Paroxysm, a crit gives you 1 Bloodied, once a turn and up to 3 each time you transform. Luck raises your crit chance in the form." },
    { name: "Heretic's Crucifix", desc: "Strikes give 1 Resonance, or 1 Bloodied in Paroxysm. Meditating in Paroxysm turns half your Bloodied into Resonance and gives you another turn, once per round." },
  ],
  "Peacekeeper (Or)": [
    { name: "Blind Justice", desc: "A Holy Seeker that crits puts 1 Blinded on the target. Luck raises your Seekers' crit chance." },
    { name: "Overwatch", desc: "While you hold your Seekers, one fires at any enemy that attacks your team, once per attack. Speed raises its damage." },
    { name: "Halo Guard", desc: "While you hold your Seekers, one breaks each time you're hit and cuts that hit by 15%. Endurance raises how much." },
    { name: "Sworn Light", desc: "Firing 5 or more Seekers at once gives each ally 1 Seeker. It fires with their next attack, with their stats and their enchant. Alone, you keep 1." },
  ],
  "Thaumaturge (N)": [
    { name: "False Idol", desc: "Hits you take give you 3 Worship, and Worship no longer makes you take more damage while you hold Belief. Endurance raises the Worship." },
    { name: "Fickle God", desc: "When you spend Belief, there's a 20% chance you get it straight back. Luck raises the chance." },
    { name: "Prophet", desc: "Every dodge your team makes while Divination is waiting adds 2% to its damage, up to 10%. Speed raises the cap." },
    { name: "Answered Prayer", desc: "When you spend Belief, the ally who gave you the most Worship is chosen, and arrows of light repeat their next attack for 35% damage. Alone, you are the chosen one." },
  ],
};

// Masteries of the two bow supers. The patch notes give the effects but not where
// they sit on the tree, so they are listed here rather than as tree nodes in
// masteryClassData (builder.js). Move them there once the layout is known.
const CLASS_MASTERY_NOTES = {
  "Thaumaturge (N)": [
    { name: "Starsplitter Proficiency", desc: "Starsplitter casts 1 NRG, has a proc coefficient of 1.3 (2.5 with Belief), and its last hit adds 1 Tremble." },
    { name: "Bear Witness Proficiency", desc: "When you trigger Tremble yourself, Bear Witness's cooldown goes down by 1. Its Tremble cap goes up by 1, to 5." },
    { name: "Unyielding Faith", desc: "Worship's damage taken goes from 0.35% to 0.2% per stack." },
    { name: "Divination Proficiency", desc: "The party gets 20% damage reduction during the 2-turn wait. The damage buff lasts 1 more turn (3)." },
    { name: "Sovereign Whisper", desc: "For every 5 NRG you spend, put 1 Tremble on the highest-HP enemy." },
    { name: "Miracle Proficiency", desc: "Refunds half the NRG spent, rounded down, and the damage taken during it is +35% instead of +50%. Doesn't stack with Belief's refund; you get the higher one." },
  ],
  "Peacekeeper (Or)": [
    { name: "Seekers+++", desc: "Your Holy Seeker cap goes up to 8. Attacks have a 50% chance per NRG they cost to give an extra Seeker." },
    { name: "Holy-Blitz Proficiency", desc: "Each hit of Holy-Blitz gives 1 Holy Seeker, and its base damage goes up to 3." },
    { name: "Resourceful Seekers", desc: "When you fire Seekers, you have a 33.3% chance per Seeker fired to get one back." },
    { name: "Sun Sigil Proficiency", desc: "If Sun Sigil is detonated with 4 or more Holy Seekers, a new Sigil is placed on the target right away. It can go off from your next turn." },
    { name: "P-Seekers", desc: "The base proc coefficient of Holy Seekers goes from 0.5 to 0.75." },
    { name: "Heaven Piercer Proficiency", desc: "Heaven Piercer no longer fires at once. It charges up to 3 times, each charge adding 10% damage and 1 more bounce. The first charge comes from using it, the others from meditating. It fires at full charge, or early if you use the skill again." },
  ],
};

window.CLASS_EVOLUTIONS = CLASS_EVOLUTIONS;
window.CLASS_MASTERY_NOTES = CLASS_MASTERY_NOTES;
