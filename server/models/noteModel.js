/* =====================================================================
   noteModel.js — table "notes" (notes de consultation des médecins)
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { today } from '../utils/validation.js';

const toNote = (row) =>
  row && {
    id: row.id,
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    date: row.date,
    motif: row.motif,
    examen: row.examen,
    diagnostic: row.diagnostic,
    conduite: row.conduite
  };

// Le patient voit toutes les notes à son sujet ; le médecin voit les notes qu'il a écrites
export const listForPatient = (patientId) => db.prepare('SELECT * FROM notes WHERE patient_id = ? ORDER BY date DESC').all(patientId).map(toNote);
export const listForDoctor = (doctorId) => db.prepare('SELECT * FROM notes WHERE doctor_id = ? ORDER BY date DESC').all(doctorId).map(toNote);
export const findById = (id) => toNote(db.prepare('SELECT * FROM notes WHERE id = ?').get(id));

export function createNote(n) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO notes (id, patient_id, doctor_id, date, motif, examen, diagnostic, conduite) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id,
    n.patientId,
    n.doctorId,
    today(),
    n.motif,
    n.examen,
    n.diagnostic,
    n.conduite
  );
  return findById(id);
}

export function updateNote(id, n) {
  db.prepare('UPDATE notes SET motif = ?, examen = ?, diagnostic = ?, conduite = ? WHERE id = ?').run(n.motif, n.examen, n.diagnostic, n.conduite, id);
  return findById(id);
}

export const deleteNote = (id) => db.prepare('DELETE FROM notes WHERE id = ?').run(id);
