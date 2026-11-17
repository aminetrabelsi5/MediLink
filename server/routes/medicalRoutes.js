/* =====================================================================
   medicalRoutes.js — notes de consultation et ordonnances (écrites par les médecins)
   Préfixes : /api/notes et /api/prescriptions
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { doctorFollowsPatient } from '../models/accessModel.js';
import * as Notes from '../models/noteModel.js';
import * as Prescriptions from '../models/prescriptionModel.js';
import { HttpError } from '../utils/httpError.js';
import { requireFields, text } from '../utils/validation.js';

// Le médecin ne peut écrire que pour un patient qu'il suit
function checkFollowedPatient(req) {
  const patientId = String(req.body.patientId || '');
  if (!doctorFollowsPatient(req.user.id, patientId)) throw new HttpError(403, 'Ce patient ne fait pas partie de votre patientèle.');
  return patientId;
}

/* ---------------- Notes de consultation ---------------- */
export const noteRouter = Router();
noteRouter.use(requireAuth);

function checkNote(body) {
  requireFields(body, ['motif']);
  return {
    motif: text(body.motif, 200),
    examen: text(body.examen, 2000) || '—',
    diagnostic: text(body.diagnostic, 200) || '—',
    conduite: text(body.conduite, 2000) || '—'
  };
}

function findOwnNote(req) {
  const note = Notes.findById(req.params.id);
  if (!note || note.doctorId !== req.user.id) throw new HttpError(404, 'Note introuvable.');
  return note;
}

// GET /api/notes — patient : les notes à son sujet ; médecin : les notes qu'il a écrites
noteRouter.get('/', (req, res) => {
  res.json(req.user.role === 'patient' ? Notes.listForPatient(req.user.id) : Notes.listForDoctor(req.user.id));
});

// POST /api/notes — nouvelle note (médecin)
noteRouter.post('/', requireRole('medecin'), (req, res) => {
  const patientId = checkFollowedPatient(req);
  res.status(201).json(Notes.createNote({ ...checkNote(req.body), patientId, doctorId: req.user.id }));
});

// PUT /api/notes/:id — modifier une de ses notes
noteRouter.put('/:id', requireRole('medecin'), (req, res) => {
  res.json(Notes.updateNote(findOwnNote(req).id, checkNote(req.body)));
});

// DELETE /api/notes/:id — supprimer une de ses notes
noteRouter.delete('/:id', requireRole('medecin'), (req, res) => {
  Notes.deleteNote(findOwnNote(req).id);
  res.json({ ok: true });
});

/* ---------------- Ordonnances ---------------- */
export const prescriptionRouter = Router();
prescriptionRouter.use(requireAuth);

// GET /api/prescriptions
prescriptionRouter.get('/', (req, res) => {
  res.json(req.user.role === 'patient' ? Prescriptions.listForPatient(req.user.id) : Prescriptions.listForDoctor(req.user.id));
});

// POST /api/prescriptions — nouvelle ordonnance (médecin) ; elle est aussi ajoutée au coffre-fort du patient
prescriptionRouter.post('/', requireRole('medecin'), (req, res) => {
  const patientId = checkFollowedPatient(req);
  const items = (Array.isArray(req.body.items) ? req.body.items : [])
    .map((i) => ({ medicament: text(i.medicament, 120), posologie: text(i.posologie, 150), duree: text(i.duree, 60) }))
    .filter((i) => i.medicament);
  if (!items.length || items.length > 20) throw new HttpError(400, 'Ajoutez entre 1 et 20 médicaments.');
  const prescription = Prescriptions.createPrescription({
    patientId,
    doctorId: req.user.id,
    doctorName: `Dr. ${req.user.prenom} ${req.user.nom}`,
    items
  });
  res.status(201).json(prescription);
});
