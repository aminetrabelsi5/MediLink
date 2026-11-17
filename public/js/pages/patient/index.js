/* =====================================================================
   pages/patient/index.js — espace patient (#/p/...)
   Ce fichier n'est chargé qu'après la connexion d'un patient (lazy loading) :
   un visiteur ou un médecin ne télécharge jamais ce code.
   ===================================================================== */
import * as accountSettings from '../../components/accountSettings.js';
import * as appointments from './appointments.js';
import * as booking from './booking.js';
import * as dashboard from './dashboard.js';
import * as documents from './documents.js';
import * as profile from './profile.js';
import * as reminders from './reminders.js';
import * as sharing from './sharing.js';

// Adresse (après "#/p/") -> fonction qui dessine la page
export const routes = {
  dashboard: dashboard.render,
  documents: documents.render,
  rdv: appointments.render,
  'rdv/nouveau': booking.render,
  profil: profile.render,
  partages: sharing.render,
  rappels: reminders.render
};

// Modules dont les actions (clics, formulaires…) doivent être enregistrées
export const modules = [dashboard, documents, appointments, booking, profile, sharing, reminders, accountSettings];

// Actions à faire en arrivant sur une page (ex. "#/p/documents?upload=1" ouvre la fenêtre d'import)
export function afterRender(page, query) {
  if (page === 'documents' && query.upload === '1') documents.uploadModal();
}
