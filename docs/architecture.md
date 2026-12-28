# Architecture

## Overview

OpenStart is a single Next.js App Router application. Server routes handle GitHub requests, scoring, fallback selection, and OAuth. Client components handle the profile wizard, saved shelf, compare tray, mission progress, and achievements. There is no database or external state service: user state lives in `localStorage`, and optional login is represented by a signed HTTP-only cookie.

```text
Browser
  |
  |-- Page requests ------------------------> Next.js App Router pages
  |                                             |-- Static marketing/how-it-works pages
  |                                             |-- Client shells for profile/results/mission/compare
  |
  |-- POST /api/recommend -----------------> validateProfile()
  |                                             |-- buildSearchQueries()
  |                                             |-- GitHub search (up to 3 queries)
  |                                             |-- rank top 8 candidates
  |                                             |-- enrich top 8 (community + issues)
  |                                             |-- rank final 10
  |                                             +-- fallback snapshot on failure/rate limit
  |
  |-- POST /api/repo ----------------------> validate full name + profile
  |                                             |-- GitHub repo detail + enrichment
  |                                             +-- fallback snapshot for known snapshot repos
  |
  +-- GET/POST /api/auth/* ----------------> status / OAuth redirect / callback / logout
                                                |-- signed HMAC session cookie
                                                +-- GitHub /user during callback only
```

## Rendering model

- `app/layout.js` loads local Fontsource fonts, global CSS, the client header, the footer, and a skip link.
- `/` and `/how-it-works` are static server-rendered pages.
- `/profile` is dynamically rendered because it reads the `pack` query parameter and passes a matching starter pack to the client wizard.
- `/results`, `/compare`, and `/achievements` are client-rendered shells. They read browser storage in effects, which avoids hydration mismatches.
- `/repo/[owner]/[name]` is a thin server wrapper around the client `RepoDetail` component. The repository name is passed to `POST /api/repo`; the repository itself is not fetched during server rendering.

## Routes

| Route | Type | Responsibility |
| --- | --- | --- |
| `/` | Page | Hero, demo preview, value propositions, starter packs, calls to action. |
| `/profile` | Page | Wraps `ProfileWizard`; resolves `?pack=<id>` to a curated starter pack. |
| `/results` | Page | Hosts `ResultsClient`, which loads the saved profile and calls `/api/recommend`. |
| `/repo/[owner]/[name]` | Page | Hosts `RepoDetail`, which calls `/api/repo` and manages mission progress. |
| `/compare` | Page | Hosts `CompareClient` for shelf management and side-by-side comparison, including mission progress. |
| `/achievements` | Page | Hosts `AchievementsClient` for overall mission progress, per-repository progress cards, and six achievement badges. |
| `/how-it-works` | Page | Documents the scoring recipe, data sources, privacy, OAuth setup, and FAQ. |

## API routes

| Method and path | Request | Success | Error behaviour |
| --- | --- | --- | --- |
| `POST /api/recommend` | `{ "profile": { ... } }` or a bare profile object | `200 { repos, meta }`; `meta.source` is `live` or `snapshot` | `400` for invalid JSON or invalid profile; `502` for unexpected failures. GitHub failures normally return a labelled snapshot instead. |
| `POST /api/repo` | `{ "fullName": "owner/name", "profile": { ... } }` | `200 { repo, meta }`; `repo.match` contains the score breakdown | `400` for missing/invalid full name or profile; passes through GitHub `404`; `502` for unexpected failures. Known snapshot repos fall back when live fetching fails. |
| `GET /api/auth/status` | None | `200 { configured, user }`; `user` is `null` for guests | Always available; never throws for normal requests. |
| `GET /api/auth/login` | None | Redirect to GitHub's authorize URL; sets a short-lived state cookie | `503 { error, hint }` when OAuth is not configured. |
| `GET /api/auth/callback` | `code`, `state` query params | Redirect to `/?auth=success`; sets session cookie and clears state cookie | Redirects to `/?auth=cancelled`, `invalid`, `unconfigured`, or `error`. |
| `POST /api/auth/logout` | None | `200 { ok: true }`; clears the session cookie | Idempotent. |

All API routes opt out of static caching. Recommendation and detail responses also send `Cache-Control: no-store`.

## Core modules

### `lib/taxonomy.js`

Single source of truth for:

- languages and their GitHub query qualifiers;
- interests with search topics, exact topics, keywords, and accent colours;
- experience levels and their starter-issue targets;
- weekly time options and goals;
- demo profile and starter packs;
- lookup helpers used by pages, scoring, and storage.

### `lib/profile.js`

`validateProfile` normalises untrusted input: trims and lowercases IDs, deduplicates, caps languages at 2 and interests at 4, filters unknown IDs, and only accepts known level/time/goal values. It returns `{ valid, errors, profile }`; the API routes and storage layer both use the normalised profile.

### `lib/matching.js`

Pure functions for query construction, scoring, reasons, and ranking. It has no network access, which makes it deterministic and directly testable. See [matching.md](matching.md).

### `lib/github.js`

Server-only GitHub REST client and orchestration layer.

- Headers include the GitHub API version, a custom user agent, and `GITHUB_TOKEN` when configured.
- Requests use a 9-second abort timeout.
- A `globalThis` `Map` cache survives hot reloads in development and is shared within a server process. Maximum size is 300 entries; expired entries are removed lazily.
- Search cache: 5 minutes. Enrichment cache: 15 minutes. Repository base cache: 10 minutes.
- Candidate search requests per page = 20, with no pagination.
- Only the top eight pre-ranked candidates are enriched, with three requests per candidate in parallel (community profile, good-first issues, help-wanted issues).
- Issue lists exclude pull requests, are limited to eight items per label, and are sorted by most recently updated.
- Help-wanted issues are deduplicated against good-first issues by URL.
- If GitHub is unreachable, times out, or rate-limits, the orchestration returns the snapshot; detail requests return snapshot data only when the repository is present in the snapshot.

### `lib/missions.js`

Pure mission and achievement logic with no browser access.

- Five ordered mission steps: `read`, `run`, `pick`, `ask`, `pr`.
- `sanitizeMissionSteps` accepts only known step IDs and deduplicates them.
- `getMissionProgress` returns `{ steps, completed, total, percent, status, nextStep }`; statuses are `Not started` (0%), `In progress` (20–40%), `Almost there` (60–80%), and `Mission complete` (100%).
- `buildAchievements` evaluates six earned badges across repositories: `first-step` (tick any step), `halfway` (three steps in one mission), `first-finish` (complete one mission), `explorer` (start three repositories), `ten-ticks` (ten total ticks), and `triple-launch` (complete three missions).
- `summarizeMissions` computes overall ticks, completion counts, started repositories, and partial progress toward badges.
- `sortMissionEntries` orders missions by recently updated, then repository name, for the dashboard.

### `lib/storage.js`, `lib/useRepoLists.js`, and `lib/useMissions.js`

Browser-only state layer with defensive reads and event-based updates.

| Key | Contents |
| --- | --- |
| `openstart:profile:v1` | Normalised profile object. |
| `openstart:scope:v1` | `guest` or `user-<login>`. |
| `openstart:saved:v1:<scope>` | Array of `{ repo, savedAt }`, capped at 24. |
| `openstart:compare:v1:<scope>` | Array of repository objects, capped at 3. |
| `openstart:mission:v1:<scope>:<owner/repo>` | Object `{ steps, repo: { fullName, owner, name, avatarUrl }, updatedAt }`. Legacy arrays of step IDs are migrated on read. |

`useSaved` and `useCompare` subscribe to custom same-tab events (`openstart:saved-changed`, `openstart:compare-changed`, and `openstart:scope-changed`) plus the browser `storage` event for cross-tab changes. `useMissions` additionally listens for `openstart:mission-changed`, enriches mission metadata from the saved shelf when needed, and exposes `{ entries, stats, achievements, byRepo, scope, ready, refresh }`. Storage failures are handled without crashing; the mission checklist still works for the current visit if persistence fails. The achievements UI is intentionally self-reported: it reflects ticked checklist steps, not automated verification of commits or pull requests.

### `lib/auth.js`

- `isAuthConfigured()` requires `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `AUTH_SECRET`.
- OAuth state is 24 random bytes encoded as hex and stored for 10 minutes in an HTTP-only cookie.
- Session payloads contain login, name, avatar URL, profile URL, and issue time. They are base64url JSON plus an HMAC-SHA256 signature using `AUTH_SECRET`.
- Verification uses `crypto.timingSafeEqual` and rejects signatures that differ, malformed tokens, missing fields, and tokens older than seven days.
- Cookies are `httpOnly`, `sameSite=lax`, path `/`, and `secure` in production when the app origin is HTTPS.
- The GitHub access token is used during the callback only to request `/user`; it is not stored.

## Fallback data

`lib/fallback-repos.js` contains 13 hand-checked repositories with snapshot date `2026-12-28`. Each entry includes the metadata used by scoring: language, topics, stars, forks, license, size, last push, issue count, issue samples, and community-file flags. Tests assert uniqueness, snapshot source, well-formed names/URLs, license presence, dates, and that issue counts equal the stored sample lengths.

## Error handling and resilience

- Profile and API payloads are validated before any GitHub request.
- Invalid repository names are rejected with a strict `owner/name` pattern before constructing URLs.
- GitHub 403 responses with `x-ratelimit-remaining: 0`, 429 responses, timeouts, and network failures trigger snapshot fallback where data is available.
- Non-rate-limit community/issue enrichment failures degrade to empty values rather than failing the entire recommendation request.
- Client requests show loading skeletons, explicit error states with retry controls, and empty states when no profile exists or filters remove all results.
- A labelled source banner distinguishes live GitHub data from snapshot data on results and mission pages.

## Tradeoffs and limitations

- In-memory caching is per server process. Serverless instances will each keep their own cache.
- `localStorage` keeps private browser state simple but does not sync across devices.
- The snapshot is static; it is a reliability and demo feature, not a live mirror.
- Star counts are only a small part of clarity and are not used as a primary quality signal.
- No database also means no server-side analytics, which is good for privacy but limits usage insight.
- The GitHub token, when set, is server-side only; there is no per-user token or write permission.
