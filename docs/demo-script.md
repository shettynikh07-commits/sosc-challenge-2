# Demo script

Target length: 5 minutes. A short version for a 2-minute check is at the end.

## Before the demo

1. Open a terminal in the project folder.
2. Run `npm install` if `node_modules` is missing.
3. For a stable demo, run `npm run build` then `npm start`. For live editing, run `npm run dev`.
4. Open `http://localhost:3000` in Chrome or Edge.
5. Optional: add `GITHUB_TOKEN` to `.env.local` to reduce the chance of GitHub rate limits.
6. Optional: add the three OAuth variables to show real GitHub sign-in. Without them, the login button still demonstrates the setup note.
7. Clear site data for `localhost:3000` if you want a clean first-run state. Use a normal browser window so saved shelf, mission, and achievement persistence can be shown.
8. Have a backup plan: the app falls back to the curated snapshot automatically. If GitHub is slow, say that the fallback is part of the design.

## Demo flow

### 0:00-0:35 — The problem and the product

Open `/`.

Say:

> GitHub search is great when you already know the repo you want. Students usually know what they enjoy coding, but not which project is a realistic first step. OpenStart turns a one-minute profile into a short, explainable shortlist and then gives a concrete first mission.

Point out the hero preview is labelled demo data, the three starter packs, and the seven-signal promise.

### 0:35-1:15 — Build a profile

Click **Load this pack** on "The automation tinkerer" or click **Find my starter pack**.

If using the pack:

- The wizard opens with a notice that the pack loaded.
- Show the live preview rail: language, interests, level, time, goal.

Then either click **Try a demo profile** for speed, or walk the three steps:

1. Choose **Python**.
2. Choose **Automation** and **AI & data**.
3. Leave or adjust level/time/goal defaults and click **Show my matches**.

Talking point:

> Nothing is submitted until the final step. Choices stay in this browser, and every answer is editable later.

### 1:15-2:15 — Explainable results

On `/results`:

- Read the source banner aloud: "Live from GitHub" or "Curated snapshot active".
- Open **What we searched** to show the actual GitHub queries.
- Point out the profile chips and the result count.
- Show the first card's match ring and "Why it fits" bullets.
- Point out the "Heads up" column when present; it is intentionally honest.
- Optionally open one **View mission** link and note the readiness signals and score breakdown, then go back to matches.
- Optionally toggle **Starter issues only**, change sort order, or filter by language.

Talking point:

> Every score is rule-based and inspectable. The weights are language 20, interests 20, beginner entry points 25, time 10, goal 10, health 10, and clarity 5. Stars are only a small slice of clarity.

### 2:15-3:15 — Save, compare, mission, and achievements

- Click **Save** on the first result and point out the header count changing.
- Click **Compare** on two results and show the tray: `2/3 repos in your compare tray`.
- Click **Compare now**.
- On `/compare`, show the side-by-side rows: language, interests, starter issues, contributing guide, code of conduct, license, last updated, stars, data source, and **Mission progress**.
- Show the saved shelf below, including its mission progress strip.
- Remove the last column and show the table updating.
- Click **View mission** from a saved card. Tick the first two mission steps and show the percentage (40%), status sticker, and next-step guidance. Reload to show that progress persists.
- Click **All achievements** or **Achievements** in the header. Show the overall percentage, per-repository progress card, completed **First step** badge, header badge count, and the locked badges still to earn. Tick all five steps on the mission if time allows to show `Mission complete` at 100% and the **Halfway hero** and **Mission complete** badges unlocking.
- Mention **Reset mission progress** for clearing a mission.

Talking point:

> Mission progress is self-reported, not an automated check of commits or pull requests. It is stored locally on this browser, appears across missions, results, saved, compare, and achievements, and can be cleared at any time.

### 3:15-4:00 — How it works, fallback, and privacy

Open `/how-it-works`.

- Show the seven-signal recipe and the time/time-budget and goal rows.
- Scroll to the data section and mention the endpoints used: repository search, issues, community profile.
- Mention the curated snapshot dated `2026-12-28`, the in-memory caches, and that the app never disguises snapshot data as live.
- Scroll to the privacy section: local storage, optional login, no token in the browser, `read:user` scope only.

### 4:00-4:30 — Optional GitHub login

If OAuth is not configured:

- Click **GitHub sign in** in the header.
- Show the note explaining the three required variables and the link to the four-step setup.
- Say login is optional by design and the full guest flow works without it.

If OAuth is configured:

- Click **GitHub sign in**, authorize, and show the avatar/username and success message.
- Point out that the saved shelf scope changes to the GitHub login and sign out returns to guest mode.

Talking point:

> Real OAuth is implemented, but the challenge demo does not depend on credentials being present.

### 4:30-5:00 — Mobile and wrap-up

- Open responsive mode at 390 px width.
- Show the hamburger menu opening and closing.
- Show that home, results, and profile do not overflow horizontally.

Close with:

> OpenStart is not trying to be an oracle. It narrows the search, explains why, and gives a student one small next step.

## 2-minute version

1. Home (15 seconds): problem and starter packs.
2. Click "Try a demo profile" or load the automation pack (20 seconds): show preview and three-step flow.
3. Results (35 seconds): source banner, "What we searched", first match's reasons, save one, compare two.
4. Compare page (20 seconds): side-by-side table with mission progress, remove a column.
5. Mission and achievements (20 seconds): tick two steps, show 40% progress and the **First step** badge plus header count.
6. How it works (15 seconds): seven signals, snapshot fallback, privacy.
7. Close (5 seconds): guest-first, optional OAuth, explainable and deterministic.

## Likely questions and answers

**Is this AI?** No. It is deterministic rule-based scoring. Same profile and repository data produce the same score.

**Why is this repo ranked first even though it is famous?** Stars are a small part of clarity; the top rank comes from language, interests, starter issues, guides, health, time, and goal. The breakdown shows exactly which signals contributed. If the repo is large for the selected weekly time, that is shown in the time fit and may add a caution.

**What if GitHub is down or rate-limited?** The app returns a clearly labelled curated snapshot and still uses the same scoring.

**Do achievements prove I contributed?** No. Mission progress and badges are self-reported checklist milestones stored in this browser. The app does not inspect commits or pull requests, and it says so on the Achievements page. The value is helping a student finish the small steps between saving a repo and making a first contribution.

**Does login sync my data?** No. It changes the local shelf and mission scope on this browser and shows the GitHub profile. It does not use a database.

**Does the app store my GitHub token?** No. The access token is used once during callback to read `/user`, then discarded. The session cookie is a signed payload with public profile data and expires in seven days.

**Why "Not sure yet" language?** That dimension is skipped and the other six are rebalanced, so beginners who have not picked a language still get useful recommendations.

**What would you build next?** A deployed database-backed shelf with opt-in sync, more codebase-size nuance such as docs-only projects under time fit, an accessibility audit, and a feedback loop for whether suggested issues were actually good first steps.

## Submission checklist

- [ ] `npm run test` passes.
- [ ] `npm run build` passes.
- [ ] `npm start` serves the app locally.
- [ ] Demo browser has a clean or intentional localStorage state.
- [ ] `.env.local` values, if any, are not committed.
- [ ] README and docs links open correctly.
- [ ] GitHub OAuth callback URL matches the running origin if login is being demonstrated.
