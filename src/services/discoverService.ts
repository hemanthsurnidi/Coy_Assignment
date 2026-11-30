import crypto from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import type {
  FeedResponse,
  MatchRecord,
  MatchesResponse,
  PublicProfile,
  SwipeDirection,
  SwipeResponse,
} from "@/types/profile";

interface PublicProfileRow {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  city_or_college: string;
  interests: string;
}

interface ProfileWithPrivateLikeRow extends PublicProfileRow {
  has_liked_current_user: number;
}

interface MatchRow extends PublicProfileRow {
  match_id: string;
}

export class ServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
  }
}

function mapRowToPublicProfile(row: PublicProfileRow): PublicProfile {
  let parsedInterests: string[] = [];
  try {
    const raw = JSON.parse(row.interests);
    if (Array.isArray(raw)) {
      parsedInterests = raw.filter((item): item is string => typeof item === "string");
    }
  } catch {
    parsedInterests = [];
  }

  return {
    id: row.id,
    name: row.name,
    age: row.age,
    photo: row.photo,
    bio: row.bio,
    cityOrCollege: row.city_or_college,
    interests: parsedInterests,
  };
}

/**
 * Returns only unswiped profiles. Never selects or exposes `has_liked_current_user`.
 */
export function getFeed(db: DatabaseSync): FeedResponse {
  const rows = db
    .prepare(
      `
      SELECT
        p.id,
        p.name,
        p.age,
        p.photo,
        p.bio,
        p.city_or_college,
        p.interests
      FROM profiles p
      WHERE NOT EXISTS (
        SELECT 1 FROM swipes s WHERE s.profile_id = p.id
      )
      ORDER BY p.id ASC
    `
    )
    .all() as unknown as PublicProfileRow[];

  return {
    profiles: rows.map(mapRowToPublicProfile),
  };
}

/**
 * Validates and persists a swipe in a transaction.
 * Creates a mutual match ONLY when direction === 'like' AND has_liked_current_user === 1.
 * Never reveals unmatched incoming likes in any response or error message.
 */
export function recordSwipe(
  db: DatabaseSync,
  profileId: unknown,
  direction: unknown
): SwipeResponse {
  if (typeof profileId !== "string" || profileId.trim().length === 0) {
    throw new ServiceError("Invalid profileId. Must be a non-empty string.", 400);
  }

  if (direction !== "like" && direction !== "pass") {
    throw new ServiceError("Invalid direction. Allowed values are 'like' or 'pass'.", 400);
  }

  const normalizedId = profileId.trim();
  const validDirection: SwipeDirection = direction;

  db.exec("BEGIN IMMEDIATE");
  try {
    const profile = db
      .prepare(
        `
        SELECT
          id,
          name,
          age,
          photo,
          bio,
          city_or_college,
          interests,
          has_liked_current_user
        FROM profiles
        WHERE id = ?
      `
      )
      .get(normalizedId) as unknown as ProfileWithPrivateLikeRow | undefined;

    if (!profile) {
      throw new ServiceError("Profile not found.", 404);
    }

    const existingSwipe = db
      .prepare(`SELECT id FROM swipes WHERE profile_id = ?`)
      .get(normalizedId) as { id: string } | undefined;

    if (existingSwipe) {
      throw new ServiceError("You have already swiped on this profile.", 409);
    }

    const now = new Date().toISOString();
    const swipeId = `swipe_${crypto.randomUUID()}`;

    db.prepare(
      `
      INSERT INTO swipes (id, profile_id, direction, created_at)
      VALUES (?, ?, ?, ?)
    `
    ).run(swipeId, normalizedId, validDirection, now);

    const isMutualMatch =
      validDirection === "like" && profile.has_liked_current_user === 1;

    if (isMutualMatch) {
      const matchId = `match_${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(
        `
        INSERT INTO matches (id, profile_id, created_at)
        VALUES (?, ?, ?)
        ON CONFLICT(profile_id) DO NOTHING
      `
      ).run(matchId, normalizedId, now);

      const savedMatch = db
        .prepare(`SELECT id FROM matches WHERE profile_id = ?`)
        .get(normalizedId) as { id: string };

      db.exec("COMMIT");

      const matchRecord: MatchRecord = {
        id: savedMatch.id,
        profile: mapRowToPublicProfile(profile),
      };

      return {
        success: true,
        matched: true,
        match: matchRecord,
      };
    }

    db.exec("COMMIT");

    return {
      success: true,
      matched: false,
      message: "Swipe recorded successfully.",
    };
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Transaction may already be rolled back
    }
    throw error;
  }
}

/**
 * Returns only confirmed mutual matches. Never returns one-sided incoming likes or passed profiles.
 */
export function getMatches(db: DatabaseSync): MatchesResponse {
  const rows = db
    .prepare(
      `
      SELECT
        m.id AS match_id,
        p.id,
        p.name,
        p.age,
        p.photo,
        p.bio,
        p.city_or_college,
        p.interests
      FROM matches m
      INNER JOIN profiles p ON p.id = m.profile_id
      ORDER BY m.created_at DESC, m.id DESC
    `
    )
    .all() as unknown as MatchRow[];

  return {
    matches: rows.map((row) => ({
      id: row.match_id,
      profile: mapRowToPublicProfile(row),
    })),
  };
}
