/* =====================================================================
   components/layout.js — structure commune des pages
   - pages publiques : en-tête (pubHeader) + pied de page (footer)
   - espaces connectés : menu latéral + barre du haut + menu mobile (appShell)
   - pages de connexion : panneau de gauche (authSide)
   ===================================================================== */
import { fullName, homeOf, S } from '../state.js';
import { cap, esc, fmtLong, TODAY } from '../utils/format.js';
import { t } from '../utils/i18n.js';
import { ic, LOGO, logo } from './icons.js';
import { ecgLine, photo } from './media.js';
import { avatar } from './ui.js';

export const langSwitch = () =>
  `<div class="lang" role="group" aria-label="Langue">
     <button data-act="lang" data-v="fr" class="${S.lang === 'fr' ? 'on' : ''}" aria-pressed="${S.lang === 'fr'}">FR</button>
     <button data-act="lang" data-v="ar" class="${S.lang === 'ar' ? 'on' : ''}" aria-pressed="${S.lang === 'ar'}" lang="ar" aria-label="العربية">ع</button></div>`;

/* ---------------- Pages publiques ---------------- */
const PUBLIC_LINKS = [
  ['#/#fonctionnalites', 'Fonctionnalités'],
  ['#/#fonctionnement', 'Comment ça marche'],
  ['#/#securite', 'Sécurité'],
  ['#/a-propos', 'À propos'],
  ['#/contact', 'Contact']
];

export function pubHeader(active = '') {
  const accountLinks = S.me
    ? {
        mobile: `<a class="show-m" href="${homeOf()}">Mon espace</a>`,
        desktop: `<a class="btn btn-primary hide-m" href="${homeOf()}">${ic('grid')} Mon espace</a>`
      }
    : {
        mobile: `<a class="show-m" href="#/connexion">${t('Connexion')}</a><a class="show-m" href="#/inscription">${t('Créer un compte')}</a>`,
        desktop: `<a class="btn btn-ghost hide-m" href="#/connexion">${t('Connexion')}</a><a class="btn btn-primary hide-m" href="#/inscription">${t('Créer un compte')}</a>`
      };
  return `<header class="pub-header"><div class="container">
    ${logo()}
    <nav class="pub-nav ${S.menuOpen ? 'open' : ''}" id="pub-nav" aria-label="Navigation principale">
      ${PUBLIC_LINKS.map(([href, label]) => `<a href="${href}" class="${active === label ? 'active' : ''}" ${active === label ? 'aria-current="page"' : ''}>${t(label)}</a>`).join('')}
      ${accountLinks.mobile}</nav>
    <div class="row" style="margin-inline-start:auto">${langSwitch()}${accountLinks.desktop}
      <button class="btn btn-secondary btn-icon burger" data-act="menu" aria-label="${S.menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}" aria-expanded="${S.menuOpen}" aria-controls="pub-nav">${ic(S.menuOpen ? 'x' : 'menu')}</button>
    </div></div></header>`;
}

export function footer() {
  return `<footer class="footer"><div class="container">
   <div class="foot-grid">
    <div>${logo()}<p class="muted small mt-12" style="max-width:280px">La plateforme tunisienne de suivi médical partagé entre patients et médecins.</p></div>
    <div><h2 class="foot-title">Patients</h2><ul><li><a href="#/#fonctionnalites">Coffre-fort médical</a></li><li><a href="#/#fonctionnalites">Rendez-vous en ligne</a></li><li><a href="#/#fonctionnalites">Historique & rappels</a></li></ul></div>
    <div><h2 class="foot-title">Médecins</h2><ul><li><a href="#/#fonctionnalites">Fiches patients</a></li><li><a href="#/#fonctionnalites">Agenda</a></li><li><a href="#/inscription?role=medecin">Inscrire mon cabinet</a></li></ul></div>
    <div><h2 class="foot-title">MediLink</h2><ul><li><a href="#/a-propos">À propos</a></li><li><a href="#/#faq">FAQ</a></li><li><a href="#/contact">Contact</a></li></ul></div>
    <div><h2 class="foot-title">Contact</h2><ul><li class="row gap-8 small">${ic('mail')} contact@medilink.tn</li><li class="row gap-8 small">${ic('phone')} +216 71 000 000</li><li class="row gap-8 small">${ic('pin')} Tunis, Tunisie</li></ul></div>
   </div>
   <div class="foot-bottom"><span>© 2026 MediLink Tunisie — Projet universitaire · Groupe 9</span>
     <span class="row gap-16"><a href="#/legal">Mentions légales</a><a href="#/legal">Politique de confidentialité</a><a href="#/charte">Charte graphique</a></span></div>
  </div></footer>`;
}

/* ---------------- Espaces connectés (patient / médecin) ---------------- */
const NAV = {
  patient: [
    ['dashboard', 'grid', 'Tableau de bord'],
    ['documents', 'folder', 'Coffre-fort'],
    ['rdv', 'calendar', 'Rendez-vous'],
    ['profil', 'history', 'Profil & historique'],
    ['partages', 'share', 'Partages & consentement'],
    ['rappels', 'bell', 'Rappels']
  ],
  medecin: [
    ['dashboard', 'grid', 'Tableau de bord'],
    ['patients', 'users', 'Patients'],
    ['agenda', 'calendar', 'Agenda'],
    ['profil', 'user', 'Mon profil']
  ]
};

export function appShell(active, content) {
  const role = S.role;
  const base = role === 'patient' ? '#/p/' : '#/m/';
  const pending = S.appointments.filter((a) => a.statut === 'attente').length;
  const badge = (key) =>
    role === 'medecin' && key === 'agenda' && pending ? `<em class="cnt" aria-label="${pending} demandes en attente">${pending}</em>` : '';
  const nav = NAV[role]
    .map(
      ([key, icon, label]) =>
        `<a class="nav-item ${active === key ? 'active' : ''}" href="${base}${key}" ${active === key ? 'aria-current="page"' : ''}>${ic(icon)}<span>${t(label)}</span>${badge(key)}</a>`
    )
    .join('');
  // Menu du bas sur mobile : 5 entrées maximum
  const tabbar = NAV[role]
    .slice(0, 5)
    .map(
      ([key, icon, label]) =>
        `<a class="${active === key ? 'active' : ''}" href="${base}${key}" ${active === key ? 'aria-current="page"' : ''}>${ic(icon)}<span>${t(label).split(' ')[0]}</span></a>`
    )
    .join('');
  const subtitle = role === 'patient' ? 'Patient' : S.me.spec || 'Médecin';

  return `<div class="app">
   <aside class="sidebar" aria-label="Navigation de l'espace">
     ${logo(base + 'dashboard')}
     <div class="side-label">${role === 'patient' ? t('Mon espace') : t('Mon cabinet')}</div>
     <nav aria-label="Menu principal">${nav}</nav>
     <div class="side-foot">
       ${role === 'patient' ? `<div class="side-secure">${ic('shield')}<span>${t("Vos documents ne sont partagés qu'avec votre accord.")}</span></div>` : ''}
       <div class="side-user">${avatar(fullName(S.me), S.me.color)}<div><b>${esc(fullName(S.me))}</b><span>${esc(subtitle)}</span></div></div>
       <button class="nav-item" data-act="logout">${ic('logout', 'flip')}<span>${t('Déconnexion')}</span></button>
     </div>
   </aside>
   <div class="stack" style="min-width:0">
     <header class="topbar">
       <a class="logo m-logo" href="${base}dashboard" aria-label="Tableau de bord">${LOGO(30)}</a>
       <div class="hide-m small muted">${cap(fmtLong(TODAY))}</div>
       <div class="row" style="margin-inline-start:auto;gap:10px">
         ${langSwitch()}
         ${role === 'patient' ? `<a class="btn btn-primary hide-m" href="#/p/rdv/nouveau">${ic('plus')} ${t('Prendre rendez-vous')}</a>` : ''}
         <button class="icon-btn show-m" data-act="logout" aria-label="${t('Déconnexion')}">${ic('logout', 'flip')}</button>
       </div>
     </header>
     <main class="main" id="contenu" tabindex="-1">${content}</main>
   </div>
   <nav class="tabbar" aria-label="Navigation mobile">${tabbar}</nav>
  </div>`;
}

/* ---------------- Pages de connexion / inscription ---------------- */
export function authLayout(content, wide = false) {
  return `<div class="auth">
    <aside class="auth-side">
      <div class="auth-photo" aria-hidden="true">${photo('auth', { sizes: '45vw', decorative: true })}</div>
      ${ecgLine('auth-ecg')}
      ${logo('#/')}
      <div><h2>Votre suivi médical, simple et sécurisé.</h2>
        <ul><li>${ic('folder')}<div><b>Tous vos documents au même endroit</b><span>Analyses, radios, ordonnances, comptes rendus.</span></div></li>
            <li>${ic('shield')}<div><b>Vous décidez qui y accède</b><span>Partage avec votre accord, retrait à tout moment.</span></div></li>
            <li>${ic('calendar')}<div><b>Rendez-vous sans téléphone</b><span>Réservation et suivi en ligne.</span></div></li></ul></div>
      <p class="small auth-foot">© 2026 MediLink Tunisie · Projet universitaire</p>
    </aside>
    <main class="auth-main" id="contenu" tabindex="-1">
      <div class="row" style="position:absolute;top:24px;inset-inline-end:28px">${langSwitch()}</div>
      <div class="auth-card" ${wide ? 'style="max-width:520px"' : ''}>${content}</div>
    </main></div>`;
}
