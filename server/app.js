/* =====================================================================
   app.js — création de l'application Express
   Ordre important : sécurité -> CORS -> lecture du JSON -> routes de l'API
   -> fichiers du site -> gestion des erreurs.
   ===================================================================== */
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { db } from './db/database.js';
import { apiNotFound, errorHandler } from './middleware/errors.js';
import { authRateLimit } from './middleware/rateLimit.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { doctorRouter, patientRouter } from './routes/doctorRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import { noteRouter, prescriptionRouter } from './routes/medicalRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import { accessRouter, reminderRouter } from './routes/patientDataRoutes.js';
import userRoutes from './routes/userRoutes.js';

// En-têtes de sécurité envoyés avec chaque réponse
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff'); // le navigateur ne "devine" pas le type des fichiers
  res.setHeader('X-Frame-Options', 'SAMEORIGIN'); // le site ne peut pas être affiché dans une page d'un autre site
  res.setHeader('Referrer-Policy', 'same-origin');
  // Content-Security-Policy : liste des sources autorisées (scripts du site seulement, polices Google…)
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'self'"
  );
  next();
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by'); // ne pas annoncer qu'on utilise Express
  // Derrière un hébergeur / proxy : lire la vraie adresse IP du visiteur (utile pour la limite d'essais)
  if (config.trustProxy) app.set('trust proxy', 1);

  app.use(compression()); // compresse les réponses (gzip) : pages plus rapides à charger
  app.use(securityHeaders);

  /* ---------- API REST ---------- */
  // CORS : seuls les sites listés dans CORS_ORIGINS peuvent appeler l'API depuis un navigateur
  app.use('/api', cors({ origin: config.corsOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
  // Lit le corps JSON des requêtes (taille max. adaptée aux fichiers encodés en base64)
  app.use('/api', express.json({ limit: Math.ceil(config.maxUploadMb * 1.4) + 1 + 'mb' }));

  // GET /api/health — vérifie que le serveur et la base de données répondent (utile pour un hébergeur)
  app.get('/api/health', (_req, res) => {
    db.prepare('SELECT 1').get();
    res.json({ status: 'ok', database: 'ok', time: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/doctors', doctorRouter);
  app.use('/api/patients', patientRouter);
  app.use('/api/documents', documentRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/reminders', reminderRouter);
  app.use('/api/access', accessRouter);
  app.use('/api/notes', noteRouter);
  app.use('/api/prescriptions', prescriptionRouter);
  app.use('/api/messages', authRateLimit, messageRoutes); // formulaire public : limité contre le spam
  app.use('/api', apiNotFound); // toute autre URL commençant par /api

  /* ---------- Fichiers du site (HTML, CSS, JS) ---------- */
  // En production, le navigateur garde les fichiers en cache 7 jours
  app.use(express.static(config.publicDir, { maxAge: config.isProduction ? '7d' : 0 }));
  // Bibliothèque d'animations "motion" (installée avec npm) servie depuis notre propre serveur :
  // la politique de sécurité (CSP) n'autorise que les scripts du site lui-même.
  const motionFile = fileURLToPath(new URL('../node_modules/motion/dist/motion.js', import.meta.url));
  app.get('/vendor/motion.js', (_req, res) => res.sendFile(motionFile, { maxAge: '30d' }));

  app.use(errorHandler);
  return app;
}
