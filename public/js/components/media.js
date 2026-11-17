/* =====================================================================
   components/media.js — photos et décors liés au thème médical
   Photos : Unsplash (licence Unsplash, usage libre), optimisées en WebP,
   chacune en 2 tailles : le navigateur télécharge la plus adaptée à l'écran (srcset).
   ===================================================================== */

// Chaque photo : fichier, les 2 largeurs disponibles, dimensions (pour éviter les sauts de mise en page), description
const PHOTOS = {
  hero: { file: 'hero-doctors-records', widths: [720, 1280], w: 720, h: 600, alt: 'Deux médecins examinent des images médicales sur un écran et une tablette' },
  patient: { file: 'patient-consultation', widths: [640, 1100], w: 640, h: 480, alt: "Un médecin consulte le dossier d'une patiente sur une tablette" },
  doctor: { file: 'doctor-workspace', widths: [640, 1100], w: 640, h: 480, alt: "Ordinateur portable et stéthoscope sur le bureau d'un médecin" },
  trust: { file: 'care-trust', widths: [640, 1100], w: 640, h: 480, alt: 'Deux mains qui se tiennent, symbole de confiance et de soin' },
  about: { file: 'about-consultation', widths: [800, 1600], w: 800, h: 350, alt: 'Une médecin échange avec sa patiente pendant une consultation' },
  auth: { file: 'auth-doctor', widths: [600, 1000], w: 600, h: 800, alt: 'Une médecin souriante en blouse blanche' },
  contact: { file: 'doctor-mobile', widths: [640, 1100], w: 640, h: 480, alt: 'Un médecin consulte son smartphone' }
};

/* Image responsive
   sizes : largeur affichée selon l'écran (ex. "(max-width: 900px) 100vw, 50vw")
   eager : true pour l'image principale du haut de page (chargée en priorité), sinon chargement différé */
export function photo(key, { sizes = '100vw', eager = false, cls = '', decorative = false } = {}) {
  const p = PHOTOS[key];
  const srcset = p.widths.map((w) => `assets/images/${p.file}-${w}.webp ${w}w`).join(', ');
  const loading = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img class="photo ${cls}" src="assets/images/${p.file}-${p.widths[0]}.webp" srcset="${srcset}" sizes="${sizes}"
    width="${p.w}" height="${p.h}" alt="${decorative ? '' : p.alt}" ${loading} decoding="async">`;
}

// Ligne d'électrocardiogramme (décor, ignorée par les lecteurs d'écran) :
// un tracé discret + une "impulsion" lumineuse qui le parcourt.
// Astuce de performance : une petite "fenêtre" glisse le long de la ligne (transform) pendant que le tracé
// lumineux qu'elle contient glisse en sens inverse à la même vitesse. Le tracé semble immobile et seule
// la lueur avance. Seul "transform" est animé : la carte graphique s'en charge, sans redessiner la page.
const ECG_PATH = 'M0 30 H160 L175 30 L185 12 L195 48 L205 6 L217 54 L227 30 H330 L342 30 L350 20 L358 38 L366 30 H600';
const ecgSvg = (cls) => `<svg class="${cls}" viewBox="0 0 600 60" preserveAspectRatio="none" focusable="false"><path d="${ECG_PATH}" /></svg>`;
export const ecgLine = (cls = '') =>
  `<div class="ecg ${cls}" aria-hidden="true">${ecgSvg('ecg-base')}<div class="ecg-window">${ecgSvg('ecg-pulse')}</div></div>`;
