/* =====================================================================
   appointmentRoutes.js — rendez-vous
   Préfixe : /api/appointments
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as Appointments from '../models/appointmentModel.js';
import { isDoctor } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { isDate, isTime, text, today } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

// Changements de statut autorisés : statut actuel -> nouveaux statuts possibles, selon le rôle
const TRANSITIONS = {
  patient: { attente: ['annule'], confirme: ['annule'] },
  medecin: { attente: ['confirme', 'refuse'], confirme: ['annule', 'termine'] }
};

// GET /api/appointments — les RDV du patient ou du médecin connecté
router.get('/', (req, res) => {
  res.json(req.user.role === 'patient' ? Appointments.listForPatient(req.user.id) : Appointments.listForDoctor(req.user.id));
});

// POST /api/appointments — le patient demande un RDV (statut "en attente")
router.post('/', requireRole('patient'), (req, res) => {
  const { doctorId, date, heure } = req.body;
  if (!isDoctor(doctorId)) throw new HttpError(400, 'Médecin introuvable.');
  if (!isDate(date) || !isTime(heure)) throw new HttpError(400, 'Date ou heure invalide.');
  if (date <= today()) throw new HttpError(400, 'Choisissez une date à partir de demain.');
  if (new Date(date).getUTCDay() === 0) throw new HttpError(400, 'Le cabinet est fermé le dimanche.');
  if (Appointments.isSlotTaken(doctorId, date, heure)) throw new HttpError(409, "Ce créneau vient d'être réservé. Choisissez-en un autre.");

  const appointment = Appointments.createAppointment({
    patientId: req.user.id,
    doctorId,
    date,
    heure,
    motif: text(req.body.motif, 300) || 'Consultation'
  });
  res.status(201).json(appointment);
});

// PATCH /api/appointments/:id — changer le statut (confirmer, refuser, annuler, terminer)
router.patch('/:id', (req, res) => {
  const appointment = Appointments.findById(req.params.id);
  const isMine = appointment && (appointment.patientId === req.user.id || appointment.doctorId === req.user.id);
  if (!isMine) throw new HttpError(404, 'Rendez-vous introuvable.');

  const allowed = TRANSITIONS[req.user.role][appointment.statut] || [];
  if (!allowed.includes(req.body.statut)) throw new HttpError(400, 'Changement de statut non autorisé.');
  res.json(Appointments.setStatus(appointment.id, req.body.statut));
});

export default router;
