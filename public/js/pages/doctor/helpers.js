/* =====================================================================
   pages/doctor/helpers.js — petites fonctions utilisées par plusieurs pages médecin
   Le serveur n'envoie au médecin que SES patients, SES rendez-vous
   et les documents que les patients ont choisi de partager avec lui.
   ===================================================================== */
import { avatar } from '../../components/ui.js';
import { S } from '../../state.js';
import { iso, TODAY } from '../../utils/format.js';

// Rendez-vous du médecin, triés par date et heure
export const sortedAppointments = () => [...S.appointments].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));

export const patientName = (id) => S.patients[id]?.nom || 'Patient';
export const ageText = (p) => (p.age != null ? p.age + ' ans' : 'âge non renseigné');
export const patientAvatar = (id, size = '') => (S.patients[id] ? avatar(S.patients[id].nom, S.patients[id].color, size) : '');

export const sharedDocumentsOf = (patientId) => S.documents.filter((d) => d.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date));
export const nextAppointmentOf = (patientId) =>
  sortedAppointments().find((a) => a.patientId === patientId && a.date >= iso(TODAY) && ['attente', 'confirme'].includes(a.statut));
export const lastAppointmentOf = (patientId) =>
  sortedAppointments()
    .filter((a) => a.patientId === patientId && a.date < iso(TODAY) && ['confirme', 'termine'].includes(a.statut))
    .pop();

// Demandes de RDV qui attendent une réponse du médecin
export const pendingRequests = () => sortedAppointments().filter((a) => a.statut === 'attente' && a.date >= iso(TODAY));
