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
  publicDir: path.join(ROOT_DIR, 'public'),
  // Adresse publique du site (sert à construire le lien de réinitialisation du mot de passe)
  appUrl: (env.APP_URL || `http://localhost:${Number(env.PORT) || 3000}`).replace(/\/$/, ''),
  // Derrière un hébergeur / proxy (Render, Railway, Nginx…) : "1" pour lire la vraie adresse IP du visiteur
  trustProxy: env.TRUST_PROXY === '1',
  // Protection contre les essais de mots de passe en rafale : nombre d'essais permis par adresse IP et par 15 minutes
  authRateLimit: Number(env.AUTH_RATE_LIMIT) || 10,
  // Envoi d'e-mails (facultatif) : si SMTP_HOST est vide, les e-mails sont affichés dans la console du serveur
  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT) || 587,
    secure: env.SMTP_SECURE === '1',
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || ''
  },
  mailFrom: env.MAIL_FROM || 'MediLink <no-reply@medilink.tn>',
  contactEmail: env.CONTACT_EMAIL || ''
};
