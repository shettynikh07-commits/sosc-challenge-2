import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SCORE_DIMENSIONS } from "@/lib/matching";
import { FALLBACK_SNAPSHOT_DATE } from "@/lib/fallback-repos";

export const metadata = {
  title: "How matching works | OpenStart",
  description:
    "See the scoring recipe, GitHub data sources, privacy choices, and optional GitHub login setup behind OpenStart.",
};

const RECIPE = [
  {
    key: "language",
    label: "Language fit",
    weight: "20%",
    color: "sky",
    text: "Does the repository use the language you picked? If you choose “Not sure yet”, this part is skipped and the other parts are rebalanced. Language-agnostic projects get partial credit, and a matching language topic can fill the gap when GitHub lists no primary language.",
  },
  {
    key: "interests",
    label: "Interest match",
    weight: "20%",
    color: "lilac",
    text: "We compare your chosen interests with the repository’s GitHub topics, name, and description. More of your interests showing up means a higher score.",
  },
  {
    key: "beginner",
    label: "Beginner entry points",
    weight: "25%",
    color: "lime",
    text: "Open good-first and help-wanted issues, a contributing guide, a README, a code of conduct, and beginner-friendly topics all help. First-timers need more entry points than intermediate contributors, so the target changes with your level.",
  },
  {
    key: "time",
    label: "Time fit",
    weight: "10%",
    color: "coral",
    text: "Your weekly time sets a comfortable codebase-size range. A compact project with starter issues scores higher for 30 minutes; bigger projects are fine when you have 3–5 hours or more. Support files still help at every pace.",
  },
  {
    key: "goal",
    label: "Goal fit",
    weight: "10%",
    color: "pink",
    text: "Your goal changes what we look for. First PR favours starter issues and guides; learning Git favours docs and contribution rules; portfolio favours active, clear projects with some traction; community favours a code of conduct, guides, and recent activity.",
  },
  {
    key: "health",
    label: "Project health",
    weight: "10%",
    color: "teal",
    text: "Recent pushes, an open-source license, and a repository that is not archived. A project updated within the last 30 days gets the most credit; a quiet project loses some.",
  },
  {
    key: "clarity",
    label: "Clarity",
    weight: "5%",
    color: "sun",
    text: "A clear description, useful topics, and a community that is easy to find. Stars are only a quarter of this 5-point dimension, so popularity can never outrank fit.",
  },
];

const FAQS = [
  {
    q: "Do I need to know Git or GitHub already?",
    a: "No. You need a GitHub account to comment on issues or open a pull request, but OpenStart works without signing in. The mission checklist starts with reading the README and contributing guide, and the first step can simply be asking a clear question.",
  },
  {
    q: "What exactly is a “good first issue”?",
    a: "It is an issue that maintainers have labelled as suitable for a new contributor. Labels are not magic — a good-first issue can still be tricky. Read the comments, check whether someone is already working on it, and ask before investing hours.",
  },
  {
    q: "Does the highest match score mean the best project?",
    a: "Not necessarily. The score is a shortlisting aid based on GitHub signals. Your curiosity and comfort matter more. Use the reasons, cautions, and readiness checklist to make the final call.",
  },
  {
    q: "Is this an AI recommendation engine?",
    a: "No. It is deterministic, rule-based scoring. The same profile and repository data produce the same score every time, and every part of the score can be explained. That is better for trust, testing, and learning.",
  },
  {
    q: "How do achievements work?",
    a: "Each repository mission has five small steps, from reading the README to opening a focused pull request. Tick a step and the mission percentage updates on that repo, your results, saved shelf, compare table, and the Achievements page. Badges unlock at simple milestones. Progress is self-reported and stored in this browser; it is not an automated check of commits or pull requests.",
  },
  {
    q: "What happens when GitHub’s free API limit is reached?",
    a: `The app switches to a hand-checked snapshot dated ${FALLBACK_SNAPSHOT_DATE}. The screen clearly says when snapshot data is being used, and the results still use the same matching recipe.`,
  },
];

export default function HowItWorksPage() {
  return (
    <main className="how-page">
      <section className="how-hero">
        <div className="container how-hero-grid">
          <div>
            <span className="eyebrow">
              <Icon name="book" size={15} /> How matching works
            </span>
            <h1>
              No mystery box.
              <br />
              <em>Here’s the recipe.</em>
            </h1>
            <p>
              OpenStart is a search-and-ranking tool, not an oracle. It pulls public information from
              GitHub, scores each repository against your profile, and writes down the reasons in
              plain language.
            </p>
            <div className="hero-actions">
              <Link href="/profile" className="btn btn-primary btn-large">
                Try it with your profile <Icon name="arrowRight" size={18} />
              </Link>
              <a href="#score" className="btn btn-ghost btn-large">Jump to the score</a>
            </div>
          </div>
          <div className="how-hero-card">
            <span className="sticker sticker-lime">the short version</span>
            <h2>Your profile goes in. A reasoned shortlist comes out.</h2>
            <ol className="mini-steps">
              <li><span>1</span> We turn your choices into 2–3 GitHub search queries.</li>
              <li><span>2</span> We fetch candidate repositories from GitHub’s public API.</li>
              <li><span>3</span> We check contributor guides and starter issues for the top candidates.</li>
              <li><span>4</span> We score each one out of 100 and explain why.</li>
            </ol>
          </div>
        </div>
      </section>

      <section className="section" id="score">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">The score</span>
              <h2>
                Seven signals. <em>One hundred points.</em>
              </h2>
            </div>
            <p>
              The weights below add up to 100. If you choose “Not sure yet” for your language, that
              20-point slice is skipped and the other six are scaled back up to 100.
            </p>
          </div>

          <div className="recipe-list">
            {RECIPE.map((item) => (
              <article key={item.key} className={`recipe-row recipe-${item.color}`}>
                <div className="recipe-weight">{item.weight}</div>
                <div className="recipe-body">
                  <h3>{item.label}</h3>
                  <p>{item.text}</p>
                </div>
                <div className="recipe-bar" aria-hidden="true">
                  <span style={{ width: item.weight }} />
                </div>
              </article>
            ))}
          </div>

          <div className="score-example">
            <div className="score-example-copy">
              <span className="sticker sticker-dark">worked example</span>
              <h3>How a 78/100 might happen</h3>
              <p>
                A Python beginner who likes automation opens a repository that matches their
                language and topics, has a contributing guide and a README, was updated last week,
                and has one open starter issue. The score loses points because the issue target for
                their level is higher and the codebase is large for their weekly time.
              </p>
              <p>
                The card shows the exact breakdown for that repository, so the number is never
                separated from its reasons.
              </p>
            </div>
            <div className="score-bars" aria-label="Illustrative score breakdown">
              {SCORE_DIMENSIONS.map((dimension) => (
                <div key={dimension.key} className="score-bar-row">
                  <span>{dimension.label}</span>
                  <div className="score-bar-track"><span className={`fill-${dimension.color}`} style={{ width: `${Math.max(35, dimension.weight * 3)}%` }} /></div>
                  <strong>{dimension.weight}%</strong>
                </div>
              ))}
              <small>Illustrative weights only — real percentages depend on the repository and profile.</small>
            </div>
          </div>
        </div>
      </section>

      <section className="section how-data-section" id="data">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">The data</span>
              <h2>
                Public GitHub signals, <em>used carefully.</em>
              </h2>
            </div>
            <p>
              We use GitHub’s free REST API. No scraping, no private repositories, no paid data
              provider.
            </p>
          </div>

          <div className="data-grid">
            <article className="data-card">
              <div className="why-icon" aria-hidden="true"><Icon name="search" size={22} /></div>
              <h3>Repository search</h3>
              <p>Name, owner, description, language, topics, stars, forks, license, size, and last push date.</p>
              <code>GET /search/repositories</code>
            </article>
            <article className="data-card">
              <div className="why-icon" aria-hidden="true"><Icon name="flag" size={22} /></div>
              <h3>Starter issues</h3>
              <p>Open issues labelled “good first issue” or “help wanted”, excluding pull requests.</p>
              <code>GET /repos/:owner/:repo/issues</code>
            </article>
            <article className="data-card">
              <div className="why-icon" aria-hidden="true"><Icon name="shield" size={22} /></div>
              <h3>Community files</h3>
              <p>Whether a README, contributing guide, and code of conduct exist, from GitHub’s community profile.</p>
              <code>GET /repos/:owner/:repo/community/profile</code>
            </article>
            <article className="data-card">
              <div className="why-icon" aria-hidden="true"><Icon name="refresh" size={22} /></div>
              <h3>Rate-limit safety net</h3>
              <p>
                Results are cached briefly. If GitHub is unavailable or the free request limit is
                hit, the app clearly switches to a snapshot instead of breaking.
              </p>
              <code>snapshot date: {FALLBACK_SNAPSHOT_DATE}</code>
            </article>
          </div>

          <div className="limits-grid">
            <div className="limit-card">
              <h3><Icon name="users" size={18} /> Free API limits, in plain words</h3>
              <p>
                GitHub allows only a limited number of anonymous requests per hour/minute. We keep
                queries small, cache answers, enrich only the top candidates, and load details on
                demand. A server-side <code>GITHUB_TOKEN</code> is optional and raises the limit.
              </p>
            </div>
            <div className="limit-card">
              <h3><Icon name="info" size={18} /> What OpenStart does not know</h3>
              <p>
                We do not read your code, predict whether you will enjoy a community, or guarantee
                that an issue is unclaimed or easy. Always read the latest issue comments, README,
                and contributing guide before starting.
              </p>
            </div>
            <div className="limit-card">
              <h3><Icon name="scale" size={18} /> Open source means a license</h3>
              <p>
                Repositories with a detected open-source license are preferred. When too few licensed
                results exist, unlicensed repositories may appear with a clear warning, because
                “public on GitHub” is not the same as “open source licensed”.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section privacy-section" id="privacy">
        <div className="container privacy-grid">
          <div>
            <span className="eyebrow">
              <Icon name="shield" size={15} /> Privacy &amp; saved data
            </span>
            <h2>
              Your profile stays <em>in your browser.</em>
            </h2>
            <p>
              Your starter profile, saved shelf, compare tray, mission checklist, and achievement
              progress are stored in <code>localStorage</code>. They are not sent to a database or
              sold to anyone. The only network requests are to OpenStart’s own API routes and
              GitHub’s public API.
            </p>
          </div>
          <ul className="privacy-list">
            <li><Icon name="check" size={17} /><div><strong>No account required.</strong><span>Every feature works as a guest. GitHub login is optional.</span></div></li>
            <li><Icon name="check" size={17} /><div><strong>Clear any time.</strong><span>Use “Reset mission progress” on a mission, “Clear shelf” on the saved page, or clear site data in your browser.</span></div></li>
            <li><Icon name="check" size={17} /><div><strong>No tokens in the browser.</strong><span>If you configure OAuth, the client secret stays on the server and the GitHub access token is not stored.</span></div></li>
            <li><Icon name="check" size={17} /><div><strong>Honest login scope.</strong><span>Login requests only <code>read:user</code> to read your public profile. It cannot read your private repositories.</span></div></li>
          </ul>
        </div>
      </section>

      <section className="section login-section" id="github-login">
        <div className="container login-grid">
          <div className="login-copy">
            <span className="eyebrow">
              <Icon name="github" size={15} /> Optional GitHub login
            </span>
            <h2>
              Real OAuth. <em>Optional by design.</em>
            </h2>
            <p>
              GitHub sign-in is fully implemented, but it needs your own free GitHub OAuth App keys
              before the button can redirect to GitHub. Without keys, the app stays in guest mode
              and everything else works normally.
            </p>
            <div className="login-honesty">
              <h3>What login does today</h3>
              <p>
                It shows your GitHub avatar and username, greets you, and gives you a separate saved
                shelf and mission progress on this browser keyed by your GitHub login. It does not
                sync that data across devices and does not post to GitHub on your behalf.
              </p>
            </div>
            <div className="login-honesty">
              <h3>What login will never do without permission</h3>
              <p>
                It never asks for your password, never stores your GitHub access token, and never
                requests private repository access. The OAuth scope is only <code>read:user</code>.
              </p>
            </div>
          </div>

          <div className="login-steps-card">
            <span className="sticker sticker-lime">4-step setup</span>
            <h3>Turn on GitHub login</h3>
            <ol className="setup-list">
              <li>
                <strong>Create an OAuth App.</strong>
                <span>GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.</span>
              </li>
              <li>
                <strong>Set the URLs.</strong>
                <span>Homepage: <code>http://localhost:3000</code></span>
                <span>Callback: <code>http://localhost:3000/api/auth/callback</code></span>
              </li>
              <li>
                <strong>Add keys to <code>.env.local</code>.</strong>
                <pre>{`GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
AUTH_SECRET=your_long_random_secret
NEXT_PUBLIC_APP_URL=http://localhost:3000`}</pre>
              </li>
              <li>
                <strong>Restart the app.</strong>
                <span>Run <code>npm run dev</code> and click “GitHub sign in”.</span>
              </li>
            </ol>
            <p className="setup-note">
              For deployment, create a second OAuth App (or update the URLs) using your deployed
              domain, and add the same variables in your hosting dashboard.
            </p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container narrow-container">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow">Quick answers</span>
              <h2>
                Questions students <em>actually ask.</em>
              </h2>
            </div>
          </div>

          <div className="faq-list">
            {FAQS.map((item, index) => (
              <details key={item.q} className="faq-item" open={index === 0}>
                <summary>{item.q}<span aria-hidden="true">+</span></summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta final-cta-small">
        <div className="container final-cta-inner">
          <h2>
            Okay, you know the recipe.
            <br />
            <em>Let’s find your fit.</em>
          </h2>
          <Link href="/profile" className="btn btn-primary btn-large">
            Build my starter pack <Icon name="arrowRight" size={19} />
          </Link>
        </div>
      </section>
    </main>
  );
}
