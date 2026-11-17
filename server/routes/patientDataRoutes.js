/* =====================================================================
   patientDataRoutes.js — rappels et autorisations d'accès (réservés aux patients)
   Préfixes : /api/reminders et /api/access
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as Access from '../models/accessModel.js';
import { unshareAllForDoctor } from '../models/documentModel.js';
import * as Reminders from '../models/reminderModel.js';
import { isDoctor } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { requireFields, requireOneOf, text } from '../utils/validation.js';

/* ---------------- Rappels ---------------- */
export const reminderRouter = Router();
reminderRouter.use(requireAuth, requireRole('patient'));

function findOwnReminder(req) {
  const reminder = Reminders.findById(req.params.id);
  if (!reminder || reminder.patientId !== req.user.id) throw new HttpError(404, 'Rappel introuvable.');
  return reminder;
}

function checkReminder(body) {
  requireFields(body, ['titre']);
  requireOneOf(body.type, Reminders.TYPES, 'type de rappel');
  return { type: body.type, titre: text(body.titre, 100), detail: text(body.detail, 150), fin: text(body.fin, 100), actif: body.actif !== false };
}

// GET /api/reminders
reminderRouter.get('/', (req, res) => res.json(Reminders.listForPatient(req.user.id)));

// POST /api/reminders
reminderRouter.post('/', (req, res) => {
  res.status(201).json(Reminders.createReminder({ ...checkReminder(req.body), patientId: req.user.id }));
});

// PUT /api/reminders/:id — modifier (ex. activer / désactiver)
reminderRouter.put('/:id', (req, res) => {
  const current = findOwnReminder(req);
  res.json(Reminders.updateReminder(current.id, checkReminder({ ...current, ...req.body })));
});

// DELETE /api/reminders/:id
reminderRouter.delete('/:id', (req, res) => {
  Reminders.deleteReminder(findOwnReminder(req).id);
  res.json({ ok: true });
});

/* ---------------- Accès des médecins (consentement) ---------------- */
export const accessRouter = Router();
accessRouter.use(requireAuth, requireRole('patient'));

// GET /api/access — médecins autorisés par le patient
accessRouter.get('/', (req, res) => res.json(Access.listForPatient(req.user.id)));

// POST /api/access — autoriser un médecin
accessRouter.post('/', (req, res) => {
  const doctorId = String(req.body.doctorId || '');
  if (!isDoctor(doctorId)) throw new HttpError(400, 'Médecin introuvable.');
  if (Access.find(req.user.id, doctorId)) throw new HttpError(409, 'Ce médecin a déjà accès à votre dossier.');
  res.status(201).json(Access.grantAccess(req.user.id, doctorId));
});

// DELETE /api/access/:doctorId — retirer l'accès (et tous les partages de documents avec ce médecin)
accessRouter.delete('/:doctorId', (req, res) => {
  if (!Access.find(req.user.id, req.params.doctorId)) throw new HttpError(404, 'Accès introuvable.');
  Access.revokeAccess(req.user.id, req.params.doctorId);
  unshareAllForDoctor(req.user.id, req.params.doctorId);
  res.json({ ok: true });
});
