/* =====================================================================
   documentRoutes.js — coffre-fort médical (CRUD des documents + fichiers)
   Préfixe : /api/documents
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import * as Access from '../models/accessModel.js';
import * as Documents from '../models/documentModel.js';
import { isDoctor } from '../models/userModel.js';
import { deleteFile, fileFullPath, mimeTypeOf, saveUploadedFile } from '../utils/files.js';
import { HttpError } from '../utils/httpError.js';
import { isDate, requireFields, requireOneOf, text } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const CATEGORIES = ['analyse', 'radio', 'ordonnance', 'cr'];

// Retrouve un document du patient connecté (sinon 404 : on ne révèle pas l'existence des documents des autres)
function findOwnDocument(req) {
  const doc = Documents.findById(req.params.id);
  if (!doc || doc.patientId !== req.user.id) throw new HttpError(404, 'Document introuvable.');
  return doc;
}

// Vérifie les médecins choisis et leur donne accès au dossier s'ils ne l'avaient pas
function checkShareList(patientId, share) {
  if (!Array.isArray(share)) return [];
  const doctorIds = [...new Set(share.map(String))];
  if (!doctorIds.every(isDoctor)) throw new HttpError(400, 'Médecin introuvable dans la liste de partage.');
  doctorIds.forEach((doctorId) => {
    if (!Access.find(patientId, doctorId)) Access.grantAccess(patientId, doctorId);
  });
  return doctorIds;
}

// Vérifie les informations modifiables d'un document
function checkMetadata(body) {
  requireFields(body, ['titre']);
  requireOneOf(body.categorie, CATEGORIES, 'catégorie');
  if (!isDate(body.date)) throw new HttpError(400, "Date de l'examen invalide.");
  return { titre: text(body.titre, 150), categorie: body.categorie, date: body.date, source: text(body.source, 150) || 'Importé par vous' };
}

// GET /api/documents — patient : ses documents ; médecin : les documents partagés avec lui
router.get('/', (req, res) => {
  res.json(req.user.role === 'patient' ? Documents.listForPatient(req.user.id) : Documents.listSharedWith(req.user.id));
});

// POST /api/documents — importer un document avec son fichier
router.post('/', requireRole('patient'), (req, res) => {
  const metadata = checkMetadata(req.body);
  if (!req.body.fileData) throw new HttpError(400, 'Veuillez choisir un fichier.');
  const share = checkShareList(req.user.id, req.body.share);
  const file = saveUploadedFile(req.body.fileName, req.body.fileData);
  const doc = Documents.createDocument({ ...metadata, ...file, patientId: req.user.id, share });
  res.status(201).json(doc);
});

// GET /api/documents/:id/file — télécharger le fichier (propriétaire ou médecin avec qui il est partagé)
router.get('/:id/file', (req, res) => {
  const doc = Documents.findById(req.params.id);
  const allowed = doc && (doc.patientId === req.user.id || doc.share.includes(req.user.id));
  if (!allowed) throw new HttpError(404, 'Document introuvable.');
  const storedName = Documents.getFilePath(doc.id);
  if (!storedName) throw new HttpError(404, 'Aucun fichier joint à ce document.');
  res.type(mimeTypeOf(storedName));
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(doc.fileName || 'document')}`);
  res.sendFile(fileFullPath(storedName));
});

// PUT /api/documents/:id — modifier titre, catégorie, date, source
router.put('/:id', requireRole('patient'), (req, res) => {
  const doc = findOwnDocument(req);
  res.json(Documents.updateDocument(doc.id, checkMetadata(req.body)));
});

// PUT /api/documents/:id/shares — choisir les médecins avec qui le document est partagé
router.put('/:id/shares', requireRole('patient'), (req, res) => {
  const doc = findOwnDocument(req);
  Documents.setShares(doc.id, checkShareList(req.user.id, req.body.share));
  res.json(Documents.findById(doc.id));
});

// DELETE /api/documents/:id — supprimer le document et son fichier
router.delete('/:id', requireRole('patient'), (req, res) => {
  const doc = findOwnDocument(req);
  const storedName = Documents.getFilePath(doc.id);
  Documents.deleteDocument(doc.id);
  deleteFile(storedName);
  res.json({ ok: true });
});

export default router;
