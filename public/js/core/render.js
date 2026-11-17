/* =====================================================================
   core/render.js — redessiner la page actuelle ou changer de page
   Les pages appellent rerender() après une action ; le routeur s'enregistre
   ici au démarrage (setRenderer). Ainsi les pages n'importent pas le routeur.
   ===================================================================== */
let renderPage = async () => {};

export function setRenderer(fn) {
  renderPage = fn;
}

// Redessine la page actuelle sans remonter en haut
export const rerender = () => renderPage({ keepScroll: true });

// Va vers une autre page (le routeur réagit au changement d'adresse)
export const navigate = (hash) => {
  location.hash = hash;
};
