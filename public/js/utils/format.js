/* =====================================================================
   utils/format.js — mise en forme des dates et des textes
   ===================================================================== */

// Date du jour (à minuit), utilisée pour séparer les RDV "à venir" et "passés"
export const TODAY = new Date();
TODAY.setHours(0, 0, 0, 0);

// Date -> "AAAA-MM-JJ" (format utilisé par l'API)
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// "AAAA-MM-JJ" -> objet Date (heure locale)
export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
// Date lisible en français, ex. "5 nov. 2026"
export const fmt = (s, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('fr-FR', options).format(typeof s === 'string' ? parse(s) : s);
export const fmtLong = (s) => fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Échappe le texte saisi par l'utilisateur avant de l'insérer dans le HTML (protection contre l'injection de code)
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Liste -> "a, b, c" (ou "—" si vide)
export const listOrDash = (list) => (list && list.length ? list.map(esc).join(', ') : '—');

export function formatSize(bytes) {
  if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + ' Mo';
  return Math.max(1, Math.round(bytes / 1024)) + ' Ko';
}
