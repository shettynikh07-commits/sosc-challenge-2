import { describe, expect, it } from "vitest";
import { EMPTY_PROFILE, isProfileComplete, validateProfile } from "../lib/profile";
import { DEMO_PROFILE, STARTER_PACKS } from "../lib/taxonomy";

describe("validateProfile", () => {
  it("accepts the demo profile and every curated starter pack", () => {
    expect(validateProfile(DEMO_PROFILE).valid).toBe(true);
    for (const pack of STARTER_PACKS) {
      expect(validateProfile(pack.profile).valid, pack.id).toBe(true);
    }
  });

  it("rejects an empty profile with friendly field errors", () => {
    const result = validateProfile(EMPTY_PROFILE);

    expect(result.valid).toBe(false);
    expect(result.errors.languages).toMatch(/at least one language/i);
    expect(result.errors.interests).toMatch(/at least one interest/i);
  });

  it("rejects null, arrays, and primitive input", () => {
    for (const input of [null, undefined, "python", 42, []]) {
      const result = validateProfile(input);
      expect(result.valid).toBe(false);
      expect(Object.keys(result.errors).length).toBeGreaterThan(0);
    }
  });

  it("requires unsure to be selected on its own", () => {
    const result = validateProfile({ languages: ["unsure", "python"], interests: ["web"] });

    expect(result.valid).toBe(false);
    expect(result.errors.languages).toMatch(/only/i);
  });

  it("accepts unsure on its own", () => {
    const result = validateProfile({ languages: ["unsure"], interests: ["web"] });

    expect(result.valid).toBe(true);
    expect(result.profile.languages).toEqual(["unsure"]);
  });

  it("normalizes casing, deduplicates, filters unknown ids, and caps interest count", () => {
    const result = validateProfile({
      languages: ["Python", "python", "go"],
      interests: ["automation", "automation", "web", "design", "games", "docs", "unknown"],
      level: "wizard",
      time: "forever",
      goal: "fame",
    });

    expect(result.valid).toBe(true);
    expect(result.profile).toEqual({
      languages: ["python", "go"],
      interests: ["automation", "web", "design", "games"],
      level: "beginner",
      time: "1-2h",
      goal: "first-pr",
    });
  });

  it("filters out unknown ids before deciding the profile is empty", () => {
    const result = validateProfile({ languages: ["cobol"], interests: ["napping"] });

    expect(result.valid).toBe(false);
    expect(result.errors.languages).toBeTruthy();
    expect(result.errors.interests).toBeTruthy();
  });
});

describe("isProfileComplete", () => {
  it("mirrors validateProfile validity", () => {
    expect(isProfileComplete(DEMO_PROFILE)).toBe(true);
    expect(isProfileComplete({})).toBe(false);
  });
});
