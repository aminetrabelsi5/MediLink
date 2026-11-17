/* =====================================================================
   validation.js — vérification des données envoyées par le navigateur
   On ne fait jamais confiance au navigateur : le serveur revérifie tout.
   ===================================================================== */
import { HttpError } from './httpError.js';

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '');
export const isStrongPassword = (value) => typeof value === 'string' && value.length >= 8 && /[A-Z]/.test(value) && /\d/.test(value);
export const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(Date.parse(value));
export const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || '');

// Nettoie un texte : le convertit en chaîne, enlève les espaces autour et limite sa longueur
export function text(value, maxLength = 200) {
  return String(value ?? '')
    .trim()
    .slice(0, maxLength);
}

// Nettoie une liste de textes (ex. allergies) : garde seulement les éléments non vides
export function textList(value, maxItems = 30) {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => text(v, 120))
    .filter(Boolean)
    .slice(0, maxItems);
}

// Lève une erreur 400 si un des champs obligatoires est vide
export function requireFields(body, fields) {
  const missing = fields.filter((f) => !text(body[f]));
  if (missing.length) throw new HttpError(400, 'Champs obligatoires manquants : ' + missing.join(', ') + '.');
}

// Lève une erreur 400 si la valeur ne fait pas partie des choix autorisés
export function requireOneOf(value, allowed, label) {
  if (!allowed.includes(value)) throw new HttpError(400, `Valeur invalide pour « ${label} ».`);
}

// Date du jour au format AAAA-MM-JJ (heure locale)
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Âge calculé à partir de la date de naissance
export function ageOf(naissance) {
  if (!isDate(naissance)) return null;
  const birth = new Date(naissance);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  if (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate())) age--;
  return age;
}
