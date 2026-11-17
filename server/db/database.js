/* =====================================================================
   database.js — connexion à la base SQLite
   SQLite est intégré à Node.js (module "node:sqlite") : la base est un simple
   fichier (server/data/medilink.db), il n'y a aucun serveur de base à installer.
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';

fs.mkdirSync(path.dirname(config.dbFile), { recursive: true });

export const db = new DatabaseSync(config.dbFile);
db.exec('PRAGMA foreign_keys = ON'); // active les clés étrangères (désactivées par défaut dans SQLite)
db.exec('PRAGMA journal_mode = WAL'); // meilleures performances en lecture/écriture

// Crée les tables si elles n'existent pas encore
const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
db.exec(schema);

// Exécute plusieurs requêtes "tout ou rien" : si une échoue, aucune n'est enregistrée.
// Si une transaction est déjà en cours (fonction appelée depuis une autre transaction),
// on fait simplement partie de celle-ci : SQLite n'accepte pas deux BEGIN imbriqués.
let depth = 0;
export function transaction(work) {
  if (depth > 0) return work();
  depth++;
  db.exec('BEGIN');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  } finally {
    depth--;
  }
}
