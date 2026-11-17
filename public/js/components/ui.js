/* =====================================================================
   components/ui.js — petits composants réutilisables
   avatar, badge de statut, notification (toast), fenêtres (modales),
   état vide, squelette de chargement.
   ===================================================================== */
import { S } from '../state.js';
import { STATUS } from '../utils/constants.js';
import { esc, fmt, parse } from '../utils/format.js';
import { t } from '../utils/i18n.js';
import { ic } from './icons.js';

/* ---------- Avatars et badges ---------- */
const initials = (name) =>
  name
    .replace(/^Dr\.?\s*/, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const avatar = (name, color, size = '') =>
  `<span class="avatar ${size}" style="background:${color || 'var(--brand-700)'}" aria-hidden="true">${esc(initials(name))}</span>`;

// Avatar d'un médecin à partir de son id
export function doctorAvatar(id, size = 'sm') {
  const d = S.doctors[id];
  return d ? `<span class="avatar ${size}" title="${esc(d.nom)}" style="background:${d.color}">${esc(d.ini)}</span>` : '';
}

// Petite "tuile" de date : NOV. / 9 / lun.
export function dateTile(date) {
  const d = parse(date);
  return `<div class="date-tile" aria-hidden="true"><div class="m">${fmt(d, { month: 'short' }).replace('.', '')}</div><div class="d">${d.getDate()}</div><div class="w">${fmt(d, { weekday: 'short' })}</div></div>`;
}

export const statusBadge = (statut) => `<span class="badge dot ${STATUS[statut][1]}">${t(STATUS[statut][0])}</span>`;

// Bloc "rien à afficher" avec un message et éventuellement un bouton
export const emptyState = (message, icon = '', action = '') =>
  `<div class="empty">${icon ? ic(icon) : ''}<p class="${icon ? 'mt-8' : ''}">${message}</p>${action ? `<div class="mt-12">${action}</div>` : ''}</div>`;

/* ---------- Squelette affiché pendant un chargement ---------- */
export function pageSkeleton() {
  const line = (w) => `<span class="sk" style="width:${w}"></span>`;
  return `<div class="skeleton-page" aria-busy="true" aria-label="Chargement…">
    <div class="sk-bar"></div>
    <div class="sk-body">${line('40%')}${line('25%')}
      <div class="sk-grid">${'<div class="sk-card"></div>'.repeat(4)}</div>
      <div class="sk-card tall"></div></div></div>`;
}

/* ---------- Notifications "toast" en bas de l'écran ---------- */
export function toast(message, isError = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.setAttribute('role', isError ? 'alert' : 'status');
  el.innerHTML = ic(isError ? 'alert' : 'check') + `<span>${esc(message)}</span>`;
  document.getElementById('toasts').appendChild(el);
  setTimeout(() => el.classList.add('leaving'), 3300);
  setTimeout(() => el.remove(), 3600);
}

/* ---------- Fenêtres (modales et panneau latéral) ---------- */
let focusBeforeOverlay = null;

export function openOverlay(html, drawer = false) {
  focusBeforeOverlay = document.activeElement; // pour y revenir à la fermeture (accessibilité clavier)
  const root = document.getElementById('overlay-root');
  root.innerHTML = `<div class="overlay ${drawer ? 'drawer-ov' : ''}" data-act="closeov" role="presentation">${html}</div>`;
  setTimeout(() => {
    const first = root.querySelector('input:not([type=hidden]):not(.sr),select,textarea,button:not([data-act=closeov])') || root.querySelector('button');
    first?.focus();
  }, 30);
}

export function closeOverlay() {
  const root = document.getElementById('overlay-root');
  if (!root.innerHTML) return;
  root.innerHTML = '';
  if (focusBeforeOverlay && document.body.contains(focusBeforeOverlay)) focusBeforeOverlay.focus();
  focusBeforeOverlay = null;
}

// En-tête de fenêtre : titre, sous-titre, bouton fermer
export const modalHead = (title, subtitle = '') =>
  `<div class="modal-head"><div><h2 class="modal-title" id="modal-title">${title}</h2>${subtitle ? `<p class="small muted mt-4">${subtitle}</p>` : ''}</div>
   <button class="btn btn-ghost btn-icon btn-sm" data-act="closeov" aria-label="Fermer">${ic('x')}</button></div>`;

// Fenêtre complète : en-tête + contenu + boutons du bas
export const modal = ({ title, subtitle = '', body, foot, large = false, alert = false }) =>
  `<div class="modal ${large ? 'lg' : ''}" role="${alert ? 'alertdialog' : 'dialog'}" aria-modal="true" aria-labelledby="modal-title">
     ${modalHead(title, subtitle)}<div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;

// Fenêtre de confirmation simple (ex. « Supprimer ce document ? »)
export function confirmModal({ title, message, confirmLabel, action, id }) {
  openOverlay(
    modal({
      title,
      alert: true,
      body: `<p>${message}</p>`,
      foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button>
             <button class="btn btn-danger-solid" data-act="${action}" data-id="${esc(id)}">${confirmLabel}</button>`
    })
  );
}

/* ---------- Apparition douce des sections au défilement (page d'accueil) ---------- */
// IntersectionObserver prévient quand un élément devient visible à l'écran
export function revealOnScroll() {
  const items = document.querySelectorAll('.reveal:not(.visible)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduceMotion) return items.forEach((el) => el.classList.add('visible'));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -40px 0px' }
  );
  items.forEach((el) => observer.observe(el));
}
