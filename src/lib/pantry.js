// Pantry CRUD — stored locally with SQLite (works offline).
import { scheduleExpiryReminder, cancelReminder } from './notifications';
import { todayISO, addDays, toISODate } from './dates';
import { EXPIRING_SOON_DAYS } from '../config';

// ---------- CREATE ----------
export async function createItem(db, userId, data) {
  const result = await db.runAsync(
    `INSERT INTO pantry_items (user_id, name, category, quantity, unit, price, expiry_date, image_uri, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    userId,
    data.name.trim(),
    data.category,
    Number(data.quantity) || 1,
    data.unit,
    Number(data.price) || 0,
    data.expiry_date,
    data.image_uri || null,
    data.notes?.trim() || null
  );
  const id = result.lastInsertRowId;
  const notificationId = await scheduleExpiryReminder({ id, name: data.name, expiry_date: data.expiry_date });
  if (notificationId) {
    await db.runAsync('UPDATE pantry_items SET notification_id = ? WHERE id = ?', notificationId, id);
  }
  return id;
}

// ---------- READ ----------
export function getItem(db, id, userId) {
  return db.getFirstAsync('SELECT * FROM pantry_items WHERE id = ? AND user_id = ?', id, userId);
}

/**
 * List items with optional search, category and filter.
 * filter: 'active' | 'expiring' | 'expired' | 'history'
 */
export function listItems(db, userId, { search = '', category = 'All', filter = 'active' } = {}) {
  const where = ['user_id = ?'];
  const params = [userId];
  const today = todayISO();
  const soon = toISODate(addDays(new Date(), EXPIRING_SOON_DAYS));

  if (filter === 'history') {
    where.push("status != 'active'");
  } else {
    where.push("status = 'active'");
    if (filter === 'expiring') {
      where.push('expiry_date >= ? AND expiry_date <= ?');
      params.push(today, soon);
    } else if (filter === 'expired') {
      where.push('expiry_date < ?');
      params.push(today);
    }
  }
  if (search.trim()) {
    where.push('(name LIKE ? OR notes LIKE ?)');
    params.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }
  if (category && category !== 'All') {
    where.push('category = ?');
    params.push(category);
  }
  const order = filter === 'history' ? 'updated_at DESC' : 'expiry_date ASC, name ASC';
  return db.getAllAsync(`SELECT * FROM pantry_items WHERE ${where.join(' AND ')} ORDER BY ${order}`, params);
}

export function getExpiringItems(db, userId, limit = 5) {
  const soon = toISODate(addDays(new Date(), EXPIRING_SOON_DAYS));
  return db.getAllAsync(
    `SELECT * FROM pantry_items WHERE user_id = ? AND status = 'active' AND expiry_date <= ?
     ORDER BY expiry_date ASC LIMIT ?`,
    userId,
    soon,
    limit
  );
}

/** Numbers for the impact dashboard. */
export async function getStats(db, userId) {
  const today = todayISO();
  const soon = toISODate(addDays(new Date(), EXPIRING_SOON_DAYS));
  const row = await db.getFirstAsync(
    `SELECT
       SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
       SUM(CASE WHEN status = 'active' AND expiry_date >= ? AND expiry_date <= ? THEN 1 ELSE 0 END) AS expiring,
       SUM(CASE WHEN status = 'active' AND expiry_date < ? THEN 1 ELSE 0 END) AS expired,
       SUM(CASE WHEN status = 'used' THEN 1 ELSE 0 END) AS used,
       SUM(CASE WHEN status = 'shared' THEN 1 ELSE 0 END) AS shared,
       SUM(CASE WHEN status = 'wasted' THEN 1 ELSE 0 END) AS wasted,
       SUM(CASE WHEN status IN ('used','shared') THEN price ELSE 0 END) AS money_saved,
       SUM(CASE WHEN status = 'wasted' THEN price ELSE 0 END) AS money_wasted
     FROM pantry_items WHERE user_id = ?`,
    today,
    soon,
    today,
    userId
  );
  const s = Object.fromEntries(Object.entries(row || {}).map(([k, v]) => [k, Number(v) || 0]));
  const handled = s.used + s.shared + s.wasted;
  s.saveRate = handled ? Math.round(((s.used + s.shared) / handled) * 100) : 0;
  return s;
}

export async function getActiveIngredientNames(db, userId) {
  const rows = await db.getAllAsync(
    `SELECT name FROM pantry_items WHERE user_id = ? AND status = 'active' ORDER BY expiry_date ASC`,
    userId
  );
  return rows.map((r) => r.name);
}

// ---------- UPDATE ----------
export async function updateItem(db, id, userId, data) {
  const existing = await getItem(db, id, userId);
  if (!existing) throw new Error('Item not found');
  await cancelReminder(existing.notification_id);
  await db.runAsync(
    `UPDATE pantry_items
       SET name = ?, category = ?, quantity = ?, unit = ?, price = ?, expiry_date = ?, image_uri = ?, notes = ?,
           notification_id = NULL, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`,
    data.name.trim(),
    data.category,
    Number(data.quantity) || 1,
    data.unit,
    Number(data.price) || 0,
    data.expiry_date,
    data.image_uri || null,
    data.notes?.trim() || null,
    id,
    userId
  );
  if (existing.status === 'active') {
    const notificationId = await scheduleExpiryReminder({ id, name: data.name, expiry_date: data.expiry_date });
    if (notificationId) {
      await db.runAsync('UPDATE pantry_items SET notification_id = ? WHERE id = ?', notificationId, id);
    }
  }
}

/** status: 'active' | 'used' | 'shared' | 'wasted' */
export async function setItemStatus(db, id, userId, status) {
  const existing = await getItem(db, id, userId);
  if (!existing) return;
  if (status !== 'active') await cancelReminder(existing.notification_id);
  await db.runAsync(
    `UPDATE pantry_items SET status = ?, notification_id = NULL, updated_at = datetime('now') WHERE id = ? AND user_id = ?`,
    status,
    id,
    userId
  );
  if (status === 'active') {
    const notificationId = await scheduleExpiryReminder(existing);
    if (notificationId) {
      await db.runAsync('UPDATE pantry_items SET notification_id = ? WHERE id = ?', notificationId, id);
    }
  }
}

// ---------- DELETE ----------
export async function deleteItem(db, id, userId) {
  const existing = await getItem(db, id, userId);
  if (existing) await cancelReminder(existing.notification_id);
  await db.runAsync('DELETE FROM pantry_items WHERE id = ? AND user_id = ?', id, userId);
}
