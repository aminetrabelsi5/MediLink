/* =====================================================================
   auth.js — middlewares de protection des routes
   Un "middleware" est une fonction exécutée AVANT la route : il peut laisser
   passer la requête (next()) ou la bloquer avec une erreur.
   ===================================================================== */
import { findUserIdByToken } from '../models/sessionModel.js';
import { findRawById } from '../models/userModel.js';
import { HttpError } from '../utils/httpError.js';

// Lit le jeton dans l'en-tête "Authorization: Bearer <jeton>"
export function readToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

// Vérifie que l'utilisateur est connecté ; ajoute req.user pour la suite
export function requireAuth(req, res, next) {
  const userId = findUserIdByToken(readToken(req));
  const user = userId && findRawById(userId);
  if (!user) throw new HttpError(401, 'Veuillez vous connecter.');
  req.user = { id: user.id, role: user.role, prenom: user.prenom, nom: user.nom };
  next();
}

// Vérifie le rôle (ex. requireRole('medecin')) — à utiliser après requireAuth
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) throw new HttpError(403, 'Action non autorisée pour votre type de compte.');
    next();
  };
}
