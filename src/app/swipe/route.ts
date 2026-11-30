import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordSwipe, ServiceError } from "@/services/discoverService";

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { success: false, error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }

    const { profileId, direction } = body as {
      profileId?: unknown;
      direction?: unknown;
    };

    const db = getDb();
    const result = recordSwipe(db, profileId, direction);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof ServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }

    console.error("POST /swipe error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to record swipe." },
      { status: 500 }
    );
  }
}
