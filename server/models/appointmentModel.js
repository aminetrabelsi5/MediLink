/* =====================================================================
   appointmentModel.js — table "appointments" (rendez-vous)
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { today } from '../utils/validation.js';

export const STATUSES = ['attente', 'confirme', 'refuse', 'annule', 'termine'];
export const ACTIVE_STATUSES = ['attente', 'confirme', 'termine'];

function toAppointment(row) {
  if (!row) return null;
  return {
    id: row.id,
    patientId: row.patient_id,
    doctorId: row.doctor_id,
    date: row.date,
    heure: row.heure,
    duree: row.duree,
    motif: row.motif,
    statut: row.statut
  };
}

export const listForPatient = (patientId) =>
  db.prepare('SELECT * FROM appointments WHERE patient_id = ? ORDER BY date, heure').all(patientId).map(toAppointment);

export const listForDoctor = (doctorId) => db.prepare('SELECT * FROM appointments WHERE doctor_id = ? ORDER BY date, heure').all(doctorId).map(toAppointment);

export const findById = (id) => toAppointment(db.prepare('SELECT * FROM appointments WHERE id = ?').get(id));

export const isSlotTaken = (doctorId, date, heure) =>
  !!db
    .prepare("SELECT 1 FROM appointments WHERE doctor_id = ? AND date = ? AND heure = ? AND statut IN ('attente', 'confirme', 'termine')")
    .get(doctorId, date, heure);

export function createAppointment(a) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO appointments (id, patient_id, doctor_id, date, heure, duree, motif, statut, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id,
    a.patientId,
    a.doctorId,
    a.date,
    a.heure,
    a.duree || 30,
    a.motif,
    'attente',
    today()
  );
  return findById(id);
}

export function setStatus(id, statut) {
  db.prepare('UPDATE appointments SET statut = ? WHERE id = ?').run(statut, id);
  return findById(id);
}
