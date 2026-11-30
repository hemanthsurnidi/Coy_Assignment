import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMatches } from "@/services/discoverService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const matches = getMatches(db);
    return NextResponse.json(matches, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /matches error:", error);
    return NextResponse.json(
      { error: "Failed to load matches." },
      { status: 500 }
    );
  }
}
