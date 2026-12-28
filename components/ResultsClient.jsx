"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "./Icon";
import { RepoCard } from "./RepoCard";
import { loadProfile } from "@/lib/storage";
import { useMissions } from "@/lib/useMissions";
import { useCompare, useSaved } from "@/lib/useRepoLists";
import {
  getGoal,
  getInterest,
  getLanguage,
  getLevel,
  getTime,
} from "@/lib/taxonomy";

function profileChips(profile) {
  if (!profile) return [];
  const language = getLanguage(profile.languages[0]);
  const level = getLevel(profile.level);
  const time = getTime(profile.time);
  const goal = getGoal(profile.goal);
  const interests = profile.interests.map(getInterest).filter(Boolean);
  return [
    language ? `${language.emoji} ${language.label}` : null,
    ...interests.map((interest) => `${interest.emoji} ${interest.label}`),
    level ? `${level.emoji} ${level.title}` : null,
    time ? `⏳ ${time.label} / week` : null,
    goal ? `${goal.emoji} ${goal.label}` : null,
  ].filter(Boolean);
}

function SkeletonCard() {
  return (
    <div className="repo-card repo-card-skeleton" aria-hidden="true">
      <div className="skeleton-row">
        <span className="skeleton skeleton-avatar" />
        <div className="skeleton-lines">
          <span className="skeleton skeleton-line skeleton-line-short" />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-line skeleton-line-mid" />
        </div>
        <span className="skeleton skeleton-ring" />
      </div>
      <div className="skeleton-pills">
        <span className="skeleton skeleton-pill" />
        <span className="skeleton skeleton-pill" />
        <span className="skeleton skeleton-pill" />
      </div>
      <span className="skeleton skeleton-line" />
      <span className="skeleton skeleton-line skeleton-line-mid" />
    </div>
  );
}

export function ResultsClient() {
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState("loading");
  const [repos, setRepos] = useState([]);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [starterOnly, setStarterOnly] = useState(false);
  const [languageFilter, setLanguageFilter] = useState("all");
  const [sortBy, setSortBy] = useState("match");
  const [toast, setToast] = useState("");

  const saved = useSaved();
  const compare = useCompare();
  const missions = useMissions();

  const fetchRecommendations = useCallback(async (nextProfile) => {
    setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: nextProfile }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "The search did not come back with results.");
      }
      setRepos(Array.isArray(data.repos) ? data.repos : []);
      setMeta(data.meta || null);
      setStarterOnly(false);
      setLanguageFilter("all");
      setSortBy("match");
      setStatus("ready");
    } catch (requestError) {
      setError(requestError?.message || "Something went wrong while searching.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const stored = loadProfile();
    if (!stored) {
      setStatus("no-profile");
      return;
    }
    setProfile(stored);
    fetchRecommendations(stored);
  }, [fetchRecommendations]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const savedNames = useMemo(
    () => new Set(saved.items.map((item) => String(item.repo.fullName).toLowerCase())),
    [saved.items],
  );
  const compareNames = useMemo(
    () => new Set(compare.items.map((repo) => String(repo.fullName).toLowerCase())),
    [compare.items],
  );

  const languageOptions = useMemo(() => {
    const set = new Set(repos.map((repo) => repo.language || "Language-agnostic"));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [repos]);

  const visibleRepos = useMemo(() => {
    const filtered = repos.filter((repo) => {
      if (starterOnly && !(Number(repo.beginnerIssueCount) > 0)) return false;
      if (languageFilter !== "all") {
        const repoLanguage = repo.language || "Language-agnostic";
        if (repoLanguage !== languageFilter) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "updated") {
        return (new Date(b.pushedAt || 0).getTime() || 0) - (new Date(a.pushedAt || 0).getTime() || 0);
      }
      if (sortBy === "stars") {
        return (b.stars || 0) - (a.stars || 0);
      }
      if ((b.match?.score || 0) !== (a.match?.score || 0)) {
        return (b.match?.score || 0) - (a.match?.score || 0);
      }
      return (b.stars || 0) - (a.stars || 0);
    });
  }, [languageFilter, repos, sortBy, starterOnly]);

  function handleSave(repo) {
    const result = saved.toggle(repo);
    if (!result.ok) {
      setToast("Could not save that repo. Your browser storage may be full or blocked.");
      return;
    }
    setToast(result.saved ? `Saved ${repo.fullName} to your shelf.` : `Removed ${repo.fullName} from your shelf.`);
  }

  function handleCompare(repo) {
    const result = compare.toggle(repo);
    if (!result.ok && result.reason === "limit") {
      setToast("Compare tray is full (3 max). Remove one on your shelf, then add another.");
      return;
    }
    if (!result.ok) {
      setToast("Could not update the compare tray. Your browser storage may be blocked.");
      return;
    }
    setToast(result.added ? `Added ${repo.name} to compare.` : `Removed ${repo.name} from compare.`);
  }

  function resetFilters() {
    setStarterOnly(false);
    setLanguageFilter("all");
    setSortBy("match");
  }

  const chips = profileChips(profile);
  const isSnapshot = meta?.source === "snapshot";
  const hasActiveFilters = starterOnly || languageFilter !== "all" || sortBy !== "match";

  if (status === "no-profile") {
    return (
      <main className="results-page">
        <div className="container narrow-container">
          <div className="empty-state empty-state-big">
            <span className="empty-emoji" aria-hidden="true">🧭</span>
            <span className="eyebrow">No starter pack yet</span>
            <h1>First, tell us what you like.</h1>
            <p>
              We need a tiny bit of info before we can rank repositories for you. It takes about a
              minute, and you can change every answer later.
            </p>
            <Link href="/profile" className="btn btn-primary btn-large">
              Build my starter pack <Icon name="arrowRight" size={18} />
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={`results-page ${compare.count > 0 ? "has-compare-tray" : ""}`}>
      <div className="container">
        <section className="results-head">
          <div className="results-head-copy">
            <span className="eyebrow">
              <Icon name="sparkle" size={15} /> Your starter pack
            </span>
            <h1>
              Repos that fit <em>you, right now.</em>
            </h1>
            <p>
              Ranked by our explainable score. Open a mission to see the readiness checklist,
              starter issues, and your first tiny move.
            </p>
            {chips.length > 0 && (
              <div className="profile-chips" aria-label="Your profile choices">
                {chips.map((chip) => (
                  <span className="profile-chip" key={chip}>{chip}</span>
                ))}
              </div>
            )}
          </div>

          <div className="results-head-actions">
            <Link href="/profile" className="btn btn-ghost btn-small">
              <Icon name="sliders" size={15} /> Edit profile
            </Link>
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => profile && fetchRecommendations(profile)}
              disabled={status === "loading"}
            >
              <Icon name="refresh" size={15} /> Refresh
            </button>
          </div>
        </section>

        {status === "loading" && (
          <section aria-live="polite">
            <div className="searching-banner">
              <span className="searching-spinner" aria-hidden="true" />
              <div>
                <strong>Knocking on GitHub’s door…</strong>
                <p>Searching public repositories, checking starter issues, then ranking the best fits.</p>
              </div>
            </div>
            <div className="results-list">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </section>
        )}

        {status === "error" && (
          <section className="empty-state" role="alert">
            <span className="empty-emoji" aria-hidden="true">📡</span>
            <h2>The search took a nap.</h2>
            <p>{error || "We could not fetch recommendations right now."}</p>
            <div className="empty-actions">
              <button type="button" className="btn btn-primary" onClick={() => profile && fetchRecommendations(profile)}>
                <Icon name="refresh" size={16} /> Try again
              </button>
              <Link href="/profile" className="btn btn-ghost">Edit profile</Link>
            </div>
          </section>
        )}

        {status === "ready" && (
          <>
            <div className={`source-banner ${isSnapshot ? "source-banner-snapshot" : "source-banner-live"}`}>
              <div className="source-banner-main">
                <span className={`source-dot ${isSnapshot ? "is-snapshot" : "is-live"}`} aria-hidden="true" />
                <div>
                  <strong>
                    {isSnapshot ? "Curated snapshot active" : "Live from GitHub"}
                  </strong>
                  <p>
                    {isSnapshot
                      ? meta?.message || "GitHub’s live API is unavailable, so we’re showing a hand-checked snapshot."
                      : "Repository data, starter issues, and community files were fetched from GitHub’s public API just now."}
                  </p>
                </div>
              </div>
              {meta?.queries?.length > 0 && (
                <details className="query-details">
                  <summary>What we searched</summary>
                  <ul>
                    {meta.queries.map((query) => (
                      <li key={query}><code>{query}</code></li>
                    ))}
                  </ul>
                </details>
              )}
            </div>

            <div className="results-toolbar">
              <div className="results-count" aria-live="polite">
                <strong>{visibleRepos.length}</strong> of {repos.length} matches
                {hasActiveFilters && <span className="filtered-note"> · filters on</span>}
              </div>

              <div className="filter-controls">
                <button
                  type="button"
                  className={`filter-toggle ${starterOnly ? "is-on" : ""}`}
                  aria-pressed={starterOnly}
                  onClick={() => setStarterOnly((value) => !value)}
                >
                  <Icon name="sparkle" size={15} /> Starter issues only
                </button>

                <label className="select-wrap">
                  <span className="sr-only">Filter by language</span>
                  <select value={languageFilter} onChange={(event) => setLanguageFilter(event.target.value)}>
                    <option value="all">All languages</option>
                    {languageOptions.map((language) => (
                      <option key={language} value={language}>{language}</option>
                    ))}
                  </select>
                  <Icon name="chevronDown" size={14} />
                </label>

                <label className="select-wrap">
                  <span className="sr-only">Sort matches</span>
                  <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                    <option value="match">Best match first</option>
                    <option value="updated">Recently updated</option>
                    <option value="stars">Most starred</option>
                  </select>
                  <Icon name="chevronDown" size={14} />
                </label>
              </div>
            </div>

            {visibleRepos.length > 0 ? (
              <div className="results-list">
                {visibleRepos.map((repo, index) => (
                  <RepoCard
                    key={repo.fullName}
                    repo={repo}
                    index={index}
                    saved={savedNames.has(String(repo.fullName).toLowerCase())}
                    compared={compareNames.has(String(repo.fullName).toLowerCase())}
                    mission={missions.byRepo.get(String(repo.fullName).toLowerCase()) || null}
                    onToggleSave={handleSave}
                    onToggleCompare={handleCompare}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-emoji" aria-hidden="true">🔎</span>
                <h2>No matches with those filters.</h2>
                <p>Your filters are a little too specific. Loosen one and your list should come back.</p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Reset filters
                </button>
              </div>
            )}

            <div className="results-footnote">
              <Icon name="info" size={15} />
              <p>
                Match scores are recommendation signals, not a guarantee. Always read a project’s
                README and contributing guide before you start.
              </p>
            </div>
          </>
        )}
      </div>

      {compare.count > 0 && (
        <div className="compare-tray" role="region" aria-label="Compare tray">
          <div className="container compare-tray-inner">
            <div className="compare-tray-info">
              <span className="compare-tray-icon" aria-hidden="true"><Icon name="layers" size={18} /></span>
              <div>
                <strong>{compare.count}/3 repos in your compare tray</strong>
                <span>See scores, health, and starter signals side by side.</span>
              </div>
            </div>
            <div className="compare-tray-actions">
              <Link href="/compare" className="btn btn-primary btn-small">
                Compare now <Icon name="arrowRight" size={16} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          <Icon name="sparkle" size={15} />
          <span>{toast}</span>
        </div>
      )}
    </main>
  );
}
