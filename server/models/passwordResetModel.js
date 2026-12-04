/* =====================================================================
   passwordResetModel.js — table "password_resets"
   Le jeton envoyé par e-mail n'est jamais stocké tel quel : on garde seulement
   son empreinte SHA-256. Même si quelqu'un lisait la base, il ne pourrait pas
   s'en servir. Un jeton est valable 30 minutes et ne sert qu'une seule fois.
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';

const VALID_MINUTES = 30;
const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// Crée un jeton pour cet utilisateur (les anciens jetons de l'utilisateur sont annulés)
export function createResetToken(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + VALID_MINUTES * 60 * 1000).toISOString();
  db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(userId);
  db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), userId, expiresAt);
  return { token, minutes: VALID_MINUTES };
}

// Utilise le jeton : renvoie l'id de l'utilisateur s'il est valide, puis le supprime (usage unique)
export function consumeResetToken(token) {
  const row = db.prepare('SELECT user_id, expires_at FROM password_resets WHERE token_hash = ?').get(hashToken(token));
  if (!row) return null;
  db.prepare('DELETE FROM password_resets WHERE token_hash = ?').run(hashToken(token));
  return row.expires_at > new Date().toISOString() ? row.user_id : null;
}

export const deleteExpiredResets = () => db.prepare('DELETE FROM password_resets WHERE expires_at <= ?').run(new Date().toISOString());
