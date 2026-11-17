/* =====================================================================
   accessModel.js — table "access" : médecins autorisés par un patient
   ===================================================================== */
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { today } from '../utils/validation.js';

const toAccess = (row) => row && { id: row.id, patientId: row.patient_id, doctorId: row.doctor_id, since: row.since };

export const listForPatient = (patientId) => db.prepare('SELECT * FROM access WHERE patient_id = ? ORDER BY since').all(patientId).map(toAccess);

export const find = (patientId, doctorId) => toAccess(db.prepare('SELECT * FROM access WHERE patient_id = ? AND doctor_id = ?').get(patientId, doctorId));

export function grantAccess(patientId, doctorId) {
  db.prepare('INSERT INTO access (id, patient_id, doctor_id, since) VALUES (?, ?, ?, ?)').run(crypto.randomUUID(), patientId, doctorId, today());
  return find(patientId, doctorId);
}

export const revokeAccess = (patientId, doctorId) => db.prepare('DELETE FROM access WHERE patient_id = ? AND doctor_id = ?').run(patientId, doctorId);

// Un médecin "suit" un patient si le patient lui a donné accès OU a pris RDV avec lui
export function doctorFollowsPatient(doctorId, patientId) {
  return !!db
    .prepare('SELECT 1 FROM access WHERE doctor_id = ? AND patient_id = ? UNION SELECT 1 FROM appointments WHERE doctor_id = ? AND patient_id = ?')
    .get(doctorId, patientId, doctorId, patientId);
}
