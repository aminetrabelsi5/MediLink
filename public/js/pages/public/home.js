/* =====================================================================
   pages/public/home.js — page d'accueil
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { footer, pubHeader } from '../../components/layout.js';
import { ecgLine, photo } from '../../components/media.js';
import { avatar } from '../../components/ui.js';
import { S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { t } from '../../utils/i18n.js';

// Cartes "aperçu de l'application" qui flottent autour de l'illustration (décor, ignorées par les lecteurs d'écran).
// Elles montrent les vraies fonctions de MediLink : coffre-fort, rendez-vous, partage avec accord.
function heroVisual() {
  const docs = [
    ['analyse', 'Bilan sanguin complet', '28 oct.'],
    ['radio', 'Radiographie thoracique', '14 sept.']
  ];
  return `<div class="hero-visual">
    <div class="hero-photo is-illustration"><img class="photo" src="images/hero-illustration.svg" width="720" height="600" alt="Illustration : dossier médical et rendez-vous" fetchpriority="high" decoding="async"></div>
    <div class="float-card fc-docs" aria-hidden="true">
      <div class="row gap-8"><span class="ic-box t-brand">${ic('folder')}</span><div><b>Mes documents</b><div class="xs muted">Privés par défaut</div></div></div>
      <div class="stack gap-8 mt-12">
        ${docs.map(([c, title, date]) => `<div class="mini-doc"><span class="doc-ic cat-${c}">${ic(CATS[c].ic)}</span><div class="grow"><b>${title}</b><div class="xs muted">${CATS[c].s} · ${date}</div></div>${avatar('Karim Haddad', '#1062B8', 'sm')}</div>`).join('')}
      </div>
    </div>
    <div class="float-card fc-rdv" aria-hidden="true">
      <div class="xs muted upper">Prochain rendez-vous</div>
      <div class="row mt-8"><div class="date-tile sm"><div class="m">Nov.</div><div class="d">9</div><div class="w">lun.</div></div><div><b>Dr. Karim Haddad</b><div class="xs muted">Médecine générale · 10:30</div><span class="badge b-success dot mt-4">Confirmé</span></div></div>
    </div>
    <div class="float-card fc-share" aria-hidden="true">
      <span class="ic-box t-mint">${ic('shield')}</span><div><b>Accès autorisé</b><div class="xs muted">Partagé avec votre accord</div></div>
    </div>
  </div>`;
}

// Bloc "fonctionnalité" : une photo + la liste des fonctions (alternance gauche / droite)
function featureRow({ image, reverse, icon, color, title, intro, items }) {
  return `<div class="feature-row ${reverse ? 'reverse' : ''}">
    <div class="feature-media" data-animate>${photo(image, { sizes: '(max-width: 900px) 92vw, 540px' })}<span class="media-chip">${ic(icon)} ${title}</span></div>
    <div class="feature-text" data-animate>
      <span class="ic-box ${color}">${ic(icon)}</span><h3>${title}</h3><p class="muted">${intro}</p>
      <ul class="feat-list">${items.map(([i, b, s]) => `<li>${ic(i)}<div><b>${b}</b><span>${s}</span></div></li>`).join('')}</ul>
    </div></div>`;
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

const STEPS = [
  ['user', 'Créez votre compte', "Patient ou médecin, l'inscription prend moins de deux minutes."],
  ['upload', 'Importez vos documents', 'Photographiez ou téléversez vos analyses, radios et ordonnances.'],
  ['calplus', 'Partagez et prenez RDV', 'Autorisez votre médecin et réservez votre prochaine consultation.']
];

const SECURITY = [
  ['key', 'Compte personnel', "Connexion par e-mail et mot de passe. Le mot de passe n'est jamais enregistré en clair."],
  ['lock', 'Sessions protégées', 'Chaque connexion reçoit un jeton secret qui expire automatiquement.'],
  ['shield', 'Accord du patient', "Un médecin ne voit un document que si le patient l'a partagé avec lui."],
  ['users', 'Accès selon le rôle', 'Un patient ne voit que son dossier ; un médecin ne voit que ses patients.']
];

export function render() {
  return (
    pubHeader() +
    `<main id="contenu" tabindex="-1">
  <section class="hero">
    <div class="hero-bg" aria-hidden="true"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span></div>
    ${ecgLine('hero-ecg')}
    <div class="container">
      <div class="hero-text">
        <span class="eyebrow"><i></i>${t('Plateforme de suivi médical partagé')}</span>
        <h1>${S.lang === 'ar' ? t('Votre dossier médical, enfin au même endroit.') : 'Votre dossier médical, <em>enfin au même endroit.</em>'}</h1>
        <p class="lead">${t('hero_sub')}</p>
        <div class="row wrap mt-24 gap-12">
          <a class="btn btn-primary btn-lg" href="#/inscription">${t('Créer mon compte patient')} ${ic('arrowR', 'flip')}</a>
          <a class="btn btn-secondary btn-lg" href="#/inscription?role=medecin">${ic('steth')} ${t('Je suis médecin')}</a>
        </div>
        <div class="trust"><span>${ic('lock')}${t('Données protégées')}</span><span>${ic('shield')}${t('Partage avec votre accord')}</span><span>${ic('globe')}${t('Français & العربية')}</span></div>
      </div>
      ${heroVisual()}
    </div>
  </section>

  <section class="section alt" id="fonctionnalites" aria-labelledby="t-feat"><div class="container">
    <div class="sec-head center" data-animate><div class="kicker">Fonctionnalités</div><h2 id="t-feat">Un seul espace, deux publics.</h2><p>MediLink réunit le patient et son médecin autour d'un dossier à jour, sans papier perdu ni appels répétés au cabinet.</p></div>
    ${featureRow({
      image: 'patient',
      icon: 'user',
      color: 't-brand',
      title: 'Pour les patients',
      intro: 'Gardez la maîtrise de vos données de santé.',
      items: [
        ['folder', 'Coffre-fort numérique', 'Analyses, radios, ordonnances et comptes rendus, rangés par catégorie.'],
        ['share', 'Partage choisi avec chaque médecin', "Vous décidez qui voit quoi, et vous pouvez retirer l'accès à tout moment."],
        ['calplus', 'Rendez-vous en ligne', 'Choisissez un créneau, recevez la confirmation du cabinet.'],
        ['history', 'Historique chronologique & rappels', 'Consultations, traitements et rappels de médicaments.']
      ]
    })}
    ${featureRow({
      image: 'doctor',
      reverse: true,
      icon: 'steth',
      color: 't-mint',
      title: 'Pour les médecins',
      intro: "Moins d'administratif, plus de temps pour le suivi.",
      items: [
        ['users', 'Fiches patients', "Recherche, étiquettes (diabète, HTA…) et synthèse médicale en un coup d'œil."],
        ['calendar', 'Agenda et demandes de rendez-vous', 'Confirmez ou refusez les demandes en un clic.'],
        ['file', 'Documents partagés par le patient', 'Le médecin voit seulement les examens que le patient a choisi de partager.'],
        ['edit', 'Notes de consultation & ordonnances', 'Enregistrées dans le dossier et visibles par le patient.']
      ]
    })}
  </div></section>

  <section class="section" id="fonctionnement" aria-labelledby="t-how"><div class="container">
    <div class="sec-head center" data-animate><div class="kicker">Comment ça marche</div><h2 id="t-how">Prêt en trois étapes.</h2></div>
    <ol class="steps" data-animate="group">
      ${STEPS.map(([icon, title, text], i) => `<li class="card step"><div class="step-icon">${ic(icon)}<span class="num">${i + 1}</span></div><h3>${title}</h3><p class="muted">${text}</p></li>`).join('')}
    </ol>
  </div></section>

  <section class="section sec-dark" id="securite" aria-labelledby="t-sec">
    <div class="dark-glow" aria-hidden="true"></div>
    <div class="container sec-layout">
      <div>
        <div class="sec-head" data-animate><div class="kicker">Sécurité & confidentialité</div><h2 id="t-sec">Vos données médicales vous appartiennent.</h2><p>Le patient décide de chaque partage et peut le retirer à tout moment.</p></div>
        <div class="sec-grid" data-animate="group">
          ${SECURITY.map(([icon, title, text]) => `<div class="sec-item">${ic(icon)}<h3>${title}</h3><p>${text}</p></div>`).join('')}
        </div>
      </div>
      <figure class="sec-media" data-animate>${photo('trust', { sizes: '(max-width: 900px) 92vw, 420px' })}
        <figcaption>${ic('shield')}<span><b>Consentement d'abord</b>Rien n'est partagé sans votre action.</span></figcaption></figure>
    </div>
  </section>

  <section class="section alt" id="faq" aria-labelledby="t-faq"><div class="container">
    <div class="sec-head center" data-animate><div class="kicker">FAQ</div><h2 id="t-faq">Questions fréquentes</h2></div>
    <div class="faq" data-animate="group">
      ${FAQ.map(([q, a], i) => `<details ${i === 1 ? 'open' : ''}><summary>${q}${ic('plus')}</summary><p>${a}</p></details>`).join('')}
    </div>
    <div class="cta-band" data-animate>${ecgLine('cta-ecg')}<div><h2>Prenez le contrôle de votre suivi médical.</h2><p>Rejoignez MediLink en quelques minutes.</p></div>
      <div class="row wrap"><a class="btn btn-white btn-lg" href="#/inscription">Créer mon compte</a><a class="btn btn-outline-white btn-lg" href="#/connexion">Se connecter</a></div></div>
  </div></section>
  </main>` +
    footer()
  );
}
