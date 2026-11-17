/* =====================================================================
   pages/public/contact.js — page Contact et son formulaire
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { footer, pubHeader } from '../../components/layout.js';
import { photo } from '../../components/media.js';
import { toast } from '../../components/ui.js';
import { api } from '../../services/api.js';
import { hideError, markInvalid, showError } from '../../utils/dom.js';
import { isEmail } from '../../utils/validation.js';

const INFOS = [
  ['mail', 'E-mail', 'contact@medilink.tn'],
  ['phone', 'Téléphone', '+216 71 000 000'],
  ['pin', 'Adresse', 'Ariana, Tunisie'],
  ['clock', 'Horaires', 'Lun.–ven. · 8:30–17:30']
];

export function render() {
  return (
    pubHeader('Contact') +
    `<main class="section alt" id="contenu" tabindex="-1"><div class="container" style="max-width:1040px">
    <div class="sec-head"><div class="kicker">Contact</div><h1 class="h2">Une question ? Écrivez-nous.</h1><p>Notre équipe répond sous 48 h ouvrées. Pour une urgence médicale, appelez le 190 (SAMU).</p></div>
    <div class="grid g-main">
      <form class="card card-pad form-card" data-animate data-form="contact" novalidate aria-label="Formulaire de contact">
        <div class="form-grid">
          <div class="field"><label for="c1">Nom complet</label><input id="c1" class="input" required autocomplete="name" placeholder="Ex. Salma Ben Ali"></div>
          <div class="field"><label for="c2">Adresse e-mail</label><input id="c2" type="email" class="input" required autocomplete="email" placeholder="vous@exemple.tn"></div>
          <div class="field full"><label for="c3">Je suis</label><select id="c3" class="input"><option>Patient</option><option>Médecin</option><option>Autre</option></select></div>
          <div class="field full"><label for="c4">Message</label><textarea id="c4" class="input" required placeholder="Décrivez votre demande…" aria-describedby="c4-hint"></textarea><span class="hint" id="c4-hint">10 caractères minimum.</span></div>
        </div>
        <span class="err-msg hide mt-12" id="contact-err" style="display:block"></span>
        <div class="row between mt-16 wrap"><span class="hint">Ne transmettez aucune donnée médicale par ce formulaire.</span><button class="btn btn-primary" type="submit">${ic('send', 'flip')} Envoyer</button></div>
      </form>
      <div class="stack gap-16" data-animate="group">
        <figure class="contact-photo">${photo('contact', { sizes: '(max-width: 1180px) 92vw, 360px' })}<figcaption>${ic('clock')} Réponse sous 48 h ouvrées</figcaption></figure>
        ${INFOS.map(([icon, label, value]) => `<div class="card card-pad row"><span class="ic-box t-brand">${ic(icon)}</span><div><div class="small muted">${label}</div><b>${value}</b></div></div>`).join('')}
      </div>
    </div></div></main>` +
    footer()
  );
}

export const forms = {
  async contact(form) {
    const nom = document.getElementById('c1').value.trim();
    const email = document.getElementById('c2').value.trim();
    const message = document.getElementById('c4').value.trim();
    markInvalid('c1', !nom);
    markInvalid('c2', !isEmail(email));
    markInvalid('c4', message.length < 10);
    if (!nom || !isEmail(email) || message.length < 10) {
      return showError('contact-err', 'Veuillez indiquer votre nom, un e-mail valide et un message (10 caractères minimum).');
    }
    try {
      await api.messages.send({ nom, email, profil: document.getElementById('c3').value, message });
    } catch (err) {
      return showError('contact-err', err.message);
    }
    hideError('contact-err');
    form.reset();
    toast('Message envoyé. Nous vous répondrons sous 48 h.');
  }
};
