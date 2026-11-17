/* =====================================================================
   pages/auth/register.js — création de compte (patient ou médecin)
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { authLayout } from '../../components/layout.js';
import { toast } from '../../components/ui.js';
import { navigate, rerender } from '../../core/render.js';
import { api, setToken } from '../../services/api.js';
import { homeOf, loadData, S } from '../../state.js';
import { markInvalid, showError } from '../../utils/dom.js';
import { isEmail, isStrongPassword, passwordScore } from '../../utils/validation.js';

const SPECIALITES = ['Médecine générale', 'Cardiologie', 'Pneumologie', 'Dermatologie', 'Pédiatrie', 'Gynécologie', 'Ophtalmologie'];

export function render() {
  const role = S.regRole || 'patient';
  S.regRole = role;
  const roleCard = (value, icon, color, title, text) =>
    `<button type="button" class="role-card ${role === value ? 'on' : ''}" data-act="regrole" data-v="${value}" role="radio" aria-checked="${role === value}"><span class="ic-box ${color}">${ic(icon)}</span><div><b>${title}</b><span>${text}</span></div></button>`;

  const roleFields =
    role === 'patient'
      ? `<div class="field"><label for="r5">Date de naissance</label><input id="r5" type="date" class="input"></div>
         <div class="field"><label for="r6">Langue préférée</label><select id="r6" class="input"><option>Français</option><option>العربية</option></select></div>`
      : `<div class="field"><label for="r5">Spécialité</label><select id="r5" class="input">${SPECIALITES.map((s) => `<option>${s}</option>`).join('')}</select></div>
         <div class="field"><label for="r6">N° d'inscription à l'Ordre</label><input id="r6" class="input" placeholder="CNOM-XXXXX"></div>
         <div class="field full"><label for="r7">Adresse du cabinet</label><input id="r7" class="input" autocomplete="street-address" placeholder="Rue, ville"></div>`;

  return authLayout(
    `<h1>Créer un compte</h1><p class="muted mt-8">Choisissez d'abord votre type de compte.</p>
    <div class="role-cards mt-24" role="radiogroup" aria-label="Type de compte">
      ${roleCard('patient', 'user', 't-brand', 'Patient', 'Je gère mon dossier')}${roleCard('medecin', 'steth', 't-mint', 'Médecin', 'Je suis mes patients')}
    </div>
    <form class="form-grid mt-24" data-form="register" novalidate>
      <div class="field"><label for="r1">Prénom</label><input id="r1" class="input" required autocomplete="given-name" placeholder="${role === 'patient' ? 'Salma' : 'Karim'}"></div>
      <div class="field"><label for="r2">Nom</label><input id="r2" class="input" required autocomplete="family-name" placeholder="${role === 'patient' ? 'Ben Ali' : 'Haddad'}"></div>
      <div class="field"><label for="r3">E-mail</label><input id="r3" type="email" class="input" required autocomplete="email" placeholder="vous@exemple.tn"></div>
      <div class="field"><label for="r4">Téléphone</label><input id="r4" type="tel" class="input" autocomplete="tel" placeholder="+216 __ ___ ___"></div>
      ${roleFields}
      <div class="field full"><label for="r8">Mot de passe</label><input id="r8" type="password" class="input" required autocomplete="new-password" placeholder="8 caractères minimum" data-act-input="pw" aria-describedby="pwh">
        <div class="pw-meter" id="pwm" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <span class="hint" id="pwh" aria-live="polite">Au moins 8 caractères, avec une majuscule et un chiffre.</span></div>
      <label class="check full"><input type="checkbox" id="r9"><span>J'accepte les <a href="#/legal">conditions d'utilisation</a> et la <a href="#/legal">politique de confidentialité</a>, et je consens au traitement de mes données de santé.</span></label>
      <span class="err-msg hide full" id="reg-err"></span>
      <button class="btn btn-primary btn-lg full" type="submit">Créer mon compte ${role === 'medecin' ? 'médecin' : 'patient'}</button>
      <p class="small muted full" style="text-align:center">Déjà inscrit ? <a href="#/connexion"><b>Se connecter</b></a></p>
    </form>`,
    true
  );
}

export const actions = {
  regrole(el) {
    S.regRole = el.dataset.v;
    rerender();
  }
};

export const inputs = {
  // Indicateur de force du mot de passe, mis à jour à chaque frappe
  pw(el) {
    const level = passwordScore(el.value);
    document.getElementById('pwm').className = 'pw-meter s' + level;
    document.getElementById('pwh').textContent = ['Au moins 8 caractères, avec une majuscule et un chiffre.', 'Faible', 'Moyen', 'Bon', 'Excellent'][level];
  }
};

export const forms = {
  async register() {
    const value = (id) => document.getElementById(id)?.value.trim() || '';
    const required = ['r1', 'r2', 'r3', 'r8'];
    required.forEach((id) => markInvalid(id, !value(id)));

    // Vérifications dans l'ordre, avec un message clair pour chaque cas
    let error = '';
    if (required.some((id) => !value(id))) error = 'Merci de compléter les champs obligatoires.';
    else if (!isEmail(value('r3'))) error = 'Adresse e-mail invalide.';
    else if (!isStrongPassword(document.getElementById('r8').value))
      error = 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.';
    else if (!document.getElementById('r9').checked) error = "Vous devez accepter les conditions d'utilisation.";
    if (error) return showError('reg-err', error);

    const role = S.regRole;
    const data = { role, prenom: value('r1'), nom: value('r2'), email: value('r3'), tel: value('r4'), password: document.getElementById('r8').value };
    if (role === 'patient') data.naissance = value('r5');
    else Object.assign(data, { spec: value('r5'), ordre: value('r6'), adresse: value('r7') });

    try {
      const { token } = await api.auth.register(data);
      setToken(token);
      await loadData();
    } catch (err) {
      return showError('reg-err', err.message);
    }
    if (role === 'patient' && value('r6') === 'العربية') S.lang = 'ar';
    navigate(homeOf());
    toast(`Bienvenue ${data.prenom} ! Votre compte est créé.`);
  }
};
