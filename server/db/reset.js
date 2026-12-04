/* =====================================================================
   reset.js — vide complètement la base de données (commande : npm run reset)
   ATTENTION : supprime TOUS les comptes, documents, rendez-vous, messages
   et les fichiers importés. Une confirmation est demandée (ou option --yes).
   ===================================================================== */
import fs from 'node:fs';
import readline from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { config } from '../config.js';
import { db, transaction } from './database.js';

export function resetDatabase() {
  transaction(() => {
    // Supprimer les utilisateurs supprime en cascade leurs données (documents, RDV, sessions…)
    db.exec('DELETE FROM users; DELETE FROM messages; DELETE FROM password_resets;');
  });
  // VACUUM réécrit le fichier : les données supprimées ne restent pas "cachées" dans l'espace libre du fichier
  db.exec('VACUUM');
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  fs.rmSync(config.uploadDir, { recursive: true, force: true });
  fs.mkdirSync(config.uploadDir, { recursive: true });
}

// Exécution directe : "node server/db/reset.js"
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  let confirmed = process.argv.includes('--yes');
  if (!confirmed) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(`Supprimer définitivement ${users} compte(s) et toutes les données ? Tapez OUI pour confirmer : `);
    rl.close();
    confirmed = answer.trim().toUpperCase() === 'OUI';
  }
  if (confirmed) {
    resetDatabase();
    console.log('Base de données vidée. Créez vos comptes depuis la page « Créer un compte ».');
  } else {
    console.log('Annulé : aucune donnée supprimée.');
  }
  db.close();
}
