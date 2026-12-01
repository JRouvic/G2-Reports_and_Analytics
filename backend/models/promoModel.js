import pool from '../config/db.js';

const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const localToday = () => ymd(new Date());

const normalize = r => ({
    ...r,
    expires_on: r.expires_on instanceof Date ? ymd(r.expires_on) : r.expires_on,
});

// read
export const fetch = async () => {
    const [rows] = await pool.query(
        "SELECT * FROM promos ORDER BY created_at DESC"
    );
   return rows.map(normalize);
}

export const findPromoByCode = async (code) => {
   const [rows] = await pool.query(
        "SELECT * FROM promos WHERE code = ?",
        [code]
    );
    return rows.map(normalize);
}

// insert
export const insert = async (promo) => {
    const [result] = await pool.query(
        `INSERT INTO promos (code, type, value, min_order, expires_on, enabled, usage_limit, once_per_user)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        [promo.code, promo.type, promo.value, promo.minOrder || 0,
         promo.expiresOn, promo.usageLimit || null, promo.oncePerUser ? 1 : 0]
    );
    return result.insertId;
}

// update
export const update = async (promo) => {
    const [result] = await pool.query(
        "UPDATE promos SET enabled = ? WHERE code = ?",
        [promo.enabled ? 1 : 0, promo.code]
    );
    return result.affectedRows;
}

// delete
export const remove = async (code) => {
    const [result] = await pool.query(
        "DELETE FROM promos WHERE code = ?",
        [code]
    );
    return result.affectedRows;
}

export const incrementUsed = async (code) => {
    await pool.query(
        "UPDATE promos SET used_count = used_count + 1 WHERE code = ?",
        [code]
    );
}

export const decrementUsed = async (code) => {
    await pool.query(
        "UPDATE promos SET used_count = GREATEST(used_count - 1, 0) WHERE code = ?",
        [code]
    );
}

export const userAlreadyUsed = async (code, userId) => {
    const [rows] = await pool.query(
        "SELECT 1 FROM orders WHERE promo_code = ? AND user_id = ? AND status <> 'Declined' LIMIT 1",
        [code, userId]
    );
    return rows.length > 0;
}

export const claimUse = async (code) => {
    const [result] = await pool.query(
        `UPDATE promos SET used_count = used_count + 1
         WHERE code = ? AND (usage_limit IS NULL OR used_count < usage_limit)`,
        [code]
    );
    return result.affectedRows === 1;
}