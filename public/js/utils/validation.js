/* =====================================================================
   utils/validation.js — vérifications des formulaires côté navigateur
   (le serveur revérifie toujours : ceci sert seulement à afficher l'erreur plus vite)
   ===================================================================== */
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const isStrongPassword = (v) => v.length >= 8 && /[A-Z]/.test(v) && /\d/.test(v);

// Force d'un mot de passe : 0 (vide) à 4 (excellent), 1 point par critère rempli
export function passwordScore(v) {
  if (!v) return 0;
  const score = [v.length >= 8, /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
  return Math.max(1, score);
}
