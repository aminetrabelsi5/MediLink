/* =====================================================================
   seed.js — remplit la base avec les données de démonstration
   Commande : npm run seed  (ou npm run reset)
   ATTENTION : efface toutes les données existantes (comptes créés, fichiers importés).

   Les données viennent de seed-data.json. Les dates de démonstration sont
   décalées d'un nombre entier de semaines pour rester proches d'aujourd'hui
   (les jours de la semaine ne changent pas).
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from '../config.js';
import { db, transaction } from './database.js';

const DEMO_TODAY = new Date('2026-11-05T12:00:00'); // "aujourd'hui" au moment où les données ont été écrites

// Décale une date "AAAA-MM-JJ" de n jours
function shiftDate(date, days) {
  if (!date) return date;
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function seedDatabase() {
  const data = JSON.parse(fs.readFileSync(new URL('./seed-data.json', import.meta.url), 'utf8'));
  const weeks = Math.round((Date.now() - DEMO_TODAY.getTime()) / (7 * 24 * 3600 * 1000));
  const shift = (date) => shiftDate(date, weeks * 7);

  transaction(() => {
    // 1) On vide la base : supprimer les utilisateurs supprime en cascade toutes leurs données
    db.exec('DELETE FROM users; DELETE FROM messages;');

    // 2) Utilisateurs (les mots de passe sont déjà hachés dans seed-data.json : "Demo1234")
    const insertUser = db.prepare(
      `INSERT INTO users (id, role, prenom, nom, email, password_hash, password_salt, tel, color, created_at, naissance, sexe, ville,
         couverture, urgence, groupe, taille, poids, allergies, antecedents, traitements, vaccins, tags, spec, ordre, adresse)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertHours = db.prepare('INSERT INTO doctor_hours (doctor_id, jour, heures) VALUES (?, ?, ?)');
    for (const u of data.users) {
      insertUser.run(
        u.id,
        u.role,
        u.prenom,
        u.nom,
        u.email,
        u.passwordHash,
        u.salt,
        u.tel || '',
        u.color,
        u.created,
        u.naissance || '',
        u.sexe || '',
        u.ville || '',
        u.couverture || '',
        u.urgence || '',
        u.groupe || '',
        u.taille || '',
        u.poids || '',
        JSON.stringify(u.allergies || []),
        JSON.stringify(u.antecedents || []),
        JSON.stringify(u.traitements || []),
        JSON.stringify(u.vaccins || []),
        JSON.stringify(u.tags || []),
        u.spec || '',
        u.ordre || '',
        u.adresse || ''
      );
      (u.horaires || []).forEach((h) => insertHours.run(u.id, h.jour, h.heures));
    }

    // 3) Ordonnances et leurs lignes
    const insertRx = db.prepare('INSERT INTO prescriptions (id, patient_id, doctor_id, date) VALUES (?, ?, ?, ?)');
    const insertItem = db.prepare('INSERT INTO prescription_items (prescription_id, medicament, posologie, duree) VALUES (?, ?, ?, ?)');
    for (const rx of data.rx) {
      insertRx.run(rx.id, rx.patient, rx.doctor, shift(rx.date));
      rx.items.forEach(([medicament, posologie, duree]) => insertItem.run(rx.id, medicament, posologie, duree));
    }

    // 4) Documents (sans fichier joint) et leurs partages
    const insertDoc = db.prepare(
      `INSERT INTO documents (id, patient_id, titre, categorie, date, source, type, taille, file_path, file_name, prescription_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?)`
    );
    const insertShare = db.prepare('INSERT INTO document_shares (document_id, doctor_id) VALUES (?, ?)');
    for (const d of data.docs) {
      insertDoc.run(d.id, d.patient, d.titre, d.cat, shift(d.date), d.source, d.type, d.taille, shift(d.date));
      d.share.forEach((doctorId) => insertShare.run(d.id, doctorId));
    }

    // 5) Autorisations, rendez-vous, rappels, notes
    const insertAccess = db.prepare('INSERT INTO access (id, patient_id, doctor_id, since) VALUES (?, ?, ?, ?)');
    data.access.forEach((a) => insertAccess.run(a.id, a.patient, a.doctor, shift(a.since)));

    const insertRdv = db.prepare(
      'INSERT INTO appointments (id, patient_id, doctor_id, date, heure, duree, motif, statut, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    data.rdvs.forEach((r) => insertRdv.run(r.id, r.p, r.d, shift(r.date), r.h, r.dur, r.motif, r.st, shift(r.date)));

    const insertReminder = db.prepare('INSERT INTO reminders (id, patient_id, type, titre, detail, fin, actif) VALUES (?, ?, ?, ?, ?, ?, ?)');
    data.rappels.forEach((r) => insertReminder.run(r.id, r.patient, r.type, r.titre, r.detail, r.fin, r.on ? 1 : 0));

    const insertNote = db.prepare('INSERT INTO notes (id, patient_id, doctor_id, date, motif, examen, diagnostic, conduite) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    data.notes.forEach((n) => insertNote.run(n.id, n.patient, n.doctor, shift(n.date), n.motif, n.examen, n.diag, n.conduite));
  });

  // 6) On supprime les fichiers importés (ils n'appartiennent plus à aucun document)
  fs.rmSync(config.uploadDir, { recursive: true, force: true });
  fs.mkdirSync(config.uploadDir, { recursive: true });
  return { weeks, users: data.users.length };
}

// Exécution directe : "node server/db/seed.js"
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { weeks, users } = seedDatabase();
  console.log(`Base remplie : ${users} comptes de démonstration (mot de passe : Demo1234), dates décalées de ${weeks} semaine(s).`);
  console.log('Fichier :', path.relative(process.cwd(), config.dbFile));
}
