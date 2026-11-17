/* =====================================================================
   state.js — l'état de l'application (objet S) et le chargement des données
   Toutes les pages sont dessinées à partir de S : quand S change, on ré-affiche.
   ===================================================================== */
import { api } from './services/api.js';

export const emptyBooking = () => ({ step: 1, doctorId: null, date: null, slot: null, motif: 'Consultation de suivi', note: '', shareRecent: false, q: '' });

// Filtres et onglets choisis par l'utilisateur (remis à zéro à la déconnexion)
const defaultFilters = () => ({
  docFilter: 'tous',
  docQuery: '',
  rdvTab: 'avenir',
  profTab: 'historique',
  tlFilter: 'tout',
  patTab: 'synthese',
  patQuery: '',
  patTag: 'Tous',
  weekOffset: 0,
  booking: emptyBooking()
});
// Données de l'utilisateur connecté (vides quand personne n'est connecté)
const emptyData = () => ({
  me: null,
  role: null,
  doctors: {},
  patients: {},
  documents: [],
  appointments: [],
  reminders: [],
  access: [],
  notes: [],
  prescriptions: []
});

export const S = { lang: 'fr', regRole: null, menuOpen: false, ...defaultFilters(), ...emptyData() };

// Liste [id -> objet] : pratique pour retrouver un médecin ou un patient par son id
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));

/* ---------- Sauvegardes en arrière-plan ----------
   Pour une petite modification (ex. un interrupteur), l'écran change tout de suite
   et la requête part en arrière-plan. loadData() attend qu'elles soient terminées. */
const pendingSaves = new Set();
export function trackSave(promise) {
  pendingSaves.add(promise);
  promise.catch(() => {}).finally(() => pendingSaves.delete(promise));
  return promise;
}

// Charge toutes les données de l'utilisateur connecté (plusieurs requêtes en parallèle)
export async function loadData() {
  await Promise.allSettled([...pendingSaves]);
  const me = await api.auth.me();
  const common = [api.doctors.list(), api.documents.list(), api.appointments.list(), api.notes.list(), api.prescriptions.list()];
  const extra = me.role === 'patient' ? [api.reminders.list(), api.access.list()] : [api.patients.list()];
  const [doctors, documents, appointments, notes, prescriptions, ...rest] = await Promise.all([...common, ...extra]);

  Object.assign(S, { me, role: me.role, doctors: byId(doctors), documents, appointments, notes, prescriptions });
  if (me.role === 'patient') Object.assign(S, { reminders: rest[0], access: rest[1], patients: {} });
  else Object.assign(S, { patients: byId(rest[0]), reminders: [], access: [] });
}

// À la déconnexion : on vide les données et on remet les filtres à zéro
export function clearData() {
  Object.assign(S, emptyData(), defaultFilters());
}

/* ---------- Petites questions sur l'état ---------- */
export const homeOf = () => (S.role === 'medecin' ? '#/m/dashboard' : '#/p/dashboard');
export const fullName = (u) => (u.role === 'medecin' ? 'Dr. ' : '') + u.prenom + ' ' + u.nom;
export const accessFor = (doctorId) => S.access.find((a) => a.doctorId === doctorId);
export const hasAccess = (doctorId) => !!accessFor(doctorId);
// Une liste vide ou "Aucune…" = pas d'allergie connue
export const hasAllergy = (p) => (p.allergies || []).length > 0 && !/^(aucune|non)/i.test(p.allergies[0]);
