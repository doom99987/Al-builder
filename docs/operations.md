# Running the live site

Not published (`_config.yml`). What the repo cannot do for itself.

## Before a push

1. `node tools/ai/test.js`, `node tools/lore/test.js`, `node tools/site/build-pages.js --check`.
2. `node tools/site/journeys.js <playwright>` for anything a visitor can see (its header says how).
3. New SQL in `supabase/` is run in the SQL editor **before** the push that needs it, and an edge
   function is deployed with `supabase functions deploy <name>`.

GitHub runs the same checks on every push (`.github/workflows/check.yml`). They do not hold back the
site: GitHub Pages publishes `main` whatever they say. To make them a gate, work on a branch and turn
on a branch protection rule for `main` that requires them.

## Undoing a bad release

`git revert <commit>` and push; Pages publishes it in a minute or two. Visitors keep an old file for
at most 10 minutes (`cache-control: max-age=600`), and open tabs notice a new `version.json`. The
database is not part of this: a reverted page must still work with the SQL that has been run.

## Security headers (Cloudflare)

GitHub Pages cannot send any and on 2026-12-22 the live site had none. In Cloudflare: Rules, Transform
Rules, a *response header* rule for all incoming requests, each one "Set static":

| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=31536000` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Content-Security-Policy` | `frame-ancestors 'self'; base-uri 'self'; object-src 'none'` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Every journey passes with exactly these on a local server. They stop other sites from framing this one
(tricking a signed-in player into a click). They leave scripts alone: a full script policy would need
the inline handlers in `index.html` rewritten first. HSTS cannot be taken back quickly: a browser that
has seen it refuses plain http for a year.

## Backups

Accounts, banks, saved builds, scores and Lost Lore live only in Supabase. **Look up which plan the
project is on.** Supabase's own answer for the Free plan is that it has no automatic backups
(<https://supabase.com/kb/faqs/platform/free-plan-backups>); Pro keeps seven days.

- By hand, with the Supabase CLI: three dumps (roles, schema, data), as Supabase's guide lists them:
  <https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore>. Copy the commands from
  there: the flags differ between CLI versions. Nobody has run this for this project yet. The files hold
  email addresses: keep them out of this repo and out of shared folders.
- Uploaded avatars are not in a database backup.
- A backup nobody has restored is a guess. Restore one into a spare project once.
- Several tables exist only in the dashboard (CLAUDE.md, "Supabase"). The schema dump is their only copy.

## Secrets

The anon key in the source is public by design. The service-role key, the Stripe keys and the webhook
secret exist only as Supabase function secrets. If one leaks, replace it in the dashboard first and
clean up afterwards.

## Known limits

- The API answers with at most 1,000 rows by default, so the name check at sign-up sees at most 1,000 banned
  names. A ban on an account is also locked in Supabase Auth and does not depend on the list. An old ban that
  recorded only a name has no such lock; it rests on the site's own check when that person signs in.
- Nothing reports a visitor's script error to anybody. Player reports and the checks above are how one is found.
- `js/supabase.min.js` is 2.105.3, copied in by hand. On 2026-12-22 npm listed no known vulnerability for it.
