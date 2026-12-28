"use client";

import Link from "next/link";
import { Icon } from "./Icon";
import { MatchRing } from "./MatchRing";
import { LANGUAGES } from "@/lib/taxonomy";
import { formatCompact, timeAgo } from "@/lib/matching";

const TONES = ["lime", "sky", "lilac", "coral", "sun", "pink", "teal"];

function toneFor(repo, index = 0) {
  const seed = `${repo.fullName || ""}${index}`;
  let total = 0;
  for (let i = 0; i < seed.length; i += 1) total += seed.charCodeAt(i);
  return TONES[total % TONES.length];
}

function languageColor(repo) {
  const repoLanguage = String(repo.language || "").toLowerCase();
  if (!repoLanguage) return "#171713";
  const language = LANGUAGES.find((item) =>
    item.match.some((term) => term === repoLanguage || (term.length > 2 && repoLanguage.includes(term))),
  );
  return language?.color || "#171713";
}

function initialsFor(repo) {
  const source = repo.name || repo.owner || "OS";
  const letters = source.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2);
  return (letters || "OS").toUpperCase();
}

export function RepoCard({
  repo,
  index = 0,
  saved = false,
  compared = false,
  mission = null,
  onToggleSave,
  onToggleCompare,
}) {
  const tone = toneFor(repo, index);
  const missionProgress = mission?.progress?.started ? mission.progress : null;
  const match = repo.match || {
    score: 0,
    headline: "Match",
    positives: [],
    cautions: [],
  };
  const topicList = (repo.topics || []).slice(0, 5);
  const repoHref = `/repo/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
  const starterCount = Number(repo.beginnerIssueCount) || 0;

  return (
    <article className={`repo-card repo-card-${tone}`}>
      <div className="repo-card-head">
        <Link href={repoHref} className={`repo-avatar repo-avatar-${tone}`} aria-hidden="true" tabIndex={-1}>
          {repo.avatarUrl ? (
            <img src={repo.avatarUrl} alt="" width="54" height="54" loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <span>{initialsFor(repo)}</span>
          )}
        </Link>

        <div className="repo-title-block">
          <div className="repo-title-line">
            <span className="repo-owner">{repo.owner} /</span>
            <Link href={repoHref} className="repo-name">
              {repo.name}
            </Link>
          </div>
          <p className="repo-desc">{repo.description || "No description yet — open the README to see what this project is about."}</p>
        </div>

        <div className="repo-score">
          <MatchRing score={match.score} size={66} stroke={6} tone={tone} />
          <span className="repo-headline">{match.headline}</span>
        </div>
      </div>

      <div className="repo-meta-row">
        {repo.language && (
          <span className="meta-pill">
            <span className="lang-dot" style={{ backgroundColor: languageColor(repo) }} />
            {repo.language}
          </span>
        )}
        <span className="meta-pill">
          <Icon name="star" size={14} filled /> {formatCompact(repo.stars)}
        </span>
        <span className="meta-pill">
          <Icon name="clock" size={14} /> Updated {timeAgo(repo.pushedAt)}
        </span>
        {repo.license && (
          <span className="meta-pill">
            <Icon name="scale" size={14} /> {repo.license.spdxId}
          </span>
        )}
        {starterCount > 0 && (
          <span className="meta-pill meta-pill-good">
            <Icon name="sparkle" size={14} /> {starterCount} starter issue{starterCount === 1 ? "" : "s"}
          </span>
        )}
        {repo.source === "snapshot" && <span className="meta-pill meta-pill-snapshot">snapshot</span>}
      </div>

      {topicList.length > 0 && (
        <div className="repo-topics" aria-label="Topics">
          {topicList.map((topic) => (
            <span key={topic}>#{topic}</span>
          ))}
        </div>
      )}

      <div className="repo-reasons">
        <div className="reason-col">
          <span className="reason-label">
            <Icon name="check" size={14} /> Why it fits
          </span>
          <ul>
            {match.positives.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        {match.cautions.length > 0 && (
          <div className="reason-col reason-col-caution">
            <span className="reason-label">
              <Icon name="info" size={14} /> Heads up
            </span>
            <ul>
              {match.cautions.slice(0, 1).map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {missionProgress && (
        <div className={`repo-mission-strip ${missionProgress.isComplete ? "is-complete" : ""}`}>
          <div className="repo-mission-top">
            <span>
              <Icon name={missionProgress.isComplete ? "trophy" : "flag"} size={14} />
              {missionProgress.isComplete ? "Mission complete" : `Mission ${missionProgress.percent}%`}
            </span>
            <small>{missionProgress.doneCount}/{missionProgress.total} steps</small>
          </div>
          <div
            className="repo-mission-bar"
            role="progressbar"
            aria-label={`${repo.fullName} mission progress`}
            aria-valuemin={0}
            aria-valuemax={missionProgress.total}
            aria-valuenow={missionProgress.doneCount}
          >
            <span style={{ width: `${missionProgress.percent}%` }} />
          </div>
        </div>
      )}

      <div className="repo-actions">
        <Link href={repoHref} className="btn btn-dark btn-small">
          {missionProgress
            ? missionProgress.isComplete
              ? "Review mission"
              : "Continue mission"
            : "View mission"}{" "}
          <Icon name="arrowRight" size={15} />
        </Link>
        <button
          type="button"
          className={`btn btn-small ${saved ? "btn-saved" : "btn-ghost"}`}
          onClick={() => onToggleSave?.(repo)}
          aria-pressed={saved}
        >
          <Icon name="bookmark" size={15} filled={saved} /> {saved ? "Saved" : "Save"}
        </button>
        <button
          type="button"
          className={`btn btn-small ${compared ? "btn-compared" : "btn-ghost"}`}
          onClick={() => onToggleCompare?.(repo)}
          aria-pressed={compared}
        >
          <Icon name="layers" size={15} /> {compared ? "In compare" : "Compare"}
        </button>
        <a
          href={repo.htmlUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="icon-button repo-external"
          aria-label={`Open ${repo.fullName} on GitHub in a new tab`}
        >
          <Icon name="external" size={17} />
        </a>
      </div>
    </article>
  );
}
