# Cleary JUCO Home Base

The 2027 JUCO recruiting board for Cleary University Baseball. Coaches only.

Live at https://keeganbeckstrom-cu.github.io/cleary-juco-hub/

**No player data is in this repo.** The page opens to a sign-in. After a Cleary PDP coach account
(`profiles.role = 'coach'`) signs in, data loads from the PDP's Supabase project:

| Where | What |
|---|---|
| Private bucket `juco-hub` | Player, program and roster files (`players.json`, `teams.json`, ...) |
| Table `juco_hub_rows` | Staff entries: board stages, notes, contacts, evaluations, roster plan, JUCO coaches |

Row-level security enforces the same coach rule on every read and write (`supabase/juco_hub.sql`, run once).

Never commit data files here: they include paid Prep Baseball Report numbers and staff notes.

## Updating

- **Data:** sign in, scroll to the bottom, **Load new data files**, pick the new `.json` files, reload.
- **Pages:** `hb-*.js` and `hb.css` come from the Claude version of the Hub. `runtime.js` runs them outside Claude; `login.js` is the sign-in.
