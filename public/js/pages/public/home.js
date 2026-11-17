/* =====================================================================
   pages/public/home.js — page d'accueil
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { footer, pubHeader } from '../../components/layout.js';
import { avatar } from '../../components/ui.js';
import { S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { t } from '../../utils/i18n.js';

// Illustration du haut de page (cartes décoratives, ignorées par les lecteurs d'écran)
function heroArt() {
  const docs = [
    ['analyse', 'Bilan sanguin complet', '28 oct.'],
    ['radio', 'Radiographie thoracique', '14 sept.'],
    ['ordonnance', 'Ordonnance — Seretide', '2 nov.']
  ];
  return `<div class="hero-art" aria-hidden="true">
    <div class="ha-card" style="inset-inline-start:4%;top:6%;width:78%;padding:18px">
      <div class="row between"><div class="row gap-8"><span class="ic-box t-brand">${ic('folder')}</span><div><b style="font-size:14px">Mes documents</b><div class="xs muted">12 documents · 3 partagés cette semaine</div></div></div><span class="badge b-neutral">Privé</span></div>
      <div class="stack gap-8 mt-16">
        ${docs.map(([c, title, date]) => `<div class="row" style="padding:10px;border:1px solid var(--line);border-radius:10px"><span class="doc-ic cat-${c}" style="width:34px;height:34px">${ic(CATS[c].ic)}</span><div class="grow"><b style="font-size:13px">${title}</b><div class="xs muted">${CATS[c].s} · ${date}</div></div>${avatar('Karim Haddad', '#0E6B74', 'sm')}</div>`).join('')}
      </div>
    </div>
    <div class="ha-card" style="inset-inline-end:0;top:60%;width:56%;padding:16px">
      <div class="xs muted" style="font-weight:600;text-transform:uppercase;letter-spacing:.06em">Prochain rendez-vous</div>
      <div class="row mt-8"><div class="date-tile" style="width:54px"><div class="m">Nov.</div><div class="d" style="font-size:20px">9</div><div class="w">lun.</div></div><div><b style="font-size:14px">Dr. Karim Haddad</b><div class="xs muted">Médecine générale · 10:30</div><span class="badge b-success dot mt-4" style="height:22px">Confirmé</span></div></div>
    </div>
    <div class="ha-card" style="inset-inline-start:0;bottom:2%;width:46%;padding:14px;display:flex;gap:12px;align-items:center">
      <span class="ic-box t-amber">${ic('bell')}</span><div><b style="font-size:13px">Rappel · 20:00</b><div class="xs muted">Seretide — 2 inhalations</div></div>
    </div>
  </div>`;
}

const FAQ = [
  ['MediLink est-il gratuit pour les patients ?', 'Oui. La création du compte patient, le coffre-fort et la prise de rendez-vous sont gratuits.'],
  [
    'Mon médecin voit-il automatiquement tous mes documents ?',
    'Non. Par défaut, vos documents sont privés. Vous choisissez, document par document, ce que chaque médecin peut consulter.'
  ],
  ['Puis-je utiliser MediLink en arabe ?', "Oui, l'interface est disponible en français et en arabe ; vous pouvez changer de langue à tout moment."],
  ['Comment un médecin rejoint-il la plateforme ?', "Il crée un compte médecin en indiquant sa spécialité et son numéro d'inscription à l'Ordre des médecins."]
];

export function render() {
  return (
    pubHeader() +
    `<main id="contenu" tabindex="-1">
  <section class="hero"><div class="container">
    <div>
      <span class="eyebrow"><i></i>${t('Plateforme de suivi médical partagé')}</span>
      <h1>${S.lang === 'ar' ? t('Votre dossier médical, enfin au même endroit.') : 'Votre dossier médical, <em>enfin au même endroit.</em>'}</h1>
      <p class="lead">${t('hero_sub')}</p>
      <div class="row wrap mt-24 gap-12">
        <a class="btn btn-primary btn-lg" href="#/inscription">${t('Créer mon compte patient')} ${ic('arrowR', 'flip')}</a>
        <a class="btn btn-secondary btn-lg" href="#/inscription?role=medecin">${ic('steth')} ${t('Je suis médecin')}</a>
      </div>
      <div class="trust"><span>${ic('lock')}${t('Données protégées')}</span><span>${ic('shield')}${t('Partage avec votre accord')}</span><span>${ic('globe')}${t('Français & العربية')}</span></div>
    </div>
    ${heroArt()}
  </div></section>

  <section class="section alt" id="fonctionnalites" aria-labelledby="t-feat"><div class="container">
    <div class="sec-head reveal"><div class="kicker">Fonctionnalités</div><h2 id="t-feat">Un seul espace, deux publics.</h2><p>MediLink réunit le patient et son médecin autour d'un dossier à jour, sans papier perdu ni appels répétés au cabinet.</p></div>
    <div class="feat-grid">
      <div class="card feat-col reveal"><span class="ic-box t-brand">${ic('user')}</span><h3>Pour les patients</h3><p class="muted">Gardez la maîtrise de vos données de santé.</p>
        <ul class="feat-list">
          <li>${ic('folder')}<div><b>Coffre-fort numérique</b><span>Analyses, radios, ordonnances et comptes rendus, rangés par catégorie.</span></div></li>
          <li>${ic('share')}<div><b>Partage choisi avec chaque médecin</b><span>Vous décidez qui voit quoi, et vous pouvez retirer l'accès à tout moment.</span></div></li>
          <li>${ic('calplus')}<div><b>Rendez-vous en ligne</b><span>Choisissez un créneau, recevez la confirmation du cabinet.</span></div></li>
          <li>${ic('history')}<div><b>Historique chronologique & rappels</b><span>Consultations, traitements et rappels de médicaments.</span></div></li>
        </ul></div>
      <div class="card feat-col reveal"><span class="ic-box t-mint">${ic('steth')}</span><h3>Pour les médecins</h3><p class="muted">Moins d'administratif, plus de temps pour le suivi.</p>
        <ul class="feat-list">
          <li>${ic('users')}<div><b>Fiches patients</b><span>Recherche, étiquettes (diabète, HTA…) et synthèse médicale en un coup d'œil.</span></div></li>
          <li>${ic('calendar')}<div><b>Agenda et demandes de rendez-vous</b><span>Confirmez ou refusez les demandes en un clic.</span></div></li>
          <li>${ic('file')}<div><b>Documents partagés par le patient</b><span>Le médecin voit seulement les examens que le patient a choisi de partager.</span></div></li>
          <li>${ic('edit')}<div><b>Notes de consultation & ordonnances</b><span>Enregistrées dans le dossier et visibles par le patient.</span></div></li>
        </ul></div>
    </div>
  </div></section>

  <section class="section" id="fonctionnement" aria-labelledby="t-how"><div class="container">
    <div class="sec-head reveal"><div class="kicker">Comment ça marche</div><h2 id="t-how">Prêt en trois étapes.</h2></div>
    <div class="steps">
      <div class="card step reveal"><div class="num">1</div><h3>Créez votre compte</h3><p class="muted">Patient ou médecin, l'inscription prend moins de deux minutes.</p></div>
      <div class="card step reveal"><div class="num">2</div><h3>Importez vos documents</h3><p class="muted">Photographiez ou téléversez vos analyses, radios et ordonnances.</p></div>
      <div class="card step reveal"><div class="num">3</div><h3>Partagez et prenez RDV</h3><p class="muted">Autorisez votre médecin et réservez votre prochaine consultation.</p></div>
    </div>
  </div></section>

  <section class="section sec-dark" id="securite" aria-labelledby="t-sec"><div class="container">
    <div class="sec-head reveal"><div class="kicker">Sécurité & confidentialité</div><h2 id="t-sec">Vos données médicales vous appartiennent.</h2><p>Le patient décide de chaque partage et peut le retirer à tout moment.</p></div>
    <div class="sec-grid">
      <div class="sec-item reveal">${ic('key')}<h3>Compte personnel</h3><p>Connexion par e-mail et mot de passe. Le mot de passe n'est jamais enregistré en clair.</p></div>
      <div class="sec-item reveal">${ic('lock')}<h3>Sessions protégées</h3><p>Chaque connexion reçoit un jeton secret qui expire automatiquement.</p></div>
      <div class="sec-item reveal">${ic('shield')}<h3>Accord du patient</h3><p>Un médecin ne voit un document que si le patient l'a partagé avec lui.</p></div>
      <div class="sec-item reveal">${ic('users')}<h3>Accès selon le rôle</h3><p>Un patient ne voit que son dossier ; un médecin ne voit que ses patients.</p></div>
    </div>
  </div></section>

  <section class="section alt" id="faq" aria-labelledby="t-faq"><div class="container">
    <div class="sec-head"><div class="kicker">FAQ</div><h2 id="t-faq">Questions fréquentes</h2></div>
    <div class="faq">
      ${FAQ.map(([q, a], i) => `<details ${i === 1 ? 'open' : ''}><summary>${q}${ic('plus')}</summary><p>${a}</p></details>`).join('')}
    </div>
    <div class="cta-band" style="margin-top:56px"><div><h2>Prenez le contrôle de votre suivi médical.</h2><p>Rejoignez MediLink en quelques minutes.</p></div>
      <div class="row wrap"><a class="btn btn-white btn-lg" href="#/inscription">Créer mon compte</a><a class="btn btn-outline-white btn-lg" href="#/connexion">Se connecter</a></div></div>
  </div></section>
  </main>` +
    footer()
  );
}
