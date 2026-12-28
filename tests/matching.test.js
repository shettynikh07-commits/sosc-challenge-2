import { describe, expect, it } from "vitest";
import {
  buildSearchQueries,
  formatCompact,
  getMatchedInterests,
  rankRepositories,
  scoreRepository,
  timeAgo,
} from "../lib/matching";
import { DEMO_PROFILE } from "../lib/taxonomy";
import { FALLBACK_REPOS } from "../lib/fallback-repos";

const NOW = Date.parse("2026-12-28T12:00:00Z");

const STUDENT_PROFILE = {
  languages: ["python"],
  interests: ["automation", "devtools"],
  level: "beginner",
  time: "1-2h",
  goal: "first-pr",
};

function makeRepo(overrides = {}) {
  return {
    fullName: "student-tools/snippet-box",
    owner: "student-tools",
    name: "snippet-box",
    description: "A friendly command-line toolbox for automating repetitive student workflows.",
    language: "Python",
    topics: ["automation", "cli", "devtools", "good-first-issue", "beginner-friendly"],
    stars: 4800,
    forks: 120,
    openIssues: 12,
    pushedAt: "2026-12-20T10:00:00Z",
    license: { name: "MIT License", spdxId: "MIT" },
    archived: false,
    size: 1200,
    beginnerIssueCount: 3,
    hasContributing: true,
    hasCodeOfConduct: true,
    hasReadme: true,
    source: "live",
    ...overrides,
  };
}

describe("buildSearchQueries", () => {
  it("builds one query per interest plus a good-first fallback for two interests", () => {
    const queries = buildSearchQueries({
      languages: ["python"],
      interests: ["automation", "ai-data"],
    });

    expect(queries).toEqual([
      "language:Python topic:automation",
      "language:Python topic:machine-learning",
      "language:Python topic:good-first-issues",
    ]);
  });

  it("uses the second topic for a single interest before the fallback", () => {
    const queries = buildSearchQueries({
      languages: ["python"],
      interests: ["automation"],
    });

    expect(queries).toEqual([
      "language:Python topic:automation",
      "language:Python topic:cli",
      "language:Python topic:good-first-issues",
    ]);
  });

  it("searches good-first and beginner-friendly topics when no interest is picked yet", () => {
    const queries = buildSearchQueries({ languages: ["python"], interests: [] });

    expect(queries).toEqual([
      "language:Python topic:good-first-issues",
      "language:Python topic:beginner-friendly",
    ]);
  });

  it("omits the language qualifier for unsure students and cleans extra spaces", () => {
    const queries = buildSearchQueries({
      languages: ["unsure"],
      interests: ["docs"],
    });

    expect(queries).toEqual([
      "topic:documentation",
      "topic:docs",
      "topic:good-first-issues",
    ]);
    expect(queries.every((query) => !query.includes("language:"))).toBe(true);
    expect(queries.every((query) => !query.includes("  "))).toBe(true);
  });

  it("falls back to generic starter topics for an empty profile", () => {
    expect(buildSearchQueries({})).toEqual([
      "topic:good-first-issues",
      "topic:beginner-friendly",
    ]);
  });
});

describe("scoreRepository", () => {
  it("gives a strong, well-documented match a high score with plain-English receipts", () => {
    const result = scoreRepository(makeRepo(), STUDENT_PROFILE, NOW);

    expect(result.score).toBeGreaterThanOrEqual(95);
    expect(result.headline).toBe("Strong match");
    expect(result.breakdown).toHaveLength(7);
    expect(result.breakdown.every((item) => item.active)).toBe(true);
    expect(result.breakdown.find((item) => item.key === "time").percent).toBe(100);
    expect(result.breakdown.find((item) => item.key === "goal").percent).toBe(100);
    expect(result.matchedInterests).toEqual(["automation", "devtools"]);
    expect(result.positives).toHaveLength(3);
    expect(result.positives.join(" ")).toContain("Uses Python");
    expect(result.positives.join(" ")).toContain("automation and developer tools");
    expect(result.positives.join(" ")).toContain("3 open starter issues");
    expect(result.cautions).toEqual([]);
  });

  it("explains a language mismatch instead of silently penalising it", () => {
    const result = scoreRepository(makeRepo({ language: "Java" }), STUDENT_PROFILE, NOW);

    expect(result.score).toBeLessThan(95);
    expect(result.cautions.join(" ")).toContain("mainly uses Java, not Python");
    expect(result.positives.join(" ")).not.toContain("Uses Python");
    expect(result.breakdown.find((item) => item.key === "language").percent).toBe(0);
  });

  it("flags missing starter issues, contributing guide, and license", () => {
    const repo = makeRepo({
      beginnerIssueCount: 0,
      hasContributing: false,
      topics: ["automation", "cli", "devtools"],
      license: null,
    });

    const result = scoreRepository(repo, STUDENT_PROFILE, NOW);
    const cautions = result.cautions.join(" ");

    expect(result.score).toBeLessThan(80);
    expect(cautions).toContain("No open good-first issues");
    expect(cautions).toContain("No contributing guide");
    expect(cautions).toContain("No open-source license");
  });

  it("keeps language fit active but partial for language-agnostic projects", () => {
    const result = scoreRepository(makeRepo({ language: null }), STUDENT_PROFILE, NOW);
    const language = result.breakdown.find((item) => item.key === "language");

    expect(language.active).toBe(true);
    expect(language.percent).toBe(65);
    expect(result.positives.join(" ")).toContain("Language-agnostic");
  });

  it("fills language fit from a matching topic when GitHub lists no primary language", () => {
    const result = scoreRepository(
      makeRepo({
        language: null,
        topics: ["automation", "cli", "devtools", "good-first-issue", "python"],
      }),
      STUDENT_PROFILE,
      NOW,
    );
    const language = result.breakdown.find((item) => item.key === "language");

    expect(language.percent).toBe(100);
    expect(result.positives.join(" ")).toContain("Uses Python");
  });

  it("rebalances the score when the student is unsure about a language", () => {
    const profile = { ...STUDENT_PROFILE, languages: ["unsure"] };
    const result = scoreRepository(makeRepo(), profile, NOW);
    const language = result.breakdown.find((item) => item.key === "language");

    expect(language.active).toBe(false);
    expect(language.percent).toBe(0);
    expect(result.score).toBeGreaterThanOrEqual(90);
  });

  it("lowers time fit for a large codebase when the student only has 30 minutes", () => {
    const bigRepo = makeRepo({ size: 250000 });
    const quick = scoreRepository(bigRepo, { ...STUDENT_PROFILE, time: "30m" }, NOW);
    const deep = scoreRepository(bigRepo, { ...STUDENT_PROFILE, time: "5h+" }, NOW);

    expect(quick.breakdown.find((item) => item.key === "time").percent).toBeLessThanOrEqual(60);
    expect(deep.breakdown.find((item) => item.key === "time").percent).toBe(100);
    expect(quick.score).toBeLessThan(deep.score);
  });

  it("changes goal fit based on what the student wants to get out of contributing", () => {
    const quietRepo = makeRepo({
      beginnerIssueCount: 0,
      hasContributing: false,
      hasCodeOfConduct: false,
    });
    const firstPr = scoreRepository(quietRepo, { ...STUDENT_PROFILE, goal: "first-pr" }, NOW);
    const portfolio = scoreRepository(quietRepo, { ...STUDENT_PROFILE, goal: "portfolio" }, NOW);
    const firstPrGoal = firstPr.breakdown.find((item) => item.key === "goal").percent;
    const portfolioGoal = portfolio.breakdown.find((item) => item.key === "goal").percent;

    expect(firstPrGoal).toBe(15);
    expect(portfolioGoal).toBe(85);
    expect(portfolio.score).toBeGreaterThan(firstPr.score);
  });

  it("adds a time-aware caution for a large codebase on a small weekly budget", () => {
    const result = scoreRepository(
      makeRepo({ size: 250000 }),
      { ...STUDENT_PROFILE, time: "30m" },
      NOW,
    );

    expect(result.cautions.join(" ")).toMatch(/large codebase for 30 min a week/i);
  });
});

describe("getMatchedInterests", () => {
  it("matches on topics and description keywords", () => {
    const repo = makeRepo({
      topics: ["automation", "cli"],
      description: "A small toolkit for machine learning experiments.",
    });

    const matched = getMatchedInterests(repo, {
      interests: ["automation", "ai-data", "games"],
    });

    expect(matched.map((interest) => interest.id)).toEqual(["automation", "ai-data"]);
  });

  it("returns no matches when nothing lines up", () => {
    const repo = makeRepo({ topics: ["gardening"], description: "Plant watering reminders." });

    expect(getMatchedInterests(repo, { interests: ["games"] })).toEqual([]);
  });
});

describe("rankRepositories", () => {
  it("deduplicates, drops archived repos, sorts by score, and returns the strongest fits", () => {
    const best = makeRepo({ fullName: "student-tools/snippet-box", name: "snippet-box" });
    const duplicate = makeRepo({
      fullName: "STUDENT-TOOLS/SNIPPET-BOX",
      name: "SNIPPET-BOX",
      language: "Ruby",
      stars: 10,
    });
    const archived = makeRepo({
      fullName: "old/archive",
      owner: "old",
      name: "archive",
      archived: true,
    });
    const weaker = makeRepo({
      fullName: "student-tools/older-box",
      owner: "student-tools",
      name: "older-box",
      description: "Short",
      topics: ["automation"],
      beginnerIssueCount: 0,
      hasContributing: false,
      pushedAt: "2025-01-01T00:00:00Z",
      stars: 25,
    });

    const ranked = rankRepositories([best, archived, weaker, duplicate], STUDENT_PROFILE, {
      now: NOW,
      limit: 5,
    });

    expect(ranked.map((repo) => repo.fullName)).toEqual([
      "student-tools/snippet-box",
      "student-tools/older-box",
    ]);
    expect(ranked[0].match.score).toBeGreaterThan(ranked[1].match.score);
    expect(rankRepositoryNames([weaker, best, duplicate, archived], 1)).toEqual([
      "student-tools/snippet-box",
    ]);
  });

  it("ranks the curated snapshot into a sorted shortlist without archived repos", () => {
    const ranked = rankRepositories(FALLBACK_REPOS, DEMO_PROFILE, { now: NOW, limit: 10 });

    expect(ranked.length).toBeGreaterThanOrEqual(5);
    expect(ranked.length).toBeLessThanOrEqual(10);
    expect(ranked.every((repo) => repo.source === "snapshot" && !repo.archived)).toBe(true);
    expect(ranked.every((repo) => repo.match.score >= 0 && repo.match.score <= 100)).toBe(true);
    for (let index = 1; index < ranked.length; index += 1) {
      expect(ranked[index - 1].match.score).toBeGreaterThanOrEqual(ranked[index].match.score);
    }
  });
});

function rankRepositoryNames(repos, limit) {
  return rankRepositories(repos, STUDENT_PROFILE, { now: NOW, limit }).map((repo) => repo.fullName);
}

describe("formatting helpers", () => {
  it("formats relative update times", () => {
    expect(timeAgo("2026-12-28T10:00:00Z", NOW)).toBe("today");
    expect(timeAgo("2026-12-27T11:00:00Z", NOW)).toBe("yesterday");
    expect(timeAgo("2026-12-18T12:00:00Z", NOW)).toBe("10 days ago");
    expect(timeAgo("2026-11-18T12:00:00Z", NOW)).toBe("about a month ago");
    expect(timeAgo("2026-09-19T12:00:00Z", NOW)).toBe("3 months ago");
    expect(timeAgo("2025-08-15T12:00:00Z", NOW)).toBe("over a year ago");
    expect(timeAgo("2024-01-01T00:00:00Z", NOW)).toBe("over two years ago");
    expect(timeAgo(null, NOW)).toBe("at an unknown time");
    expect(timeAgo("not-a-date", NOW)).toBe("at an unknown time");
  });

  it("formats compact counts", () => {
    expect(formatCompact(999)).toBe("999");
    expect(formatCompact(1500)).toBe("1.5k");
    expect(formatCompact(2000)).toBe("2k");
    expect(formatCompact(1250000)).toBe("1.3m");
    expect(formatCompact(null)).toBe("0");
  });
});
