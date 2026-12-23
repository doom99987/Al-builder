# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**AL Builder** (arcanelineagebuilder.com) — a fan-made planner for the Roblox game *Arcane Lineage*: stat/gear/soul-tree builder, damage calculator, QTE trainers with leaderboards, trading, parties, an encyclopedia, and a shared bank.

## Running it

There is **no build step, no bundler and no package.json**, and the tests are plain node scripts. Files are served exactly as they sit on disk, deployed via GitHub Pages (`CNAME` → arcanelineagebuilder.com).

```bash
python -m http.server 8000
```

Checks (GitHub runs them all on every push, `.github/workflows/check.yml`, but Pages publishes `main` whatever they say):

```bash
node tools/ai/test.js                      # the whole site, not just the Build AI; minutes. --only=<text>
node tools/lore/test.js
node tools/site/build-pages.js --check
node tools/site/journeys.js <playwright>   # real browsers; its header says how
```

`itParked` in `tools/ai/test.js` marks Build AI tests the parked engine fails after content updates; they are listed apart, and one that passes again fails the run until it is turned back into `it`. Headers, backups and undoing a release: `docs/operations.md`.

**Every asset is cache-busted by hand.** `index.html` references `js/foo.js?v=12`. If you edit a JS or CSS file and do not bump its `?v=`, returning users keep the stale copy. This is the single easiest thing to forget.

## Architecture

Vanilla ES2015+ browser JS. No modules, no imports — every file is a `<script>` tag and an IIFE, and **all cross-file communication happens through `window.*` globals.** Load order in `index.html` is therefore load-bearing; the comment blocks above the `<link>` and `<script>` lists document it and should be kept accurate.

**The big scripts load on demand** (`js/loader.js`, 2026-12-22). `<script type="lazy/app">` (planner, encyclopedia, banks, lore) and `lazy/qte` (trainers) are not run until a page needs them, in the order they stand in `index.html`; their stylesheets carry `data-lazy`. So:
- Code that loads with every page (`sb.js`, `trades.js`, `reports.js`, `core.js`, inline scripts) must not call into a lazy file directly: `window._run('_bankOpen', …)`, or ask whether it is there (a test scans the always-loaded files and `index.html` for it).
- A page that needs a group is named in `_PAGE_NEEDS`, and what fills it goes in `_PAGE_FILL` (both by `switchPage`).
- A rule another page uses must not live in a lazy stylesheet. Shared ones are at the end of `css/base.css`.
- A lazy file cannot count on `load` or `DOMContentLoaded`, or on having heard the first `alb-auth-changed`: check the state when it runs, as `bank.js` does.

Two files hold most of the mass: `builder.js` (~7.3k lines) and `encyclopedia.js` (~5.9k). Do not read them whole — jump by section header (below).

### Finding things fast

Each module owns a `window._` prefix. To find a feature, grep the prefix rather than reading files — `grep -rn "window\._bank" js/` beats opening `bank.js`. Hits split two ways: the **definition** (`window._x =`) is in the owning file below; every other hit is a caller. `overlay.js` shows up across many prefixes because the picture-in-picture window re-invokes other modules' renderers.

| Prefix | Owner | Examples |
|---|---|---|
| `_sb*`, `_admin*`, `_lb*` | `sb.js` | `_sbClient`, `_sbSubmitScore`, `_sbGetUserId`, `_openLeaderboard` |
| `_on*QteShow` / `_on*QteHide` | `qte.js` | one pair per trainer, called by `switchQteTab` |
| `_bank*`, `_bk*`, `_banks*` | `bank.js` | `_bankOpen`, `_bkRender` |
| `_trd*` | `trades.js` | |
| `_party*` | `party.js` | |
| `_enc*` | `encyclopedia.js` | |
| `_builds*` | `builds.js` (community builds) | not to be confused with `saved-builds.js` |
| `_mm*`, `_qteMatch` | `matchmaking.js` | |
| `_don*` | `donation.js` | |
| `_lore*`, `LoreData` | `lore.js`, `lore-data.js` (Lost Lore, the daily trivia page) | |
| `_qte*` (mode/ping/guard) | `core.js`, `qte-guard.js` | `_qteCompMode`, `_albPing`, `_qteGuard` |

Inline `onclick="_someGlobal()"` in `index.html` is the normal wiring style, so a global with no JS caller is probably called from markup — grep `index.html` too.

### Section headers

Files are internally divided by a header comment, but **the style varies per file** — grep for the right one or you will find nothing:

- `// § NAME` — `builder.js`, `core.js`, `saved-builds.js`, `move-renderer.js`
- `// === NAME ===` — `qte.js`, `sb.js`, `trades.js`, `matchmaking.js`, `party.js`, `reports.js`, `donation.js`
- `/* ── name ──` — `encyclopedia.js`, `bank.js`, `overlay.js`

### Page and panel switching

`switchPage(name)` toggles `.site-page.active` on `#page-<name>`. Each page visited is a browser history entry (`pushState`), so Back and Forward work; a new page also needs an entry in `_validPages` and `_PAGE_TITLES`, and exactly one `<h1>`. Within the QTE page, `switchQteTab(name)` shows `#qte-panel-<name>` and calls that trainer's show/hide hooks. Both live in the inline `<script>` at the bottom of `index.html`, not in a JS file.

**Only the site is published.** GitHub Pages runs Jekyll over the repo, and `_config.yml` `exclude:` keeps the SQL, docs, `CLAUDE.md` and the Build AI's dev tooling off the live site. A new file the site loads at runtime must not sit under an excluded path — `tools/ai/test.js` (`site publishing`) checks every `src`/`href` in `index.html` and `html/*.html` plus `ENGINE_FILES` against the list.

**Trades and LF Party are disabled** (2026-09-23, owner request). In `index.html` the two nav buttons, the home hero's Trades button, the Trades / Value List / LF Party home cards, the listings and parties home stats (and their queries), the "Trade and party up" step, both pages, the party chat panel, and the `js/party.js` / `css/party.css` tags are commented out; `switchPage` sends a missing page (an old `#trades` link, an old notification) to Home. `js/trades.js` stays loaded on purpose: it also runs the notification bell, direct messages, chat consent and the site's privacy/terms prompt, and `css/trades.css` styles the Banks item picker. To restore: grep `index.html` for `Trades and LF Party are disabled`, uncomment each block, put `'trades'` back in `_validPages`, and bump `SITE_VERSION`.

**Messages are disabled** (2026-09-24, owner request). The floating Messages button and the DM panel are commented out in `index.html` ("Messages are disabled"), and `DM_ENABLED = false` in `js/trades.js` stops every DM path (open, pop-out, realtime subscription, unread badge, the "open chat" link on old trade notifications); the overlay's Party Chat tab is commented out in `js/overlay.js`. The notification bell and the site consent prompt still run from `trades.js`. The `direct_messages` table is untouched. To restore: uncomment the block, set `DM_ENABLED = true`, put the overlay tab back, bump the stamps and `SITE_VERSION`.

**Donations are disabled** (2026-09-22, owner request). In `index.html` the Support / Top Supporters section, its changelog line, the `js/donation.js` script tag and the inline supporters-list loader are commented out; `js/donation.js`, the donation styles in `css/nav.css`, `supabase/donations-privacy.sql` and the two Stripe edge functions are untouched. To restore: grep `index.html` for `Donations are disabled`, uncomment each block, and bump `SITE_VERSION`.

**Matchmaking is disabled** (2026-09-11, owner request). In `index.html` its stylesheet, nav button, home card, page div, script tag and both `switchPage` hooks are commented out, and `'matchmaking'` is out of `_validPages` so `#matchmaking` lands on Home. `js/matchmaking.js`, `css/matchmaking.css`, the SQL and the tests that read those files are untouched and dormant. To restore: grep `index.html` for `Matchmaking is disabled`, uncomment each block, put `'matchmaking'` back in `_validPages`, bump the stamps and `SITE_VERSION` — and run `supabase/matchmaking-return.sql`: `lockdown2.sql` (2026-09-22) revoked every `mm_*` RPC and all writes on `mm_queue` while the feature is off, because with them reachable one account could pair itself against any queued player and claim the win.

## Supabase

Client is created in `sb.js` and shared as `window._sbClient`; other modules must reuse it rather than constructing their own. The anon key is committed in several files by design (it is a public key; RLS is the actual boundary).

SQL lives in `supabase/*.sql`, but **only some tables are checked in** — `banks.sql`, `builds.sql`, `matchmaking.sql`, `reports.sql`, `qte-scores.sql` (the leaderboard RPCs, added after they silently ate scores for months) `lockdown.sql` (the score and ban tables made read-only through the API, and every admin action as an admin-checked RPC) and `lockdown2.sql` (own-row policies for profiles, notifications, direct messages, trade listings, the four party tables, shared builds and the avatars bucket — every other table the client writes; column-level update grants; a `stamp_profile_name` trigger that overwrites every denormalised display name from `profiles`, so a client-sent `username`/`sender_name`/`host_name` is never trusted). The tables themselves still exist only in the dashboard. If a change needs schema you cannot see, ask rather than guess.

**Who is an admin is the server's answer, and `isAdmin()` in `sb.js` only decides which buttons to draw.** The admin list is the table `public.site_admins` (`supabase/admin-server.sql`) - no API role can read it, `site_admin_ids()` is not callable from the API, and no file in the repo names an admin (a test enforces it; add one in the SQL editor: `insert into public.site_admins (user_id) values ('<uuid>')`). `sb.js` asks `is_site_admin()` at sign-in and again before opening the panel; new reports ring the admins from a database trigger. A player who flips the flag in dev tools gets a panel whose buttons all fail and whose admin-only tables answer nothing. Any table the admin panel could write directly, every signed-in user could write from a console — that is how scores were injected and accounts banned from the outside. So the client never writes `leaderboard`, `leaderboard_records`, `personal_bests`, `banned_usernames`, `perma_banned_usernames` or `qte_sessions` (a test enforces it); it calls `admin_*` RPCs, each of which checks `is_site_admin()` on the server. A new admin action is a new SECURITY DEFINER function in `lockdown.sql` with that check, revoked from `public` and granted to `authenticated` — never a direct table write. A ban also sets `auth.users.banned_until`, so it holds without the login form's own check.

**`submit_score` answers with a status** — `ok` / `no_session` / `capped` / `too_fast` / `wrong_user` — and `sendScore` in [sb.js](js/sb.js) acts on it: `no_session` arms a fresh session and retries, `too_fast` and `capped` stop and tell the player. Never make a rejection path a bare `RETURN` again: PostgREST reports that as success, so the site logs "submitScore ok" for a score the database threw away. `qte_min_seconds` holds a per-trainer floor derived from each trainer's own cadence in `qte.js`; if you change a trainer's speed, re-derive its floor or it will start discarding real runs.

| Table | Owner |
|---|---|
| `profiles`, `banned_usernames`, `perma_banned_usernames`, `avatars` | `sb.js` |
| `leaderboard`, `leaderboard_records`, `personal_bests`, `score_reviews` (held scores awaiting an admin) | `sb.js` |
| `player_vaults` (public slots), `player_vaults_full` (all slots) | `bank.js` |
| `player_builds` | `saved-builds.js` |
| `shared_builds` | `builds.js` |
| `trade_listings`, `direct_messages` | `trades.js` |
| `party_listings`, `party_members`, `party_requests`, `party_messages` | `party.js` |
| `mm_queue`, `mm_matches`, `mm_ratings` | `matchmaking.js` |
| `lore_games`, `lore_rounds` | `lore.js` (through the `lore_*` RPCs only) |
| `notifications`, `reports` | `reports.js` |
| `donations` | `donation.js` + `supabase/functions/` (Stripe) |

RPCs: `start_qte_session`, `submit_score`, `start_qte_run` (a verified run: `{ run, ticket }`, the seed stays in `qte_sessions` - `supabase/qte-verified.sql`; scores for it go through the `bright-service` edge function, which checks the run log with `js/qte-rules.js` and posts via the service-role-only `qte_accept_run`), `mm_create_match`, `mm_apply_result`, `mm_abandon_match`, `soft_delete_conversation`, `delete_own_account`, and the admin ones from `lockdown.sql` — `admin_ban_user`, `admin_perma_ban_user`, `admin_unban_user`, `admin_ban_usernames`, `admin_clear_all_scores`, `admin_clear_user_score`, `admin_delete_listings`, `admin_purge_expired` (the only way to reach `purge_expired_listings`, which is revoked from the API roles).

## QTE trainers

Seventeen trainers, all in `js/qte.js`, one IIFE each. `thorian-new`, `dagger-new`, `yarthul-new`, `sword-new`, `spear-new`, `axe-new`, `hammer-new` and `duraelis` are the "New" tab group; the rest are "Old". `sword-new`, `spear-new`, `axe-new` and `hammer-new` (2026-09-28) copy the game's new Warrior / Slayer / Marauder / Sentry QTEs, named by weapon, and `duraelis` (2026-10-18) the Duraelis boss's soul-lights puzzle; the numbers were measured from the owner's clips and are in each trainer's `tools/qte/notes/<id>.md`.

**Submission is a queue, not a fire-and-forget call.** Trainers call `run.submit(v)` (which calls `_sbSubmitScore(type, v, packet)`) on *every* new high of a run (streak 1, 2, 3 …). `submitScore` ([sb.js](js/sb.js)) keeps one send in flight per `qteType` carrying the highest score so far, treats a score as sent only once the server accepts it, and retries (`SCORE_RETRY_MS`) anything that fails or that arrives before a session is armed. Never restore the old shape — one unordered RPC per new high, with a score marked as sent before the server saw it, is how a run that reached 31 left the board holding 2.

**Verified runs** (owner's design, 2026-09-22). A score counts only with a run the server started and a log that passes that trainer's check:
- Start: `QteRules.Run.start(type)` ([qte-rules.js](js/qte-rules.js)) asks `start_qte_run` for `{ run, ticket }` — the ticket is an HMAC under a secret seed that never leaves `qte_sessions`. The trainer does not wait for it.
- Play: the trainer logs every target as it is created and every input as it is judged (`run.ev(code, ...)`), plus `P`/`U`/`E`. The browser still picks its own targets, so the checks are about how the run was played.
- Submit: `sb.js` sends ticket + log to the `bright-service` edge function, which runs `QteRules.check` and hands the verdict to `qte_accept_run` (service_role only): invalid → rejected; too accurate / too fast / too lucky, or far above the record → held (`score_reviews`); otherwise posted by itself. Re-sends of a growing log are spaced by `VERIFIED_GAP_MS`.
- One rules file, two places: `js/qte-rules.js` = the core, then one `// ==== qte-rules part: <id> ====` section per trainer; `supabase/functions/_shared/qte-rules.js` must be byte-identical (a test checks) and the function redeployed after any change (`supabase functions deploy bright-service`). Bump `RULES_VER` when a check changes what it accepts.
- Each trainer has its own suite: `node tools/qte/tests/<id>.test.js` (honest-player simulation, forgeries, the real IIFE in a fake DOM); `tools/ai/test.js` runs all seventeen. `tools/qte/harness.html?t=<id>&comp=0&target=5` plays the real page with `tools/qte/bots/<id>.bot.js` and checks every submit — it needs real animation frames (a visible tab, or headless Chrome), and `tools/qte/notes/<id>.md` records each check's thresholds and known limits.
- Changing a trainer's gameplay means changing its check in the same commit; a log the check rejects is a lost score. Runbook and SQL: `supabase/qte-verified.sql`, then deploy `bright-service`, push, then `qte-verified-step2.sql` (closes the old `submit_score`).

### Adding a trainer — every touchpoint

Missing any one of these fails quietly:

1. `index.html` — tab button in `#qte-group-old`/`#qte-group-new`, panel `#qte-panel-<id>` (`switchQteTab` finds the hooks by name: `sword-new` → `_onSwordNewQteShow` / `Hide`)
2. `js/qte.js` — the IIFE, starting a run with `QteRules.Run.start('<id>' + (comp ? '-comp' : ''))`, logging its targets and inputs, submitting with `run.submit(v)`
2b. `js/qte-rules.js` — a `// ==== qte-rules part: <id> ====` section registering its `check`, copied to `supabase/functions/_shared/`; a suite in `tools/qte/tests/`, a bot in `tools/qte/bots/`, and an entry in `tools/qte/tests/_heads.json`
3. `css/qte.css` — panel styles; `css/mobile.css` for any touch controls
4. `js/sb.js` — add the id to `QTE_TYPES`, `_ALL_QTE_TYPES` (both plain and `-comp`), and a `QTE_LABELS` entry if the label differs from the id
5. `js/matchmaking.js` — an entry in `QTES` with `{ id, label, group, hook }`
6. Bump the `?v=` on every file touched

Shared trainer contract: separate casual/competitive bests (`alb:<id>-hs` / `-hs-comp`), `updateHs` routing to `window._qteMatch.report()` during a match, failures routing to `_qteMatch.fail()`, and listeners for `alb-scores-reset` / `alb-mode-changed`.

### Two systems every trainer gets for free

- **`core.js` ping sim** intercepts QTE keys in the capture phase and re-dispatches them after `window._albPing` ms.
- **`qte-guard.js`** inspects the same events for macro signatures (synthetic, robotic rhythm, impossible burst, identical hold times) and withholds leaderboard submissions while flagged.

Both work on any trainer that listens for real `keydown`/`keyup` on `document`. A consequence worth knowing: **synthetic `KeyboardEvent`s are blocked by design** — which is why `tools/qte/harness.html` drops `qte-guard.js` to let its bots play (the guard is not the boundary; the server's check is). The one exception is the ping simulator's own delayed copy, which core.js remembers in a private WeakSet (`window._albIsPingCopy`, taken once by the guard at load): the guard ignores those (it already measured the real key on the way out), because otherwise switching the ping bar on blocked every key *and* withheld the player's scores for two minutes.

## Lost Lore (daily trivia)

`#page-lore`, since 2026-12-23. Seven prompts a day, 30 seconds each; the first right answer counts and pays 10-100, more the less known it is. `js/lore-data.js` holds the questions and rules (no DOM, also runs in node), `js/lore.js` the page, `css/lore.css` its styles.

- **Answers come from the site's own data** (`gearItems`, `classMoves`, `BOSS_DATA`, `_ENC_ITEMS`, ...), so a content update adds answers by itself. A prompt with fewer than 6 answers is dropped. The encyclopedia exports `_ENC_BOSS_MOVES` and `_ENC_STATUSES` for it.
- **Rarity starts as an estimate**: `fame` comes from each entry's data plus the `KNOWN` list, and `points()` ranks a prompt's own pool by it. The server then moves the points towards what players really answered (`lore_points`: half and half at 30 right answers, counting only days up to two days back, so a day's points never change while it is played).
- **The daily game runs on the server** (`supabase/lost-lore.sql`), so nobody can see a question early. `lore_next` opens one round at a time and starts its clock; `lore_answer` settles it (30 seconds plus 3 for the connection, first answer stands), prices it and only then says what is rare; `lore_board` counts finished games. `lore_deal` draws the day's seven with the database's cryptographic randomness the first time somebody plays that day. The browser sends an answer's name, never points. No lore table or helper is reachable through the API, and every path answers with a status. It needs a login; everyone else gets practice, which is dealt and priced in the browser (`L.random`, `L.points`) and never saved or sent.
- **Never put a day's questions, or a way to work them out, in a file.** The repo and the site are public. `tools/lore/test.js` checks for it.
- What it cannot stop: looking an answer up inside the 30 seconds, and a player telling others the day's questions after playing.
- Setup: `lost-lore.sql`, then `lost-lore-book.sql` (generated: questions and answers), then `gdpr-erase.sql`. Until they have run the page offers practice only.
- **After a content update** run `node tools/lore/book-sql.js`, then `node tools/lore/test.js` (fails while the book SQL is stale; `--dump` prints every prompt with its points), and have the owner run `lost-lore-book.sql` in Supabase together with the push. Until then `lore_answer` answers `changed` to answers only the site knows, and the page asks the player to refresh.
- `node tools/lore/sql-test.js <path to @electric-sql/pglite>` plays games against both SQL files in a throwaway Postgres.

## Game data — where content lives

Arcane Lineage updates mean bulk content edits. The expensive part is not editing, it is finding every place one item ripples to. **Game data is not in one place**, and some of it is not even in a `js/` file:

### Gear instances (tier / stat points / traits)

A gear's tier, allocated stat points, and traits describe **a player's copy** of
an item, not the item — so none of it lives in `gearItems`, which stays the base
stat table. A new gear needs no tier data at all.

The shape is `{ tier, shape, stats:[…], traits:[…] }`, defined once in
`js/builder.js` under `§ GEAR TIERS & TRAITS` and consumed in three places: the
builder's four slots, the share-link encoder, and `bank.js` gear rows.

**A tier does not grant loose points.** It grants one of a fixed set of shapes,
and you choose which stats receive the shape's fixed values (`GEAR_TIER_SHAPES`):

```
T0 {0}   T1 {2}   T2 {3}|{1,1}   T3 {4}|{2,1}
T4 {5}|{2,2}      T5 {6}|{3,2}   T6 {9}|{5,3}|{2,2,2,2}
```

Mono puts everything on one stat, Duo splits across two, T6 alone offers a Quad.
The stats in a shape must be **distinct** — the changelog is explicit that a Duo
cannot be `{Strength, Strength}` — so no stat receives more than one value. In
game the stats are rolled at random; here the user picks them, because this is a
planner. `inst.stats[i]` names the stat receiving `shape[i]`.

**Artifacts and weapons use the same model.** `SPEC_GEAR`, `SPEC_ARTIFACT` and
`SPEC_WEAPON` are the only place the kinds differ: gear renders 3 trait slots
with the third locked, artifacts render 2 with both usable and filter out
`gearOnly` traits, and weapons render **none** and stop at **T4**. Pass the
config to `makeGearInstance` / `clampGearInstance` / `renderGearSpec` /
`specSetTier` / `specSetTrait`; omitting it defaults to gear. The changelog's
"ten copies is the absolute ceiling" is 4 gears x 2 + 1 artifact x 2 — weapons
add none, having no traits.

### Fixed gear (no tier, no traits)

Some gears are exactly what they are: they grant their **base stat block** from
`gearItems` and nothing else — no tier roll, no traits. `FIXED_GEAR` lists them
by name; currently just **Narthana's Leaf**, so adding another is a one-line
change.

`SPEC_GEAR_FIXED` is `slots: 0` plus `maxTier: 0, hideTier: true`, which leaves
the editor with nothing to draw at all. `renderGearTierBox()` therefore prefixes
the box with a "Fixed item — no tier or traits" note, so an empty box reads as
intentional rather than as controls that failed to render.

Stale values are cleared in **two** places, because either alone leaves a hole:
`setGearInstances()` clamps against `specForGearName()` on load, and
`renderGearTierBox()` re-normalises tier, shape, stats and traits when the slot
is drawn — that second one catches switching an already-rolled gear into a fixed
one, which would otherwise keep its values alive and pack them into a share link.
`gearStatContributions()` independently zeroes the allocation rather than
trusting the instance. Verified: a payload claiming T6 **and** two traits on
Narthana's Leaf is stripped to base `arc 2 / end 2`.

Its Details row is labelled by name alone, with no `· T0`.

`bank.js` mirrors the list as `BK_FIXED_GEAR` for the same reason it mirrors
`BK_TIER_SHAPES` — the standalone popout runs without `builder.js`. A fixed gear
keeps its per-instance row and delete button but gets no Edit toggle; note the
guard sits on the *button*, not the `bkIsGearEntry` branch, or the row would fall
through to the quantity stepper that gear must never have.

### Weapon tiers

Only five weapon families roll tiers: **Dragon, Blight, Sun, Sandstone,
Primordial** (`TIERED_WEAPON_SERIES`), plus the three shields from those same
families (`TIERED_OFFHAND_NAMES`, listed by name because `offhandSeries` groups
everything under a flat `"Shields"` key). Every other weapon shows no tier box
at all — `.gt-hidden` removes it from the layout, unlike a gear slot, which keeps
its empty box so the four rows don't jump.

- `MAX_WEAPON_TIER` is **4**, so no weapon ever offers the T5 or T6 shapes.
  `specMaxTier(cfg)` is the ceiling lookup; only weapons override it.
- Weapons have **no base stat block** — `weaponBonuses` is percentage-only and is
  applied separately in `updatePecents()`. Everything a weapon adds to the stat
  rows comes from its tier roll, so `baseFor` on a weapon entry returns 0.
- `tieredWeaponNames()` builds its set **lazily**, because `mainWeaponSeries` is
  declared far below `updatePecents()` and is still in its temporal dead zone on
  the first pass at load. It catches the TDZ throw and returns an uncached empty
  set until the data exists — correct, since nothing is equipped that early.

- `TRAIT_SLOTS` / `TRAIT_SLOTS_UNLOCKED` (3 / 2) — the third gear slot renders
  locked. Unlocking it is a one-number change; the encoding already reserves it.
- `gearTraits` holds all 25 traits, five per family (Strength/Endurance/Arcane/
  Speed/Luck). **Trait tiers are 1–2 only** — the changelog says T1 and T2 "are
  the final values". `gearOnly` traits cannot roll onto an artifact.
- The table is **append only** — reordering or removing a trait repoints every
  existing share link, because `_L.trait` is positional.
- `window._gearSpecRender/_gearSpecNew/_gearSpecClamp` are how `bank.js` reuses
  the editor. The bank popout runs without `builder.js`, so it treats them as
  optional and formats its own row labels.
- `gearStatContributions()` is the **only** place gear stats are summed. It
  returns per-item contributions (base stats and tier values separately, plus the
  artifact and any tiered weapons) and has three consumers: `updatePecents()` for
  the total, `_buildStatDetail()` for the Details breakdown, and `getTotalStat()`.
  All three once summed gear independently and silently disagreed the moment tier
  values existed — do not reintroduce a fourth accumulator. Adding a new kind of
  tiered item here makes it reach all three at once; that is the point.
  Entries are tagged `artifact: true` / `weapon: true`, with `slot` `-1` for the
  artifact and `-2 - i` for weapons.
- Bank gear entries are **per-instance**: one row per physical copy, `qty` always
  1, addressed by a `uid`. Entries without a `uid` keep the old name+shard
  identity, so existing banks are untouched.
### What the changelog content does and does not compute

Reference data and stat maths are two different things here. Gear base stats,
gear/artifact/weapon tier values and the crit rework **do** feed the damage
calculator through the stat rows. The following are recorded and displayed but compute
nothing: most stat milestones (Luck 25's crit damage and the STR / ARC 110 damage
perks do compute), most of the Corruption Forms (the Blasphemy Notch, Tyranny's
Condemned and Heresy's Light Force are DMG-calculator switches), the Corrupt
Power gears' spend effects apart from the ones with a DMG-calculator switch
(Crystalline Spike, Blooming Eye, Lucky Horns, Ages Pages), and most of the new
races' and enchants' passives (a few are DMG-calculator controls that do compute,
e.g. Boreas's Frost Stacks, Drauga's Enhanced Bloodlust, and Midas's Luck stacks,
which also reach the Luck row and crit chance).

**The DMG calculator uses the §12 damage formula** ("Part2 New Damage Formula",
since 2026-09-21): every "+X% damage" is ADDED into one Multi sum, and only the
target's statuses and the crit multiply. Per hit:

    main = (Base + Flat) × (1 + ΣMulti / 100) × Affinity × ΠTargetStatus × Crit
    hit  = main + TrueFlat

- `getDmgMulti(m, effType, energyAfter, isCrit)` in `js/builder.js` is the only
  place a hit's sum is totalled (`{ pct, terms, mult }`, `mult` clamped at 0).
  Every damage path reads it through `getOutsideDmgMult(m)` — do not multiply a
  new bonus in after it; add a term. `dmgRowPct` prices one DMG BONUS row (stacks
  summed, never compounded), `getActiveDmgTerms` the switches that are on.
- Terms: the DMG BONUS rows, team buffs (Metrom's Grasp is DoT only and never
  reaches a hit), Overheat, the Blasphemy Notch, the enchant, Shard of Blight,
  Blizzard, STR / ARC 110, energy scaling, Dark Cores, Spirit Awakening (summon
  attacks only), move-innate percentages, Stealth Strike from Invisible (+100,
  that move only) and Empowered Pierce's +50 (crit figures only). Since 2026-10-31 (owner)
  three of these multiply instead of joining the sum: Stealth Strike from Invisible (×2),
  Shadow Form (×1.2) and Shadow Master (×1.3); see `getDmgMulti`. Never read a buff's
  class from its game text.
- Multipliers: `getStatusMultiplier` (Vulnerable, ×1.25 with Crusher; Hexed;
  Fractured; Tyranny's Condemned; the Sinister Gaze reflections), `getBossResMult`,
  and the crit. Flat is Crystalline Spike (`getFlatDmgBonus`); TrueFlat is
  Blooming Eye (`getTrueFlatDmg`), added per hit after the crit. Nothing feeds
  TrueMulti or TrueDR.
- The old per-layer multipliers (`getActiveDmgMult`, `getShardOfBlightMult`,
  `getBlizzardMult`, `getMilestoneDmgMult`) are gone; each is a `…Pct` term now.
  `getEnchantMult` stays only for DeathBeak's proc, which takes the enchant alone.
- Each decision and its source is in `tools/ai/LEARNING.md` "Additive damage".
- The Build AI follows the same formula: `tools/ai/optimize.js` `evaluate` prices
  each figure as `raw × M.dmgMulti(P) × crit + True Flat`, P being one sum of every
  percentage (setup buffs, a move's energy scaling - read from its own
  `energyScaling` data by `K.energyScalingOf`, as the site's `getEnergyBonusPct`
  does, so Carnage and Lightning Crash both count - and a move's own conditional
  bonus such as Stealth Strike's +100 from Invisible, `K.MOVE_CONDITIONAL_DMG`,
  included); the composition helpers are in `tools/ai/model.js` (`dmgMulti`,
  `critOnlyRatio`, `trueFlatDmg`, `trueFlatHits`). Devastating adds to the crit
  multiplier. The test group "the Build AI composes damage the way the site
  does" runs the site's composition on the engine's own terms; `verify.js` gates
  its damage check on `getDmgMulti(...).pct === 0` and fails on "0 compared".

**Damage reduction is an armour formula** (owner, 2026-09-17): DR adds up as
points, and a total takes `100 / (100 + DR)` of a hit, or `2 − 100 / (100 − DR)`
when negative. `drDamageTakenMult()` in `builder.js` and the identical function
in `tools/ai/knowledge.js` are the only implementations; a test proves they agree.
The page keeps showing DR as points (the Block DR tooltip says what they stop),
the Build AI reads a DR total as `1 / drDamageTakenMult(DR)` effective health with
no cap (`(100 + DR) / 100` when DR >= 0),
and the DMG calculator still models no enemy DR.

`races` entries for **Arborivia and Calvariae** were placeholder zeros until
2026-09-10; the owner supplied their base stats from the game (the changelog
never published them), so they now count like every other race.

#### Gear traits

`TRAIT_APPLIES_TO` (`js/builder.js`) lists the traits the page applies to a
readout, and it is currently four: **Conduit** to `nrg-chance`, **Fortunate** to
`crit-chance`, **Preemptive** to `initiative` and **Vital** to max HP.
`equippedTraitTotals()` is the one place they are summed, honouring the trait
table's own `noStack` / `cap` / `gearOnly` rules; fixed gear and locked slots
contribute nothing. Everything else is planning-only — Riposte needs a block,
Cleave a wounded target, Overflow raises a max energy the page does not track —
and the editor now dims those and says so in the tooltip.

**Devastating is deliberately excluded.** It looks like it belongs on the
crit-damage readout, but it was reported as doing nothing in game and that was
never settled, so the page does not apply it while `knowledge.js` still scores
it. Settle the in-game behaviour before changing either.

`model.js` mirrors the four in `TRAIT_SITE_APPLIES` and applies them **inside**
`derived()`, not as an overlay; `traitTotals()` then skips them so nothing is
counted twice. A test asserts the two lists are identical, because a divergence
is otherwise invisible outside a browser. `verify.js` randomises traits, so the
four are diffed against the real page on every run.

### Corruption Forms

`corruptionForms` (Tyranny / Heresy / Blasphemy) plus `CORRUPTION_GENERAL` hold
the mechanics as **reference text only**. The forms are turn-by-turn combat state
— Notch, Mandate, Dark/Light Force, Recoil, Corrupt Power — that this planner
does not simulate, so none of it feeds the stat maths. It renders in the Info tab
beside Gear/Enchant/Artifact, reached by the ⓘ next to the Form picker.

`corruptionPhase` is a display-only what-if: it drives `corruptionStackCap()`
(2 at Phase 0-2, 3 at 3-4, 4 at 5) and nothing else, so it is deliberately kept
out of the build state. In game there is currently no way to raise it — Corrupt
Essence Shards were cut from the update.

### Levelling (changelog §9)

`Max_Lvl` 50, `POINTS_PER_LEVEL` 3 — `getEffectiveTotal()` is `lvl * 3`, counting
from level 1, because the changelog states a level-50 character has exactly 150
allocatable points. Dullahan's extra `floor(lvl/10) * DULLAHAN_POINTS_PER_10_LEVELS`
(4: +20 at level 50, owner 2026-10-06) still layers on top.

`LEVEL_STAT_BONUS_EVERY` is **10**, via the `levelStatBonus()` helper. This file
previously hardcoded `Math.floor(lvl / 5)` in six places. The changelog puts the
+1-to-all at every 10 levels ("~7 in every stat" at level 50 = racial base plus
5), so the interval changed as well as the cap. One constant now, so going back
is a one-line edit rather than six.

Note the stat inputs listen for **`change`, not `input`** — the running `spent`
total only updates on `change`, so scripted tests that dispatch `input` will
silently leave "Points Remaining" stale.

### Stat rework (changelog §9)

`statMilestones` + `STAT_MILESTONE_TIERS` (25 / 60 / 110) render at the bottom of
each stat's Details panel, measured against the total that panel just derived,
with a note that in-fight stat buffs count toward milestones (the DMG calculator
measures them on the buffed `getTotalStat` totals, so a toggled buff can reach one
the panel does not show).

The **Strength and Arcane final milestones** were reworked into damage buffs in
the 2026-09-16 balance patch (they used to be cooldown cuts, listed swapped as
they behaved in game): 110 STR gives Physical moves +20% damage and 110 ARC
gives every other type +20% (the owner's reading from play, 2026-09-17; the
patch notes said "melee" and "ranged"), applied by the DMG calculator as a +20
term of the Multi sum (`getMilestoneDmgPct` inside `getDmgMulti`, § STAT
MILESTONE DAMAGE).
`getMilestoneDmgStat(type)` picks the stat from the move's EFFECTIVE type, so a
move Wicked Crown makes Dark or Boreas makes Ice takes the ARC perk. Stinger
prices its Physical stab and Poison arrows separately. Summon attacks get no
perk: `isSummonAttack(m)` is the one helper for that, shared with the Boreas Ice
conversion in `getEffectiveMoveType` (Arbiter's "Base Move" slot counts as the
player's own). 110 SPD is 15% autododge, which the site only lists. The Build AI
mirrors the rule in `tools/ai/knowledge.js` (`milestoneDmgStat`,
`isSummonSlot`) and reads the converted type through `optimize.js`
`effectiveTypeOf`; a test proves the two sides agree on every move.

Each stat also gained an identity, all at `STAT_IDENTITY_RATIO` (10%) of their
source stat and shown as new items in the derived panel: `block-dr` from STR,
`nrg-chance` from ARC, `initiative` from SPD. Endurance additionally grants
`END / END_HEAL_DIVISOR` (4) to both healing stats. Luck now grants Crit Chance
1:1 and **no longer scales Crit Damage**, which is a flat `CRIT_DMG_BASE` (2x)
plus 1 per higher crit tier; the Luck 25 milestone (+0.1) and flat `crit-dmg`
percentages (e.g. Crystal Sphere's +0.05 in `gearPctBonuses`) add on top. Crit
Fatigue is gone.

**Load-order hazard, learned the hard way:** `updatePecents()` runs at file load,
long before `dmgBonusActive` and friends are declared. Anything it calls must not
touch them — `getTotalStat()` does, so calling it from inside the percent loop
throws a TDZ `ReferenceError` and silently aborts the whole render. The identity
stats therefore reuse values cached in `_statVals` during the same pass (relying
on DOM order: str/arc/end/spd render before the items that read them). Bindings
`updatePecents()` does read (`ivoryNrgStacks`, `midasLckStacks`) are declared
above its module-scope call, and `test.js`'s dead-zone guard watches them;
Overload's `statBuffsActive` toggle and Looter's state are declared far below, so
they are read inside a `try`.

Crit Chance is the same story: it cannot call `getTotalStat('lck')`, so
`updatePecents()` hand-rolls `totalLck` from the same parts. **Keep the two sums
identical** — invested + race + mastery + gear + armour + level + Crystal Stars
+ Coag. Nail, then the multipliers in this order: Looter's kill stacks (Rogue
rm1), Overload's +10% (Lancer cm1, while toggled), Permuth, Ivory, then Midas's
Luck stacks (+5% each, up to 4). The gear and armour terms were missing once, and
because nothing throws, the only symptom was crit builds quietly reading tens of
points low (45 Luck of tier points through Permuth is 63 crit chance — a whole
overcrit tier). The Luck stat row and `_buildStatDetail('lck')` both already
include gear, so any disagreement between them and the Crit Chance readout is
this bug coming back.

### Share-link bit widths — the silent killer

`_packState` writes each item index at a width derived from its list's length
(`_wb(list.length)`). Growing a list past a power of two widens the field, shifts
every field after it, and **invalidates every share link ever generated.** Nothing
fails loudly; users just find old links decode to the wrong build.

`node tools/check-data.js` now reports headroom. As of 2026-08-25 the tight ones
are **marks (1 entry of room)** and **enchants (1)** — Polaris/Octantis/Skyblaze
took enchants from 12 to 15, so a 16th widens the field. Shards have 2,
artifacts 4. Gears sit at 80 with room to 128; races at 19 with room to 32. Adding a single new Mark breaks every existing
link — check before any content update that adds to those lists.

**`gearSeries` is append-only for the same reason.** `_L.gear` is
`Object.values(gearSeries).flat()`, so a gear's position in that structure *is*
its share-link id. Inserting into an existing series shifts every gear after it.
New gears go at the end of the last series, or in a new series appended last —
that is why Withered Grove is at the bottom. Renaming in place is safe (the
index is unchanged), which is how `Crystallized Star` → `Crystalized Star` was
fixed without breaking links.

New appended fields must go at the **end** of the bit stream (the scrolls, gear
instances, corruption form, artifact instance and weapon instances all do, in
that order) so short old blobs read back as zeros. Trait ids deliberately use a
**fixed 8-bit width**, not a derived one, because that list is expected to keep
growing.

The weapon block is next-to-last: 17 bits per slot (tier 3 + shape 2 + four stat
picks x 3), two slots, no trait fields — about 7 base64 chars. Links written
before weapons had tiers run out of bytes there and decode to T0 with nothing
picked, which is exactly what those builds meant. Verified: an old-format blob
decodes byte-identical for every field ahead of the weapon block. Note
`getBuildState()` calls the field **`wti`**, not `wi` — `_packState` already has
a local helper named `wi`.

**`pStat` (Permuth / Venia +40%) is packed last**, 3 bits. It had been produced by
`getBuildState()` and consumed by `loadBuildState()` since Venia was added but was
never written to the blob, so every shared Venia build silently arrived without
its +40% stat buff — a large, invisible discrepancy between the builder and the
link. Old links read 0 = none, which matches what they actually carried.

| Data | Location |
|---|---|
| `races` (name → stat block) | `js/builder.js` |
| `armourItems`, `gearItems`, `markItems`, `enchantItems`, `artifactItems`, `shardItems` | `js/builder.js` |
| `gearSeries`, `gearPctBonuses`, `markMoves`, `artifactMoves` | `js/builder.js` |
| `classMoves` (30 classes, per-move records) | `js/data-class-moves.js` |
| `raceMoves` | `js/data-race-moves.js` |
| `ENC_ITEMS` (495 entries: `[name, type, description]`) | `js/encyclopedia.js` |
| `GEAR_NAME_MAP`, `WEAPON_NAME_MAP` (encyclopedia name → moves key) | `js/encyclopedia.js` |
| `VL_ITEMS` (value list: `[name, category, value, demand]`) | **inline `<script>` in `index.html`** |

The same item is therefore named in up to four places, and **nothing enforces that the spellings agree**. Real drift already in the tree includes `Crystallized Star` vs `Crystalized Star` and `Focussed Mind` vs `Focused Mind` — the item silently loses its moves or its encyclopedia link.

### Before and after any content update

```bash
node tools/check-data.js
```

Cross-references every list and reports items present in one source but missing from another, duplicate entries, races with no move set, and alias-map keys resolving to nothing. Exits non-zero on drift. Run it before starting (to see pre-existing noise) and after (to confirm you added no new drift).

It reads sources by extracting each data literal and evaluating it in isolation — the files touch the DOM at load, so they cannot be `require`d. If a rename breaks extraction the script reports `unreadable` rather than silently passing, so treat that as a failure, not a skip.

### Adding a new item

1. `js/builder.js` — the right `*Items` object, with its stat block
2. `js/encyclopedia.js` — an `ENC_ITEMS` row; add a `GEAR_NAME_MAP` entry **only** if the encyclopedia spelling must differ from the builder's
3. `index.html` — `VL_ITEMS`, if it is tradeable
4. `js/data-class-moves.js` / `data-race-moves.js` — if it grants moves
5. Bump `?v=` on every file touched
6. `node tools/check-data.js`, then `node tools/site/build-pages.js`

New class or race additionally needs a `classMoves`/`raceMoves` key and an `ENC_ITEMS` entry; the checker catches both if missed.

## Guides and other plain pages

`guides/`, `about/`, `contact/`, `help/` and `changelog/` are static HTML, added 2026-12-22 after AdSense rejected the site for "low value content": the app is one address whose text is mostly drawn by scripts, so little of it could be read without running it.

- **Never edit the generated `index.html` files.** The text is in `tools/site/pages/*.html` (JSON settings in the first comment, `{{...}}` for numbers and tables), the tables in `tools/site/tables.js`, the frame in `tools/site/build-pages.js`. `node tools/site/build-pages.js` writes the pages and `sitemap.xml`; `--check` only compares.
- **After a content update** run the build, then read the text around any number that moved: the tables follow the data, the sentences do not. A new race needs a line in `race-notes.json` (the build stops without it). The `plain pages` tests fail while a page is stale.
- **After a balance patch** (a commit that only applies the game's patch, not our corrections): `node tools/site/patch-diff.js <patch date> <commit>`, read what it wrote to `patches.json`, write its section in `pages/balance-history.html`, build. The same file tells saved builds what changed since they were saved.
- `date` in a page's settings is the day its text last really changed. Set it by hand, and never to look fresh.
- **Ads load only on the guides** (`"ads": true`). The app, trainers, sign-in, errors, pop-outs, legal and contact pages carry none: Google allows no ads on screens without content or used for navigation, and the trainers are rapid clicking. `index.html` only names the account in a meta tag. A test enforces it.
- Add a page only when it answers something the others do not. No page per item, no near-copies.
- `css/pages.css` and `js/pages.js` serve only these pages; their stamps are `V` in `build-pages.js`. The pages must read in full without the script.

## Accessibility and look

- **Pop-ups**: `js/dialogs.js` gives every overlay its dialog role, name, focus handling, Tab trap and Escape. A new overlay only needs adding to `OVERLAYS` there.
- **Text colour**: nothing darker than about `#828282` for text on the near-black panels (WCAG AA, 4.5:1). `#444`-`#777` is for borders and decoration.
- **Controls** need a name: a `<label for>`, or `aria-label` where the label also holds the info button. Targets are at least 24px on phones.
- Load failures say so and offer "Try again" (`.load-failed`), never an empty list that reads as "nothing here".
- `tools/site/journeys.js` walks the main journeys in Chromium, Firefox and WebKit with Playwright, with a made-up account and hostile data. A new page or feature gets a flow there.

- **No Content-Security-Policy in a `<meta>` tag.** Chrome then downloads the scripts one after another (3 seconds slower on a phone). Security headers belong in Cloudflare; GitHub Pages cannot send them. Speed tests need a freshly started browser each run, or they hide this.

## Storage conventions

- `alb:*` — builder and QTE state (`alb:autosave`, `alb:<qte>-hs`, `alb:saved-builds`)
- `al-*` — bank and encyclopedia trackers (`al-bank`, `al-venia-tracker`)
- `alb_*` — visitor/consent (`alb_visitor`, `alb_consent_version`)

### Cloud sync pattern

`bank.js` and `saved-builds.js` both sync localStorage to an owner-only Supabase row, last-writer-wins on `updated_at`. Copy this pattern rather than inventing another: a `-meta` key holding `{ owner, syncedAt }`, a `-dirty` flag, a 1.2s debounced push, a pull that adopts only when the server row is newer, re-sync on `alb-auth-changed`, and a ~4s fallback timer for when auth settles before the script loads.

The `owner` field matters: a *different* account logging in must **replace** local data, never merge it, or one user's data leaks into another's account.

## Custom events

`alb-auth-changed` (auth settled — login through the form, logout, session restore), `alb-mode-changed` (casual/competitive toggled), `alb-scores-reset` (admin cleared scores).

## Gotchas

- `player_vaults` is deliberately not named `banks` — ad blockers block REST URLs containing `/banks`. Avoid blockable words in new table names.
- `images/Logo.png` is white-on-transparent and disappears on light backgrounds; the `favicon-*.png` set has black baked in. Use those for anything that renders on an unknown background.
- The load-order comment blocks in `index.html` carry counts ("all 12 QTE trainer IIFEs") that drift as trainers are added. Update them alongside the code.
- Sending user text into `innerHTML` needs `_escHtml` (`saved-builds.js`) or `_sanitizeSummHtml` (`core.js`).
- `index.html` declares `<meta charset="utf-8">` and it must stay first in `<head>`. Without it browsers fall back to windows-1252 and every em-dash in the UI renders as mojibake. GitHub Pages sends the charset in its header, which masks the problem in production while breaking `python -m http.server` locally.

## Build AI (tools/ai)

Before pricing anything new, read `tools/ai/LEARNING.md` - the learning index: verified game facts with provenance, every correction and what it taught, the open gaps ranked by damage impact, and the game-update checklist.

The admin/tester "AI" panel is a local rule-based optimiser, not a model call: no
API, no network. `tools/ai/README.md` is its design doc; read it before touching
anything in the folder.

- **Run the suite**: `node tools/ai/test.js` (minutes). `--only=<text>` runs the
  matching groups/tests; `--strict-golden` fails on soft golden expectations.
  Every new guard is mutation-tested: break the code on purpose and confirm the
  guard fails, then restore.
- **`model.js` mirrors `js/builder.js` to the decimal** and `tools/ai/verify.js`
  (browser console, against the live page) proves it. Anything that is not the
  site's own maths - the owner's rules, assumed uptimes, sustain, stat decay -
  goes in `knowledge.js` or the scorer in `optimize.js`, never in `model.js`.
- **`knowledge.js` is the edit surface**: gear passives, race/class passives,
  capstones, setup moves, boss tactics, marks, the stat-decay rule. Everything
  not priced is reported under "not counted", never silently zero.
- **After a game-data edit**: `node tools/ai/extract-data.js` regenerates the
  snapshot (`ai-data.json`/`.js`); a test fails while it is stale.
- **Cache stamps move together**: `ENGINE_V` in `js/build-ai.js`, every `?v=`
  in `tools/build-ai.html`, and `js/build-ai.js?v=` / `css/build-ai.css?v=` in
  `index.html`. A stale engine dies on the first call into a function the old
  copy lacks.
- **`plan.js` is the write-up contract**: `explain.js` and the panel summary
  both render from the BuildPlan. A future LLM write-up consumes the same
  object and nothing else.
- **`tools/ai/golden/`** holds the owner's community builds as expectations;
  add a build as a new JSON file, no test changes needed.
