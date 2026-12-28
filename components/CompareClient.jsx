"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { MatchRing } from "./MatchRing";
import { formatCompact, timeAgo } from "@/lib/matching";
import { MISSION_TOTAL } from "@/lib/missions";
import { useMissions } from "@/lib/useMissions";
import { useCompare, useSaved } from "@/lib/useRepoLists";

const TONES = ["lime", "sky", "lilac", "coral", "sun", "pink", "teal"];

function toneFor(index) {
  return TONES[index % TONES.length];
}

function repoHref(repo) {
  return `/repo/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.name)}`;
}

function YesNo({ value, yes = "Yes", no = "Not found" }) {
  return (
    <span className={`yes-no ${value ? "is-yes" : "is-no"}`}>
      <Icon name={value ? "check" : "x"} size={14} /> {value ? yes : no}
    </span>
  );
}

function SavedCard({ item, index, mission, compared, onCompare, onRemove, onCopy }) {
  const repo = item.repo;
  const tone = toneFor(index);
  const score = repo.match?.score || 0;
  const missionProgress = mission?.progress?.started ? mission.progress : null;

  return (
    <article className={`saved-card saved-card-${tone}`}>
      <div className="saved-card-head">
        <Link href={repoHref(repo)} className={`repo-avatar repo-avatar-${tone}`} aria-hidden="true" tabIndex={-1}>
          {repo.avatarUrl ? (
            <img src={repo.avatarUrl} alt="" width="48" height="48" loading="lazy" referrerPolicy="no-referrer" />
          ) : (
            <span>{(repo.name || "OS").slice(0, 2).toUpperCase()}</span>
          )}
        </Link>
        <div className="saved-card-title">
          <span className="repo-owner">{repo.owner} /</span>
          <Link href={repoHref(repo)}>{repo.name}</Link>
        </div>
        <MatchRing score={score} size={48} stroke={5} tone={tone} />
      </div>
      <p className="saved-card-desc">{repo.description || "No description provided."}</p>
      <div className="saved-card-meta">
        <span>{repo.language || "Language-agnostic"}</span>
        <span>{formatCompact(repo.stars)} stars</span>
        <span>{repo.license?.spdxId || "No license"}</span>
        {repo.source === "snapshot" && <span className="meta-pill meta-pill-snapshot">snapshot</span>}
      </div>
      {missionProgress ? (
        <div className={`saved-card-mission ${missionProgress.isComplete ? "is-complete" : ""}`}>
          <div className="saved-card-mission-top">
            <span>
              <Icon name={missionProgress.isComplete ? "trophy" : "flag"} size={13} />
              {missionProgress.isComplete ? "Mission complete" : "Mission progress"}
            </span>
            <strong>{missionProgress.doneCount}/{missionProgress.total} · {missionProgress.percent}%</strong>
          </div>
          <div
            className="saved-card-mission-bar"
            role="progressbar"
            aria-label={`${repo.fullName} mission progress`}
            aria-valuemin={0}
            aria-valuemax={missionProgress.total}
            aria-valuenow={missionProgress.doneCount}
          >
            <span style={{ width: `${missionProgress.percent}%` }} />
          </div>
        </div>
      ) : (
        <div className="saved-card-mission saved-card-mission-quiet">
          <span><Icon name="flag" size={13} /> Mission not started</span>
          <span>{MISSION_TOTAL} small steps</span>
        </div>
      )}
      <div className="saved-card-actions">
        <Link href={repoHref(repo)} className="btn btn-dark btn-small">
          {missionProgress
            ? missionProgress.isComplete
              ? "Review mission"
              : "Continue mission"
            : "View mission"}{" "}
          <Icon name="arrowRight" size={14} />
        </Link>
        <button
          type="button"
          className={`btn btn-small ${compared ? "btn-compared" : "btn-ghost"}`}
          onClick={() => onCompare(repo)}
          aria-pressed={compared}
        >
          <Icon name="layers" size={14} /> {compared ? "In compare" : "Compare"}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => onCopy(repo)}
          aria-label={`Copy link to ${repo.fullName}`}
          title="Copy link"
        >
          <Icon name="file" size={16} />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => onRemove(repo.fullName)}
          aria-label={`Remove ${repo.fullName} from your shelf`}
          title="Remove from shelf"
        >
          <Icon name="x" size={16} />
        </button>
      </div>
    </article>
  );
}

export function CompareClient() {
  const saved = useSaved();
  const compare = useCompare();
  const missions = useMissions();
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  function handleCompare(repo) {
    const result = compare.toggle(repo);
    if (!result.ok && result.reason === "limit") {
      setToast("Compare tray is full (3 max). Remove one column first.");
      return;
    }
    if (!result.ok) {
      setToast("Could not update the compare tray.");
      return;
    }
    setToast(result.added ? `Added ${repo.name} to compare.` : `Removed ${repo.name} from compare.`);
  }

  async function handleCopy(repo) {
    const url = `${window.location.origin}${repoHref(repo)}`;
    try {
      await navigator.clipboard.writeText(url);
      setToast("Link copied to clipboard.");
    } catch {
      setToast(`Copy this link: ${url}`);
    }
  }

  function handleRemoveSaved(fullName) {
    saved.remove(fullName);
    setToast("Removed from your shelf.");
  }

  const compareNames = new Set(compare.items.map((repo) => String(repo.fullName).toLowerCase()));
  const compareFullNames = compare.items.map((repo) => repo.fullName);
  const savedRepos = saved.items.map((item) => item.repo);

  return (
    <main className="compare-page">
      <div className="container">
        <section className="compare-head">
          <div>
            <span className="eyebrow">
              <Icon name="bookmark" size={15} /> Your shelf
            </span>
            <h1>
              Save the maybes. <em>Compare the finalists.</em>
            </h1>
            <p>
              Up to three repositories side by side: scores, health signals, and starter-friendliness.
              Your shelf lives in this browser, so it is here when you come back.
            </p>
          </div>
          <div className="compare-head-actions">
            <Link href="/profile" className="btn btn-ghost btn-small">
              <Icon name="sliders" size={15} /> Tweak profile
            </Link>
            <Link href="/results" className="btn btn-primary btn-small">
              Find more matches <Icon name="arrowRight" size={15} />
            </Link>
          </div>
        </section>

        {compare.items.length > 0 ? (
          <section className="compare-board" aria-labelledby="compare-title">
            <div className="compare-board-head">
              <div>
                <span className="eyebrow">Side by side</span>
                <h2 id="compare-title">Your compare tray</h2>
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  compare.remove(compare.items[compare.items.length - 1].fullName);
                }}
              >
                Remove last column
              </button>
            </div>

            <div className="compare-scroll">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">Signal</span></th>
                    {compare.items.map((repo, index) => (
                      <th scope="col" key={repo.fullName} className={`compare-repo-head compare-repo-head-${toneFor(index)}`}>
                        <button
                          type="button"
                          className="icon-button compare-remove"
                          onClick={() => compare.remove(repo.fullName)}
                          aria-label={`Remove ${repo.fullName} from compare`}
                        >
                          <Icon name="x" size={15} />
                        </button>
                        <Link href={repoHref(repo)} className={`repo-avatar repo-avatar-${toneFor(index)}`} aria-hidden="true" tabIndex={-1}>
                          {repo.avatarUrl ? (
                            <img src={repo.avatarUrl} alt="" width="48" height="48" referrerPolicy="no-referrer" />
                          ) : (
                            <span>{(repo.name || "OS").slice(0, 2).toUpperCase()}</span>
                          )}
                        </Link>
                        <span className="repo-owner">{repo.owner} /</span>
                        <Link href={repoHref(repo)} className="compare-repo-name">{repo.name}</Link>
                        <div className="compare-ring-wrap">
                          <MatchRing score={repo.match?.score || 0} size={64} stroke={6} tone={toneFor(index)} />
                        </div>
                        <span className="compare-headline">{repo.match?.headline || "Match"}</span>
                        <Link href={repoHref(repo)} className="btn btn-dark btn-small compare-view-btn">
                          View mission <Icon name="arrowRight" size={14} />
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Language</th>
                    {compare.items.map((repo) => <td key={repo.fullName}>{repo.language || "Language-agnostic"}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Matched interests</th>
                    {compare.items.map((repo) => (
                      <td key={repo.fullName}>
                        {(repo.match?.matchedInterestLabels || []).length > 0 ? (
                          <div className="compare-tags">
                            {repo.match.matchedInterestLabels.map((label) => <span key={label}>{label}</span>)}
                          </div>
                        ) : (
                          <span className="muted">None obvious yet</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Starter issues</th>
                    {compare.items.map((repo) => (
                      <td key={repo.fullName}>
                        {Number(repo.beginnerIssueCount) > 0 ? (
                          <strong>{repo.beginnerIssueCount} open</strong>
                        ) : (
                          <span className="muted">None listed now</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">Mission progress</th>
                    {compare.items.map((repo) => {
                      const progress = missions.byRepo.get(String(repo.fullName).toLowerCase())?.progress;
                      return (
                        <td key={repo.fullName}>
                          {progress?.started ? (
                            <div className="compare-progress">
                              <div className="compare-progress-top">
                                <strong>{progress.isComplete ? "Complete" : `${progress.percent}%`}</strong>
                                <span>{progress.doneCount}/{progress.total} steps</span>
                              </div>
                              <div className="compare-progress-bar" aria-hidden="true">
                                <span style={{ width: `${progress.percent}%` }} />
                              </div>
                            </div>
                          ) : (
                            <span className="muted">Not started</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th scope="row">Contributing guide</th>
                    {compare.items.map((repo) => <td key={repo.fullName}><YesNo value={repo.hasContributing} /></td>)}
                  </tr>
                  <tr>
                    <th scope="row">Code of conduct</th>
                    {compare.items.map((repo) => <td key={repo.fullName}><YesNo value={repo.hasCodeOfConduct} /></td>)}
                  </tr>
                  <tr>
                    <th scope="row">License</th>
                    {compare.items.map((repo) => <td key={repo.fullName}>{repo.license?.spdxId || "Not detected"}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Last updated</th>
                    {compare.items.map((repo) => <td key={repo.fullName}>{timeAgo(repo.pushedAt)}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Stars</th>
                    {compare.items.map((repo) => <td key={repo.fullName}>{formatCompact(repo.stars)}</td>)}
                  </tr>
                  <tr>
                    <th scope="row">Data source</th>
                    {compare.items.map((repo) => (
                      <td key={repo.fullName}>{repo.source === "snapshot" ? "Snapshot" : "Live GitHub"}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="empty-state compare-empty">
            <span className="empty-emoji" aria-hidden="true">⚖️</span>
            <h2>No finalists in the compare tray yet.</h2>
            <p>
              Hit <strong>Compare</strong> on up to three repositories from your matches, or add one
              from your saved shelf below. We will line up the scores and signals for you.
            </p>
            <Link href="/results" className="btn btn-primary">
              Back to matches <Icon name="arrowRight" size={16} />
            </Link>
          </section>
        )}

        <section className="saved-shelf" aria-labelledby="shelf-title">
          <div className="shelf-head">
            <div>
              <span className="eyebrow">Saved shelf</span>
              <h2 id="shelf-title">
                {saved.ready ? `${saved.items.length} saved repositor${saved.items.length === 1 ? "y" : "ies"}` : "Loading your shelf…"}
              </h2>
            </div>
            {saved.items.length > 0 && (
              <button
                type="button"
                className="text-button text-button-danger"
                onClick={() => {
                  saved.items.forEach((item) => saved.remove(item.repo.fullName));
                  setToast("Cleared your saved shelf.");
                }}
              >
                Clear shelf
              </button>
            )}
          </div>

          {saved.ready && saved.items.length === 0 ? (
            <div className="empty-state empty-state-soft">
              <span className="empty-emoji" aria-hidden="true">🪴</span>
              <h3>Your shelf is waiting for its first maybe.</h3>
              <p>Save interesting repositories from your matches and they will show up here.</p>
              <Link href="/results" className="btn btn-ghost btn-small">
                Browse matches <Icon name="arrowRight" size={15} />
              </Link>
            </div>
          ) : (
            <div className="saved-grid">
              {saved.items.map((item, index) => (
                <SavedCard
                  key={item.repo.fullName}
                  item={item}
                  index={index}
                  mission={missions.byRepo.get(String(item.repo.fullName).toLowerCase()) || null}
                  compared={compareNames.has(String(item.repo.fullName).toLowerCase())}
                  onCompare={handleCompare}
                  onRemove={handleRemoveSaved}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          )}
        </section>

        {compare.items.length > 0 && savedRepos.length > 0 && (
          <p className="shelf-hint">
            <Icon name="info" size={15} /> Removing a repository from your shelf does not remove it
            from compare. Use the × on a compare column to remove it there.
          </p>
        )}

        {compareFullNames.length > 0 && (
          <div className="compare-footnote">
            <Icon name="shield" size={15} />
            <p>
              Compare uses the data captured when you added each repository. Open a mission for the
              latest starter issues.
            </p>
          </div>
        )}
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
