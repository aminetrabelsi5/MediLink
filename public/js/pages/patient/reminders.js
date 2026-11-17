/* =====================================================================
   pages/patient/reminders.js — rappels (médicaments, vaccins, analyses…)
   CRUD : créer, afficher, activer/désactiver (modifier), supprimer
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { closeOverlay, confirmModal, emptyState, modal, openOverlay, toast } from '../../components/ui.js';
import { rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { S } from '../../state.js';
import { REMINDER_TYPES } from '../../utils/constants.js';
import { markInvalid, showError } from '../../utils/dom.js';
import { esc, fmt, TODAY } from '../../utils/format.js';

function reminderRow(r) {
  const [icon, color, label] = REMINDER_TYPES[r.type];
  return `<div class="list-item"><span class="ic-box ${color}">${ic(icon)}</span>
    <div class="grow"><div class="row gap-8 wrap"><span class="li-title">${esc(r.titre)}</span><span class="badge b-neutral">${label}</span></div><div class="li-sub">${esc(r.detail)}${r.fin ? ' · ' + esc(r.fin) : ''}</div></div>
    <label class="switch"><span class="sr">Activer le rappel « ${esc(r.titre)} »</span><input type="checkbox" ${r.actif ? 'checked' : ''} data-act-change="rapon" data-id="${r.id}"><span></span></label>
    <button class="btn btn-ghost btn-icon btn-sm" data-act="delrappel" data-id="${r.id}" aria-label="Supprimer le rappel « ${esc(r.titre)} »">${ic('trash')}</button></div>`;
}

export function render() {
  return appShell(
    'rappels',
    `<div class="page-head"><div><h1>Rappels</h1><p>Médicaments, vaccins et rendez-vous : gardez vos prochaines actions sous les yeux.</p></div><button class="btn btn-primary" data-act="addrappel">${ic('plus')} Nouveau rappel</button></div>
   <div class="card">${S.reminders.map(reminderRow).join('') || emptyState('Aucun rappel. Créez-en un avec « Nouveau rappel ».', 'bell')}</div>
   <div class="banner info" style="margin-top:24px">${ic('info')}<div>Les rappels actifs s'affichent dans votre tableau de bord. Les rappels par e-mail ou SMS sont prévus pour une version future.</div></div>`
  );
}

export const actions = {
  addrappel() {
    openOverlay(
      modal({
        title: 'Nouveau rappel',
        body: `<form class="form-grid" data-form="rappel" id="rappelform" novalidate>
          <div class="field full"><label for="ra1">Type</label><select id="ra1" class="input">${Object.entries(REMINDER_TYPES)
            .map(([key, [, , label]]) => `<option value="${key}">${label}</option>`)
            .join('')}</select></div>
          <div class="field full"><label for="ra2">Intitulé</label><input id="ra2" class="input" maxlength="100" placeholder="Ex. Vitamine D"></div>
          <div class="field"><label for="ra3">Heure</label><input id="ra3" type="time" class="input" value="08:00"></div>
          <div class="field"><label for="ra4">Fréquence</label><select id="ra4" class="input"><option>Tous les jours</option><option>Chaque semaine</option><option>Une seule fois</option></select></div>
          <span class="err-msg hide full" id="ra-err"></span></form>`,
        foot: '<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" type="submit" form="rappelform">Enregistrer</button>'
      })
    );
  },
  delrappel(el) {
    const r = S.reminders.find((x) => x.id === el.dataset.id);
    confirmModal({
      title: 'Supprimer ce rappel ?',
      message: `Le rappel « ${esc(r.titre)} » sera supprimé.`,
      confirmLabel: 'Supprimer',
      action: 'confirmdelrappel',
      id: r.id
    });
  },
  async confirmdelrappel(el) {
    await api.reminders.remove(el.dataset.id);
    S.reminders = S.reminders.filter((r) => r.id !== el.dataset.id);
    closeOverlay();
    rerender();
    toast('Rappel supprimé.');
  }
};

export const forms = {
  async rappel() {
    const titre = document.getElementById('ra2').value.trim();
    markInvalid('ra2', !titre);
    if (!titre) return showError('ra-err', 'Veuillez indiquer un intitulé.');
    try {
      const reminder = await api.reminders.create({
        type: document.getElementById('ra1').value,
        titre,
        detail: document.getElementById('ra3').value + ' · ' + document.getElementById('ra4').value,
        fin: 'Créé le ' + fmt(TODAY)
      });
      S.reminders.unshift(reminder);
    } catch (err) {
      return showError('ra-err', err.message);
    }
    closeOverlay();
    rerender();
    toast('Rappel enregistré.');
  }
};

export const changes = {
  // Interrupteur activer / désactiver (mise à jour immédiate, annulée en cas d'erreur)
  async rapon(el) {
    const reminder = S.reminders.find((x) => x.id === el.dataset.id);
    try {
      Object.assign(reminder, await api.reminders.update(reminder.id, { actif: el.checked }));
    } catch (err) {
      el.checked = !el.checked;
      throw err;
    }
    toast(reminder.actif ? 'Rappel activé.' : 'Rappel désactivé.');
  }
};
