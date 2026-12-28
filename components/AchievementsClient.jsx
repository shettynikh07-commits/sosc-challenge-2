"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { MatchRing } from "./MatchRing";
import { MISSION_STEPS } from "@/lib/missions";
import { loadProfile } from "@/lib/storage";
import { useMissions } from "@/lib/useMissions";
import { timeAgo } from "@/lib/matching";

const TONES = ["lime", "sky", "lilac", "coral", "sun", "pink", "teal"];

function toneFor(entry) {
  const seed = entry?.fullName || "";
  let total = 0;
  for (let index = 0; index < seed.length; index += 1) total += seed.charCodeAt(index);
  return TONES[total % TONES.length];
}

function repoHref(entry) {
  return `/repo/${encodeURIComponent(entry.owner)}/${encodeURIComponent(entry.name)}`;
}

function initialsFor(entry) {
  const source = entry.name || entry.owner || "OS";
  const letters = source.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2);
  return (letters || "OS").toUpperCase();
}

function MissionProgressCard({ entry }) {
  const { progress } = entry;
  const tone = toneFor(entry);
  const href = repoHref(entry);
  const completed = progress.isComplete;

  return (
    <article className={`ach-mission-card ach-mission-card-${tone} ${completed ? "is-complete" : ""}`}>
      <Link href={href} className={`repo-avatar repo-avatar-${tone}`} aria-hidden="true" tabIndex={-1}>
        {entry.avatarUrl ? (
          <img src={entry.avatarUrl} alt="" width="54" height="54" loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <span>{initialsFor(entry)}</span>
        )}
      </Link>

      <div className="ach-mission-main">
        <div className="ach-mission-title-line">
          <span className="repo-owner">{entry.owner} /</span>
          <Link href={href}>{entry.name}</Link>
        </div>

        <div className="ach-mission-meta">
          <span className={`sticker sticker-${progress.tone}`}>{progress.statusLabel}</span>
          <span>{progress.doneCount}/{progress.total} steps done</span>
          <span>{progress.percent}% complete</span>
        </div>

        <div className="ach-step-row" aria-label={`${progress.doneCount} of ${progress.total} steps complete`}>
          {MISSION_STEPS.map((step, index) => {
            const done = entry.steps.includes(step.id);
            return (
              <span
                key={step.id}
                className={`ach-step-dot ${done ? "is-done" : ""}`}
                title={`${done ? "Done" : "To do"}: ${step.title}`}
              >
                {done ? <Icon name="check" size={13} /> : index + 1}
              </span>
            );
          })}
          <span className="ach-step-next">
            {completed ? "Every step complete" : `Next: ${progress.nextStep?.title}`}
          </span>
        </div>

        <div className="ach-mission-bar" aria-hidden="true">
          <span style={{ width: `${progress.percent}%` }} />
        </div>
      </div>

      <div className="ach-mission-side">
        <MatchRing
          score={progress.percent}
          size={62}
          stroke={6}
          tone={tone}
          ariaLabel={`${progress.percent} percent of mission complete`}
        />
        <div className="ach-mission-cta">
          <Link href={href} className="btn btn-dark btn-small">
            {completed ? "Review mission" : "Continue mission"} <Icon name="arrowRight" size={14} />
          </Link>
          {entry.updatedAt && (
            <span className="ach-mission-updated">Last tick {timeAgo(entry.updatedAt)}</span>
          )}
        </div>
      </div>
    </article>
  );
}

function LoadingShelf() {
  return (
    <main className="achievements-page">
      <div className="container">
        <div className="detail-loading-note">
          <span className="searching-spinner" aria-hidden="true" /> Opening your achievement shelf...
        </div>
        <div className="ach-loading-grid" aria-hidden="true">
          <span className="skeleton skeleton-block" />
          <span className="skeleton skeleton-block" />
          <span className="skeleton skeleton-block" />
        </div>
      </div>
    </main>
  );
}

export function AchievementsClient() {
  const { entries, stats, achievements, scope, ready } = useMissions();
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    setHasProfile(Boolean(loadProfile()));
  }, []);

  if (!ready) return <LoadingShelf />;

  const isUserScope = scope.startsWith("user-");
  const scopeLabel = isUserScope ? `@${scope.slice(5)}` : "guest mode";
  const startedLabel = `${stats.startedCount} started repositor${stats.startedCount === 1 ? "y" : "ies"}`;

  return (
    <main className="achievements-page">
      <div className="container">
        <section className="ach-hero">
          <div className="ach-hero-copy">
            <span className="eyebrow">
              <Icon name="trophy" size={15} /> Achievements
            </span>
            <h1>
              Small steps. <em>Visible progress.</em>
            </h1>
            <p>
              Every mission step you tick moves a repository closer to ready-to-contribute. See how
              far you have come, collect badges, and find your next small move.
            </p>
            <span className="ach-scope-note">
              <Icon name="shield" size={15} /> Progress is saved for {scopeLabel} on this browser.
            </span>
          </div>

          <div className="ach-overall-card">
            <div className="ach-overall-top">
              <div>
                <span className="sticker sticker-lime">Overall progress</span>
                <div className="ach-overall-number">
                  {stats.percent}
                  <small>%</small>
                </div>
                <p>
                  {stats.startedCount > 0
                    ? `${stats.totalSteps} of ${stats.totalPossibleSteps} steps ticked across ${startedLabel}.`
                    : "No mission steps ticked yet. Your first badge is waiting."}
                </p>
              </div>
              <span className="ach-overall-trophy" aria-hidden="true">
                <Icon name="trophy" size={36} />
              </span>
            </div>
            <div
              className="ach-progress-bar"
              role="progressbar"
              aria-label="Overall mission progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={stats.percent}
            >
              <span style={{ width: `${stats.percent}%` }} />
            </div>
            <div className="ach-overall-foot">
              <span><Icon name="check" size={13} /> {stats.completeCount} complete</span>
              <span><Icon name="clock" size={13} /> {stats.inProgressCount} in progress</span>
              <span><Icon name="star" size={13} /> {stats.earnedAchievements}/{stats.achievementCount} badges</span>
            </div>
          </div>
        </section>

        <section className="ach-stats" aria-label="Progress summary">
          <div className="ach-stat ach-stat-sky">
            <span className="ach-stat-icon" aria-hidden="true"><Icon name="flag" size={20} /></span>
            <div>
              <strong>{stats.startedCount}</strong>
              <span className="ach-stat-label">Repos started</span>
            </div>
          </div>
          <div className="ach-stat ach-stat-lime">
            <span className="ach-stat-icon" aria-hidden="true"><Icon name="check" size={20} /></span>
            <div>
              <strong>{stats.totalSteps}</strong>
              <span className="ach-stat-label">Steps ticked</span>
            </div>
          </div>
          <div className="ach-stat ach-stat-sun">
            <span className="ach-stat-icon" aria-hidden="true"><Icon name="trophy" size={20} /></span>
            <div>
              <strong>{stats.completeCount}</strong>
              <span className="ach-stat-label">Missions complete</span>
            </div>
          </div>
          <div className="ach-stat ach-stat-coral">
            <span className="ach-stat-icon" aria-hidden="true"><Icon name="star" size={20} /></span>
            <div>
              <strong>{stats.earnedAchievements}</strong>
              <span className="ach-stat-label">Badges earned</span>
            </div>
          </div>
        </section>

        {entries.length > 0 ? (
          <section className="ach-section" aria-labelledby="missions-title">
            <div className="ach-section-head">
              <div>
                <span className="eyebrow">Repo missions</span>
                <h2 id="missions-title">How far you have got</h2>
                <p>
                  Each bar shows how much of that repository&apos;s five-step first-contribution mission
                  you have ticked off.
                </p>
              </div>
              <span className="ach-section-count">
                <Icon name="flag" size={14} /> {entries.length} active
              </span>
            </div>
            <div className="ach-mission-list">
              {entries.map((entry) => (
                <MissionProgressCard key={entry.fullName} entry={entry} />
              ))}
            </div>
          </section>
        ) : (
          <section className="empty-state empty-state-big ach-empty">
            <span className="empty-emoji ach-empty-icon" aria-hidden="true">
              <Icon name="trophy" size={40} />
            </span>
            <span className="eyebrow">Your shelf is waiting</span>
            <h2>Your first badge is one tick away.</h2>
            <p>
              Open any repository mission and tick &quot;Read the README + contributing guide&quot;.
              Your progress and badges show up here automatically.
            </p>
            <div className="empty-actions">
              {hasProfile ? (
                <>
                  <Link href="/results" className="btn btn-primary btn-large">
                    Browse my matches <Icon name="arrowRight" size={18} />
                  </Link>
                  <Link href="/compare" className="btn btn-ghost">Open saved shelf</Link>
                </>
              ) : (
                <>
                  <Link href="/profile" className="btn btn-primary btn-large">
                    Build my starter pack <Icon name="arrowRight" size={18} />
                  </Link>
                  <Link href="/how-it-works" className="btn btn-ghost">How it works</Link>
                </>
              )}
            </div>
          </section>
        )}

        <section className="ach-section" aria-labelledby="badges-title">
          <div className="ach-section-head">
            <div>
              <span className="eyebrow">Achievement shelf</span>
              <h2 id="badges-title">Badges to unlock</h2>
              <p>
                Simple milestones for building your first-contribution habit. They unlock
                automatically as you tick mission steps.
              </p>
            </div>
            <span className="ach-section-count">
              <Icon name="star" size={14} /> {stats.earnedAchievements}/{stats.achievementCount} unlocked
            </span>
          </div>

          <div className="ach-badge-grid">
            {achievements.map((achievement) => (
              <article
                key={achievement.id}
                className={`ach-badge ach-badge-${achievement.tone} ${achievement.earned ? "is-earned" : "is-locked"}`}
              >
                <div className="ach-badge-top">
                  <span className="ach-badge-icon" aria-hidden="true">
                    <Icon name={achievement.icon} size={24} />
                  </span>
                  <span className="ach-badge-state">
                    {achievement.earned ? (
                      <>
                        <Icon name="check" size={12} /> Unlocked
                      </>
                    ) : (
                      "Locked"
                    )}
                  </span>
                </div>
                <h3>{achievement.title}</h3>
                <p>{achievement.description}</p>
                <div className="ach-badge-foot">
                  <div className="ach-badge-progress-text">
                    <span>
                      {achievement.earned
                        ? "Complete"
                        : achievement.current > 0
                          ? "In progress"
                          : "Not started"}
                    </span>
                    <span>{achievement.current}/{achievement.target}</span>
                  </div>
                  <div
                    className="ach-badge-bar"
                    role="progressbar"
                    aria-label={`${achievement.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={achievement.target}
                    aria-valuenow={achievement.current}
                  >
                    <span style={{ width: `${achievement.percent}%` }} />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <div className="ach-footnote">
          <Icon name="info" size={16} />
          <p>
            Achievements are self-reported: they track the five mission steps you tick, not automated
            checks of commits or pull requests. Progress stays in this browser for your current scope
            (guest or signed-in GitHub username).
          </p>
        </div>
      </div>
    </main>
  );
}
