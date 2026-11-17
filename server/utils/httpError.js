/* Erreur avec un code HTTP (400, 401, 403, 404, 409…).
   On la "lance" dans une route avec : throw new HttpError(404, 'Document introuvable.')
   Le middleware d'erreurs (middleware/errors.js) la transforme en réponse JSON. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
