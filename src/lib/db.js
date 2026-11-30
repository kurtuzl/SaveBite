// SQLite schema + migrations. Runs once when the app opens (SQLiteProvider onInit).
export const DATABASE_NAME = 'savebite.db';
const DATABASE_VERSION = 1;

export async function migrateDbIfNeeded(db) {
  const row = await db.getFirstAsync('PRAGMA user_version');
  let currentVersion = row?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) return;

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';

      -- Registered users of this device (passwords stored as salted SHA-256 hashes)
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uid TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        location TEXT,
        phone TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Key/value settings (e.g. the logged-in user's id)
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT
      );

      -- The user's food pantry
      CREATE TABLE IF NOT EXISTS pantry_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Other',
        quantity REAL NOT NULL DEFAULT 1,
        unit TEXT NOT NULL DEFAULT 'pcs',
        price REAL NOT NULL DEFAULT 0,
        expiry_date TEXT NOT NULL,
        image_uri TEXT,
        notes TEXT,
        status TEXT NOT NULL DEFAULT 'active', -- active | used | shared | wasted
        notification_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_pantry_user_status ON pantry_items(user_id, status, expiry_date);

      -- Community food-sharing posts (used in Local mode; Cloud mode uses Supabase)
      CREATE TABLE IF NOT EXISTS shared_posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_uid TEXT NOT NULL,
        owner_name TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL DEFAULT 'Other',
        quantity TEXT,
        expiry_date TEXT,
        pickup_location TEXT NOT NULL,
        contact TEXT,
        image_uri TEXT,
        status TEXT NOT NULL DEFAULT 'available', -- available | reserved | completed
        claimed_by_uid TEXT,
        claimed_by_name TEXT,
        pantry_item_id INTEGER,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );
      CREATE INDEX IF NOT EXISTS idx_posts_status ON shared_posts(status, created_at);
    `);
    currentVersion = 1;
  }

  // Future migrations go here:  if (currentVersion === 1) { ...; currentVersion = 2; }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
