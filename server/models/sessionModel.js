/* =====================================================================
   sessionModel.js — table "sessions" (jetons de connexion)
   À la connexion, on crée un jeton aléatoire impossible à deviner.
   Le navigateur l'envoie ensuite dans l'en-tête "Authorization: Bearer <jeton>".
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { config } from '../config.js';

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + config.sessionDays * 24 * 3600 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(token, userId, expiresAt);
  return token;
}

// Renvoie l'id de l'utilisateur si le jeton existe et n'a pas expiré
export function findUserIdByToken(token) {
  if (!token) return null;
  const row = db.prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > ?').get(token, new Date().toISOString());
  return row ? row.user_id : null;
}

export const deleteSession = (token) => db.prepare('DELETE FROM sessions WHERE token = ?').run(token);

// Déconnecte toutes les AUTRES sessions d'un utilisateur (après un changement de mot de passe)
export const deleteOtherSessions = (userId, keepToken) => db.prepare('DELETE FROM sessions WHERE user_id = ? AND token != ?').run(userId, keepToken);

// Déconnecte toutes les sessions d'un utilisateur (après une réinitialisation du mot de passe)
export const deleteAllSessions = (userId) => db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);

// Nettoyage au démarrage du serveur
export const deleteExpiredSessions = () => db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
