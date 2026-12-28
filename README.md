# OpenStart

OpenStart is a student-first open-source repository finder. It turns a short profile into a ranked shortlist of beginner-friendly GitHub repositories, shows the reasons behind every score, and turns a saved repository into a concrete first-contribution mission.

The app is guest-first: it works without an account, keeps profile and shelf data in the browser, and uses only public GitHub data. GitHub login is optional and fully implemented for deployments that add OAuth credentials.

## The problem it solves

GitHub search is useful when you already know what to look for. Students often know what they enjoy coding but not which repository is a realistic first step. OpenStart adds the missing layer:

- A three-step profile for language, interests, experience level, weekly time, and goal.
- Explainable rule-based scoring instead of an opaque recommendation feed.
- Readiness signals such as starter issues, contributing guides, and licenses.
- A small first mission that moves a student from "saved" to "started".
- A clearly labelled curated snapshot when GitHub's live API is unavailable or rate-limited.

## Features

- Landing page with starter packs and an interactive-looking product preview.
- Three-step profile wizard with validation, live preview, starter-pack deep links, and a demo profile.
- Live recommendations from the GitHub REST API with deterministic scoring and plain-English reasons.
- Filters for starter issues and language, plus sorting by match, recency, or stars.
- Repository mission page with readiness checklist, open good-first and help-wanted issues, score breakdown, and a five-step mission checklist.
- Self-reported mission progress shown as a percentage on missions, results cards, the saved shelf, and the compare table, plus an `/achievements` dashboard with six milestone badges and a header badge count. Progress is stored per browser and per login scope; it is not an automated check of commits or pull requests.
- Browser-local saved shelf and up to three side-by-side compare columns.
- Optional GitHub OAuth login with signed, HTTP-only session cookies and no token storage.
- Curated 13-repository fallback snapshot dated 2026-12-28 with visible snapshot labelling.
- Responsive layout, keyboard-friendly controls, visible focus states, and reduced-motion support.

## Quick start

Prerequisites: Node.js 20 or newer and npm.

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

No environment variables are required for the full guest experience. To configure optional services, copy the example file and edit `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | No | Public origin for metadata and OAuth callbacks. Defaults to the request origin. Use `http://localhost:3000` locally. |
| `GITHUB_TOKEN` | No | Server-side token that raises GitHub API rate limits. Public data only; no scopes are needed. Never expose it with a `NEXT_PUBLIC_` prefix. |
| `GITHUB_CLIENT_ID` | For login | GitHub OAuth App client ID. |
| `GITHUB_CLIENT_SECRET` | For login | GitHub OAuth App client secret. Stays on the server. |
| `AUTH_SECRET` | For login | Long random secret used to sign the session cookie. Generate one with `openssl rand -base64 32` or a password manager. |

### Optional GitHub login

1. In GitHub, go to **Settings -> Developer settings -> OAuth Apps -> New OAuth App**.
2. Set the homepage URL to `http://localhost:3000` and the authorization callback URL to `http://localhost:3000/api/auth/callback`.
3. Add `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`, and `NEXT_PUBLIC_APP_URL` to `.env.local`.
4. Restart `npm run dev` and click **GitHub sign in**.

Use the same callback URL that the app derives from `NEXT_PUBLIC_APP_URL`, and register the production callback URL on your deployed domain when hosting.

Without those three login variables, the app stays in guest mode. The sign-in button opens a short setup note, `/api/auth/status` reports `configured: false`, and `/api/auth/login` returns a clear `503` JSON response.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create a production build. |
| `npm start` | Serve the production build. |
| `npm run test` | Run the Vitest suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |

## How recommendations work

OpenStart uses seven transparent signals. The weights sum to 100; if a student chooses "Not sure yet" for language, the 20-point language slice is skipped and the remaining weights are scaled back to 100.

| Signal | Weight | What it rewards |
| --- | --- | --- |
| Language fit | 20 | Primary language matches the chosen language; language-agnostic projects get partial credit. |
| Interest match | 20 | Share of chosen interests found in topics, name, or description. |
| Beginner entry points | 25 | Good-first/help-wanted issues, contributing guide, README, code of conduct, welcome topics. |
| Time fit | 10 | Codebase size that fits the weekly time budget, plus supporting docs and starter issues. |
| Goal fit | 10 | Signals aligned with first PR, learning Git, portfolio, or community. |
| Project health | 10 | Recent pushes, an open-source license, and a non-archived repository. |
| Clarity | 5 | Clear description, useful topics, and a small star signal. |

Ranking is deterministic: deduplicate by repository name, drop archived repositories, sort by score then recency then stars, and prefer licensed projects. Live results come from GitHub search and are enriched for the top eight candidates; final results return at most ten repositories.

The full formulas, query construction, ranking rules, reasons, and limitations are documented in [docs/matching.md](docs/matching.md).

## Reliability and fallback

- Search responses, enrichment data, and repository details are cached in memory with short TTLs (5, 15, and 10 minutes).
- Only the top eight candidates are enriched, which limits API calls.
- If GitHub fails, times out, or hits a rate limit, recommendation and detail requests fall back to the curated snapshot in `lib/fallback-repos.js`.
- The interface always labels snapshot data and shows the snapshot date. It never presents fallback data as live.
- Enrichment failures such as a missing community profile or missing issue labels degrade gracefully where possible.

## Privacy

- Profile, saved shelf, compare tray, mission progress, and achievements live in `localStorage`. There is no application database.
- Guest data is stored under a `guest` scope. After OAuth login, shelf data and mission progress are keyed by the GitHub login (`user-<login>`), so guest and account data stay separate on the same browser.
- OAuth requests only the `read:user` scope.
- The GitHub access token is used once to read the public profile during callback, then discarded. It is never written to storage or sent to the browser.
- The session cookie contains a signed public profile payload (login, name, avatar URL, profile URL, issue time) and expires after seven days.

## Project structure

```text
app/
  page.js                     Landing page
  profile/page.js             Profile wizard wrapper and starter-pack lookup
  results/page.js             Recommendation client
  repo/[owner]/[name]/page.js Mission page wrapper
  compare/page.js             Saved shelf and compare board wrapper
  achievements/page.js        Mission progress and badge dashboard
  how-it-works/page.js        Scoring recipe, privacy, OAuth setup, FAQ
  globals.css                 Full responsive visual system
  api/recommend/route.js      POST profile -> ranked repositories
  api/repo/route.js           POST repo name + profile -> scored detail
  api/auth/*/route.js         Status, login, callback, logout
components/                   Header, footer, wizard, cards, mission, compare, achievements views
lib/
  taxonomy.js                 Languages, interests, levels, time, goals, starter packs
  profile.js                  Profile validation and normalisation
  matching.js                 Queries, scoring, reasons, ranking
  github.js                   GitHub REST client, cache, enrichment, fallback
  fallback-repos.js           Curated snapshot
  storage.js                  localStorage helpers, scopes, and mission persistence
  useRepoLists.js             React hooks for saved/compare lists
  useMissions.js              React hook for mission and achievement state
  missions.js                 Mission steps, progress, status, and badge logic
  auth.js                     Signed sessions and OAuth helpers
tests/                        Vitest suites
docs/                         Architecture, matching, test plan, demo script
```

## Testing

```powershell
npm run test
npm run build
```

The Vitest suite covers profile validation, query building, every scoring dimension, language/time/goal edge cases, ranking, formatting, fallback data invariants, GitHub fallback behaviour, session signing, tampering, expiry, OAuth configuration helpers, and mission progress, badge aggregation, legacy migration, and scope-separated persistence. See [docs/test-plan.md](docs/test-plan.md) for the automated and manual test matrix and the verification log.

## Known limitations

- Data is per-browser only. Login changes the local shelf and mission scope and greets the user; it does not sync shelves or achievements across devices.
- Mission progress and badges are self-reported checklist ticks stored in the browser. They do not verify commits, pull requests, or repository activity.
- Time and goal fits are transparent heuristics based on codebase size and repository metadata, not an estimate of actual task duration.
- Scores use GitHub metadata and labels. A "good first issue" is not guaranteed to be unclaimed, easy, or still relevant.
- The fallback snapshot is fixed at 2026-12-28 and can become stale; the UI displays that date whenever snapshot data is used.
- The guest GitHub API budget is limited. A server-side `GITHUB_TOKEN` raises it; caching and snapshot fallback keep the app usable without one.
- `npm audit` reports advisories in Next.js 15's bundled PostCSS dependency. The automated fix is a breaking upgrade to Next.js 16, which was not applied before submission.
- Automated browser verification was performed with headless Chrome. A dedicated screen-reader and cross-browser audit is still recommended.

## Documentation

- [Architecture](docs/architecture.md)
- [Matching and scoring](docs/matching.md)
- [Test plan and verification log](docs/test-plan.md)
- [Demo script](docs/demo-script.md)

## Tech stack

Next.js 15 App Router, React 19, plain CSS, Fontsource variable fonts (Fraunces and Plus Jakarta Sans), GitHub REST API, and Vitest. No database, no paid API, and no AI service.
