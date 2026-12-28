import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  STATE_COOKIE,
  clearCookieOptions,
  createSessionToken,
  getAppOrigin,
  getRedirectUri,
  isAuthConfigured,
  sessionCookieOptions,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

function redirectHome(origin, status) {
  return NextResponse.redirect(`${origin}/?auth=${status}`);
}

export async function GET(request) {
  const url = new URL(request.url);
  const origin = getAppOrigin(request);

  if (url.searchParams.get("error")) {
    return redirectHome(origin, "cancelled");
  }

  if (!isAuthConfigured()) {
    return redirectHome(origin, "unconfigured");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const storedState = request.cookies.get(STATE_COOKIE)?.value;

  if (!code || !state || !storedState || state !== storedState) {
    return redirectHome(origin, "invalid");
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "OpenStart-Student-App",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: getRedirectUri(request),
      }),
      cache: "no-store",
    });

    if (!tokenResponse.ok) {
      return redirectHome(origin, "error");
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData?.access_token;
    if (!accessToken) {
      return redirectHome(origin, "error");
    }

    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "User-Agent": "OpenStart-Student-App",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (!userResponse.ok) {
      return redirectHome(origin, "error");
    }

    const data = await userResponse.json();
    if (!data?.login) {
      return redirectHome(origin, "error");
    }

    const user = {
      login: String(data.login),
      name: String(data.name || data.login),
      avatarUrl: String(data.avatar_url || ""),
      htmlUrl: String(data.html_url || `https://github.com/${data.login}`),
    };

    const response = redirectHome(origin, "success");
    response.cookies.set(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions(request));
    response.cookies.set(STATE_COOKIE, "", clearCookieOptions(request));
    return response;
  } catch {
    return redirectHome(origin, "error");
  }
}
