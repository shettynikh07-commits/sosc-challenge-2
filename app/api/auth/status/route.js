import { NextResponse } from "next/server";
import { isAuthConfigured, publicUser, readSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request) {
  return NextResponse.json({
    configured: isAuthConfigured(),
    user: publicUser(readSession(request)),
  });
}
