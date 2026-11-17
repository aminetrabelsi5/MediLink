/* =====================================================================
   documentModel.js — tables "documents" et "document_shares"
   Un document appartient à un patient ; il peut être partagé avec plusieurs médecins.
   ===================================================================== */
import crypto from 'node:crypto';
import { db, transaction } from '../db/database.js';
import { today } from '../utils/validation.js';

// La sous-requête rassemble les médecins avec qui le document est partagé, ex. "d1,d3"
const SELECT = `SELECT d.*, (SELECT group_concat(doctor_id) FROM document_shares s WHERE s.document_id = d.id) AS shares FROM documents d`;

function toDocument(row) {
  if (!row) return null;
  return {
    id: row.id,
    patientId: row.patient_id,
    titre: row.titre,
    categorie: row.categorie,
    date: row.date,
    source: row.source,
    type: row.type,
    taille: row.taille,
    hasFile: !!row.file_path,
    fileName: row.file_name,
    prescriptionId: row.prescription_id,
    share: row.shares ? row.shares.split(',') : []
  };
}

export const listForPatient = (patientId) => db.prepare(`${SELECT} WHERE d.patient_id = ? ORDER BY d.date DESC`).all(patientId).map(toDocument);

// Pour un médecin : seulement les documents que les patients ont partagés avec lui
export const listSharedWith = (doctorId) =>
  db.prepare(`${SELECT} WHERE d.id IN (SELECT document_id FROM document_shares WHERE doctor_id = ?) ORDER BY d.date DESC`).all(doctorId).map(toDocument);

export const findById = (id) => toDocument(db.prepare(`${SELECT} WHERE d.id = ?`).get(id));

// Chemin du fichier sur le disque (jamais envoyé au navigateur)
export const getFilePath = (id) => db.prepare('SELECT file_path FROM documents WHERE id = ?').get(id)?.file_path || null;

export function createDocument(doc) {
  const id = crypto.randomUUID();
  transaction(() => {
    db.prepare(
      `INSERT INTO documents (id, patient_id, titre, categorie, date, source, type, taille, file_path, file_name, prescription_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      doc.patientId,
      doc.titre,
      doc.categorie,
      doc.date,
      doc.source || '',
      doc.type || '',
      doc.taille || '',
      doc.filePath || null,
      doc.fileName || null,
      doc.prescriptionId || null,
      today()
    );
    setShares(id, doc.share || []);
  });
  return findById(id);
}

export function updateDocument(id, fields) {
  db.prepare('UPDATE documents SET titre = ?, categorie = ?, date = ?, source = ? WHERE id = ?').run(
    fields.titre,
    fields.categorie,
    fields.date,
    fields.source,
    id
  );
  return findById(id);
}

// Remplace la liste des médecins avec qui le document est partagé
export function setShares(id, doctorIds) {
  db.prepare('DELETE FROM document_shares WHERE document_id = ?').run(id);
  const insert = db.prepare('INSERT INTO document_shares (document_id, doctor_id) VALUES (?, ?)');
  [...new Set(doctorIds)].forEach((doctorId) => insert.run(id, doctorId));
}

// Retire un médecin de tous les documents d'un patient (quand le patient lui retire l'accès)
export const unshareAllForDoctor = (patientId, doctorId) =>
  db.prepare('DELETE FROM document_shares WHERE doctor_id = ? AND document_id IN (SELECT id FROM documents WHERE patient_id = ?)').run(doctorId, patientId);

export const deleteDocument = (id) => db.prepare('DELETE FROM documents WHERE id = ?').run(id);
