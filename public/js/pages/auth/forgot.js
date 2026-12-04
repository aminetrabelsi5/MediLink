/* =====================================================================
   pages/auth/forgot.js — mot de passe oublié
   1. "Mot de passe oublié" (#/mot-de-passe) : la personne saisit son e-mail,
      le serveur lui envoie un lien valable 30 minutes.
   2. "Nouveau mot de passe" (#/reinitialiser?token=...) : page ouverte depuis ce lien.
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { authLayout } from '../../components/layout.js';
import { toast } from '../../components/ui.js';
import { navigate } from '../../core/render.js';
import { api } from '../../services/api.js';
import { hideError, markInvalid, showError } from '../../utils/dom.js';
import { isEmail, isStrongPassword, passwordScore } from '../../utils/validation.js';

/* ---------- 1. Demander un lien ---------- */
export function render() {
  return authLayout(`
   <a class="small row gap-4" href="#/connexion" style="margin-bottom:28px;width:max-content">${ic('chevL', 'flip')} Retour à la connexion</a>
   <h1>Mot de passe oublié</h1><p class="muted mt-8">Saisissez l'e-mail de votre compte : nous vous envoyons un lien pour choisir un nouveau mot de passe (valable 30 minutes).</p>
   <form class="stack gap-16 mt-24" data-form="forgot" novalidate>
     <div class="field"><label for="f1">E-mail</label><div class="input-ic">${ic('mail')}<input id="f1" class="input" type="email" autocomplete="email" placeholder="vous@exemple.tn"></div><span class="err-msg hide" id="forgot-err"></span></div>
     <button class="btn btn-primary btn-lg" type="submit">Envoyer le lien</button></form>
   <div class="banner info mt-24 hide" id="forgot-ok" role="status">${ic('mail')}<div class="small">Si un compte existe avec cette adresse, un e-mail vient de partir. Pensez à vérifier vos courriers indésirables.</div></div>`);
}

/* ---------- 2. Choisir le nouveau mot de passe ---------- */
// Le jeton est dans l'adresse : #/reinitialiser?token=...
const tokenFromAddress = () => new URLSearchParams(location.hash.split('?')[1] || '').get('token') || '';

export function renderReset() {
  if (!tokenFromAddress()) {
    return authLayout(`<h1>Lien incomplet</h1><p class="muted mt-8">Ce lien de réinitialisation n'est pas valide.</p>
      <a class="btn btn-primary mt-24" href="#/mot-de-passe">Faire une nouvelle demande</a>`);
  }
  return authLayout(`
   <h1>Nouveau mot de passe</h1><p class="muted mt-8">Choisissez un nouveau mot de passe pour votre compte MediLink.</p>
   <form class="stack gap-16 mt-24" data-form="resetpw" novalidate>
     <div class="field"><label for="rp1">Nouveau mot de passe</label><input id="rp1" type="password" class="input" autocomplete="new-password" data-act-input="pw" aria-describedby="pwh">
       <div class="pw-meter" id="pwm" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
       <span class="hint" id="pwh" aria-live="polite">Au moins 8 caractères, avec une majuscule et un chiffre.</span></div>
     <div class="field"><label for="rp2">Confirmer le mot de passe</label><input id="rp2" type="password" class="input" autocomplete="new-password"></div>
     <span class="err-msg hide" id="reset-err"></span>
     <button class="btn btn-primary btn-lg" type="submit">Enregistrer le mot de passe</button></form>`);
}

export const inputs = {
  // Indicateur de force (même comportement que sur la page d'inscription)
  pw(el) {
    const level = passwordScore(el.value);
    document.getElementById('pwm').className = 'pw-meter s' + level;
    document.getElementById('pwh').textContent = ['Au moins 8 caractères, avec une majuscule et un chiffre.', 'Faible', 'Moyen', 'Bon', 'Excellent'][level];
  }
};

export const forms = {
  async forgot(form) {
    const email = document.getElementById('f1').value.trim();
    markInvalid('f1', !isEmail(email));
    if (!isEmail(email)) return showError('forgot-err', 'Veuillez saisir une adresse e-mail valide.');
    try {
      await api.auth.forgotPassword(email);
    } catch (err) {
      return showError('forgot-err', err.message);
    }
    hideError('forgot-err');
    form.reset();
    document.getElementById('forgot-ok').classList.remove('hide');
  },

  async resetpw() {
    const password = document.getElementById('rp1').value;
    const confirm = document.getElementById('rp2').value;
    markInvalid('rp1', !isStrongPassword(password));
    markInvalid('rp2', password !== confirm);
    if (!isStrongPassword(password)) return showError('reset-err', 'Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.');
    if (password !== confirm) return showError('reset-err', 'Les deux mots de passe ne sont pas identiques.');
    try {
      await api.auth.resetPassword(tokenFromAddress(), password);
    } catch (err) {
      return showError('reset-err', err.message);
    }
    navigate('#/connexion');
    toast('Mot de passe modifié. Vous pouvez vous connecter.');
  }
};
