/* =====================================================================
   pages/doctor/profile.js — profil du médecin
   Ces informations sont visibles par les patients lors de la prise de rendez-vous.
   ===================================================================== */
import { accountSettingsCard } from '../../components/accountSettings.js';
import { appShell } from '../../components/layout.js';
import { avatar } from '../../components/ui.js';
import { saveProfile } from '../../core/actions.js';
import { fullName, S } from '../../state.js';
import { markInvalid, readFields, showError } from '../../utils/dom.js';
import { esc, fmt } from '../../utils/format.js';
import { isEmail } from '../../utils/validation.js';

const FIELDS = [
  ['prenom', 'Prénom', 'text'],
  ['nom', 'Nom', 'text'],
  ['spec', 'Spécialité', 'text'],
  ['ordre', "N° d'inscription à l'Ordre", 'text'],
  ['email', 'E-mail', 'email'],
  ['tel', 'Téléphone du cabinet', 'tel'],
  ['ville', 'Ville', 'text'],
  ['adresse', 'Adresse du cabinet', 'text']
];

export function render() {
  const M = S.me;
  return appShell(
    'profil',
    `<div class="page-head"><div><h1>Mon profil</h1><p>Ces informations sont visibles par les patients lorsqu'ils prennent rendez-vous.</p></div></div>
   <div class="grid g-main">
     <div class="stack gap-20">
       <form class="card card-pad form-grid" data-form="doctorprofil" novalidate aria-label="Informations du cabinet">
         ${FIELDS.map(([key, label, type]) => `<div class="field ${key === 'adresse' ? 'full' : ''}"><label for="dp-${key}">${label}</label><input id="dp-${key}" type="${type}" class="input" value="${esc(M[key])}"></div>`).join('')}
         <span class="err-msg hide full" id="dp-err"></span>
         <div class="full row" style="justify-content:flex-end"><button class="btn btn-secondary" type="reset">Annuler</button><button class="btn btn-primary" type="submit">Enregistrer</button></div>
       </form>
       ${accountSettingsCard()}
     </div>
     <aside class="card card-pad" style="align-self:start"><div class="row">${avatar(fullName(M), M.color, 'lg')}<div><b>${esc(fullName(M))}</b><div class="small muted">${esc(M.spec)}</div></div></div>
       <dl class="kv mt-16" style="margin:0"><dt>Patients</dt><dd>${Object.keys(S.patients).length}</dd><dt>RDV en attente</dt><dd>${S.appointments.filter((a) => a.statut === 'attente').length}</dd><dt>Inscrit depuis</dt><dd>${M.createdAt ? fmt(M.createdAt) : '—'}</dd></dl></aside>
   </div>`
  );
}

export const forms = {
  doctorprofil() {
    const data = readFields(
      'dp',
      FIELDS.map((f) => f[0])
    );
    markInvalid('dp-prenom', !data.prenom);
    markInvalid('dp-nom', !data.nom);
    markInvalid('dp-email', !isEmail(data.email));
    if (!data.prenom || !data.nom) return showError('dp-err', 'Le prénom et le nom sont obligatoires.');
    if (!isEmail(data.email)) return showError('dp-err', 'Adresse e-mail invalide.');
    return saveProfile(data).catch((err) => showError('dp-err', err.message));
  }
};
