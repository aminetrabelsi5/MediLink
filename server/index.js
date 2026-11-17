/* =====================================================================
   index.js — point d'entrée : "npm start" lance ce fichier
   ===================================================================== */
import { createApp } from './app.js';
import { config } from './config.js';
import { deleteExpiredSessions } from './models/sessionModel.js';

deleteExpiredSessions(); // petit nettoyage des anciennes sessions

createApp().listen(config.port, () => {
  console.log(`MediLink est lancé : http://localhost:${config.port}`);
});
