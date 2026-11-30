// ─────────────────────────────────────────────────────────────
// SaveBite configuration
//
// COMMUNITY SHARING BACKEND
// - Leave SUPABASE_URL / SUPABASE_ANON_KEY empty  → "Local mode":
//   shared posts are stored in the phone's SQLite database (great for demos).
// - Fill them in → "Cloud mode": shared posts are stored in a Supabase
//   (PostgreSQL) database through its REST API, so every phone running the
//   app sees the same community feed. See supabase/schema.sql + README.md.
// ─────────────────────────────────────────────────────────────

export const SUPABASE_URL = '';
export const SUPABASE_ANON_KEY = '';

export const isCloudEnabled = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// Free public recipe web service (no API key needed).
export const MEALDB_BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

// How many days before expiry an item counts as "expiring soon".
export const EXPIRING_SOON_DAYS = 3;

// Currency symbol shown for "money saved" (change to $, €, etc.).
export const CURRENCY = '₱';
