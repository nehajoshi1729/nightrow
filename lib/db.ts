import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

type NightrowDb = Database.Database;

const globalForDb = globalThis as unknown as { nightrowDb?: NightrowDb };

function migrate(db: NightrowDb) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS titles (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      tmdb_id INTEGER,
      title TEXT NOT NULL,
      overview TEXT,
      year INTEGER,
      poster_url TEXT,
      backdrop_url TEXT,
      genre_ids TEXT NOT NULL DEFAULT '[]',
      vibe TEXT NOT NULL DEFAULT '',
      popularity REAL NOT NULL DEFAULT 0,
      youtube_key TEXT,
      video_url TEXT
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS titles_fts USING fts5(
      id UNINDEXED,
      title,
      vibe,
      tokenize = 'porter'
    );
    CREATE TABLE IF NOT EXISTS my_list (
      title_id TEXT PRIMARY KEY,
      added_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS progress (
      title_id TEXT PRIMARY KEY,
      seconds REAL NOT NULL,
      duration REAL NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
}

export function getDb(): NightrowDb {
  if (globalForDb.nightrowDb) return globalForDb.nightrowDb;
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "nightrow.db"));
  db.pragma("journal_mode = WAL");
  migrate(db);
  globalForDb.nightrowDb = db;
  return db;
}
