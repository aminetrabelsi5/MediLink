/* =====================================================================
   pages/public/info.js — pages d'information : À propos, Mentions légales, 404
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { footer, pubHeader } from '../../components/layout.js';
import { photo } from '../../components/media.js';
import { avatar } from '../../components/ui.js';

export function about() {
  return (
    pubHeader('À propos') +
    `<main class="section alt" id="contenu" tabindex="-1"><div class="container" style="max-width:920px">
    <figure class="about-banner" data-animate>${photo('about', { sizes: '(max-width: 960px) 100vw, 920px' })}
      <figcaption><div class="kicker">À propos</div><h1 class="h2">Pourquoi MediLink ?</h1></figcaption></figure>
    <p class="about-lead" data-animate>En Tunisie, de nombreux patients conservent leurs analyses et radios sur papier et doivent réexpliquer leur historique à chaque médecin. De leur côté, les médecins jonglent entre dossiers dispersés et rendez-vous pris par téléphone.</p>
    <div class="grid g-3" data-animate="group">
      <div class="card card-pad"><span class="ic-box t-brand">${ic('folder')}</span><h2 class="card-title mt-12">Centraliser</h2><p class="muted mt-4">Tous les documents médicaux du patient au même endroit.</p></div>
      <div class="card card-pad"><span class="ic-box t-mint">${ic('shield')}</span><h2 class="card-title mt-12">Protéger</h2><p class="muted mt-4">Un accès contrôlé, un partage décidé par le patient.</p></div>
      <div class="card card-pad"><span class="ic-box t-amber">${ic('clock')}</span><h2 class="card-title mt-12">Faire gagner du temps</h2><p class="muted mt-4">Une patientèle organisée et des dossiers à jour.</p></div>
    </div>
    <div class="card card-pad mt-24 row gap-16 wrap"><div class="av-stack">${avatar('Amine Trabelsi', '#0E6B74', 'lg')}${avatar('Fedi Jlassi', '#0D7259', 'lg')}</div><div><b>Projet universitaire — Groupe 9</b><p class="muted">Amine Trabelsi · Fedi Jlassi — étudiants à SUP'COM, Projet Web 2025/2026.</p></div></div>
  </div></main>` +
    footer()
  );
}

const LEGAL = [
  ['Données collectées', 'Identité, coordonnées, documents médicaux importés, rendez-vous et notes de consultation saisies par les médecins autorisés.'],
  ['Finalité', "Permettre le suivi médical partagé entre le patient et les médecins qu'il a choisis. Aucune exploitation commerciale."],
  ['Consentement', 'Le patient autorise chaque médecin, document par document. Il peut retirer cet accès à tout moment.'],
  ['Sécurité', 'Mots de passe hachés, sessions qui expirent, accès limité selon le rôle (patient ou médecin).'],
  [
    'Vos droits',
    'Accès, rectification et suppression de vos données (la suppression du compte est disponible dans votre profil), conformément à la loi organique n° 2004-63 relative à la protection des données personnelles.'
  ]
];

export function legal() {
  return (
    pubHeader() +
    `<main class="section alt" id="contenu" tabindex="-1"><div class="container" style="max-width:820px"><div class="card card-pad" style="padding:36px">
   <h1 style="font-size:30px">Politique de confidentialité</h1><p class="muted mt-8">Projet universitaire · Groupe 9</p>
   ${LEGAL.map(([title, text]) => `<h2 class="mt-24" style="font-size:18px">${title}</h2><p class="mt-8" style="color:var(--ink-2)">${text}</p>`).join('')}
  </div></div></main>` +
    footer()
  );
}

// Page affichée quand l'adresse ne correspond à aucune page
export function notFound() {
  return (
    pubHeader() +
    `<main class="section alt" id="contenu" tabindex="-1"><div class="container" style="max-width:640px;text-align:center">
    <h1 style="font-size:34px">Page introuvable</h1><p class="muted mt-8">La page demandée n'existe pas ou a été déplacée.</p>
    <a class="btn btn-primary mt-24" href="#/">Retour à l'accueil</a></div></main>` +
    footer()
  );
}
