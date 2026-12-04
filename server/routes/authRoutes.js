/* =====================================================================
   authRoutes.js — inscription, connexion, déconnexion, mot de passe oublié
   Préfixe : /api/auth
   Les routes sensibles sont limitées en nombre d'essais (middleware/rateLimit.js).
   ===================================================================== */
import { Router } from 'express';
import { requireAuth, readToken } from '../middleware/auth.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import { consumeResetToken, createResetToken } from '../models/passwordResetModel.js';
import { createSession, deleteAllSessions, deleteSession } from '../models/sessionModel.js';
import { createUser, emailTaken, findRawByEmail, getProfile, updatePassword } from '../models/userModel.js';
import { config } from '../config.js';
import { sendMail } from '../utils/mailer.js';
import { HttpError } from '../utils/httpError.js';
import { verifyPassword } from '../utils/password.js';
import { isDate, isEmail, isStrongPassword, requireFields, requireOneOf, text } from '../utils/validation.js';

const router = Router();

// POST /api/auth/register — créer un compte (patient ou médecin)
router.post('/register', authRateLimit, (req, res) => {
  const body = req.body;
  requireFields(body, ['prenom', 'nom', 'email', 'password']);
  requireOneOf(body.role, ['patient', 'medecin'], 'type de compte');
  if (!isEmail(body.email)) throw new HttpError(400, 'Adresse e-mail invalide.');
  if (!isStrongPassword(body.password)) throw new HttpError(400, 'Mot de passe trop faible (8 caractères, une majuscule et un chiffre).');
  if (emailTaken(body.email)) throw new HttpError(409, 'Un compte existe déjà avec cet e-mail.');
  if (body.naissance && !isDate(body.naissance)) throw new HttpError(400, 'Date de naissance invalide.');

  const user = createUser({
    role: body.role,
    prenom: text(body.prenom, 60),
    nom: text(body.nom, 60),
    email: text(body.email, 120),
    password: body.password,
    tel: text(body.tel, 30),
    naissance: body.naissance || '',
    spec: text(body.spec, 60),
    ordre: text(body.ordre, 30),
    adresse: text(body.adresse, 150)
  });
  res.status(201).json({ token: createSession(user.id), user });
});

// POST /api/auth/login — vérifier e-mail + mot de passe, renvoyer un jeton
router.post('/login', authRateLimit, (req, res) => {
  const user = findRawByEmail(text(req.body.email, 120));
  // Même message que l'e-mail ou le mot de passe soit faux (on ne révèle pas quels comptes existent)
  if (!user || !verifyPassword(req.body.password || '', user.password_salt, user.password_hash)) {
    throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
  }
  res.json({ token: createSession(user.id), user: getProfile(user.id) });
});

// POST /api/auth/logout — supprimer la session actuelle
router.post('/logout', requireAuth, (req, res) => {
  deleteSession(readToken(req));
  res.json({ ok: true });
});

// POST /api/auth/forgot-password — envoie un lien de réinitialisation par e-mail
// La réponse est TOUJOURS la même, que le compte existe ou non (on ne révèle pas qui est inscrit).
router.post('/forgot-password', authRateLimit, (req, res) => {
  const email = text(req.body.email, 120);
  if (!isEmail(email)) throw new HttpError(400, 'Adresse e-mail invalide.');
  const user = findRawByEmail(email);
  if (user) {
    const { token, minutes } = createResetToken(user.id);
    const link = `${config.appUrl}/#/reinitialiser?token=${token}`;
    // Envoi en arrière-plan (sans "await") : la réponse prend le même temps que le compte existe ou non
    sendMail({
      to: user.email,
      subject: 'MediLink — réinitialisation de votre mot de passe',
      text: `Bonjour ${user.prenom},

Pour choisir un nouveau mot de passe, ouvrez ce lien (valable ${minutes} minutes, une seule fois) :
${link}

Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe actuel reste valable.

L'équipe MediLink`
    });
  }
  res.json({ ok: true, message: "Si un compte existe avec cet e-mail, un lien de réinitialisation vient d'être envoyé." });
});

// POST /api/auth/reset-password — choisit un nouveau mot de passe grâce au jeton reçu par e-mail
router.post('/reset-password', authRateLimit, (req, res) => {
  if (!isStrongPassword(req.body.password)) throw new HttpError(400, 'Mot de passe trop faible (8 caractères, une majuscule et un chiffre).');
  const userId = consumeResetToken(text(req.body.token, 200));
  if (!userId) throw new HttpError(400, 'Lien invalide ou expiré. Faites une nouvelle demande.');
  updatePassword(userId, req.body.password);
  deleteAllSessions(userId); // déconnecte tous les appareils : sécurité si le compte était compromis
  res.json({ ok: true });
});

// GET /api/auth/me — profil de l'utilisateur connecté
router.get('/me', requireAuth, (req, res) => {
  res.json(getProfile(req.user.id));
});

export default router;
