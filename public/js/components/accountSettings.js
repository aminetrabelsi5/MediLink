/* =====================================================================
   components/accountSettings.js — sécurité du compte (patients et médecins)
   - changer son mot de passe
   - supprimer définitivement son compte
   ===================================================================== */
import { api, setToken } from '../services/api.js';
import { clearData } from '../state.js';
import { navigate } from '../core/render.js';
import { hideError, markInvalid, showError } from '../utils/dom.js';
import { isStrongPassword } from '../utils/validation.js';
import { ic } from './icons.js';
import { modal, openOverlay, toast } from './ui.js';

export const accountSettingsCard = () => `
  <section class="card card-pad" aria-labelledby="sec-title">
    <h2 class="card-title" id="sec-title">${ic('lock')} Sécurité du compte</h2>
    <form class="stack gap-12 mt-16" data-form="password" novalidate>
      <div class="field"><label for="pw-current">Mot de passe actuel</label><input id="pw-current" type="password" class="input" autocomplete="current-password"></div>
      <div class="field"><label for="pw-new">Nouveau mot de passe</label><input id="pw-new" type="password" class="input" autocomplete="new-password" aria-describedby="pw-new-hint">
        <span class="hint" id="pw-new-hint">8 caractères minimum, une majuscule et un chiffre.</span></div>
      <span class="err-msg hide" id="pw-err"></span>
      <button class="btn btn-secondary" type="submit">Changer le mot de passe</button>
    </form>
    <div class="danger-zone mt-24">
      <div><b class="small">Supprimer mon compte</b><p class="xs muted">Toutes vos données seront définitivement effacées.</p></div>
      <button class="btn btn-danger btn-sm" data-act="askdeleteaccount">${ic('trash')} Supprimer</button>
    </div>
  </section>`;

export const actions = {
  askdeleteaccount() {
    openOverlay(
      modal({
        title: 'Supprimer définitivement votre compte ?',
        alert: true,
        body: `<form class="stack gap-12" data-form="deleteaccount" id="del-form" novalidate>
          <p>Cette action est <b>irréversible</b> : votre profil, vos documents, rendez-vous et notes seront effacés.</p>
          <div class="field"><label for="del-pw">Confirmez avec votre mot de passe</label><input id="del-pw" type="password" class="input" autocomplete="current-password"></div>
          <span class="err-msg hide" id="del-err"></span></form>`,
        foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button>
               <button class="btn btn-danger-solid" type="submit" form="del-form">Supprimer mon compte</button>`
      })
    );
  }
};

export const forms = {
  async password(form) {
    const current = document.getElementById('pw-current').value;
    const next = document.getElementById('pw-new').value;
    markInvalid('pw-current', !current);
    markInvalid('pw-new', !isStrongPassword(next));
    if (!current) return showError('pw-err', 'Saisissez votre mot de passe actuel.');
    if (!isStrongPassword(next)) return showError('pw-err', 'Le nouveau mot de passe doit contenir 8 caractères, une majuscule et un chiffre.');
    try {
      await api.users.changePassword(current, next);
    } catch (err) {
      return showError('pw-err', err.message);
    }
    hideError('pw-err');
    form.reset();
    toast('Mot de passe modifié. Vos autres appareils ont été déconnectés.');
  },

  async deleteaccount() {
    const password = document.getElementById('del-pw').value;
    if (!password) return showError('del-err', 'Saisissez votre mot de passe.');
    try {
      await api.users.remove(password);
    } catch (err) {
      return showError('del-err', err.message);
    }
    setToken(null);
    clearData();
    navigate('#/');
    toast('Votre compte a été supprimé.');
  }
};
