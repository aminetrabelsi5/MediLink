/* =====================================================================
   components/medicalBackground.js — AnimatedMedicalBackground
   Fond animé des espaces patient et médecin : vagues bleu/turquoise qui coulent,
   halos lumineux, croix médicales et particules qui flottent.

   - Il est créé UNE SEULE FOIS (en dehors de #app) : quand la page change ou se
     redessine, l'animation continue sans recommencer (pas de saut).
   - Le routeur indique l'espace actif : <body data-space="patient|doctor">.
     Le CSS adapte les couleurs (patient plus clair, médecin plus profond) et cache
     le fond sur les pages publiques.
   - Seuls "transform" et "opacity" sont animés : la carte graphique s'en charge (peu de CPU).
   - "Réduire les animations" (réglage du système) : le fond reste, immobile.
   ===================================================================== */

// Générateur pseudo-aléatoire avec une "graine" : la disposition est la même à chaque visite
function seededRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

const PERIOD = 1440; // largeur d'une vague complète (dans le dessin SVG)
const HEIGHT = 340;

/* Tracé d'une vague sur DEUX périodes (largeur 2880).
   Les fréquences sont des multiples entiers de la période : la vague se répète parfaitement,
   donc en la décalant d'une période (-50 %) on obtient une boucle sans couture. */
function wavePath({ base, amp, k, amp2, k2, phase }, closed) {
  const points = [];
  for (let x = 0; x <= PERIOD * 2; x += 12) {
    const t = (2 * Math.PI * x) / PERIOD;
    const y = base + amp * Math.sin(k * t + phase) + amp2 * Math.sin(k2 * t + phase * 1.7);
    points.push(`${x},${y.toFixed(1)}`);
  }
  const line = 'M' + points.join(' L');
  return closed ? `${line} L${PERIOD * 2},${HEIGHT} L0,${HEIGHT} Z` : line;
}

// Couches de vagues, de la plus lointaine à la plus proche
// speed : durée d'un passage (s) — plus la couche est proche, plus elle va vite ; reverse : sens inverse
const WAVES = [
  { base: 125, amp: 52, k: 1, amp2: 10, k2: 3, phase: 0.4, speed: 70, bob: 9, reverse: false },
  { base: 155, amp: 44, k: 2, amp2: 8, k2: 3, phase: 2.1, speed: 52, bob: 11, reverse: true },
  { base: 190, amp: 36, k: 1, amp2: 12, k2: 2, phase: 4.0, speed: 40, bob: 8, reverse: false },
  { base: 222, amp: 26, k: 2, amp2: 9, k2: 5, phase: 1.2, speed: 31, bob: 10, reverse: true },
  { base: 250, amp: 18, k: 1, amp2: 7, k2: 4, phase: 5.2, speed: 24, bob: 7, reverse: false }
];

function waveLayers() {
  return WAVES.map(
    (w, i) => `<div class="mb-wave mb-wave-${i + 1}" style="--bob-time:${w.bob}s">
      <svg class="mb-track ${w.reverse ? 'reverse' : ''}" style="--speed:${w.speed}s" viewBox="0 0 ${PERIOD * 2} ${HEIGHT}" preserveAspectRatio="none" focusable="false">
        <defs><linearGradient id="mb-grad-${i + 1}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" class="mb-stop-top" /><stop offset="1" class="mb-stop-bottom" /></linearGradient></defs>
        <path class="mb-fill" fill="url(#mb-grad-${i + 1})" d="${wavePath(w, true)}" />
        <path class="mb-crest" d="${wavePath(w, false)}" />
      </svg></div>`
  ).join('');
}

// Croix médicale (forme "+") : pleine ou en contour
const CROSS_PATH = 'M9 2.5h6v6.5h6.5v6H15v6.5H9V15H2.5V9H9z';

function crosses(random) {
  return Array.from({ length: 26 }, (_, i) => {
    const outline = i % 3 !== 0;
    const size = Math.round(12 + random() * 40);
    const style = [
      `--x:${(random() * 100).toFixed(1)}%`,
      `--y:${(28 + random() * 52).toFixed(1)}%`, // surtout dans la bande centrale, comme sur la référence
      `--s:${size}px`,
      `--o:${(0.18 + random() * 0.4).toFixed(2)}`,
      `--d:${(9 + random() * 9).toFixed(1)}s`,
      `--delay:-${(random() * 12).toFixed(1)}s`,
      `--dx:${(random() * 30 - 15).toFixed(0)}px`,
      `--rot:${(random() * 16 - 8).toFixed(0)}deg`
    ].join(';');
    return `<span class="mb-cross ${outline ? 'outline' : 'solid'}" style="${style}"><svg viewBox="0 0 24 24" focusable="false"><path d="${CROSS_PATH}" /></svg></span>`;
  }).join('');
}

function particles(random) {
  return Array.from({ length: 34 }, () => {
    const style = [
      `--x:${(random() * 100).toFixed(1)}%`,
      `--y:${(15 + random() * 75).toFixed(1)}%`,
      `--s:${(2 + random() * 5).toFixed(1)}px`,
      `--d:${(7 + random() * 10).toFixed(1)}s`,
      `--delay:-${(random() * 10).toFixed(1)}s`
    ].join(';');
    return `<span class="mb-dot" style="${style}"></span>`;
  }).join('');
}

// Fines lignes "réseau" reliant deux points (comme sur l'image de référence)
function networkLines(random) {
  const lines = Array.from({ length: 8 }, () => {
    const x1 = random() * 1440;
    const y1 = 260 + random() * 300;
    const x2 = x1 + 60 + random() * 120;
    const y2 = y1 - 40 - random() * 80;
    return `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" /><circle cx="${x1.toFixed(0)}" cy="${y1.toFixed(0)}" r="3" /><circle cx="${x2.toFixed(0)}" cy="${y2.toFixed(0)}" r="4" />`;
  });
  return `<svg class="mb-network" viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" focusable="false">${lines.join('')}</svg>`;
}

// Crée le fond une seule fois (appelé au démarrage par le routeur)
export function mountMedicalBackground() {
  if (document.getElementById('medical-bg')) return;
  const random = seededRandom(20261117);
  const bg = document.createElement('div');
  bg.id = 'medical-bg';
  bg.className = 'medical-bg';
  bg.setAttribute('aria-hidden', 'true'); // purement décoratif : ignoré par les lecteurs d'écran
  bg.innerHTML = `
    <div class="mb-glow g1"></div><div class="mb-glow g2"></div><div class="mb-glow g3"></div>
    <div class="mb-sheen"></div>
    ${networkLines(random)}
    <div class="mb-waves">${waveLayers()}</div>
    <div class="mb-floating">${crosses(random)}${particles(random)}</div>`;
  document.body.prepend(bg);
}

// Indique l'espace affiché : "patient", "doctor" ou null (pages publiques : pas de fond animé)
export function setBackgroundSpace(space) {
  if (space) document.body.dataset.space = space;
  else delete document.body.dataset.space;
}
