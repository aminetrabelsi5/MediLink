/* =====================================================================
   pages/auth/login.js — page de connexion
   ===================================================================== */
import { logIn } from '../../core/actions.js';
import { ic } from '../../components/icons.js';
import { authLayout } from '../../components/layout.js';
import { markInvalid, showError } from '../../utils/dom.js';
import { isEmail } from '../../utils/validation.js';

export function render() {
  return authLayout(`
    <a class="small row gap-4" href="#/" style="margin-bottom:28px;width:max-content">${ic('chevL', 'flip')} Retour à l'accueil</a>
    <h1>Connexion</h1><p class="muted mt-8">Heureux de vous revoir. Connectez-vous à votre espace.</p>
    <form class="stack gap-16 mt-24" data-form="login" novalidate>
      <div class="field"><label for="l1">Adresse e-mail</label><div class="input-ic">${ic('mail')}<input id="l1" type="email" class="input" autocomplete="username" placeholder="salma.benali@exemple.tn"></div></div>
      <div class="field"><div class="row between"><label for="l2">Mot de passe</label><a class="small" href="#/mot-de-passe">Mot de passe oublié ?</a></div>
        <div class="input-ic" style="position:relative">${ic('lock')}<input id="l2" type="password" class="input" autocomplete="current-password" placeholder="••••••••">
        <button type="button" class="btn btn-ghost btn-icon btn-sm pw-toggle" data-act="togglepw" data-target="l2" aria-label="Afficher le mot de passe" aria-pressed="false">${ic('eye')}</button></div>
        <span class="err-msg hide" id="login-err"></span></div>
      <button class="btn btn-primary btn-lg w100" type="submit">Se connecter</button>
    </form>
    <div class="divider mt-24">Comptes de démonstration</div>
    <p class="xs muted mt-8" style="text-align:center">Mot de passe : <b>Demo1234</b></p>
    <div class="grid g-2 mt-16" style="gap:12px">
      <button class="btn btn-secondary" data-act="demo" data-role="patient">${ic('user')} Patiente (Salma)</button>
      <button class="btn btn-secondary" data-act="demo" data-role="medecin">${ic('steth')} Médecin (Dr. Haddad)</button>
    </div>
    <p class="small muted mt-24" style="text-align:center">Pas encore de compte ? <a href="#/inscription"><b>Créer un compte</b></a></p>`);
}

// Affiche l'erreur du serveur (ex. « E-mail ou mot de passe incorrect »)
const tryLogIn = (email, password) => logIn(email, password).catch((err) => showError('login-err', err.message));

export const actions = {
  // Boutons "comptes de démonstration"
  demo: (el) => tryLogIn(el.dataset.role === 'patient' ? 'salma.benali@exemple.tn' : 'karim.haddad@exemple.tn', 'Demo1234')
};

export const forms = {
  login() {
    const email = document.getElementById('l1').value.trim();
    const password = document.getElementById('l2').value;
    markInvalid('l1', !isEmail(email));
    markInvalid('l2', !password);
    if (!isEmail(email) || !password) return showError('login-err', 'Veuillez saisir une adresse e-mail valide et votre mot de passe.');
    return tryLogIn(email, password);
  }
};
