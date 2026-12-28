import { NextResponse } from "next/server";
import { GitHubError, getRepoDetail } from "@/lib/github";
import { validateProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please send a valid repository request." }, { status: 400 });
  }

  const fullName = String(body?.fullName || "").trim();
  if (!fullName) {
    return NextResponse.json({ error: "A repository name is required." }, { status: 400 });
  }

  const profileResult = validateProfile(body?.profile);
  if (!profileResult.valid) {
    return NextResponse.json(
      { error: "Build your starter profile first so we can score this repository." },
      { status: 400 },
    );
  }

  try {
    const data = await getRepoDetail(fullName, profileResult.profile);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof GitHubError) {
      return NextResponse.json({ error: error.message }, { status: error.status || 502 });
    }
    console.error("Repository detail request failed:", error?.message || error);
    return NextResponse.json(
      { error: "We could not load that repository right now. Please try again." },
      { status: 502 },
    );
  }
}
