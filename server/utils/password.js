/* =====================================================================
   password.js — le mot de passe n'est JAMAIS enregistré en clair.
   On enregistre un "hash" : le résultat d'un calcul à sens unique (scrypt)
   à partir du mot de passe + un "sel" aléatoire propre à chaque utilisateur.
   À la connexion, on refait le calcul et on compare les deux résultats.
   ===================================================================== */
import crypto from 'node:crypto';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(String(password), salt);
  // timingSafeEqual : comparaison en temps constant (évite de deviner le hash en mesurant le temps de réponse)
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expectedHash, 'hex'));
}
