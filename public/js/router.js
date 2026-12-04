/* =====================================================================
   router.js — navigation entre les pages (basée sur le "#" de l'adresse)
   Exemple : index.html#/p/documents  ->  page "documents" de l'espace patient

   Code splitting / lazy loading : les pages publiques sont chargées tout de suite,
   mais les espaces patient (#/p/...) et médecin (#/m/...) ne sont téléchargés
   qu'au moment où l'on en a besoin, avec import() dynamique.
   ===================================================================== */
import * as accountSettings from './components/accountSettings.js';
import { closeOverlay, pageSkeleton, toast } from './components/ui.js';
import * as coreActions from './core/actions.js';
import { registerHandlers, startEventListeners } from './core/events.js';
import { navigate, setRenderer } from './core/render.js';
import * as forgot from './pages/auth/forgot.js';
import * as login from './pages/auth/login.js';
import * as register from './pages/auth/register.js';
import * as contact from './pages/public/contact.js';
import * as home from './pages/public/home.js';
import * as info from './pages/public/info.js';
import { getToken, setToken } from './services/api.js';
import { clearData, homeOf, loadData, S } from './state.js';
import { esc } from './utils/format.js';
import { animatePage, loadMotion } from './utils/motion.js';
import { mountMedicalBackground, setBackgroundSpace } from './components/medicalBackground.js';

// Pages publiques : adresse -> fonction qui renvoie le HTML de la page
const PUBLIC_ROUTES = {
  '/': home.render,
  '/a-propos': info.about,
  '/contact': contact.render,
  '/legal': info.legal,
  '/connexion': login.render,
  '/inscription': register.render,
  '/mot-de-passe': forgot.render,
  '/reinitialiser': forgot.renderReset
};

// Espaces chargés à la demande : "p" = patient, "m" = médecin
const SPACE_LOADERS = {
  p: () => import('./pages/patient/index.js'),
  m: () => import('./pages/doctor/index.js')
};
const loadedSpaces = {};
function loadSpace(key) {
  if (!loadedSpaces[key]) {
    loadedSpaces[key] = SPACE_LOADERS[key]().then((space) => {
      space.modules.forEach(registerHandlers); // on branche les actions de ces pages
      return space;
    });
  }
  return loadedSpaces[key];
}

// "#/p/documents?upload=1#ancre" -> { path: "/p/documents", seg: ["p","documents"], query: {upload:"1"}, anchor }
function readAddress() {
  const raw = location.hash.slice(1) || '/';
  const [pathPart, queryString] = raw.split('?');
  const path = pathPart.split('#')[0] || '/';
  return { path, anchor: pathPart.split('#')[1], seg: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(queryString || '')) };
}

let renderCount = 0; // si l'utilisateur change de page pendant un chargement, on ignore l'ancien affichage

export async function route({ keepScroll = false, initial = false } = {}) {
  const ticket = ++renderCount;
  const { path, anchor, seg, query } = readAddress();
  const app = document.getElementById('app');
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';

  const isPrivate = seg[0] === 'p' || seg[0] === 'm';
  // Protection des espaces privés : il faut être connecté, avec le bon type de compte
  if (isPrivate && !S.me) return navigate('#/connexion');
  if (isPrivate && (seg[0] === 'p') !== (S.role === 'patient')) return navigate(homeOf());
  if (S.me && (path === '/connexion' || path === '/inscription')) return navigate(homeOf());

  let html;
  let space = null;
  const page = seg.slice(1).join('/') || 'dashboard';
  if (isPrivate) {
    if (!loadedSpaces[seg[0]]) app.innerHTML = pageSkeleton(); // premier chargement de l'espace
    space = await loadSpace(seg[0]);
    if (seg[0] === 'm' && seg[1] === 'patients' && seg[2]) html = space.renderPatientRecord(seg[2]);
    else html = (space.routes[page] || space.routes.dashboard)();
  } else if (path === '/charte') {
    html = (await import('./pages/public/charte.js')).render(); // page rarement visitée : chargée à la demande
  } else {
    if (path === '/inscription' && query.role) S.regRole = query.role;
    html = (PUBLIC_ROUTES[path] || info.notFound)();
  }
  if (ticket !== renderCount) return; // une navigation plus récente a eu lieu entre-temps

  // Fond animé (vagues) : visible dans les espaces patient et médecin seulement
  setBackgroundSpace(isPrivate ? (seg[0] === 'p' ? 'patient' : 'doctor') : null);
  app.innerHTML = html;
  const title = app.querySelector('h1')?.textContent.trim();
  document.title = (title ? title + ' · ' : '') + 'MediLink Tunisie';

  if (!keepScroll) {
    app.classList.remove('page-enter');
    void app.offsetWidth; // relance l'animation d'apparition
    app.classList.add('page-enter');
    const target = anchor && document.getElementById(anchor);
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    // Accessibilité : après un changement de page, le focus va sur le contenu principal
    if (!initial && !target) document.getElementById('contenu')?.focus({ preventScroll: true });
  }
  animatePage(app); // apparitions au défilement et compteurs (si la bibliothèque est chargée)
  space?.afterRender(page, query);
}

// Petite barre de progression en haut de l'écran pendant le chargement des données
function setLoading(on) {
  document.getElementById('loading-bar').classList.toggle('on', on);
  document.getElementById('app').setAttribute('aria-busy', String(on));
}

// À chaque changement d'adresse : on ferme menu et fenêtres, on rafraîchit les données
// (pour voir par ex. un RDV confirmé par le médecin), puis on affiche la nouvelle page
async function onAddressChange() {
  S.menuOpen = false;
  closeOverlay();
  if (S.me) {
    setLoading(true);
    try {
      await loadData();
    } catch (err) {
      if (err.status === 401) {
        setToken(null);
        clearData();
        toast('Votre session a expiré. Veuillez vous reconnecter.', true);
      } else toast(err.message, true);
    } finally {
      setLoading(false);
    }
  }
  route();
}

/* ---------- Démarrage de l'application ---------- */
export async function startApp() {
  // Actions des pages toujours présentes (les espaces privés ajoutent les leurs au chargement)
  [coreActions, home, contact, login, register, forgot, accountSettings].forEach(registerHandlers);
  setRenderer(route);
  startEventListeners();
  mountMedicalBackground(); // créé une seule fois : l'animation continue d'une page à l'autre
  // La bibliothèque d'animations se télécharge en parallèle, sans retarder l'affichage
  loadMotion().then(() => animatePage(document.getElementById('app')));
  window.addEventListener('hashchange', onAddressChange);

  try {
    // Si un jeton est enregistré, on recharge la session de l'utilisateur
    if (getToken()) {
      try {
        await loadData();
      } catch (err) {
        if (err.status === 401)
          setToken(null); // session expirée : on continue comme visiteur
        else throw err;
      }
    }
    await route({ initial: true });
  } catch (err) {
    document.getElementById('app').innerHTML = `<main class="auth-main" id="contenu" style="min-height:100vh"><div class="card card-pad auth-card" role="alert">
      <h1 style="font-size:22px">Serveur indisponible</h1>
      <p class="muted mt-8">Impossible de charger vos données. Vérifiez que le serveur est lancé (<b>npm start</b>) puis rechargez la page.</p>
      <p class="xs muted mt-12">Détail : ${esc(err.message)}</p></div></main>`;
  }
}
