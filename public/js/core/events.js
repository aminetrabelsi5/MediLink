/* =====================================================================
   core/events.js — gestion centralisée des événements

   Principe : dans le HTML, un élément porte un attribut qui nomme son action :
     data-act="upload"          -> clic          -> handlers.click.upload(el, event)
     data-form="login"          -> envoi du formulaire -> handlers.submit.login(form)
     data-act-input="docq"      -> saisie au clavier   -> handlers.input.docq(el)
     data-act-change="rapon"    -> changement (case, liste…) -> handlers.change.rapon(el)
     data-drop="upload"         -> glisser-déposer d'un fichier -> handlers.drop.upload(file)
   Chaque page "enregistre" ses actions avec registerHandlers(module).
   Il n'y a donc qu'UN écouteur par type d'événement pour tout le site.
   ===================================================================== */
import { closeOverlay, toast } from '../components/ui.js';

const handlers = { click: {}, submit: {}, input: {}, change: {}, drop: {} };

// Ajoute les actions d'une page : { actions, forms, inputs, changes, drops }
export function registerHandlers(module) {
  Object.assign(handlers.click, module.actions);
  Object.assign(handlers.submit, module.forms);
  Object.assign(handlers.input, module.inputs);
  Object.assign(handlers.change, module.changes);
  Object.assign(handlers.drop, module.drops);
}

// Exécute une action ; si elle est asynchrone (requête au serveur), le bouton affiche
// un indicateur de chargement, et toute erreur imprévue devient une notification.
function run(action, button, ...args) {
  let result;
  try {
    result = action(...args);
  } catch (err) {
    console.error(err);
    return toast(err.message, true);
  }
  if (!(result instanceof Promise)) return;
  if (button) {
    button.classList.add('loading');
    button.disabled = true;
  }
  result
    .catch((err) => {
      console.error(err);
      toast(err.message || 'Une erreur est survenue.', true);
    })
    .finally(() => {
      if (button) {
        button.classList.remove('loading');
        button.disabled = false;
      }
    });
}

export function startEventListeners() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    const action = el && handlers.click[el.dataset.act];
    if (!action) return;
    if (el.tagName === 'BUTTON' && el.closest('form')) e.preventDefault();
    run(action, el.tagName === 'BUTTON' ? el : null, el, e);
  });

  document.addEventListener('submit', (e) => {
    e.preventDefault(); // on reste sur la page : c'est JavaScript qui envoie les données
    const action = handlers.submit[e.target.dataset.form];
    if (action) run(action, e.target.querySelector('[type=submit]'), e.target, e);
  });

  document.addEventListener('input', (e) => {
    const action = handlers.input[e.target.dataset.actInput];
    if (action) run(action, null, e.target, e);
  });

  document.addEventListener('change', (e) => {
    const action = handlers.change[e.target.dataset.actChange];
    if (action) run(action, null, e.target, e);
  });

  // Glisser-déposer d'un fichier
  document.addEventListener('dragover', (e) => {
    const zone = e.target.closest?.('[data-drop]');
    if (zone) {
      e.preventDefault();
      zone.classList.add('drag');
    }
  });
  document.addEventListener('dragleave', (e) => e.target.closest?.('[data-drop]')?.classList.remove('drag'));
  document.addEventListener('drop', (e) => {
    const zone = e.target.closest?.('[data-drop]');
    if (!zone) return;
    e.preventDefault();
    zone.classList.remove('drag');
    const action = handlers.drop[zone.dataset.drop];
    if (action && e.dataTransfer.files[0]) run(action, null, e.dataTransfer.files[0]);
  });

  // Clavier
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeOverlay();
    // Entrée sur un élément "bouton" qui n'est pas un vrai <button> (ex. RDV de l'agenda)
    if (e.key === 'Enter' && e.target.matches('[role=button][data-act]')) e.target.click();
    // Tab dans une fenêtre ouverte : le focus reste à l'intérieur (accessibilité)
    if (e.key === 'Tab') trapFocusInOverlay(e);
  });
}

function trapFocusInOverlay(e) {
  const box = document.querySelector('#overlay-root .modal, #overlay-root .drawer');
  if (!box) return;
  const focusables = [...box.querySelectorAll('a[href],button:not([disabled]),input:not(.sr),select,textarea,[tabindex="0"]')];
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}
