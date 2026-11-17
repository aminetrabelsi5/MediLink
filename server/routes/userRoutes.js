/* =====================================================================
   userRoutes.js — gestion de son propre compte
   Préfixe : /api/users   (toutes les routes demandent d'être connecté)
   ===================================================================== */
import { Router } from 'express';
import { readToken, requireAuth } from '../middleware/auth.js';
import { deleteOtherSessions } from '../models/sessionModel.js';
import { deleteUser, EDITABLE_FIELDS, emailTaken, findRawById, updatePassword, updateUser } from '../models/userModel.js';
import { deleteFile } from '../utils/files.js';
import { HttpError } from '../utils/httpError.js';
import { verifyPassword } from '../utils/password.js';
import { isDate, isEmail, isStrongPassword, text, textList } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

const LIST_FIELDS = ['allergies', 'antecedents', 'traitements', 'vaccins'];

// Vérifie le mot de passe actuel (avant une action sensible)
function checkCurrentPassword(userId, password) {
  const user = findRawById(userId);
  if (!verifyPassword(password || '', user.password_salt, user.password_hash)) throw new HttpError(400, 'Mot de passe actuel incorrect.');
}

// PUT /api/users/me — modifier son profil (seulement les champs autorisés pour son rôle)
router.put('/me', (req, res) => {
  const fields = {};
  for (const key of EDITABLE_FIELDS[req.user.role]) {
    if (req.body[key] === undefined) continue;
    fields[key] = LIST_FIELDS.includes(key) ? textList(req.body[key]) : text(req.body[key], 150);
  }
  if (fields.prenom === '' || fields.nom === '') throw new HttpError(400, 'Le prénom et le nom sont obligatoires.');
  if (fields.email !== undefined) {
    if (!isEmail(fields.email)) throw new HttpError(400, 'Adresse e-mail invalide.');
    if (emailTaken(fields.email, req.user.id)) throw new HttpError(409, 'Cet e-mail est déjà utilisé.');
    fields.email = fields.email.toLowerCase();
  }
  if (fields.naissance && !isDate(fields.naissance)) throw new HttpError(400, 'Date de naissance invalide.');
  if (fields.sexe !== undefined && !['', 'Femme', 'Homme'].includes(fields.sexe)) throw new HttpError(400, 'Valeur invalide pour « sexe ».');
  res.json(updateUser(req.user.id, req.user.role, fields));
});

// PUT /api/users/me/password — changer son mot de passe
router.put('/me/password', (req, res) => {
  checkCurrentPassword(req.user.id, req.body.currentPassword);
  if (!isStrongPassword(req.body.newPassword)) throw new HttpError(400, 'Nouveau mot de passe trop faible (8 caractères, une majuscule et un chiffre).');
  updatePassword(req.user.id, req.body.newPassword);
  deleteOtherSessions(req.user.id, readToken(req)); // déconnecte les autres appareils
  res.json({ ok: true });
});

// DELETE /api/users/me — supprimer définitivement son compte (et toutes ses données)
router.delete('/me', (req, res) => {
  checkCurrentPassword(req.user.id, req.body?.password);
  deleteUser(req.user.id).forEach(deleteFile);
  res.json({ ok: true });
});

export default router;
