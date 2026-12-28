import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createOAuthState,
  createSessionToken,
  getAppOrigin,
  getRedirectUri,
  isAuthConfigured,
  publicUser,
  verifySessionToken,
} from "../lib/auth";

const ENV_KEYS = [
  "AUTH_SECRET",
  "GITHUB_CLIENT_ID",
  "GITHUB_CLIENT_SECRET",
  "NEXT_PUBLIC_APP_URL",
];
let originalEnv;

beforeEach(() => {
  originalEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));
  for (const key of ENV_KEYS) delete process.env[key];
});

afterEach(() => {
  vi.useRealTimers();
  for (const key of ENV_KEYS) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

function configureAuth() {
  process.env.AUTH_SECRET = "unit-test-secret-that-is-long-enough";
  process.env.GITHUB_CLIENT_ID = "client-id";
  process.env.GITHUB_CLIENT_SECRET = "client-secret";
}

const SAMPLE_USER = {
  login: "ada-lovelace",
  name: "Ada Lovelace",
  avatarUrl: "https://avatars.githubusercontent.com/u/1",
  htmlUrl: "https://github.com/ada-lovelace",
};

describe("auth configuration", () => {
  it("is unconfigured without all three required env values", () => {
    expect(isAuthConfigured()).toBe(false);

    process.env.GITHUB_CLIENT_ID = "client-id";
    process.env.GITHUB_CLIENT_SECRET = "client-secret";
    expect(isAuthConfigured()).toBe(false);

    process.env.AUTH_SECRET = "secret";
    expect(isAuthConfigured()).toBe(true);
  });

  it("derives the app origin from the request and redirect URI", () => {
    const request = { url: "http://localhost:3000/api/auth/login" };

    expect(getAppOrigin(request)).toBe("http://localhost:3000");
    expect(getRedirectUri(request)).toBe("http://localhost:3000/api/auth/callback");
  });

  it("prefers a valid configured public app URL and ignores malformed values", () => {
    const request = { url: "http://localhost:3000/api/auth/login" };

    process.env.NEXT_PUBLIC_APP_URL = "https://openstart.example/some/path";
    expect(getAppOrigin(request)).toBe("https://openstart.example");

    process.env.NEXT_PUBLIC_APP_URL = "not a url";
    expect(getAppOrigin(request)).toBe("http://localhost:3000");
  });
});

describe("session tokens", () => {
  beforeEach(configureAuth);

  it("creates a signed token that round-trips the public user", () => {
    const token = createSessionToken(SAMPLE_USER);
    const session = verifySessionToken(token);

    expect(token.split(".")).toHaveLength(2);
    expect(session).toEqual(SAMPLE_USER);
  });

  it("rejects tampered payloads, tampered signatures, garbage, and tokens with no secret", () => {
    const token = createSessionToken(SAMPLE_USER);
    const [payload, signature] = token.split(".");

    expect(verifySessionToken(`${payload}x.${signature}`)).toBeNull();
    expect(verifySessionToken(`${payload}.${signature.slice(0, -1)}x`)).toBeNull();
    expect(verifySessionToken("not-a-token")).toBeNull();
    expect(verifySessionToken("")).toBeNull();
    expect(verifySessionToken(null)).toBeNull();

    delete process.env.AUTH_SECRET;
    expect(verifySessionToken(token)).toBeNull();
  });

  it("rejects tokens signed with a different secret", () => {
    const token = createSessionToken(SAMPLE_USER);
    process.env.AUTH_SECRET = "a-completely-different-secret";

    expect(verifySessionToken(token)).toBeNull();
  });

  it("throws when creating a token without AUTH_SECRET", () => {
    delete process.env.AUTH_SECRET;

    expect(() => createSessionToken(SAMPLE_USER)).toThrow(/AUTH_SECRET/);
  });

  it("expires sessions after seven days", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-28T00:00:00Z"));
    const token = createSessionToken(SAMPLE_USER);

    vi.advanceTimersByTime(7 * 24 * 60 * 60 * 1000 - 1000);
    expect(verifySessionToken(token)).not.toBeNull();

    vi.advanceTimersByTime(2000);
    expect(verifySessionToken(token)).toBeNull();
  });

  it("handles a minimal user shape and public user fallbacks", () => {
    const token = createSessionToken({ login: "octocat" });
    expect(verifySessionToken(token)).toEqual({
      login: "octocat",
      name: "",
      avatarUrl: "",
      htmlUrl: "",
    });

    expect(publicUser(null)).toBeNull();
    expect(publicUser({ login: "octocat" })).toEqual({
      login: "octocat",
      name: "octocat",
      avatarUrl: "",
      htmlUrl: "https://github.com/octocat",
    });
  });
});

describe("OAuth state", () => {
  it("creates random 48-character hex state values", () => {
    const first = createOAuthState();
    const second = createOAuthState();

    expect(first).toMatch(/^[0-9a-f]{48}$/);
    expect(second).toMatch(/^[0-9a-f]{48}$/);
    expect(first).not.toBe(second);
  });
});
