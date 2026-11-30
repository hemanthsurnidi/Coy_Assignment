import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getFeed } from "@/services/discoverService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = getDb();
    const feed = getFeed(db);
    return NextResponse.json(feed, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /feed error:", error);
    return NextResponse.json(
      { error: "Failed to load discovery feed." },
      { status: 500 }
    );
  }
}
