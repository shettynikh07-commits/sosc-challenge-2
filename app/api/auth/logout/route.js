import { NextResponse } from "next/server";
import { SESSION_COOKIE, clearCookieOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", clearCookieOptions(request));
  return response;
}
