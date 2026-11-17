/* =====================================================================
   pages/doctor/index.js — espace médecin (#/m/...)
   Chargé seulement après la connexion d'un médecin (lazy loading).
   ===================================================================== */
import * as accountSettings from '../../components/accountSettings.js';
import * as agenda from './agenda.js';
import * as dashboard from './dashboard.js';
import * as patientRecord from './patientRecord.js';
import * as patients from './patients.js';
import * as profile from './profile.js';

// Adresse (après "#/m/") -> fonction qui dessine la page
// "patients/:id" (dossier d'un patient) est géré à part par le routeur
export const routes = {
  dashboard: dashboard.render,
  patients: patients.render,
  agenda: agenda.render,
  profil: profile.render
};
export const renderPatientRecord = patientRecord.render;

export const modules = [dashboard, patients, patientRecord, agenda, profile, accountSettings];

export function afterRender() {}
