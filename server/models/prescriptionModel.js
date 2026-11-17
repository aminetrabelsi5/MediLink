/* =====================================================================
   prescriptionModel.js — tables "prescriptions" et "prescription_items"
   Une ordonnance contient plusieurs lignes (médicament, posologie, durée).
   ===================================================================== */
import crypto from 'node:crypto';
import { db, transaction } from '../db/database.js';
import { today } from '../utils/validation.js';
import { createDocument } from './documentModel.js';

// Ajoute à chaque ordonnance la liste de ses médicaments
function withItems(rows) {
  const getItems = db.prepare('SELECT medicament, posologie, duree FROM prescription_items WHERE prescription_id = ? ORDER BY id');
  return rows.map((row) => ({ id: row.id, patientId: row.patient_id, doctorId: row.doctor_id, date: row.date, items: getItems.all(row.id) }));
}

export const listForPatient = (patientId) => withItems(db.prepare('SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY date DESC').all(patientId));
export const listForDoctor = (doctorId) => withItems(db.prepare('SELECT * FROM prescriptions WHERE doctor_id = ? ORDER BY date DESC').all(doctorId));

// Crée l'ordonnance, ses lignes ET le document correspondant dans le coffre-fort du patient
// (partagé avec le médecin). Tout est fait dans une transaction : tout ou rien.
export function createPrescription({ patientId, doctorId, doctorName, items }) {
  const id = crypto.randomUUID();
  transaction(() => {
    db.prepare('INSERT INTO prescriptions (id, patient_id, doctor_id, date) VALUES (?, ?, ?, ?)').run(id, patientId, doctorId, today());
    const insertItem = db.prepare('INSERT INTO prescription_items (prescription_id, medicament, posologie, duree) VALUES (?, ?, ?, ?)');
    items.forEach((i) => insertItem.run(id, i.medicament, i.posologie, i.duree));
    createDocument({
      patientId,
      titre: 'Ordonnance — ' + items.map((i) => i.medicament).join(', '),
      categorie: 'ordonnance',
      date: today(),
      source: doctorName,
      type: '—',
      taille: '—',
      prescriptionId: id,
      share: [doctorId]
    });
  });
  return withItems([db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id)])[0];
}
