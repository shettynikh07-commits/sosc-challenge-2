import Link from "next/link";
import { Icon } from "@/components/Icon";
import { MatchRing } from "@/components/MatchRing";
import { STARTER_PACKS } from "@/lib/taxonomy";

export const metadata = {
  title: "OpenStart — find your first open-source fit",
  description:
    "A student-first open-source repository finder with explainable matches, beginner-readiness checks, and a first-contribution plan.",
};

const PREVIEW_CARDS = [
  {
    name: "processing/p5.js",
    initials: "p5",
    color: "coral",
    score: 88,
    blurb: "Creative coding · JavaScript",
    chips: ["Good first issue", "Guide included"],
    rotate: "rotate(-3deg)",
  },
  {
    name: "TheAlgorithms/Python",
    initials: "Py",
    color: "sky",
    score: 82,
    blurb: "Algorithms · Python",
    chips: ["Beginner topics", "Active"],
    rotate: "rotate(2.5deg)",
  },
  {
    name: "firstcontributions/first-contributions",
    initials: "1st",
    color: "lime",
    score: 79,
    blurb: "First PR practice · Any language",
    chips: ["Made for first-timers"],
    rotate: "rotate(-1.5deg)",
  },
];

export default function HomePage() {
  return (
    <main className="home">
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <Icon name="sparkle" size={15} /> Open-source discovery for students
            </span>
            <h1>
              Your first open-source contribution starts with a{" "}
              <span className="marker marker-lime">good fit.</span>
            </h1>
            <p className="hero-lead">
              OpenStart turns your skills, interests, and real-life time into a short list of
              beginner-friendly GitHub repositories — and shows you exactly why each one made the
              cut.
            </p>

            <div className="hero-actions">
              <Link href="/profile" className="btn btn-primary btn-large">
                Find my starter pack <Icon name="arrowRight" size={19} />
              </Link>
              <Link href="/how-it-works" className="btn btn-ghost btn-large">
                How it works
              </Link>
            </div>

            <ul className="hero-proof" aria-label="Good things to know">
              <li>
                <Icon name="check" size={16} /> Free, no account required
              </li>
              <li>
                <Icon name="check" size={16} /> Takes about 60 seconds
              </li>
              <li>
                <Icon name="check" size={16} /> Scores you can actually understand
              </li>
            </ul>
          </div>

          <div className="hero-stage" aria-label="Preview of example OpenStart matches">
            <div className="stage-blob stage-blob-one" aria-hidden="true" />
            <div className="stage-blob stage-blob-two" aria-hidden="true" />
            <div className="stage-grid" aria-hidden="true" />

            <div className="stage-sticker">
              <span>built for</span>
              <strong>students</strong>
              <span>who are figuring it out</span>
            </div>

            <div className="stage-note" aria-hidden="true">
              <span>your pace</span>
              <svg viewBox="0 0 90 28" width="90" height="28" fill="none">
                <path d="M2 20c17-17 38-20 80-8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <path d="m74 5 9 7-11 4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="hero-preview-label">
              <span className="live-dot" /> demo preview · not live results
            </div>

            <div className="hero-card-stack">
              {PREVIEW_CARDS.map((card, index) => (
                <article
                  key={card.name}
                  className={`preview-card preview-card-${card.color}`}
                  style={{ transform: card.rotate, zIndex: index + 1 }}
                >
                  <div className={`repo-avatar repo-avatar-${card.color}`} aria-hidden="true">
                    {card.initials}
                  </div>
                  <div className="preview-card-body">
                    <strong>{card.name}</strong>
                    <span>{card.blurb}</span>
                    <div className="preview-chips">
                      {card.chips.map((chip) => (
                        <small key={chip}>{chip}</small>
                      ))}
                    </div>
                  </div>
                  <MatchRing
                    score={card.score}
                    size={56}
                    stroke={5}
                    tone={card.color === "coral" ? "coral" : card.color === "sky" ? "sky" : "lime"}
                  />
                </article>
              ))}
            </div>

            <div className="stage-sticker stage-sticker-two">
              <Icon name="sparkle" size={14} /> receipts included
            </div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-group" key={copy}>
              <span>good first issues</span><b>✦</b>
              <span>no star-worship</span><b>✦</b>
              <span>explainable matches</span><b>✦</b>
              <span>no gatekeeping</span><b>✦</b>
              <span>your pace</span><b>✦</b>
              <span>tiny first steps</span><b>✦</b>
            </div>
          ))}
        </div>
      </div>

      <section className="section why-section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Why it hits different</span>
              <h2>
                Built for the moment before <em>“I don’t even know where to start.”</em>
              </h2>
            </div>
            <p>
              GitHub search is great when you already know what you want. OpenStart is for when you
              know what you enjoy, but not which repository is a realistic first step.
            </p>
          </div>

          <div className="why-grid">
            <article className="why-card why-card-sun">
              <div className="why-icon" aria-hidden="true"><Icon name="scale" size={25} /></div>
              <span className="why-number">01</span>
              <h3>Stars are not a personality test.</h3>
              <p>
                Huge repositories get plenty of attention. We put more weight on the stuff that helps
                a beginner actually start: good-first issues, contributing guides, docs, and a
                project that matches what you want to learn.
              </p>
              <div className="why-tag">stars are only a tiny slice</div>
            </article>

            <article className="why-card why-card-lime">
              <div className="why-icon" aria-hidden="true"><Icon name="search" size={25} /></div>
              <span className="why-number">02</span>
              <h3>Receipts, not vibes.</h3>
              <p>
                Every match shows its math in plain English: which language lined up, which
                interests matched, what looks beginner-friendly, and what might be tricky.
              </p>
              <div className="why-tag">rule-based · no mystery AI</div>
            </article>

            <article className="why-card why-card-sky">
              <div className="why-icon" aria-hidden="true"><Icon name="flag" size={25} /></div>
              <span className="why-number">03</span>
              <h3>A first step, not a scavenger hunt.</h3>
              <p>
                Each repository opens into a readiness checklist, current starter issues, and a tiny
                mission: read, run, pick an issue, ask a good question, open a PR.
              </p>
              <div className="why-tag">from “saved” to “started”</div>
            </article>
          </div>
        </div>
      </section>

      <section className="section how-section">
        <div className="container how-grid">
          <div className="how-intro">
            <span className="eyebrow">How it works</span>
            <h2>
              From <em>“where do I start?”</em> to <em>“I found my issue.”</em>
            </h2>
            <p>
              No black box. You can see the search queries, the scoring recipe, and the reasons
              behind every recommendation. That is good for trust — and great for your viva.
            </p>
            <Link href="/how-it-works" className="text-link text-link-large">
              Read the full matching recipe <Icon name="arrowRight" size={16} />
            </Link>
          </div>

          <ol className="how-steps">
            <li className="how-step">
              <span className="how-step-num">1</span>
              <div>
                <h3>Tell us what you like</h3>
                <p>
                  Pick a language, a few interests, your experience level, and the time you can
                  realistically spare. Three screens, zero essays.
                </p>
              </div>
              <span className="how-step-emoji" aria-hidden="true">🧩</span>
            </li>
            <li className="how-step">
              <span className="how-step-num">2</span>
              <div>
                <h3>We read the room</h3>
                <p>
                  OpenStart asks GitHub for live public repositories, then scores them on seven
                  transparent signals — including your weekly time and goal.
                </p>
              </div>
              <span className="how-step-emoji" aria-hidden="true">🔍</span>
            </li>
            <li className="how-step">
              <span className="how-step-num">3</span>
              <div>
                <h3>Pick a repo and make a move</h3>
                <p>
                  Compare your top matches, check the readiness signals, save your shelf, and leave
                  with one concrete first step.
                </p>
              </div>
              <span className="how-step-emoji" aria-hidden="true">🚀</span>
            </li>
          </ol>
        </div>
      </section>

      <section className="section packs-section">
        <div className="container">
          <div className="section-head section-head-center">
            <div>
              <span className="eyebrow">Starter packs</span>
              <h2>
                Not sure what to pick? <em>Steal one of these.</em>
              </h2>
            </div>
            <p>
              Each pack pre-fills your profile. You can change everything before searching — think
              of it as a preset, not a personality label.
            </p>
          </div>

          <div className="packs-grid">
            {STARTER_PACKS.map((pack) => (
              <article key={pack.id} className={`pack-card pack-${pack.accent}`}>
                <div className="pack-top">
                  <span className="pack-emoji" aria-hidden="true">{pack.emoji}</span>
                  <span className="sticker">starter pack</span>
                </div>
                <h3>{pack.title}</h3>
                <p>{pack.blurb}</p>
                <div className="pack-tags">
                  {pack.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <Link href={`/profile?pack=${pack.id}`} className="pack-link">
                  Load this pack <Icon name="arrowRight" size={16} />
                </Link>
              </article>
            ))}
          </div>

          <p className="packs-footnote">
            <Icon name="info" size={15} /> Packs are just example profiles. The results still come
            from the same scoring recipe.
          </p>
        </div>
      </section>

      <section className="section proof-section">
        <div className="container">
          <div className="proof-board">
            <div className="proof-copy">
              <span className="eyebrow eyebrow-on-dark">What you leave with</span>
              <h2>
                A shortlist, a score, and <em>your next tiny move.</em>
              </h2>
              <p>
                Not another endless list of “awesome” repos. A small set of realistic options with
                the context you need to choose one without spiralling.
              </p>
              <Link href="/profile" className="btn btn-lime btn-large">
                Build my starter pack <Icon name="arrowRight" size={18} />
              </Link>
            </div>
            <div className="proof-cards">
              <div className="proof-card proof-card-one">
                <span className="proof-card-label">01 · shortlist</span>
                <strong>Up to 10 fits, ranked for you</strong>
                <p>Filter by language, starter issues, or “recently updated”.</p>
              </div>
              <div className="proof-card proof-card-two">
                <span className="proof-card-label">02 · reasons</span>
                <strong>“Why this matched” + “heads up”</strong>
                <p>Strengths and watch-outs, written like a helpful senior said them.</p>
              </div>
              <div className="proof-card proof-card-three">
                <span className="proof-card-label">03 · first step</span>
                <strong>A readiness checklist &amp; mission</strong>
                <p>Read the guide, run the project, pick a starter issue, ask better questions.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="final-cta">
        <div className="container final-cta-inner">
          <div className="final-cta-burst" aria-hidden="true">✦</div>
          <h2>
            You don’t need to feel “ready”.
            <br />
            <em>You need a good first step.</em>
          </h2>
          <p>Find a repository that fits who you are today. Grow into the rest.</p>
          <Link href="/profile" className="btn btn-primary btn-large">
            Find my fit <Icon name="arrowRight" size={19} />
          </Link>
        </div>
      </section>
    </main>
  );
}
