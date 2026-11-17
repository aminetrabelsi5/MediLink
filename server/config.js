/* =====================================================================
   config.js — configuration du serveur, lue dans les variables d'environnement
   Les valeurs viennent du fichier .env (voir .env.example) ; sinon, valeurs par défaut.
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dossier racine du projet (MediLink/)
const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Charge le fichier .env s'il existe (fonction intégrée à Node.js, pas besoin du paquet "dotenv")
const envFile = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;

export const config = {
  port: Number(env.PORT) || 3000,
  isProduction: env.NODE_ENV === 'production',
  dbFile: path.resolve(ROOT_DIR, env.DB_FILE || 'server/data/medilink.db'),
  uploadDir: path.resolve(ROOT_DIR, env.UPLOAD_DIR || 'server/data/uploads'),
  corsOrigins: (env.CORS_ORIGINS || 'http://localhost:3000').split(',').map((s) => s.trim()),
  sessionDays: Number(env.SESSION_DAYS) || 7,
  maxUploadMb: Number(env.MAX_UPLOAD_MB) || 10,
  publicDir: path.join(ROOT_DIR, 'public')
};
