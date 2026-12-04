/* =====================================================================
   rateLimit.js — limite le nombre d'essais (protection "anti-force brute")
   Exemple : quelqu'un qui essaie des milliers de mots de passe est bloqué
   après N essais pendant 15 minutes. Les compteurs sont gardés en mémoire
   (ils repartent à zéro quand le serveur redémarre : suffisant pour ce projet).
   ===================================================================== */
import { config } from '../config.js';
import { HttpError } from '../utils/httpError.js';

const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map(); // "route|adresse IP" -> { count, resetAt }

export function authRateLimit(req, res, next) {
  const key = req.baseUrl + req.path + '|' + req.ip;
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  entry.count++;
  if (entry.count > config.authRateLimit) {
    res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
    throw new HttpError(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
  }
  next();
}

// Nettoyage régulier des compteurs expirés (évite que la mémoire grossisse)
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.resetAt <= now) attempts.delete(key);
}, WINDOW_MS).unref();
