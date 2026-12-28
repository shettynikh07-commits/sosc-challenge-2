"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "./Icon";
import { MatchRing } from "./MatchRing";
import { formatCompact, timeAgo } from "@/lib/matching";
import {
  STORAGE_EVENTS,
  getMissionEntry,
  loadProfile,
  resetMission,
  saveMissionSteps,
} from "@/lib/storage";
import { MISSION_STEPS, getMissionProgress } from "@/lib/missions";
import { useCompare, useSaved } from "@/lib/useRepoLists";

function daysAgo(iso) {
  if (!iso) return Infinity;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return Infinity;
  return (Date.now() - time) / (24 * 60 * 60 * 1000);
}

function buildReadiness(repo) {
  const age = daysAgo(repo.pushedAt);
  const hasStarterIssues = Number(repo.beginnerIssueCount) > 0;
  const hasWelcomeTopic = (repo.topics || []).some((topic) =>
    ["beginner-friendly", "good-first-issue", "good-first-issues", "contributions-welcome", "hacktoberfest"].includes(
      String(topic).toLowerCase(),
    ),
  );

  return [
    {
      id: "readme",
      label: "README that explains the project",
      status: repo.hasReadme === false ? "missing" : "ready",
      note: repo.hasReadme === false ? "No README was detected." : "Start here before anything else.",
    },
    {
      id: "contributing",
      label: "Contributing guide",
      status: repo.hasContributing ? "ready" : "missing",
      note: repo.hasContributing
        ? "Rules and setup expectations are written down."
        : "No guide found — ask how the team likes to receive help.",
    },
    {
      id: "license",
      label: "Open-source license",
      status: repo.license ? "ready" : "missing",
      note: repo.license ? `${repo.license.spdxId} is detected.` : "Check before reusing or changing code.",
    },
    {
      id: "issues",
      label: "Beginner-friendly issues or welcome topics",
      status: hasStarterIssues || hasWelcomeTopic ? "ready" : "missing",
      note: hasStarterIssues
        ? `${repo.beginnerIssueCount} open starter issue${repo.beginnerIssueCount === 1 ? "" : "s"} found.`
        : hasWelcomeTopic
          ? "Tagged as beginner-friendly, but no open starter issues were listed just now."
          : "Look for docs tasks or ask where help is useful.",
    },
    {
      id: "activity",
      label: "Recently active",
      status: age <= 180 ? "ready" : age <= 400 ? "warn" : "warn",
      note: age <= 180 ? `Updated ${timeAgo(repo.pushedAt)}.` : `Last updated ${timeAgo(repo.pushedAt)} — it may be quiet.`,
    },
  ];
}

function SkeletonDetail() {
  return (
    <div className="detail-skeleton" aria-hidden="true">
      <div className="skeleton skeleton-line skeleton-line-short" />
      <div className="detail-skeleton-card">
        <span className="skeleton skeleton-avatar skeleton-avatar-big" />
        <div className="skeleton-lines">
          <span className="skeleton skeleton-line skeleton-line-mid" />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-line" />
          <div className="skeleton-pills">
            <span className="skeleton skeleton-pill" />
            <span className="skeleton skeleton-pill" />
            <span className="skeleton skeleton-pill" />
          </div>
        </div>
      </div>
      <div className="detail-skeleton-grid">
        <div className="skeleton skeleton-block" />
        <div className="skeleton skeleton-block" />
      </div>
    </div>
  );
}

export function RepoDetail({ owner, name }) {
  const fullName = `${owner}/${name}`;
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState("loading");
  const [repo, setRepo] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [checks, setChecks] = useState([]);
  const [toast, setToast] = useState("");

  const saved = useSaved();
  const compare = useCompare();

  const fetchDetail = useCallback(
    async (nextProfile) => {
      setStatus("loading");
      setError("");
      try {
        const response = await fetch("/api/repo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, profile: nextProfile }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || "We could not load this repository.");
        setRepo(data.repo);
        setMeta(data.meta || null);
        setStatus("ready");
      } catch (requestError) {
        setError(requestError?.message || "We could not load this repository.");
        setStatus("error");
      }
    },
    [fullName],
  );

  useEffect(() => {
    const stored = loadProfile();
    if (!stored) {
      setStatus("no-profile");
      return;
    }
    setProfile(stored);
    fetchDetail(stored);
  }, [fetchDetail]);

  useEffect(() => {
    if (!repo?.fullName) return undefined;
    const load = () => {
      const entry = getMissionEntry(repo.fullName);
      setChecks(entry?.steps || []);
    };
    load();
    window.addEventListener(STORAGE_EVENTS.scope, load);
    window.addEventListener(STORAGE_EVENTS.mission, load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener(STORAGE_EVENTS.scope, load);
      window.removeEventListener(STORAGE_EVENTS.mission, load);
      window.removeEventListener("storage", load);
    };
  }, [repo?.fullName]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const isSaved = useMemo(
    () => saved.items.some((item) => String(item.repo.fullName).toLowerCase() === fullName.toLowerCase()),
    [fullName, saved.items],
  );
  const isCompared = useMemo(
    () => compare.items.some((item) => String(item.fullName).toLowerCase() === fullName.toLowerCase()),
    [compare.items, fullName],
  );

  function toggleCheck(stepId) {
    if (!repo?.fullName) return;
    const selected = checks.includes(stepId)
      ? checks.filter((id) => id !== stepId)
      : [...checks, stepId];
    const next = getMissionProgress(selected).steps;
    setChecks(next);
    const savedProgress = saveMissionSteps(repo.fullName, next, repo);
    if (!savedProgress) {
      setToast("Progress is kept for this visit only. Your browser storage is blocked or full.");
    }
  }

  function resetChecks() {
    if (!repo?.fullName) return;
    setChecks([]);
    if (!resetMission(repo.fullName)) {
      setToast("Could not clear saved progress. Your browser storage may be blocked.");
    }
  }

  function handleSave() {
    const result = saved.toggle(repo);
    if (!result.ok) {
      setToast("Could not save that repo. Your browser storage may be full or blocked.");
      return;
    }
    setToast(result.saved ? "Saved to your shelf." : "Removed from your shelf.");
  }

  function handleCompare() {
    const result = compare.toggle(repo);
    if (!result.ok && result.reason === "limit") {
      setToast("Compare tray is full (3 max). Remove one on your shelf, then add another.");
      return;
    }
    if (!result.ok) {
      setToast("Could not update the compare tray.");
      return;
    }
    setToast(result.added ? "Added to compare." : "Removed from compare.");
  }

  if (status === "no-profile") {
    return (
      <main className="detail-page">
        <div className="container narrow-container">
          <div className="empty-state empty-state-big">
            <span className="empty-emoji" aria-hidden="true">🧭</span>
            <span className="eyebrow">One quick detour</span>
            <h1>Build your starter pack first.</h1>
            <p>
              We use your language, interests, and level to score this repository and explain why it
              fits. It takes about a minute.
            </p>
            <Link href="/profile" className="btn btn-primary btn-large">
              Build my starter pack <Icon name="arrowRight" size={18} />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (status === "loading") {
    return (
      <main className="detail-page">
        <div className="container">
          <div className="detail-loading-note">
            <span className="searching-spinner" aria-hidden="true" /> Opening the mission file…
          </div>
          <SkeletonDetail />
        </div>
      </main>
    );
  }

  if (status === "error" || !repo) {
    return (
      <main className="detail-page">
        <div className="container narrow-container">
          <div className="empty-state" role="alert">
            <span className="empty-emoji" aria-hidden="true">📡</span>
            <h2>We could not open this mission.</h2>
            <p>{error || "The repository details did not load."}</p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={() => profile && fetchDetail(profile)}>
                <Icon name="refresh" size={16} /> Try again
              </button>
              <Link href="/results" className="btn btn-ghost">Back to matches</Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const match = repo.match;
  const readiness = buildReadiness(repo);
  const readyCount = readiness.filter((item) => item.status === "ready").length;
  const missionProgress = getMissionProgress(checks);
  const doneCount = missionProgress.doneCount;
  const goodFirstIssues = repo.goodFirstIssues || [];
  const helpWantedIssues = repo.helpWantedIssues || [];
  const isSnapshot = meta?.source === "snapshot";
  const issueSearchUrl = `https://github.com/${repo.fullName}/issues?q=${encodeURIComponent(
    'is:issue is:open label:"good first issue"',
  )}`;
  const helpSearchUrl = `https://github.com/${repo.fullName}/issues?q=${encodeURIComponent(
    'is:issue is:open label:"help wanted"',
  )}`;

  return (
    <main className="detail-page">
      <div className="container">
        <div className="detail-breadcrumb">
          <Link href="/results" className="text-link">
            <span aria-hidden="true">←</span> Back to your matches
          </Link>
          <span className="detail-breadcrumb-note">Mission file · {repo.fullName}</span>
        </div>

        {isSnapshot && (
          <div className="source-banner source-banner-snapshot">
            <div className="source-banner-main">
              <span className="source-dot is-snapshot" aria-hidden="true" />
              <div>
                <strong>Snapshot data active</strong>
                <p>{meta?.message || "GitHub’s live API is unavailable, so this page shows snapshot data."}</p>
              </div>
            </div>
          </div>
        )}

        <section className={`detail-hero detail-hero-${match?.score >= 75 ? "strong" : "steady"}`}>
          <div className="detail-hero-main">
            <div className="detail-repo-line">
              <span className={`repo-avatar repo-avatar-big repo-avatar-${match?.score >= 75 ? "lime" : "sky"}`} aria-hidden="true">
                {repo.avatarUrl ? (
                  <img src={repo.avatarUrl} alt="" width="76" height="76" referrerPolicy="no-referrer" />
                ) : (
                  <span>{(repo.name || "OS").slice(0, 2).toUpperCase()}</span>
                )}
              </span>
              <div>
                <span className="repo-owner detail-owner">{repo.owner} /</span>
                <h1>{repo.name}</h1>
              </div>
            </div>
            <p className="detail-desc">{repo.description || "No description was provided. Read the README for the full story."}</p>

            <div className="repo-meta-row detail-meta">
              {repo.language && (
                <span className="meta-pill"><Icon name="code" size={14} /> {repo.language}</span>
              )}
              <span className="meta-pill"><Icon name="star" size={14} filled /> {formatCompact(repo.stars)} stars</span>
              <span className="meta-pill"><Icon name="fork" size={14} /> {formatCompact(repo.forks)} forks</span>
              <span className="meta-pill"><Icon name="clock" size={14} /> Updated {timeAgo(repo.pushedAt)}</span>
              {repo.license && <span className="meta-pill"><Icon name="scale" size={14} /> {repo.license.spdxId}</span>}
              {isSnapshot && <span className="meta-pill meta-pill-snapshot">snapshot</span>}
            </div>

            {(repo.topics || []).length > 0 && (
              <div className="repo-topics detail-topics">
                {repo.topics.slice(0, 10).map((topic) => (
                  <span key={topic}>#{topic}</span>
                ))}
              </div>
            )}
          </div>

          <div className="detail-score-card">
            <MatchRing score={match?.score || 0} size={108} stroke={9} tone={match?.score >= 75 ? "lime" : "sky"} />
            <div>
              <span className="sticker sticker-dark">{match?.headline || "Match"}</span>
              <p>Your match score, explained on the right.</p>
            </div>
          </div>
        </section>

        <div className="detail-actions">
          <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="btn btn-dark">
            Open on GitHub <Icon name="external" size={16} />
          </a>
          <button type="button" className={`btn ${isSaved ? "btn-saved" : "btn-ghost"}`} onClick={handleSave} aria-pressed={isSaved}>
            <Icon name="bookmark" size={16} filled={isSaved} /> {isSaved ? "Saved" : "Save to shelf"}
          </button>
          <button type="button" className={`btn ${isCompared ? "btn-compared" : "btn-ghost"}`} onClick={handleCompare} aria-pressed={isCompared}>
            <Icon name="layers" size={16} /> {isCompared ? "In compare" : "Add to compare"}
          </button>
          {repo.contributingUrl && (
            <a href={repo.contributingUrl} target="_blank" rel="noopener noreferrer" className="text-link detail-contrib-link">
              <Icon name="book" size={15} /> Contributing guide
            </a>
          )}
        </div>

        <div className="detail-grid">
          <div className="detail-main">
            <section className="mission-card" aria-labelledby="mission-title">
              <div className="mission-head">
                <div>
                  <span className="eyebrow eyebrow-on-dark">
                    <Icon name="flag" size={15} /> Your first mission
                  </span>
                  <h2 id="mission-title">Small steps. Real contribution.</h2>
                  <p>
                    Tick these off as you go. Your progress is saved on this device for this repository.
                  </p>
                </div>
                <div className="mission-progress">
                  <strong>{missionProgress.percent}%</strong>
                  <span>{doneCount}/{missionProgress.total} steps</span>
                </div>
              </div>

              <div
                className="mission-progress-bar"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={missionProgress.total}
                aria-valuenow={doneCount}
                aria-valuetext={`${doneCount} of ${missionProgress.total} steps complete`}
              >
                <span style={{ width: `${missionProgress.percent}%` }} />
              </div>

              <div className={`mission-status mission-status-${missionProgress.tone}`}>
                <span className={`sticker sticker-${missionProgress.tone}`}>
                  {missionProgress.statusLabel}
                </span>
                <p>
                  {missionProgress.isComplete
                    ? "You walked the whole first-contribution path. This repo is complete on your achievement shelf."
                    : missionProgress.started
                      ? `Next up: ${missionProgress.nextStep?.title}.`
                      : "Tick your first step to start tracking progress for this repository."}
                </p>
                <Link href="/achievements" className="text-link mission-achievements-link">
                  <Icon name="trophy" size={15} /> All achievements
                </Link>
              </div>

              <ul className="mission-list">
                {MISSION_STEPS.map((mission, index) => {
                  const done = checks.includes(mission.id);
                  return (
                    <li key={mission.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        className={`mission-item ${done ? "is-done" : ""}`}
                        onClick={() => toggleCheck(mission.id)}
                      >
                        <span className="mission-check" aria-hidden="true">
                          {done ? <Icon name="check" size={16} /> : index + 1}
                        </span>
                        <span className="mission-text">
                          <strong>{mission.title}</strong>
                          <small>{mission.hint}</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {doneCount > 0 && (
                <button type="button" className="text-button mission-reset" onClick={resetChecks}>
                  Reset mission progress
                </button>
              )}
            </section>

            <section className="issues-card" aria-labelledby="issues-title">
              <div className="section-mini-head">
                <div>
                  <span className="eyebrow">Starter issues</span>
                  <h2 id="issues-title">
                    {goodFirstIssues.length > 0 ? "Places to jump in" : "Find your entry point"}
                  </h2>
                </div>
                <a href={issueSearchUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                  See all on GitHub <Icon name="external" size={14} />
                </a>
              </div>

              {goodFirstIssues.length > 0 ? (
                <ul className="issue-list">
                  {goodFirstIssues.slice(0, 5).map((issue) => (
                    <li key={issue.id} className="issue-item">
                      <div className="issue-main">
                        <a href={issue.url} target="_blank" rel="noopener noreferrer" className="issue-title">
                          {issue.title}
                        </a>
                        <div className="issue-labels">
                          {(issue.labels || []).slice(0, 4).map((label) => (
                            <span key={label} className="issue-label">{label}</span>
                          ))}
                        </div>
                      </div>
                      <div className="issue-meta">
                        <span><Icon name="users" size={14} /> {issue.comments}</span>
                        <span>{timeAgo(issue.updatedAt)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="issues-empty">
                  <span className="empty-emoji" aria-hidden="true">🪄</span>
                  <div>
                    <h3>{isSnapshot ? "The snapshot did not capture open starter issues." : "No open good-first issues were listed just now."}</h3>
                    <p>
                      That does not mean the project is closed to you. Check live issues with the
                      buttons below, or ask the maintainers where a beginner can help.
                    </p>
                    <div className="empty-actions">
                      <a href={issueSearchUrl} target="_blank" rel="noopener noreferrer" className="btn btn-small btn-primary">
                        Good first issues <Icon name="external" size={14} />
                      </a>
                      <a href={helpSearchUrl} target="_blank" rel="noopener noreferrer" className="btn btn-small btn-ghost">
                        Help wanted <Icon name="external" size={14} />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {helpWantedIssues.length > 0 && (
                <div className="help-wanted-block">
                  <h3 className="help-wanted-title">
                    <Icon name="heart" size={15} /> Also marked “help wanted”
                  </h3>
                  <ul className="issue-list issue-list-compact">
                    {helpWantedIssues.slice(0, 3).map((issue) => (
                      <li key={issue.id} className="issue-item">
                        <div className="issue-main">
                          <a href={issue.url} target="_blank" rel="noopener noreferrer" className="issue-title">
                            {issue.title}
                          </a>
                          <div className="issue-labels">
                            {(issue.labels || []).slice(0, 3).map((label) => (
                              <span key={label} className="issue-label">{label}</span>
                            ))}
                          </div>
                        </div>
                        <div className="issue-meta">
                          <span><Icon name="users" size={14} /> {issue.comments}</span>
                          <span>{timeAgo(issue.updatedAt)}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="reasons-card" aria-labelledby="reasons-title">
              <div className="section-mini-head">
                <div>
                  <span className="eyebrow">The receipts</span>
                  <h2 id="reasons-title">Why this made your list</h2>
                </div>
              </div>
              <div className="reasons-two-col">
                <div>
                  <h3 className="reasons-col-title"><Icon name="check" size={15} /> What looks good</h3>
                  <ul className="reasons-list">
                    {(match?.positives || []).map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="reasons-col-title reasons-col-title-caution"><Icon name="info" size={15} /> What to watch</h3>
                  {(match?.cautions || []).length > 0 ? (
                    <ul className="reasons-list reasons-list-caution">
                      {match.cautions.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No obvious red flags from the available GitHub signals.</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          <aside className="detail-aside">
            <section className="aside-card readiness-card" aria-labelledby="readiness-title">
              <div className="aside-card-head">
                <span className="sticker sticker-lime">readiness check</span>
                <span className="readiness-count">{readyCount}/{readiness.length} good</span>
              </div>
              <h2 id="readiness-title">Is this beginner-ready?</h2>
              <p className="aside-lead">A quick peek at the signals that make a project easier to enter.</p>
              <ul className="readiness-list">
                {readiness.map((item) => (
                  <li key={item.id} className={`readiness-item readiness-${item.status}`}>
                    <span className="readiness-icon" aria-hidden="true">
                      <Icon name={item.status === "ready" ? "check" : item.status === "warn" ? "clock" : "x"} size={15} />
                    </span>
                    <div>
                      <strong>{item.label}</strong>
                      <small>{item.note}</small>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="aside-footnote">Signals come from GitHub metadata, not from a human review.</p>
            </section>

            <section className="aside-card" aria-labelledby="breakdown-title">
              <div className="aside-card-head">
                <span className="sticker">score recipe</span>
                <Icon name="sparkle" size={18} />
              </div>
              <h2 id="breakdown-title">Your {match?.score || 0}/100, explained</h2>
              <div className="breakdown-list">
                {(match?.breakdown || []).map((item) => (
                  <div key={item.key} className={`breakdown-row ${item.active ? "" : "is-inactive"}`}>
                    <div className="breakdown-top">
                      <span>{item.label}</span>
                      <strong>{item.active ? `${item.percent}%` : "skipped"}</strong>
                    </div>
                    <div className="breakdown-bar" aria-hidden="true">
                      <span className={`breakdown-fill fill-${item.color}`} style={{ width: `${item.active ? item.percent : 0}%` }} />
                    </div>
                    <small>
                      {item.active ? `${item.weight}% of the score · ${item.description}` : "No language preference yet, so this part is skipped and the rest is rebalanced."}
                    </small>
                  </div>
                ))}
              </div>
            </section>

            <section className="aside-card aside-about" aria-labelledby="about-title">
              <h2 id="about-title">Repo at a glance</h2>
              <dl className="fact-grid">
                <div><dt>Stars</dt><dd>{formatCompact(repo.stars)}</dd></div>
                <div><dt>Forks</dt><dd>{formatCompact(repo.forks)}</dd></div>
                <div><dt>Open issues</dt><dd>{formatCompact(repo.openIssues)}</dd></div>
                <div><dt>Last push</dt><dd>{timeAgo(repo.pushedAt)}</dd></div>
                <div><dt>License</dt><dd>{repo.license?.spdxId || "Not detected"}</dd></div>
                <div><dt>Language</dt><dd>{repo.language || "Language-agnostic"}</dd></div>
              </dl>
              <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="text-link">
                Visit the repository <Icon name="arrowUpRight" size={14} />
              </a>
            </section>
          </aside>
        </div>
      </div>

      {toast && (
        <div className="toast" role="status">
          <Icon name="sparkle" size={15} />
          <span>{toast}</span>
        </div>
      )}
    </main>
  );
}
