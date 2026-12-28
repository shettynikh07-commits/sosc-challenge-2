import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GitHubError,
  getRecommendations,
  getRepoDetail,
  isValidFullName,
} from "../lib/github";
import { FALLBACK_REPOS, FALLBACK_SNAPSHOT_DATE } from "../lib/fallback-repos";
import { buildSearchQueries } from "../lib/matching";

const PROFILE = {
  languages: ["python"],
  interests: ["automation", "devtools"],
  level: "beginner",
  time: "1-2h",
  goal: "first-pr",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

function networkDown() {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
}

function rateLimited() {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      headers: new Headers({ "x-ratelimit-remaining": "0" }),
      json: async () => ({}),
    }),
  );
}

describe("isValidFullName", () => {
  it("accepts GitHub-style owner/name values and rejects unsafe ones", () => {
    expect(isValidFullName("processing/p5.js")).toBe(true);
    expect(isValidFullName("TheAlgorithms/Python")).toBe(true);
    expect(isValidFullName("owner/repo_name-2")).toBe(true);
    expect(isValidFullName("processing")).toBe(false);
    expect(isValidFullName("../etc/passwd")).toBe(false);
    expect(isValidFullName("owner/repo/extra")).toBe(false);
    expect(isValidFullName("owner/repo?tab=readme")).toBe(false);
    expect(isValidFullName("")).toBe(false);
  });
});

describe("getRecommendations fallback behaviour", () => {
  it("returns the curated snapshot when the network is unavailable", async () => {
    networkDown();

    const data = await getRecommendations(PROFILE);

    expect(data.meta.source).toBe("snapshot");
    expect(data.meta.snapshotDate).toBe(FALLBACK_SNAPSHOT_DATE);
    expect(data.meta.queries).toEqual(buildSearchQueries(PROFILE));
    expect(data.meta.message).toMatch(/unavailable/i);
    expect(data.repos.length).toBeGreaterThan(0);
    expect(data.repos.length).toBeLessThanOrEqual(10);
    expect(data.repos.every((repo) => repo.source === "snapshot")).toBe(true);
  });

  it("returns the snapshot with a rate-limit message when GitHub rejects with a rate limit", async () => {
    rateLimited();

    const data = await getRecommendations(PROFILE);

    expect(data.meta.source).toBe("snapshot");
    expect(data.meta.message).toMatch(/resting|breather/i);
    expect(data.repos.length).toBeGreaterThan(0);
    expect(data.repos.every((repo) => typeof repo.match?.score === "number")).toBe(true);
  });
});

describe("getRepoDetail fallback behaviour", () => {
  it("serves a scored snapshot detail for a known repo when live data fails", async () => {
    networkDown();

    const data = await getRepoDetail("processing/p5.js", PROFILE);

    expect(data.meta.source).toBe("snapshot");
    expect(data.repo.fullName).toBe("processing/p5.js");
    expect(data.repo.source).toBe("snapshot");
    expect(data.repo.match.score).toBeGreaterThan(0);
    expect(data.repo.match.breakdown).toHaveLength(7);
  });

  it("does not reveal an arbitrary repo when it is not in the snapshot", async () => {
    networkDown();

    await expect(getRepoDetail("example/not-in-snapshot", PROFILE)).rejects.toBeInstanceOf(
      GitHubError,
    );
  });

  it("rejects invalid repository names before making any network request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(getRepoDetail("../etc/passwd", PROFILE)).rejects.toMatchObject({
      status: 400,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("fallback data invariants", () => {
  it("contains unique, well-formed snapshot entries", () => {
    const names = FALLBACK_REPOS.map((repo) => repo.fullName.toLowerCase());

    expect(new Set(names).size).toBe(FALLBACK_REPOS.length);
    expect(FALLBACK_REPOS.length).toBeGreaterThanOrEqual(10);

    for (const repo of FALLBACK_REPOS) {
      expect(repo.source, repo.fullName).toBe("snapshot");
      expect(repo.archived, repo.fullName).toBe(false);
      expect(repo.fullName.toLowerCase(), repo.fullName).toBe(
        `${repo.owner}/${repo.name}`.toLowerCase(),
      );
      expect(repo.htmlUrl, repo.fullName).toMatch(/^https:\/\/github\.com\//);
      expect(Number.isFinite(repo.stars), repo.fullName).toBe(true);
      expect(repo.stars, repo.fullName).toBeGreaterThanOrEqual(0);
      expect(Number.isNaN(Date.parse(repo.pushedAt)), repo.fullName).toBe(false);
      expect(repo.license?.spdxId, repo.fullName).toBeTruthy();
      expect(Array.isArray(repo.topics), repo.fullName).toBe(true);
      expect(Array.isArray(repo.goodFirstIssues), repo.fullName).toBe(true);
      expect(Array.isArray(repo.helpWantedIssues), repo.fullName).toBe(true);
      expect(repo.beginnerIssueCount, repo.fullName).toBe(
        repo.goodFirstIssues.length + repo.helpWantedIssues.length,
      );
      expect(typeof repo.hasContributing, repo.fullName).toBe("boolean");
      expect(typeof repo.hasCodeOfConduct, repo.fullName).toBe("boolean");
    }
  });
});
