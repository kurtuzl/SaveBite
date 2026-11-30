// Community food sharing — CRUD for shared posts.
// Cloud mode  → Supabase REST API (PostgreSQL), shared by every phone.
// Local mode  → SQLite table `shared_posts` on this phone (no setup needed).
import { getSupabase } from './supabase';

const TABLE = 'shared_posts';
const BUCKET = 'food-images';

export const POST_STATUS = {
  available: { label: 'Available', color: '#2E7D32', bg: '#E8F5E9' },
  reserved: { label: 'Reserved', color: '#EF6C00', bg: '#FFF3E0' },
  completed: { label: 'Picked up', color: '#5F6B66', bg: '#ECEFF1' },
};

function check({ data, error }) {
  if (error) throw new Error(error.message || 'Network request failed');
  return data;
}

/** Uploads a local photo to Supabase Storage and returns a public URL (cloud mode only). */
async function uploadImage(supabase, uri) {
  if (!uri || /^https?:\/\//.test(uri)) return uri || null;
  try {
    const response = await fetch(uri);
    const body = await response.arrayBuffer();
    const path = `posts/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'image/jpeg' });
    if (error) throw error;
    return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  } catch (e) {
    console.warn('Image upload failed, posting without photo', e);
    return null;
  }
}

function postFields(data) {
  return {
    title: data.title.trim(),
    description: data.description?.trim() || null,
    category: data.category,
    quantity: data.quantity?.trim() || null,
    expiry_date: data.expiry_date || null,
    pickup_location: data.pickup_location.trim(),
    contact: data.contact?.trim() || null,
  };
}

// ---------- CREATE ----------
export async function createPost(db, user, data) {
  const fields = postFields(data);
  const supabase = getSupabase();
  if (supabase) {
    const image_uri = await uploadImage(supabase, data.image_uri);
    const row = check(
      await supabase
        .from(TABLE)
        .insert({
          ...fields,
          image_uri,
          owner_uid: user.uid,
          owner_name: user.name,
          pantry_item_id: data.pantry_item_id ?? null,
        })
        .select('id')
        .single()
    );
    return row.id;
  }
  const result = await db.runAsync(
    `INSERT INTO ${TABLE} (owner_uid, owner_name, title, description, category, quantity, expiry_date,
                           pickup_location, contact, image_uri, pantry_item_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    user.uid,
    user.name,
    fields.title,
    fields.description,
    fields.category,
    fields.quantity,
    fields.expiry_date,
    fields.pickup_location,
    fields.contact,
    data.image_uri || null,
    data.pantry_item_id ?? null
  );
  return result.lastInsertRowId;
}

// ---------- READ ----------
/** Community feed. status: 'available' | 'all' */
export async function listPosts(db, { search = '', category = 'All', status = 'available' } = {}) {
  const supabase = getSupabase();
  if (supabase) {
    let q = supabase.from(TABLE).select('*').order('created_at', { ascending: false }).limit(200);
    if (status !== 'all') q = q.eq('status', status);
    if (category !== 'All') q = q.eq('category', category);
    if (search.trim()) {
      const s = search.trim().replace(/[%,()]/g, ' ');
      q = q.or(`title.ilike.%${s}%,description.ilike.%${s}%,pickup_location.ilike.%${s}%`);
    }
    return check(await q);
  }
  const where = ['1 = 1'];
  const params = [];
  if (status !== 'all') {
    where.push('status = ?');
    params.push(status);
  }
  if (category !== 'All') {
    where.push('category = ?');
    params.push(category);
  }
  if (search.trim()) {
    where.push('(title LIKE ? OR description LIKE ? OR pickup_location LIKE ?)');
    const s = `%${search.trim()}%`;
    params.push(s, s, s);
  }
  return db.getAllAsync(
    `SELECT * FROM ${TABLE} WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT 200`,
    params
  );
}

export async function listMyPosts(db, uid) {
  const supabase = getSupabase();
  if (supabase) {
    return check(await supabase.from(TABLE).select('*').eq('owner_uid', uid).order('created_at', { ascending: false }));
  }
  return db.getAllAsync(`SELECT * FROM ${TABLE} WHERE owner_uid = ? ORDER BY created_at DESC`, uid);
}

export async function listMyClaims(db, uid) {
  const supabase = getSupabase();
  if (supabase) {
    return check(
      await supabase.from(TABLE).select('*').eq('claimed_by_uid', uid).order('updated_at', { ascending: false })
    );
  }
  return db.getAllAsync(`SELECT * FROM ${TABLE} WHERE claimed_by_uid = ? ORDER BY updated_at DESC`, uid);
}

export async function getPost(db, id) {
  const supabase = getSupabase();
  if (supabase) {
    return check(await supabase.from(TABLE).select('*').eq('id', id).maybeSingle());
  }
  return db.getFirstAsync(`SELECT * FROM ${TABLE} WHERE id = ?`, id);
}

export async function countSharedStats(db, uid) {
  const [mine, claims] = await Promise.all([listMyPosts(db, uid), listMyClaims(db, uid)]);
  return {
    posted: mine.length,
    given: mine.filter((p) => p.status === 'completed').length,
    received: claims.filter((p) => p.status === 'completed').length,
  };
}

// ---------- UPDATE ----------
async function patchPost(db, id, patch, ownerUid) {
  const supabase = getSupabase();
  const now = new Date().toISOString();
  if (supabase) {
    let q = supabase.from(TABLE).update({ ...patch, updated_at: now }).eq('id', id);
    if (ownerUid) q = q.eq('owner_uid', ownerUid);
    check(await q);
    return;
  }
  const keys = Object.keys(patch);
  const sets = keys.map((k) => `${k} = ?`).join(', ');
  const params = [...keys.map((k) => patch[k]), now, id];
  let sql = `UPDATE ${TABLE} SET ${sets}, updated_at = ? WHERE id = ?`;
  if (ownerUid) {
    sql += ' AND owner_uid = ?';
    params.push(ownerUid);
  }
  await db.runAsync(sql, params);
}

/** Owner edits the post details. */
export async function updatePost(db, id, user, data) {
  const patch = postFields(data);
  const supabase = getSupabase();
  patch.image_uri = supabase ? await uploadImage(supabase, data.image_uri) : data.image_uri || null;
  await patchPost(db, id, patch, user.uid);
}

/** Another user reserves (claims) the food. */
export async function reservePost(db, id, user) {
  const post = await getPost(db, id);
  if (!post) throw new Error('This post no longer exists.');
  if (post.status !== 'available') throw new Error('Sorry, someone already reserved this food.');
  if (post.owner_uid === user.uid) throw new Error('You cannot reserve your own post.');
  await patchPost(db, id, { status: 'reserved', claimed_by_uid: user.uid, claimed_by_name: user.name });
}

/** The person who reserved it changes their mind, or the owner releases it. */
export async function cancelReservation(db, id) {
  await patchPost(db, id, { status: 'available', claimed_by_uid: null, claimed_by_name: null });
}

/** Owner confirms the food was picked up. */
export async function completePost(db, id, user) {
  await patchPost(db, id, { status: 'completed' }, user.uid);
}

// ---------- DELETE ----------
export async function deletePost(db, id, user) {
  const supabase = getSupabase();
  if (supabase) {
    check(await supabase.from(TABLE).delete().eq('id', id).eq('owner_uid', user.uid));
    return;
  }
  await db.runAsync(`DELETE FROM ${TABLE} WHERE id = ? AND owner_uid = ?`, id, user.uid);
}
