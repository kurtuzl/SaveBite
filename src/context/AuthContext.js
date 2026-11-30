// Local user accounts stored in SQLite. Passwords are salted + SHA-256 hashed (never stored as plain text).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { cancelReminder } from '../lib/notifications';

const AuthContext = createContext(null);
const SESSION_KEY = 'current_user_id';

const hashPassword = (password, salt) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicUser(row) {
  if (!row) return null;
  const { password_hash, salt, ...rest } = row;
  return rest;
}

export function AuthProvider({ children }) {
  const db = useSQLiteContext();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore the session when the app opens.
  useEffect(() => {
    (async () => {
      try {
        const s = await db.getFirstAsync('SELECT value FROM settings WHERE key = ?', SESSION_KEY);
        if (s?.value) {
          const row = await db.getFirstAsync('SELECT * FROM users WHERE id = ?', Number(s.value));
          setUser(publicUser(row));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [db]);

  const saveSession = useCallback(
    (id) =>
      id == null
        ? db.runAsync('DELETE FROM settings WHERE key = ?', SESSION_KEY)
        : db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', SESSION_KEY, String(id)),
    [db]
  );

  const register = useCallback(
    async ({ name, email, password, location, phone }) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!name.trim()) throw new Error('Please enter your name.');
      if (!EMAIL_RE.test(cleanEmail)) throw new Error('Please enter a valid email address.');
      if (password.length < 6) throw new Error('Password must be at least 6 characters.');
      const exists = await db.getFirstAsync('SELECT id FROM users WHERE email = ?', cleanEmail);
      if (exists) throw new Error('An account with this email already exists.');

      const salt = Crypto.randomUUID();
      const hash = await hashPassword(password, salt);
      const result = await db.runAsync(
        'INSERT INTO users (uid, name, email, password_hash, salt, location, phone) VALUES (?, ?, ?, ?, ?, ?, ?)',
        Crypto.randomUUID(),
        name.trim(),
        cleanEmail,
        hash,
        salt,
        location?.trim() || null,
        phone?.trim() || null
      );
      await saveSession(result.lastInsertRowId);
      const row = await db.getFirstAsync('SELECT * FROM users WHERE id = ?', result.lastInsertRowId);
      setUser(publicUser(row));
    },
    [db, saveSession]
  );

  const login = useCallback(
    async (email, password) => {
      const row = await db.getFirstAsync('SELECT * FROM users WHERE email = ?', email.trim().toLowerCase());
      if (!row) throw new Error('No account found with that email.');
      const hash = await hashPassword(password, row.salt);
      if (hash !== row.password_hash) throw new Error('Incorrect password.');
      await saveSession(row.id);
      setUser(publicUser(row));
    },
    [db, saveSession]
  );

  const logout = useCallback(async () => {
    await saveSession(null);
    setUser(null);
  }, [saveSession]);

  const updateProfile = useCallback(
    async ({ name, location, phone }) => {
      if (!name.trim()) throw new Error('Name cannot be empty.');
      await db.runAsync(
        'UPDATE users SET name = ?, location = ?, phone = ? WHERE id = ?',
        name.trim(),
        location?.trim() || null,
        phone?.trim() || null,
        user.id
      );
      const row = await db.getFirstAsync('SELECT * FROM users WHERE id = ?', user.id);
      setUser(publicUser(row));
    },
    [db, user]
  );

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      const row = await db.getFirstAsync('SELECT * FROM users WHERE id = ?', user.id);
      if ((await hashPassword(currentPassword, row.salt)) !== row.password_hash)
        throw new Error('Current password is incorrect.');
      if (newPassword.length < 6) throw new Error('New password must be at least 6 characters.');
      const salt = Crypto.randomUUID();
      await db.runAsync(
        'UPDATE users SET password_hash = ?, salt = ? WHERE id = ?',
        await hashPassword(newPassword, salt),
        salt,
        user.id
      );
    },
    [db, user]
  );

  /** Deletes the account and all of its pantry data from this device. */
  const deleteAccount = useCallback(async () => {
    const reminders = await db.getAllAsync(
      'SELECT notification_id FROM pantry_items WHERE user_id = ? AND notification_id IS NOT NULL',
      user.id
    );
    await Promise.all(reminders.map((r) => cancelReminder(r.notification_id)));
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM pantry_items WHERE user_id = ?', user.id);
      await db.runAsync('DELETE FROM shared_posts WHERE owner_uid = ?', user.uid);
      await db.runAsync('DELETE FROM users WHERE id = ?', user.id);
      await db.runAsync('DELETE FROM settings WHERE key = ?', SESSION_KEY);
    });
    setUser(null);
  }, [db, user]);

  const value = useMemo(
    () => ({ user, loading, register, login, logout, updateProfile, changePassword, deleteAccount }),
    [user, loading, register, login, logout, updateProfile, changePassword, deleteAccount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
