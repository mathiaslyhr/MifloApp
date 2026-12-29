# Miflo

React Native (bare, iPhone-only) football party-games app. Football data lives in `src/data/football/`, games in `src/games/`, Supabase backend under `supabase/`.

## Editing game data (players, clubs, managers, questions)

Game content ships over the air: installed apps pull it from Supabase Storage, no App Store build needed. **The last step of ANY data edit is always:**

```
git commit …          # publish refuses uncommitted data
npm run data:publish  # validates + uploads; live for users in ~1 minute
```

Never finish a player/club/manager/question change without running (or, if the session cannot run it, explicitly reminding the user to run) `npm run data:publish`.

**On a phone, or anywhere without a Mac:** don't run publish at all. Commit the
data change **to `main`** and `.github/workflows/publish-data.yml` publishes it
(sorts footballers, regenerates schedules, commits that back, then publishes).
Committing to a `claude/…` branch publishes NOTHING and fails silently — the
trigger only watches `main`, so push to `main` or open a PR and merge it.

## Code fixes need an app build (not OTA)

Only the football **dataset** (players/clubs/managers/questions) ships over the
air via `data:publish`. Changes to **logic** (`repository.ts`, game engines,
UI) reach users only through an App Store build — `data:publish` will report
"nothing to publish" for them.

The `leagueTitle` matcher fix (Franck Ribéry showing as a Serie A winner) was
merged in `badb03e` and shipped in **1.0 (21)**, 2026-07-16. Nothing pending.

Hard rules for data edits:

- **Never rename or delete an existing footballer `id`** (`'Surname, First'`). Ids are permanent tags used by the Scout schedule, online rooms, and saved progress. Wrong display name? Fix the `name` field, keep the `id`.
- **Art can ship OTA now (since 1.0 (22), live-verified 2026-07-18).** Flags, crests, and portraits ride the pack via its `remoteArt` section: bundled art stays the instant/offline path, anything a binary lacks streams from Supabase. To add art for a new country/club, register a source so `data:publish` can fetch + upload it — a `COUNTRY_ISO` (flag) or `CLUB_SLUG` (crest) entry in `scripts/lib/art-sources.js` — then publish. **The source must actually resolve** (crest slug at the footylogos R2 bucket, flag ISO at flagcdn); publish hard-fails on a 404, and there is NO "blank crest" state — a club with no resolvable art fails both the publish gate and the on-device pack validator (which rejects the WHOLE pack). Caveat: OTA-only art only renders on installs running the enabling build (22+); older installs reject the pack, so only publish OTA-only art once the audience is on 22+. Optionally fold OTA art into the bundle later (`npm run assets:flags` / `assets:logos` before a build). Full recipe + gotchas: `memory/ota-art-remote.md`.
- **Players live in three places** (one entry format, joined into `FOOTBALLERS`): `footballers.ts` and `moreFootballers.ts` hold everyone a question or a daily can be about; `deepCuts/<letter>.ts` holds ~11,400 squad players tagged `deep-cut` (valid guess/answer, never the subject). Search them all before adding: `grep -rn "Surname" src/data/football`. Split because TypeScript cannot check one array much longer than `footballers.ts`.
- **Teammates = at least one match on the pitch together (even one minute).** A club spell's optional `played` lists the half-years he actually played there (`2015` = Jan–Jun, `2015.5` = Jul–Dec; `[start, end, …]`, odd length = still open, `[]` = never played). Omit it for an ordinary summer-to-summer stay; set it for a January move, a loan away mid-spell, or a player who never got on the pitch. When you change a spell's `from`/`to`, update its `played` too. Two goalkeepers never count as teammates.
- Keep the player files sorted by id: `node scripts/sort-footballers.mjs` after bulk additions (sorts all of them, fails on a duplicate id).
- `golden-boot` means the **European Golden Shoe** only, never a league's or a World Cup's top scorer.
- **Placeholder crests:** clubs in `STAGED_LOGOS` (`scripts/lib/art-sources.js`) have no crest at footylogos and ship a neutral shield from `scripts/staging/logos/<clubId>.png`. Got the real crest? Overwrite the PNG (96×96, transparent).
- **Player portraits**: when the user wants to generate/cut player images ("I'm going to start the images now"), follow `docs/portrait-batches.md` — 16-player ChatGPT sheets cut by `tools/art/slice-sheet.mjs grid16`, shipped OTA via `scripts/staging/portraits.json` + `data:publish`.
- **Check before adding — never create a second entry for an entity the data already knows.** Before adding a footballer, club, or Top Bins answer, search for it under other spellings (player surname; club short/long forms — 'Brøndby' vs 'Brøndby IF', 'Gladbach' vs 'Mönchengladbach'). If a similar entry exists, that IS the entry: extend it instead of adding a new one. A Top Bins answer that exists in the dataset must use the dataset's exact spelling as `name` (variants go in aliases) — otherwise the club shows up twice in the type-ahead. Tests enforce all of this (`integrity.test.ts`, `lists.test.ts`), so a duplicate fails `data:publish`; fix the duplicate rather than the test.
