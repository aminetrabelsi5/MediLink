/* =====================================================================
   messageModel.js — table "messages" (formulaire de contact)
   ===================================================================== */
import { db } from '../db/database.js';

export function createMessage(m) {
  const result = db
    .prepare('INSERT INTO messages (nom, email, profil, message, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(m.nom, m.email, m.profil, m.message, new Date().toISOString());
  return { id: Number(result.lastInsertRowid) };
}
