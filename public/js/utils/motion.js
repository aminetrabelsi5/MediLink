/* =====================================================================
   utils/motion.js — animations avec la bibliothèque "motion" (motion.dev)
   - La bibliothèque est chargée APRÈS l'affichage de la page (elle ne ralentit pas le démarrage).
   - Si l'utilisateur a demandé à réduire les animations (réglage du système), on n'anime rien.
   - Si la bibliothèque n'est pas encore chargée, le contenu reste simplement visible (jamais caché).

   Dans le HTML :
     data-animate          -> l'élément apparaît en glissant vers le haut quand il devient visible
     data-animate="group"  -> ses enfants apparaissent l'un après l'autre (effet "cascade")
     data-count="12"       -> le nombre défile de 0 à 12 (compteurs des tableaux de bord)
   ===================================================================== */
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let motionPromise = null;

// Charge le fichier /vendor/motion.js une seule fois ; renvoie l'objet global "Motion"
export function loadMotion() {
  if (reduceMotion()) return Promise.resolve(null);
  if (!motionPromise) {
    motionPromise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = '/vendor/motion.js';
      script.async = true;
      script.onload = () => resolve(window.Motion || null);
      script.onerror = () => resolve(null); // pas d'animation, mais le site fonctionne
      document.head.appendChild(script);
    });
  }
  return motionPromise;
}

const EASE = [0.22, 1, 0.36, 1]; // démarrage rapide, arrivée tout en douceur

// Anime les éléments de la page qui viennent d'être affichés
export function animatePage(root = document) {
  const Motion = window.Motion;
  if (!Motion || reduceMotion()) return; // pas encore chargée : contenu affiché sans animation
  const { animate, inView, stagger } = Motion;

  root.querySelectorAll('[data-animate]:not([data-animated])').forEach((el) => {
    el.dataset.animated = 'true';
    const targets = el.dataset.animate === 'group' ? [...el.children] : el;
    inView(
      el,
      () => {
        animate(targets, { opacity: [0, 1], transform: ['translateY(22px)', 'translateY(0)'] }, { duration: 0.6, delay: stagger(0.08), ease: EASE });
      },
      { margin: '0px 0px -40px 0px' }
    );
  });

  // Compteurs : le chiffre affiché passe de 0 à la vraie valeur
  root.querySelectorAll('[data-count]:not([data-counted])').forEach((el) => {
    el.dataset.counted = 'true';
    const end = Number(el.dataset.count);
    if (!end) return;
    animate(0, end, { duration: 0.9, ease: EASE, onUpdate: (v) => (el.textContent = Math.round(v)) });
  });
}
