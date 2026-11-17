/* =====================================================================
   doctorRoutes.js — médecins et patients
   Préfixes : /api/doctors et /api/patients
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { listDoctors, listPatientsOfDoctor, setHours } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';
import { text } from '../utils/validation.js';

export const doctorRouter = Router();
doctorRouter.use(requireAuth);

// GET /api/doctors — liste des médecins (pour prendre rendez-vous / partager un document)
doctorRouter.get('/', (req, res) => {
  res.json(listDoctors());
});

// PUT /api/doctors/me/hours — le médecin modifie les horaires de son cabinet
doctorRouter.put('/me/hours', requireRole('medecin'), (req, res) => {
  const hours = req.body.horaires;
  if (!Array.isArray(hours) || hours.length === 0 || hours.length > 10) throw new HttpError(400, "Liste d'horaires invalide.");
  const clean = hours.map((h) => ({ jour: text(h.jour, 40), heures: text(h.heures, 80) || 'Fermé' }));
  if (clean.some((h) => !h.jour)) throw new HttpError(400, "Chaque ligne d'horaires doit avoir un jour.");
  res.json(setHours(req.user.id, clean));
});

export const patientRouter = Router();

// GET /api/patients — les patients suivis par le médecin connecté
patientRouter.get('/', requireAuth, requireRole('medecin'), (req, res) => {
  res.json(listPatientsOfDoctor(req.user.id));
});
