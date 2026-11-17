/* =====================================================================
   utils/constants.js — valeurs fixes utilisées par plusieurs pages
   ===================================================================== */

// Catégories de documents : libellé pluriel (l), singulier (s), icône (ic)
export const CATS = {
  analyse: { l: 'Analyses', s: 'Analyse', ic: 'flask' },
  radio: { l: 'Radios & imagerie', s: 'Radio', ic: 'scan' },
  ordonnance: { l: 'Ordonnances', s: 'Ordonnance', ic: 'rx' },
  cr: { l: 'Comptes rendus', s: 'Compte rendu', ic: 'clipboard' }
};

// Statuts des rendez-vous : [libellé, classe CSS du badge]
export const STATUS = {
  confirme: ['Confirmé', 'b-success'],
  attente: ['En attente', 'b-warn'],
  termine: ['Terminé', 'b-neutral'],
  annule: ['Annulé', 'b-danger'],
  refuse: ['Refusé', 'b-danger']
};

// Types de rappel : [icône, couleur, libellé]
export const REMINDER_TYPES = {
  med: ['pill', 't-mint', 'Médicament'],
  rdv: ['calendar', 't-brand', 'Rendez-vous'],
  vac: ['syringe', 't-amber', 'Vaccin'],
  ana: ['flask', 't-sky', 'Analyse']
};

// Créneaux proposés à la réservation
export const SLOTS = ['08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
