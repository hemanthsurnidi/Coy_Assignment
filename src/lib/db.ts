import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SEED_PROFILES } from "@/lib/seed";

let dbInstance: DatabaseSync | null = null;

function getDefaultDbPath(): string {
  return process.env.COY_DB_PATH || path.join(process.cwd(), "data", "coy.db");
}

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      photo TEXT NOT NULL,
      bio TEXT NOT NULL,
      city_or_college TEXT NOT NULL,
      interests TEXT NOT NULL,
      has_liked_current_user INTEGER NOT NULL DEFAULT 0 CHECK (has_liked_current_user IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS swipes (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL UNIQUE,
      direction TEXT NOT NULL CHECK (direction IN ('like', 'pass')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
    );
  `);
}

export function seedProfiles(db: DatabaseSync): void {
  const insertStmt = db.prepare(`
    INSERT OR IGNORE INTO profiles (
      id,
      name,
      age,
      photo,
      bio,
      city_or_college,
      interests,
      has_liked_current_user
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const updatePhotoStmt = db.prepare(`
    UPDATE profiles SET photo = ? WHERE id = ? AND photo != ?
  `);

  db.exec("BEGIN");
  try {
    for (const profile of SEED_PROFILES) {
      insertStmt.run(
        profile.id,
        profile.name,
        profile.age,
        profile.photo,
        profile.bio,
        profile.cityOrCollege,
        JSON.stringify(profile.interests),
        profile.hasLikedCurrentUser ? 1 : 0
      );
      updatePhotoStmt.run(profile.photo, profile.id, profile.photo);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function createDatabase(dbPath: string = getDefaultDbPath()): DatabaseSync {
  if (dbPath !== ":memory:") {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  if (dbPath !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
  }
  initializeSchema(db);
  seedProfiles(db);
  return db;
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = createDatabase();
  }
  return dbInstance;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
