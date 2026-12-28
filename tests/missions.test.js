import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  MISSION_TOTAL,
  buildAchievements,
  getMissionProgress,
  sanitizeMissionSteps,
  sortMissionEntries,
  summarizeMissions,
} from "../lib/missions";
import {
  getMissionHistory,
  resetMission,
  saveMissionSteps,
  setScope,
} from "../lib/storage";

const originalWindow = globalThis.window;
const originalCustomEvent = globalThis.CustomEvent;
let events = [];
let store = null;

function makeLocalStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    key(index) {
      return Array.from(data.keys())[index] ?? null;
    },
    getItem(key) {
      return data.has(String(key)) ? data.get(String(key)) : null;
    },
    setItem(key, value) {
      data.set(String(key), String(value));
    },
    removeItem(key) {
      data.delete(String(key));
    },
  };
}

function setStore(initial = {}) {
  store = makeLocalStorage(initial);
  globalThis.window = {
    localStorage: store,
    dispatchEvent: (event) => {
      events.push(event.type);
      return true;
    },
  };
  return store;
}

beforeEach(() => {
  events = [];
  setStore();
});

afterAll(() => {
  if (originalWindow === undefined) {
    Reflect.deleteProperty(globalThis, "window");
  } else {
    globalThis.window = originalWindow;
  }
  if (originalCustomEvent === undefined) {
    Reflect.deleteProperty(globalThis, "CustomEvent");
  } else {
    globalThis.CustomEvent = originalCustomEvent;
  }
});

if (typeof globalThis.CustomEvent === "undefined") {
  globalThis.CustomEvent = class CustomEvent {
    constructor(type) {
      this.type = type;
    }
  };
}

describe("mission step helpers", () => {
  it("keeps known steps, removes duplicates and unknown ids, and uses canonical order", () => {
    expect(MISSION_TOTAL).toBe(5);
    expect(sanitizeMissionSteps(["pr", "read", "read", "bogus", null])).toEqual(["read", "pr"]);
    expect(sanitizeMissionSteps({ steps: ["ask", "run"] })).toEqual(["run", "ask"]);
    expect(sanitizeMissionSteps(null)).toEqual([]);
  });

  it("calculates progress, status, tone, and the next step", () => {
    const empty = getMissionProgress([]);
    expect(empty).toMatchObject({
      doneCount: 0,
      total: 5,
      percent: 0,
      started: false,
      isComplete: false,
      statusKey: "not-started",
      tone: "quiet",
    });
    expect(empty.nextStep.id).toBe("read");

    const inProgress = getMissionProgress(["read", "run"]);
    expect(inProgress).toMatchObject({
      doneCount: 2,
      percent: 40,
      started: true,
      isComplete: false,
      statusKey: "in-progress",
      tone: "sky",
    });
    expect(inProgress.nextStep.id).toBe("pick");

    const halfway = getMissionProgress(["read", "run", "pick"]);
    expect(halfway).toMatchObject({
      percent: 60,
      statusKey: "almost-there",
      tone: "sun",
    });
    expect(halfway.nextStep.id).toBe("ask");

    const complete = getMissionProgress(["pr", "ask", "pick", "run", "read", "extra"]);
    expect(complete).toMatchObject({
      doneCount: 5,
      percent: 100,
      started: true,
      isComplete: true,
      statusLabel: "Mission complete",
      tone: "lime",
    });
    expect(complete.nextStep).toBeNull();
  });

  it("builds achievements and overall stats from mission progress", () => {
    const empty = buildAchievements([]);
    expect(empty).toHaveLength(6);
    expect(empty.every((achievement) => !achievement.earned)).toBe(true);
    expect(summarizeMissions([])).toMatchObject({
      startedCount: 0,
      completeCount: 0,
      inProgressCount: 0,
      totalSteps: 0,
      percent: 0,
      earnedAchievements: 0,
      achievementCount: 6,
    });

    const partial = summarizeMissions([{ steps: ["read"] }]);
    expect(partial).toMatchObject({
      startedCount: 1,
      completeCount: 0,
      totalSteps: 1,
      totalPossibleSteps: 5,
      percent: 20,
      bestDoneCount: 1,
      earnedAchievements: 1,
    });
    const partialBadges = buildAchievements([{ steps: ["read"] }]);
    expect(partialBadges.find((badge) => badge.id === "first-step")).toMatchObject({
      earned: true,
      current: 1,
      target: 1,
    });
    expect(partialBadges.find((badge) => badge.id === "halfway").earned).toBe(false);

    const oneComplete = buildAchievements([{ steps: ["read", "run", "pick", "ask", "pr"] }]);
    expect(oneComplete.filter((badge) => badge.earned).map((badge) => badge.id)).toEqual([
      "first-step",
      "halfway",
      "first-finish",
    ]);

    const threeComplete = summarizeMissions([
      { steps: ["read", "run", "pick", "ask", "pr"] },
      { steps: ["read", "run", "pick", "ask", "pr"] },
      { steps: ["read", "run", "pick", "ask", "pr"] },
    ]);
    expect(threeComplete).toMatchObject({
      startedCount: 3,
      completeCount: 3,
      inProgressCount: 0,
      totalSteps: 15,
      percent: 100,
      earnedAchievements: 6,
    });
    const allBadges = buildAchievements(
      Array.from({ length: 3 }, () => ({ steps: ["read", "run", "pick", "ask", "pr"] })),
    );
    expect(allBadges.every((badge) => badge.earned)).toBe(true);

    const mixed = summarizeMissions([
      { steps: ["read", "run", "pick", "ask", "pr"] },
      { steps: ["read", "run", "pick"] },
    ]);
    expect(mixed).toMatchObject({
      startedCount: 2,
      completeCount: 1,
      inProgressCount: 1,
      totalSteps: 8,
      totalPossibleSteps: 10,
      percent: 80,
      bestDoneCount: 5,
      earnedAchievements: 3,
    });
  });

  it("sorts in-progress missions first and completed missions last, newest first within each group", () => {
    const sorted = sortMissionEntries([
      { fullName: "a/one", steps: ["read"], updatedAt: "2026-12-26T10:00:00Z", progress: { doneCount: 1 } },
      { fullName: "b/two", steps: ["read", "run", "pick", "ask", "pr"], updatedAt: "2026-12-27T10:00:00Z" },
      { fullName: "c/three", steps: ["read", "run"], updatedAt: "2026-12-28T10:00:00Z" },
    ]);
    expect(sorted.map((entry) => entry.fullName)).toEqual(["c/three", "a/one", "b/two"]);
  });
});

describe("mission storage", () => {
  it("migrates legacy array progress, reads object records, ignores empty or broken data, and enriches from the saved shelf", () => {
    setStore({
      "openstart:mission:v1:guest:processing/p5.js": JSON.stringify(["pick", "read", "unknown"]),
      "openstart:mission:v1:guest:freecodecamp/freecodecamp": JSON.stringify({
        steps: ["read", "run", "pick", "ask", "pr"],
        repo: {
          fullName: "freeCodeCamp/freeCodeCamp",
          owner: "freeCodeCamp",
          name: "freeCodeCamp",
          avatarUrl: "https://example.com/fcc.png",
        },
        updatedAt: "2026-12-27T10:00:00.000Z",
      }),
      "openstart:mission:v1:guest:empty/repo": JSON.stringify([]),
      "openstart:mission:v1:guest:broken/entry": "{bad json",
      "openstart:mission:v1:user-alice:other/repo": JSON.stringify(["read"]),
      "openstart:saved:v1:guest": JSON.stringify([
        {
          repo: {
            fullName: "processing/p5.js",
            owner: "processing",
            name: "p5.js",
            avatarUrl: "https://example.com/p5.png",
          },
          savedAt: "2026-12-28T10:00:00.000Z",
        },
      ]),
    });

    const history = getMissionHistory();
    expect(history).toHaveLength(2);

    const p5 = history.find((entry) => entry.fullName === "processing/p5.js");
    expect(p5).toMatchObject({
      owner: "processing",
      name: "p5.js",
      avatarUrl: "https://example.com/p5.png",
      updatedAt: null,
    });
    expect(p5.steps).toEqual(["read", "pick"]);
    expect(p5.progress.percent).toBe(40);

    const fcc = history.find((entry) => entry.fullName === "freeCodeCamp/freeCodeCamp");
    expect(fcc.progress.isComplete).toBe(true);
    expect(fcc.avatarUrl).toBe("https://example.com/fcc.png");
    expect(fcc.updatedAt).toBe("2026-12-27T10:00:00.000Z");

    setScope("user-alice");
    const scoped = getMissionHistory();
    expect(scoped.map((entry) => entry.fullName)).toEqual(["other/repo"]);
    expect(scoped[0].progress.percent).toBe(20);
  });

  it("saves canonical steps with repo metadata, preserves metadata on updates, and resets", () => {
    const repo = {
      fullName: "processing/p5.js",
      owner: "processing",
      name: "p5.js",
      avatarUrl: "https://example.com/p5.png",
    };

    expect(saveMissionSteps("processing/p5.js", ["pr", "read", "bogus"], repo)).toBe(true);
    expect(events).toContain("openstart:mission-changed");
    let history = getMissionHistory();
    expect(history).toHaveLength(1);
    expect(history[0].steps).toEqual(["read", "pr"]);
    expect(history[0].progress.percent).toBe(40);
    expect(history[0].avatarUrl).toBe("https://example.com/p5.png");
    expect(history[0].updatedAt).toBeTruthy();

    expect(saveMissionSteps("processing/p5.js", ["read", "run", "pick"], null)).toBe(true);
    history = getMissionHistory();
    expect(history[0].steps).toEqual(["read", "run", "pick"]);
    expect(history[0].avatarUrl).toBe("https://example.com/p5.png");
    expect(history[0].progress.statusKey).toBe("almost-there");

    expect(resetMission("processing/p5.js")).toBe(true);
    expect(getMissionHistory()).toEqual([]);

    saveMissionSteps("processing/p5.js", ["read"], repo);
    saveMissionSteps("processing/p5.js", [], repo);
    expect(getMissionHistory()).toEqual([]);
  });

  it("keeps guest and signed-in progress separate", () => {
    saveMissionSteps("processing/p5.js", ["read"], null);
    setScope("user-alice");
    expect(getMissionHistory()).toEqual([]);
    saveMissionSteps("freeCodeCamp/freeCodeCamp", ["read", "run"], null);
    expect(getMissionHistory().map((entry) => entry.fullName)).toEqual(["freeCodeCamp/freeCodeCamp"]);
    setScope("guest");
    const guest = getMissionHistory();
    expect(guest.map((entry) => entry.fullName)).toEqual(["processing/p5.js"]);
    expect(guest[0].progress.doneCount).toBe(1);
  });
});
