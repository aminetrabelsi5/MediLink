/* =====================================================================
   userModel.js — table "users" (patients et médecins) + "doctor_hours"
   ===================================================================== */
import crypto from 'node:crypto';
import { db, transaction } from '../db/database.js';
import { hashPassword } from '../utils/password.js';
import { ageOf, today } from '../utils/validation.js';

// Colonnes qui contiennent une liste (stockée en JSON dans la base)
const LIST_COLUMNS = ['allergies', 'antecedents', 'traitements', 'vaccins', 'tags'];

// Champs que chaque type d'utilisateur peut modifier dans son profil
export const EDITABLE_FIELDS = {
  patient: [
    'prenom',
    'nom',
    'email',
    'tel',
    'naissance',
    'sexe',
    'ville',
    'couverture',
    'urgence',
    'groupe',
    'taille',
    'poids',
    'allergies',
    'antecedents',
    'traitements',
    'vaccins'
  ],
  medecin: ['prenom', 'nom', 'email', 'tel', 'spec', 'ordre', 'adresse', 'ville']
};

const COLORS = ['#0E6B74', '#3B82C4', '#5B44A8', '#C2412D', '#875500', '#0D7259', '#13808A', '#1E5E98', '#6B5B95', '#B23A27'];
const DEFAULT_HOURS = [
  ['Lun – Ven', '08:30 – 12:00 · 14:00 – 17:30'],
  ['Samedi', '08:30 – 12:00'],
  ['Dimanche', 'Fermé']
];

/* ---------- Conversion ligne SQL -> objet envoyé au navigateur ---------- */
// On ne renvoie jamais le hash ni le sel du mot de passe
function toProfile(row) {
  if (!row) return null;
  const { password_hash, password_salt, created_at, ...user } = row; // eslint-disable-line no-unused-vars
  LIST_COLUMNS.forEach((col) => (user[col] = JSON.parse(user[col] || '[]')));
  user.createdAt = created_at;
  user.age = ageOf(user.naissance);
  if (user.role === 'medecin') user.horaires = getHours(user.id);
  return user;
}

/* ---------- Lecture ---------- */
// Ligne brute (avec le hash) : utilisée seulement pour vérifier le mot de passe
export const findRawByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).toLowerCase());
export const findRawById = (id) => db.prepare('SELECT * FROM users WHERE id = ?').get(id);

// Profil complet (sans le mot de passe)
export const getProfile = (id) => toProfile(findRawById(id));

export const isDoctor = (id) => !!db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'medecin'").get(id);

export const emailTaken = (email, exceptId = '') => !!db.prepare('SELECT 1 FROM users WHERE email = ? AND id != ?').get(String(email).toLowerCase(), exceptId);

// Fiche publique d'un médecin, visible par les patients (avec ses créneaux déjà réservés)
export function listDoctors() {
  const doctors = db.prepare("SELECT id, prenom, nom, spec, ville, adresse, tel, color FROM users WHERE role = 'medecin' ORDER BY nom").all();
  const busy = db.prepare("SELECT doctor_id, date, heure FROM appointments WHERE date >= ? AND statut IN ('attente', 'confirme', 'termine')").all(today());
  return doctors.map((d) => ({
    id: d.id,
    nom: `Dr. ${d.prenom} ${d.nom}`,
    spec: d.spec || 'Médecine générale',
    ville: d.ville,
    adresse: d.adresse,
    tel: d.tel,
    color: d.color,
    ini: (d.prenom[0] + d.nom[0]).toUpperCase(),
    busy: busy.filter((b) => b.doctor_id === d.id).map((b) => `${b.date} ${b.heure}`)
  }));
}

// Patients suivis par un médecin : ceux qui ont pris RDV avec lui OU lui ont donné accès
export function listPatientsOfDoctor(doctorId) {
  const rows = db
    .prepare(
      `SELECT * FROM users WHERE role = 'patient' AND id IN (
         SELECT patient_id FROM appointments WHERE doctor_id = ?
         UNION SELECT patient_id FROM access WHERE doctor_id = ?)
       ORDER BY nom`
    )
    .all(doctorId, doctorId);
  return rows.map((row) => {
    const p = toProfile(row);
    return {
      id: p.id,
      nom: `${p.prenom} ${p.nom}`,
      age: p.age,
      sexe: p.sexe,
      tel: p.tel,
      email: p.email,
      groupe: p.groupe,
      allergies: p.allergies,
      antecedents: p.antecedents,
      traitements: p.traitements,
      tags: p.tags,
      color: p.color
    };
  });
}

/* ---------- Création ---------- */
export function createUser(data) {
  const id = crypto.randomUUID();
  const { salt, hash } = hashPassword(data.password);
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  transaction(() => {
    db.prepare(
      `INSERT INTO users (id, role, prenom, nom, email, password_hash, password_salt, tel, color, created_at, naissance, spec, ordre, adresse)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      data.role,
      data.prenom,
      data.nom,
      data.email.toLowerCase(),
      hash,
      salt,
      data.tel || '',
      COLORS[count % COLORS.length],
      today(),
      data.naissance || '',
      data.spec || '',
      data.ordre || '',
      data.adresse || ''
    );
    if (data.role === 'medecin')
      setHours(
        id,
        DEFAULT_HOURS.map(([jour, heures]) => ({ jour, heures }))
      );
  });
  return getProfile(id);
}

/* ---------- Modification ---------- */
// Met à jour uniquement les champs autorisés pour ce rôle
export function updateUser(id, role, fields) {
  const keys = Object.keys(fields).filter((k) => EDITABLE_FIELDS[role].includes(k));
  if (keys.length) {
    // Les noms de colonnes viennent de la liste autorisée ci-dessus (jamais du navigateur directement)
    const sql = `UPDATE users SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`;
    const values = keys.map((k) => (LIST_COLUMNS.includes(k) ? JSON.stringify(fields[k]) : fields[k]));
    db.prepare(sql).run(...values, id);
  }
  return getProfile(id);
}

export function updatePassword(id, password) {
  const { salt, hash } = hashPassword(password);
  db.prepare('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?').run(hash, salt, id);
}

/* ---------- Suppression du compte ---------- */
// Grâce à ON DELETE CASCADE, ses documents, RDV, notes… sont supprimés avec lui.
// On renvoie la liste des fichiers à effacer du disque.
export function deleteUser(id) {
  const files = db
    .prepare('SELECT file_path FROM documents WHERE patient_id = ? AND file_path IS NOT NULL')
    .all(id)
    .map((r) => r.file_path);
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return files;
}

/* ---------- Horaires du cabinet ---------- */
export function getHours(doctorId) {
  return db.prepare('SELECT id, jour, heures FROM doctor_hours WHERE doctor_id = ? ORDER BY id').all(doctorId);
}

export function setHours(doctorId, hours) {
  transaction(() => {
    db.prepare('DELETE FROM doctor_hours WHERE doctor_id = ?').run(doctorId);
    const insert = db.prepare('INSERT INTO doctor_hours (doctor_id, jour, heures) VALUES (?, ?, ?)');
    hours.forEach((h) => insert.run(doctorId, h.jour, h.heures));
  });
  return getHours(doctorId);
}
