/* =====================================================================
   pages/auth/forgot.js — mot de passe oublié
   Pas de serveur d'e-mails dans ce projet : la demande est enregistrée
   comme un message de contact, et l'équipe recontacte la personne.
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { authLayout } from '../../components/layout.js';
import { toast } from '../../components/ui.js';
import { api } from '../../services/api.js';
import { hideError, markInvalid, showError } from '../../utils/dom.js';
import { isEmail } from '../../utils/validation.js';

export function render() {
  return authLayout(`
   <a class="small row gap-4" href="#/connexion" style="margin-bottom:28px;width:max-content">${ic('chevL', 'flip')} Retour à la connexion</a>
   <h1>Mot de passe oublié</h1><p class="muted mt-8">Saisissez l'e-mail de votre compte : votre demande de réinitialisation est transmise à l'équipe MediLink, qui vous recontacte.</p>
   <form class="stack gap-16 mt-24" data-form="forgot" novalidate>
     <div class="field"><label for="f1">E-mail</label><div class="input-ic">${ic('mail')}<input id="f1" class="input" type="email" autocomplete="email" placeholder="vous@exemple.tn"></div><span class="err-msg hide" id="forgot-err"></span></div>
     <button class="btn btn-primary btn-lg" type="submit">Envoyer la demande</button></form>`);
}

export const forms = {
  async forgot(form) {
    const email = document.getElementById('f1').value.trim();
    markInvalid('f1', !isEmail(email));
    if (!isEmail(email)) return showError('forgot-err', 'Veuillez saisir une adresse e-mail valide.');
    try {
      await api.messages.send({
        nom: 'Mot de passe oublié',
        email,
        profil: 'Réinitialisation',
        message: 'Demande de réinitialisation du mot de passe pour ' + email
      });
    } catch (err) {
      return showError('forgot-err', err.message);
    }
    hideError('forgot-err');
    form.reset();
    toast("Demande envoyée. L'équipe MediLink vous recontactera.");
  }
};
