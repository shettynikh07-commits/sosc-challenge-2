import { NextResponse } from "next/server";
import {
  STATE_COOKIE,
  createOAuthState,
  getRedirectUri,
  isAuthConfigured,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      {
        error: "GitHub login is not configured for this deployment yet.",
        hint: "Add GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, and AUTH_SECRET to .env.local. See README.md.",
      },
      { status: 503 },
    );
  }

  const state = createOAuthState();
  const redirectUri = getRedirectUri(request);
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", process.env.GITHUB_CLIENT_ID);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", state);
  authorizeUrl.searchParams.set("allow_signup", "true");

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: redirectUri.startsWith("https://"),
    path: "/",
    maxAge: 10 * 60,
  });
  return response;
}
