import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createDatabase, seedProfiles } from "@/lib/db";
import { SEED_PROFILES } from "@/lib/seed";
import {
  getFeed,
  getMatches,
  recordSwipe,
  ServiceError,
} from "@/services/discoverService";

const FORBIDDEN_PRIVATE_KEYS = [
  "hasLikedCurrentUser",
  "has_liked_current_user",
  "likedCurrentUser",
  "incomingLikes",
  "likedBy",
  "secretAdmirers",
];

function assertNoPrivateFields(obj: unknown) {
  const serialized = JSON.stringify(obj);
  for (const key of FORBIDDEN_PRIVATE_KEYS) {
    expect(serialized).not.toContain(key);
  }
}

describe("discoverService & SQLite persistence", () => {
  const tempFiles: string[] = [];

  afterEach(() => {
    for (const file of tempFiles) {
      for (const suffix of ["", "-wal", "-shm"]) {
        const target = `${file}${suffix}`;
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
        }
      }
    }
    tempFiles.length = 0;
  });

  it("seeds at least 30 complete profiles idempotently without duplicates", () => {
    const db = createDatabase(":memory:");
    expect(SEED_PROFILES.length).toBeGreaterThanOrEqual(30);

    // Re-running seedProfiles should not duplicate or fail
    seedProfiles(db);

    const feed = getFeed(db);
    expect(feed.profiles).toHaveLength(SEED_PROFILES.length);

    for (const profile of feed.profiles) {
      expect(profile.id).toBeTruthy();
      expect(profile.name).toBeTruthy();
      expect(typeof profile.age).toBe("number");
      expect(profile.photo).toMatch(/^https?:\/\//);
      expect(profile.bio.length).toBeGreaterThan(0);
      expect(profile.cityOrCollege.length).toBeGreaterThan(0);
      expect(profile.interests.length).toBeGreaterThan(0);
    }

    assertNoPrivateFields(feed);
    db.close();
  });

  it("handles non-mutual like without creating a match and excludes swiped profile from feed", () => {
    const db = createDatabase(":memory:");
    const nonMutual = SEED_PROFILES.find((p) => !p.hasLikedCurrentUser)!;

    const swipeResult = recordSwipe(db, nonMutual.id, "like");
    expect(swipeResult).toEqual({
      success: true,
      matched: false,
      message: "Swipe recorded successfully.",
    });

    const feedAfter = getFeed(db);
    expect(feedAfter.profiles.some((p) => p.id === nonMutual.id)).toBe(false);
    expect(getMatches(db).matches).toHaveLength(0);
    db.close();
  });

  it("never creates a match on pass even if the other profile already liked the user", () => {
    const db = createDatabase(":memory:");
    const admirer = SEED_PROFILES.find((p) => p.hasLikedCurrentUser)!;

    const swipeResult = recordSwipe(db, admirer.id, "pass");
    expect(swipeResult).toEqual({
      success: true,
      matched: false,
      message: "Swipe recorded successfully.",
    });
    assertNoPrivateFields(swipeResult);

    expect(getFeed(db).profiles.some((p) => p.id === admirer.id)).toBe(false);
    expect(getMatches(db).matches).toHaveLength(0);
    db.close();
  });

  it("creates a mutual match when both sides like each other and returns it in getMatches", () => {
    const db = createDatabase(":memory:");
    const admirer = SEED_PROFILES.find((p) => p.hasLikedCurrentUser)!;

    const swipeResult = recordSwipe(db, admirer.id, "like");
    expect(swipeResult.success).toBe(true);
    expect(swipeResult.matched).toBe(true);
    expect(swipeResult.match).toBeDefined();
    expect(swipeResult.match?.profile.id).toBe(admirer.id);
    assertNoPrivateFields(swipeResult);

    const matchesRes = getMatches(db);
    expect(matchesRes.matches).toHaveLength(1);
    expect(matchesRes.matches[0].profile.id).toBe(admirer.id);
    assertNoPrivateFields(matchesRes);
    db.close();
  });

  it("never exposes unswiped incoming likes in getMatches or getFeed", () => {
    const db = createDatabase(":memory:");
    const feed = getFeed(db);
    const matches = getMatches(db);

    expect(matches.matches).toHaveLength(0);
    assertNoPrivateFields(feed);
    assertNoPrivateFields(matches);
    db.close();
  });

  it("prevents duplicate swipes and validates inputs", () => {
    const db = createDatabase(":memory:");
    const target = SEED_PROFILES[0];

    recordSwipe(db, target.id, "like");

    expect(() => recordSwipe(db, target.id, "like")).toThrowError(ServiceError);
    try {
      recordSwipe(db, target.id, "pass");
    } catch (err) {
      expect(err).toBeInstanceOf(ServiceError);
      expect((err as ServiceError).statusCode).toBe(409);
    }

    expect(() => recordSwipe(db, "", "like")).toThrowError(ServiceError);
    expect(() => recordSwipe(db, "nonexistent_999", "like")).toThrowError(
      ServiceError
    );
    expect(() => recordSwipe(db, SEED_PROFILES[1].id, "superlike")).toThrowError(
      ServiceError
    );
    db.close();
  });

  it("persists swipes and matches across database reopen (page reload / server restart)", () => {
    const tempDbPath = path.join(
      os.tmpdir(),
      `coy-test-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
    );
    tempFiles.push(tempDbPath);

    const admirer = SEED_PROFILES.find((p) => p.hasLikedCurrentUser)!;
    const nonMutual = SEED_PROFILES.find((p) => !p.hasLikedCurrentUser)!;

    const db1 = createDatabase(tempDbPath);
    recordSwipe(db1, admirer.id, "like");
    recordSwipe(db1, nonMutual.id, "pass");
    db1.close();

    // Reopen the same SQLite file
    const db2 = createDatabase(tempDbPath);
    const feed = getFeed(db2);
    const matches = getMatches(db2);

    expect(feed.profiles).toHaveLength(SEED_PROFILES.length - 2);
    expect(feed.profiles.some((p) => p.id === admirer.id)).toBe(false);
    expect(feed.profiles.some((p) => p.id === nonMutual.id)).toBe(false);
    expect(matches.matches).toHaveLength(1);
    expect(matches.matches[0].profile.id).toBe(admirer.id);
    db2.close();
  });

  it("returns an empty feed once all profiles have been swiped", () => {
    const db = createDatabase(":memory:");
    for (const profile of SEED_PROFILES) {
      recordSwipe(db, profile.id, "pass");
    }

    expect(getFeed(db).profiles).toEqual([]);
    expect(getMatches(db).matches).toEqual([]);
    db.close();
  });
});
