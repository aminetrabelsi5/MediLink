/* =====================================================================
   reminderModel.js — table "reminders" (rappels du patient)
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';

export const TYPES = ['med', 'rdv', 'vac', 'ana'];

const toReminder = (row) =>
  row && { id: row.id, patientId: row.patient_id, type: row.type, titre: row.titre, detail: row.detail, fin: row.fin, actif: !!row.actif };

export const listForPatient = (patientId) => db.prepare('SELECT * FROM reminders WHERE patient_id = ? ORDER BY rowid DESC').all(patientId).map(toReminder);

export const findById = (id) => toReminder(db.prepare('SELECT * FROM reminders WHERE id = ?').get(id));

export function createReminder(r) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO reminders (id, patient_id, type, titre, detail, fin, actif) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id,
    r.patientId,
    r.type,
    r.titre,
    r.detail,
    r.fin,
    r.actif ? 1 : 0
  );
  return findById(id);
}

export function updateReminder(id, r) {
  db.prepare('UPDATE reminders SET type = ?, titre = ?, detail = ?, fin = ?, actif = ? WHERE id = ?').run(
    r.type,
    r.titre,
    r.detail,
    r.fin,
    r.actif ? 1 : 0,
    id
  );
  return findById(id);
}

export const deleteReminder = (id) => db.prepare('DELETE FROM reminders WHERE id = ?').run(id);
