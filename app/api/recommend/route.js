import { NextResponse } from "next/server";
import { getRecommendations } from "@/lib/github";
import { validateProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please send a valid profile." }, { status: 400 });
  }

  const result = validateProfile(body?.profile ?? body);
  if (!result.valid) {
    return NextResponse.json(
      { error: "Your profile is missing a few details.", errors: result.errors },
      { status: 400 },
    );
  }

  try {
    const data = await getRecommendations(result.profile);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Recommendation request failed:", error?.message || error);
    return NextResponse.json(
      { error: "We could not fetch recommendations right now. Please try again." },
      { status: 502 },
    );
  }
}
