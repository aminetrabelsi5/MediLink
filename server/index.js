/* =====================================================================
   index.js — point d'entrée : "npm start" lance ce fichier
   ===================================================================== */
import { createApp } from './app.js';
import { config } from './config.js';
import { db } from './db/database.js';
import { deleteExpiredResets } from './models/passwordResetModel.js';
import { deleteExpiredSessions } from './models/sessionModel.js';
import { mailIsConfigured } from './utils/mailer.js';

// Nettoyage des sessions et des liens de réinitialisation expirés : au démarrage, puis toutes les heures
function cleanUp() {
  deleteExpiredSessions();
  deleteExpiredResets();
}
cleanUp();
setInterval(cleanUp, 60 * 60 * 1000).unref();

const server = createApp().listen(config.port, () => {
  console.log(`MediLink est lancé : http://localhost:${config.port} (${config.isProduction ? 'production' : 'développement'})`);
  if (!mailIsConfigured()) console.log('E-mails : SMTP non configuré, les e-mails seront affichés dans cette console.');
});

// Arrêt propre (Ctrl+C ou arrêt par l'hébergeur) : on termine les requêtes en cours puis on ferme la base
function shutdown() {
  console.log('Arrêt du serveur…');
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref(); // au cas où une connexion resterait ouverte
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
