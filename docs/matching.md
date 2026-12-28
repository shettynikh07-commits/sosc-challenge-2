# Matching and scoring

OpenStart uses deterministic rules, not an AI model. The same profile and repository data produce the same score at a given point in time. Recency-based parts naturally change as days pass, so tests inject a fixed `now` timestamp.

## Profile inputs

A profile has five fields:

| Field | Allowed values | How it is used |
| --- | --- | --- |
| `languages` | One language ID, or `unsure` on its own | Language fit and search query qualifier. |
| `interests` | Up to four interest IDs | Search query topics and interest match. |
| `level` | `first-timer`, `beginner`, `intermediate` | Starter-issue target in beginner fit. |
| `time` | `30m`, `1-2h`, `3-5h`, `5h+` | Codebase-size limit and support expectations in time fit. |
| `goal` | `first-pr`, `learn-git`, `portfolio`, `community` | Which signals matter in goal fit. |

`validateProfile` filters invalid IDs, removes duplicates, lowercases values, and falls back to the demo defaults for invalid level/time/goal fields. Required fields are at least one language (or `unsure`) and at least one interest.

## Step 1: Build GitHub search queries

`buildSearchQueries(profile)` produces at most three queries.

- Start with the language qualifier (for example `language:Python`), omitted when the student chose `unsure`.
- If no interests are selected: use `topic:good-first-issues` and `topic:beginner-friendly`.
- If interests are selected:
  - Add the first search topic of each of the first two selected interests.
  - If exactly one interest is selected, add that interest's second search topic.
  - Append `topic:good-first-issues`, then `topic:beginner-friendly`.
- Deduplicate, collapse whitespace, and keep the first three queries.

Examples:

| Profile | Queries sent to GitHub |
| --- | --- |
| Python + automation + AI & data | `language:Python topic:automation`, `language:Python topic:machine-learning`, `language:Python topic:good-first-issues` |
| Python + automation | `language:Python topic:automation`, `language:Python topic:cli`, `language:Python topic:good-first-issues` |
| Python + no interests | `language:Python topic:good-first-issues`, `language:Python topic:beginner-friendly` |
| Unsure + docs | `topic:documentation`, `topic:docs`, `topic:good-first-issues` |

Each query requests up to 20 repositories from `GET /search/repositories` and is not paginated.

## Step 2: Fetch, pre-rank, enrich, and re-rank

1. Run all queries in parallel and combine the results.
2. Map each GitHub item into the internal repository shape (owner, name, description, language, topics, stars, forks, license, size, push date, archive flag).
3. Before enrichment, set starter issues to `0`, community flags to `false`, README to `null`, and mark enrichment as unavailable. This prevents unenriched repos from receiving credit they have not earned.
4. Deduplicate by lowercased `fullName`, drop archived repositories, score, and keep the top `8`.
5. Enrich each of the eight candidates in parallel:
   - `GET /repos/:owner/:repo/community/profile`
   - `GET /repos/:owner/:repo/issues?state=open&labels=good%20first%20issue&per_page=8&sort=updated&direction=desc`
   - `GET /repos/:owner/:repo/issues?state=open&labels=help%20wanted&per_page=8&sort=updated&direction=desc`
6. Filter out pull requests from issue responses. Deduplicate help-wanted issues against good-first issues by URL.
7. Set `beginnerIssueCount = goodFirstIssues.length + helpWantedIssues.length` and record contributing guide, code of conduct, and README flags.
8. Score the enriched candidates and return at most `10`.

If no queries are produced, no candidates survive, or live fetching fails/rate-limits/times out, the curated snapshot is scored with the same algorithm and returned with `meta.source = "snapshot"`.

## Step 3: The seven scoring dimensions

Weights always total 100:

| Dimension | Weight | Colour |
| --- | --- | --- |
| Language fit | 20 | sky |
| Interest match | 20 | lilac |
| Beginner entry points | 25 | lime |
| Time fit | 10 | coral |
| Goal fit | 10 | pink |
| Project health | 10 | teal |
| Clarity | 5 | sun |

If the student chose `unsure` for language, the language dimension is marked inactive. The final score is then calculated over the remaining active weights and scaled to 100. All other dimensions are always active.

### Language fit (20)

- If the primary repository language matches a selected language, ratio = `1`.
- If the repository has no primary language:
  - a matching selected-language term in its topics gives ratio = `1`;
  - otherwise it is treated as language-agnostic and gets ratio = `0.65`.
- If the repository has a different primary language, ratio = `0`.
- Topic matching is only a fallback when GitHub reports no primary language. A Python topic on a Java-primary repository does not fake a Python match.

### Interest match (20)

- For each selected interest, a match occurs when any of its exact topics is present in repository topics, or any of its keywords appears in the lowercased name, description, or full name.
- Ratio = matched selected interests / total selected interests.

### Beginner entry points (25)

Issue target by level:

| Level | Target open starter issues |
| --- | --- |
| First-timer | 4 |
| Getting started | 3 |
| Building things | 1 |

Formula:

```text
issueRatio  = min(beginnerIssueCount / targetIssues, 1)
docsScore   = 0.20 * hasContributing
            + 0.05 * hasCodeOfConduct
            + 0.15 * (hasReadme !== false)
welcome     = 0.15 if any beginner/good-first/contributions-welcome/hacktoberfest topic exists
ratio       = min(1, issueRatio * 0.45 + docsScore + welcome)
```

A missing README only removes the documentation credit; it is not an automatic rejection.

### Time fit (10)

Each weekly-time option sets a comfortable codebase-size limit in GitHub's reported kilobytes:

| Time | Comfortable size limit |
| --- | --- |
| 30 min | 25,000 KB |
| 1-2 hrs | 60,000 KB |
| 3-5 hrs | 150,000 KB |
| 5+ hrs | No limit |

```text
sizeRatio = 1.0  if size <= limit
            0.6  if limit < size <= 3 * limit
            0.3  if size > 3 * limit

supportRatio = 0.40 * hasContributing
             + 0.35 * (beginnerIssueCount > 0)
             + 0.25 * (hasReadme !== false)

ratio = 0.6 * sizeRatio + 0.4 * supportRatio
```

This rewards compact, well-supported projects for short weekly budgets and stops large codebases from being penalized when a student has several hours. It is a heuristic, not a time estimate for a specific task.

### Goal fit (10)

Each goal emphasises different repository signals:

| Goal | Ratio components (each shown as a decimal share) |
| --- | --- |
| `first-pr` | contributing guide 0.35 + starter issues 0.40 + README 0.15 + code of conduct 0.10 |
| `learn-git` | contributing guide 0.40 + code of conduct 0.15 + README 0.20 + starter issues 0.25 |
| `portfolio` | pushed within 180 days 0.35 + clear project 0.35 + at least 100 stars 0.15 + contributing guide 0.15 |
| `community` | code of conduct 0.35 + contributing guide 0.35 + pushed within 90 days 0.20 + starter issues 0.10 |

"Clear project" means a description of at least 40 characters and at least three topics. Unknown goals fall back to `first-pr` after validation.

### Project health (10)

```text
recencyRatio:
  <= 30 days   -> 1.00
  <= 90 days   -> 0.90
  <= 180 days  -> 0.70
  <= 365 days  -> 0.50
  <= 730 days  -> 0.25
  older/unknown -> 0.00

ratio = 0.55 * recencyRatio
      + 0.25 * (license exists)
      + 0.20 * (not archived)
```

Archived repositories are filtered out before final ranking regardless of score.

### Clarity (5)

```text
descriptionRatio = 1.0 if description length >= 40 characters
                   0.6 if length >= 15
                   0.0 otherwise
topicsRatio      = min(topicCount / 4, 1)
starsRatio       = min(log10(stars + 1) / 4, 1)

ratio = 0.45 * descriptionRatio + 0.30 * topicsRatio + 0.25 * starsRatio
```

Stars are only 25% of a 5-point dimension, so their maximum contribution is 1.25 points out of 100.

## Final score and headline

```text
score = round(100 * sum(ratio_i * weight_i for active dimensions)
                  / sum(weight_i for active dimensions))
score = clamp(score, 0, 100)
```

Headline thresholds:

| Score | Headline |
| --- | --- |
| 82-100 | Strong match |
| 68-81 | Good fit |
| 52-67 | Worth a look |
| 0-51 | Stretch pick |

## Ranking rules

For ranked output:

1. Deduplicate by lowercased full name, keeping the first occurrence.
2. Drop archived repositories.
3. Sort by score descending.
4. Tie-break by most recent push date, then by stars.
5. Prefer licensed repositories. If at least four licensed repositories exist, unlicensed ones are omitted from the result; otherwise licensed ones come first and unlicensed ones fill remaining slots.
6. Slice to the requested limit: 8 for pre-enrichment, 10 for final results.

## Plain-English reasons

`scoreRepository` returns both the numeric breakdown and reason lists.

- Positives can mention the language match, language-agnostic entry, matched interests, starter issue count or welcome topics, contributing guide, license, and recent activity.
- Cautions can mention a different primary language, missing interest overlap, no open starter issues, missing contributing guide, missing license, staleness, missing description, a large codebase relative to the weekly time budget, and a very large codebase for a first-timer.
- Each list is capped at three items so the card stays readable. The mission page and readiness checklist expose more detail.

## Fallback snapshot

The snapshot in `lib/fallback-repos.js` is dated `2026-12-28` and contains 13 repositories. Recommendation fallback ranks the snapshot with the same algorithm. Detail fallback only applies when the requested repository exists in the snapshot; arbitrary names return the GitHub error rather than fabricated data.

Snapshot messages explain why fallback is active: rate limit, timeout/unavailability, empty live search, or not enough usable live results. The UI also displays a "snapshot" pill and snapshot date.

## Determinism and testability

- `buildSearchQueries`, `scoreRepository`, and `rankRepositories` are pure; `rankRepositories` accepts `options.now`.
- Tests cover exact query arrays, high- and low-signal repositories, language mismatch, language-agnostic partial credit, unsure-language rebalancing, missing documents/license, time-budget penalties, goal differences, deduplication, archived filtering, sorting, fallback invariants, and GitHub fallback paths.
- Network orchestration is tested by stubbing global `fetch` to simulate network and rate-limit failures.
