/* =====================================================================
   messageRoutes.js — formulaire de contact (route publique)
   Préfixe : /api/messages
   ===================================================================== */
import { Router } from 'express';
import { config } from '../config.js';
import { createMessage } from '../models/messageModel.js';
import { sendMail } from '../utils/mailer.js';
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
  const profil = text(req.body.profil, 40);
  const saved = createMessage({ nom, email, profil, message });
  // Le message est enregistré en base ET transmis à l'équipe par e-mail (si CONTACT_EMAIL est configuré)
  if (config.contactEmail) {
    sendMail({
      to: config.contactEmail,
      replyTo: email,
      subject: `MediLink — message de ${nom} (${profil || 'contact'})`,
      text: `De : ${nom} <${email}>
Profil : ${profil}

${message}`
    });
  }
  res.status(201).json(saved);
});

export default router;
