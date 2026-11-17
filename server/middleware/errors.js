/* =====================================================================
   errors.js — gestion centralisée des erreurs
   Toute erreur levée dans une route arrive ici et devient une réponse JSON
   { "error": "message" } avec le bon code HTTP.
   ===================================================================== */

// Route d'API inconnue -> 404
export function apiNotFound(req, res) {
  res.status(404).json({ error: `Route inconnue : ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars -- Express reconnaît un gestionnaire d'erreurs à ses 4 paramètres
export function errorHandler(err, req, res, next) {
  // JSON mal formé ou corps trop lourd (erreurs produites par express.json())
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Données JSON invalides.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Fichier ou données trop lourds.' });

  // Violation d'une contrainte de la base (ex. créneau déjà réservé, e-mail en double)
  if (err.code === 'ERR_SQLITE_ERROR' && /UNIQUE/.test(err.message)) {
    return res.status(409).json({ error: 'Cet élément existe déjà (doublon).' });
  }

  const status = err.status || 500;
  if (status === 500) console.error('[Erreur serveur]', err); // on garde la trace des vraies erreurs
  res.status(status).json({ error: status === 500 ? 'Erreur interne du serveur.' : err.message });
}
