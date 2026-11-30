import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@/lib/db";
import { SEED_PROFILES } from "@/lib/seed";
import { GET as getFeedRoute } from "@/app/feed/route";
import { POST as postSwipeRoute } from "@/app/swipe/route";
import { GET as getMatchesRoute } from "@/app/matches/route";

describe("API Route Handlers (/feed, /swipe, /matches)", () => {
  let tempDbPath: string;

  beforeEach(() => {
    closeDb();
    tempDbPath = path.join(
      os.tmpdir(),
      `coy-api-test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
    );
    process.env.COY_DB_PATH = tempDbPath;
  });

  afterEach(() => {
    closeDb();
    delete process.env.COY_DB_PATH;
    for (const suffix of ["", "-wal", "-shm"]) {
      const target = `${tempDbPath}${suffix}`;
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  });

  it("GET /feed returns unswiped profiles without private incoming-like fields", async () => {
    const res = await getFeedRoute();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");

    const data = await res.json();
    expect(data.profiles).toHaveLength(SEED_PROFILES.length);
    const text = JSON.stringify(data);
    expect(text).not.toContain("hasLikedCurrentUser");
    expect(text).not.toContain("has_liked_current_user");
  });

  it("POST /swipe records likes/passes, creates mutual matches, and updates GET /feed & GET /matches", async () => {
    const admirer = SEED_PROFILES.find((p) => p.hasLikedCurrentUser)!;
    const nonMutual = SEED_PROFILES.find((p) => !p.hasLikedCurrentUser)!;

    // 1. Non-mutual like
    const res1 = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: JSON.stringify({ profileId: nonMutual.id, direction: "like" }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.matched).toBe(false);

    // 2. Mutual like
    const res2 = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: JSON.stringify({ profileId: admirer.id, direction: "like" }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    expect(body2.matched).toBe(true);
    expect(body2.match.profile.id).toBe(admirer.id);

    // 3. Duplicate swipe -> 409
    const resDup = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: JSON.stringify({ profileId: admirer.id, direction: "like" }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(resDup.status).toBe(409);

    // 4. GET /feed excludes both swiped profiles
    const feedRes = await getFeedRoute();
    const feedBody = await feedRes.json();
    expect(feedBody.profiles).toHaveLength(SEED_PROFILES.length - 2);

    // 5. GET /matches returns only the mutual match
    const matchesRes = await getMatchesRoute();
    expect(matchesRes.status).toBe(200);
    const matchesBody = await matchesRes.json();
    expect(matchesBody.matches).toHaveLength(1);
    expect(matchesBody.matches[0].profile.id).toBe(admirer.id);
  });

  it("POST /swipe returns 400 for invalid payloads and 404 for unknown profileId", async () => {
    const badJson = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: "not-json",
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(badJson.status).toBe(400);

    const badDir = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: JSON.stringify({ profileId: "profile_001", direction: "invalid" }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(badDir.status).toBe(400);

    const notFound = await postSwipeRoute(
      new NextRequest("http://localhost:3000/swipe", {
        method: "POST",
        body: JSON.stringify({ profileId: "profile_999", direction: "like" }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(notFound.status).toBe(404);
  });
});
