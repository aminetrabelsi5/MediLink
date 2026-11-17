/* =====================================================================
   messageRoutes.js — formulaire de contact (route publique)
   Préfixe : /api/messages
   ===================================================================== */
import { Router } from 'express';
import { createMessage } from '../models/messageModel.js';
import { HttpError } from '../utils/httpError.js';
import { isEmail, text } from '../utils/validation.js';

const router = Router();

// POST /api/messages — enregistre un message de contact
router.post('/', (req, res) => {
  const nom = text(req.body.nom, 80);
  const email = text(req.body.email, 120);
  const message = text(req.body.message, 3000);
  if (!nom || !isEmail(email) || message.length < 10) {
    throw new HttpError(400, 'Nom, e-mail valide et message (10 caractères minimum) obligatoires.');
  }
  res.status(201).json(createMessage({ nom, email, profil: text(req.body.profil, 40), message }));
});

export default router;
