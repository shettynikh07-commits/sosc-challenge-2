# Test plan and verification log

Last verified: 2026-12-28 on Windows with Node v24.19.0, npm 11.17.0, Next.js 15.5.31, React 19.2.9, and Vitest 5.1.2.

## Automated tests

Run:

```powershell
npm run test
```

The suite uses Vitest in a Node environment and does not require GitHub credentials or a browser.

### `tests/profile.test.js`

- Demo profile and every starter pack validate.
- Empty profile returns both required-field errors.
- Null, undefined, primitive, and array inputs are rejected safely.
- `unsure` is valid alone but invalid combined with a language.
- Casing, duplicates, unknown IDs, and caps are normalised correctly.
- `isProfileComplete` mirrors validation.

### `tests/matching.test.js`

- Query building for two interests, one interest, no interests, unsure language, and empty input.
- Strong match scores 95+ with three plain-English positives, no cautions, and all seven dimensions active.
- Language mismatch lowers the score and produces a caution.
- Missing starter issues, contributing guide, and license produce cautions and lower the score.
- Language-agnostic projects receive 65% language credit; a matching selected-language topic fills the gap to 100% when GitHub lists no primary language.
- Unsure language deactivates the language dimension and rebalances to 100.
- A large codebase scores worse for a 30-minute budget than for a 5+ hour budget and generates a time-aware caution.
- The same quiet repository scores differently for `first-pr` and `portfolio` goals (15 vs 85 goal fit).
- Topic and description keyword matching, with and without overlap.
- Deduplication, archived filtering, descending score order, limit handling, and snapshot ranking.
- Relative time and compact-number formatting.

### `tests/auth.test.js`

- Configuration requires all three OAuth variables.
- App origin and redirect URI use request origin or valid `NEXT_PUBLIC_APP_URL`; malformed public URLs fall back safely.
- Session tokens round-trip user data.
- Tampered payload, tampered signature, garbage, missing secret, and wrong secret all return `null`.
- Creating a token without `AUTH_SECRET` throws.
- Sessions expire after seven days using fake timers.
- Minimal user data and public-user fallbacks are normalised.
- OAuth state is random 48-character hex.

### `tests/github.test.js`

- `isValidFullName` accepts normal names and rejects traversal, query strings, missing owners, and extra path segments.
- Network failure on recommendations returns a labelled snapshot with queries and message.
- Rate-limit 403 with remaining 0 returns a snapshot with rate-limit messaging.
- Known snapshot repository detail falls back with a scored snapshot.
- Unknown repository name on fallback does not fabricate data.
- Invalid repository name is rejected with status 400 before any fetch call.
- Every fallback entry has unique, well-formed snapshot data, a license, parseable date, arrays, and a consistent beginner issue count.

### `tests/missions.test.js`

- Mission step sanitization keeps known IDs, removes duplicates and unknown values, and returns canonical `read`, `run`, `pick`, `ask`, `pr` order.
- Progress calculation returns counts, percentage, status, tone, and the next incomplete step for empty, partial, and complete missions.
- Achievement construction covers all six badges and handles zero, partial, and completed progress across multiple repositories.
- Sorting places in-progress missions first, completed missions last, and uses newest-updated order within each group.
- Storage reads migrate legacy arrays to object records, ignore empty/malformed records, and enrich missing metadata from the saved shelf.
- Saving writes canonical steps with repository metadata, preserves metadata on updates, and resets mission progress.
- Guest and signed-in scopes keep mission progress separate on the same browser.

### Latest result

```text
Test Files  5 passed (5)
Tests       52 passed (52)
```

## Production build

Run:

```powershell
npm run build
```

Latest result (after the achievement feature): build compiled, lint/type checks passed, and all routes generated successfully. `/profile`, API routes, and `/repo/[owner]/[name]` are dynamic; `/`, `/how-it-works`, `/compare`, `/results`, `/achievements`, and `/icon.svg` are static.

A rebuilt production server (`next start -p 3102`) returned `200` for `/`, `/how-it-works`, `/profile`, `/results`, `/compare`, `/achievements`, `/icon.svg`, and `/api/auth/status`.

## API smoke checks

A production server (`next start -p 3100`) was exercised with HTTP requests.

| Check | Result |
| --- | --- |
| All page routes return 200, including `/profile?pack=web`, `/results`, `/compare`, and a repository route | Pass |
| `/icon.svg` returns `image/svg+xml` | Pass |
| `/api/auth/status` returns `{ "configured": false, "user": null }` without env | Pass |
| `/api/auth/login` returns 503 JSON with setup hint when unconfigured | Pass |
| `/api/auth/callback?error=access_denied` redirects to `/?auth=cancelled` | Pass |
| `/api/auth/callback` without valid state redirects to `/?auth=unconfigured` when unconfigured | Pass |
| With dummy OAuth env on a second server: `/api/auth/status` returns `configured: true`, login returns 307 to GitHub with `client_id`, encoded callback URL, `scope=read:user`, random `state`, and a 10-minute HTTP-only state cookie | Pass |
| With dummy OAuth env: callback with a mismatched state redirects to `/?auth=invalid` | Pass |
| `POST /api/auth/logout` returns `{ "ok": true }` and clears cookie with max-age 0 | Pass |
| `POST /api/recommend` with empty profile returns 400 and field errors | Pass |
| `POST /api/recommend` with demo profile returns live results and query metadata | Pass (live GitHub, 8 results in about 3 seconds) |
| `POST /api/repo` with `processing/p5.js` returns live detail, issue lists, contributing flag, and score | Pass (about 2.8 seconds) |
| `POST /api/repo` with an unknown name when live returns GitHub 404 JSON | Pass |
| `POST /api/repo` with traversal-like name returns 400 before fetching | Pass |

## Browser-level smoke test

A headless Chrome script (Playwright-compatible API, temporary local test tooling, not a project dependency) verified the full guest flow against the production build.

| Step | Result |
| --- | --- |
| Home renders with hero and preview | Pass |
| Unconfigured GitHub sign-in opens the setup note and closes | Pass |
| How-it-works documents seven signals, time fit, goal fit, privacy, and optional login | Pass |
| Wizard selects Python, Automation, AI & data; preview updates; step count reaches 3/3 | Pass |
| Submitting reaches results and the matching source banner renders. One run used live GitHub data (8 cards); a later budget-limited run used the curated snapshot (10 cards). | Pass |
| Save updates the header count; adding two repositories fills the compare tray | Pass |
| Mission page loads readiness, seven-row score breakdown, and issues; ticking a mission step persists after reload | Pass (live `apache/airflow` and snapshot `public-apis` runs) |
| Returning to results keeps the compare tray; compare page shows two columns and one saved card | Pass |
| Removing the last compare column and clearing the shelf update the UI | Pass |
| Starter-pack deep link pre-fills the profile; demo profile reaches results | Pass |
| Mobile viewport: menu opens with visible navigation; no horizontal overflow on home, results, or profile | Pass |
| Fresh browser context without a profile shows guard states on results and repository pages | Pass |
| No browser console errors, page errors, or failed same-origin requests | Pass |

## Achievement browser smoke test

A second headless Chrome script (same temporary `playwright-core` tooling, run against the development server on `http://localhost:3000`) verified the progress and achievement feature end-to-end.

| Step | Result |
| --- | --- |
| Fresh context opens `/achievements` without a profile and sees the empty state, six locked badges, and starter-pack CTA | Pass |
| Demo profile reaches results with no mission strip on cards; saving and comparing work before any step is ticked | Pass |
| First mission tick updates the mission percentage, results-card mission strip, saved/compare progress, and header earned-badge count | Pass |
| Reload preserves mission progress and achievement count | Pass |
| Ticking a second step shows 40% (2/5) in saved and compare views; `/achievements` shows 60% overall with two badges earned | Pass |
| Completing all five steps shows 100% and `Mission complete`, unlocks a third badge, and updates the dashboard and compare view | Pass |
| Progress on a second repository aggregates correctly: two missions, correct overall ticks/percentage, sort order, and compare updates | Pass |
| Mobile viewport at 390 px: achievements page has no horizontal overflow, header navigation remains reachable, and progress cards stack cleanly | Pass |
| No browser console errors, page errors, or failed same-origin requests | Pass |

Screenshots captured during this run were also opened for visual review: empty/60% mission dashboard, 100% dashboard, mission detail, results card, compare table, and mobile dashboard views.

## Manual test matrix for a human reviewer

| Area | Steps | Expected |
| --- | --- | --- |
| Profile validation | Open `/profile`, click next without choices | Inline language error; cannot advance. Pick a language, continue, click next without interests | Inline interest error. |
| Interest cap | Select five interests | Only four are accepted; a note explains the limit; a selected one can be unpicked to swap. |
| Unsure language | Pick "Not sure yet" as language, add interests, submit | Results load without a language qualifier; score breakdown shows language as skipped. |
| Demo profile | Open `/profile`, click "Try a demo profile" | Demo profile is saved and results load. |
| Starter pack | On home, click "Load this pack" for each pack | Profile opens with a notice; preview matches pack; choices remain editable. |
| Results filters | Toggle "Starter issues only"; change language; sort by recency and stars | Count updates; filtered empty state offers reset. |
| Persistence | Save a repository, add to compare, reload | Header count, save state, compare tray, and tray count remain. |
| Mission persistence | Tick steps on a repository mission; reload; use "Reset mission progress" | Progress survives reload until reset. |
| Achievement progress | Tick one step, then all five steps on a mission; open `/achievements` | Overall percentage and per-repo card update; `First step`, `Halfway hero`, and `Mission complete` unlock as thresholds are reached; header badge count matches earned badges. |
| Achievement surfaces | Start or tick missions on two repos; check results, saved shelf, and compare table | Each surface shows the same mission percentage/steps as `/achievements`; compare includes a `Mission progress` row. |
| Achievement scope | Sign in, tick a step, sign out; then sign back in | Guest and signed-in mission progress are separate; switching scope changes the dashboard and badge count. |
| Compare limit | Try to add a fourth repository while three are in the tray | Message explains the three-item limit. |
| Compare/shelf independence | Remove a saved repository from the shelf while it is in compare | It leaves the shelf but stays in compare until removed by the column close button. |
| OAuth unconfigured | Click "GitHub sign in" with no keys | Setup note appears; `/api/auth/login` returns 503. |
| OAuth configured | Add the three OAuth variables, restart, sign in | Redirects to GitHub; callback returns to `/?auth=success`; avatar/login appear; shelf scope changes to `user-<login>`; sign out restores guest view. |
| OAuth cancel | On GitHub, cancel authorization | Returns to `/?auth=cancelled` with guest state. |
| Network loss / fallback | Stop network access or exhaust API budget, then request recommendations | Snapshot banner, snapshot pill, date message, and results still render. |
| Bad API input | POST invalid JSON, empty profile, or invalid repository full name | 400 JSON; no stack traces. |
| Keyboard and focus | Tab through header, wizard, cards, and mission controls | Controls are reachable with visible focus; menu closes after navigation. |
| Narrow viewport | Use 360-390 px width on all main pages | No horizontal page overflow; compare table scrolls inside its container. |

## Not yet verified end-to-end

- Live GitHub OAuth token exchange and `/user` fetch with real `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `AUTH_SECRET` values. Redirect construction, state cookie handling, invalid-state rejection, signed-session helpers, and unconfigured behaviour have been tested; only the real GitHub authorization round trip remains unverified.
- A real deployment environment (custom domain, HTTPS callback, production host environment variables).
- Dedicated screen-reader testing and browsers other than Chrome.
- Load, concurrency, and long-running cache behaviour.

## Dependency audit

`npm audit` reports two advisories (one high, one moderate) in the PostCSS version bundled through Next.js 15. The suggested automated fix is a breaking upgrade to Next.js 16, so it was not applied before submission. Revisit after the deadline and test the app on the latest supported Next.js release.
