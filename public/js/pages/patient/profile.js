/* =====================================================================
   pages/patient/profile.js — profil, informations médicales et historique
   ===================================================================== */
import { accountSettingsCard } from '../../components/accountSettings.js';
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { avatar, emptyState } from '../../components/ui.js';
import { saveProfile } from '../../core/actions.js';
import { rerender } from '../../core/render.js';
import { fullName, hasAllergy, S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { markInvalid, readFields, showError } from '../../utils/dom.js';
import { esc, fmt, iso, listOrDash, TODAY } from '../../utils/format.js';
import { isEmail } from '../../utils/validation.js';

// Champs du formulaire "Informations personnelles" : [clé, libellé, type d'input]
const PROFILE_FIELDS = [
  ['prenom', 'Prénom', 'text'],
  ['nom', 'Nom', 'text'],
  ['naissance', 'Date de naissance', 'date'],
  ['sexe', 'Sexe', 'sexe'],
  ['tel', 'Téléphone', 'tel'],
  ['email', 'E-mail', 'email'],
  ['ville', 'Ville', 'text'],
  ['couverture', 'Couverture sociale', 'text'],
  ['urgence', "Contact d'urgence", 'text']
];
// Informations médicales : champs simples, puis listes (un élément par ligne)
const MEDICAL_FIELDS = [
  ['groupe', 'Groupe sanguin', 'Ex. A+'],
  ['taille', 'Taille', 'Ex. 1,65 m'],
  ['poids', 'Poids', 'Ex. 61 kg']
];
const LIST_FIELDS = [
  ['allergies', 'Allergies'],
  ['antecedents', 'Antécédents'],
  ['traitements', 'Traitements en cours'],
  ['vaccins', 'Vaccinations']
];

// Historique : construit à partir des vraies données (documents, notes, ordonnances, RDV passés)
function timelineItems() {
  const doctorName = (id) => S.doctors[id]?.nom || 'Médecin';
  const items = [];
  S.documents
    .filter((d) => !d.prescriptionId)
    .forEach((d) => items.push({ date: d.date, kind: 'doc', title: d.titre, sub: CATS[d.categorie].s + ' · ' + d.source, docId: d.id }));
  S.notes.forEach((n) => items.push({ date: n.date, kind: 'cons', title: 'Consultation — ' + doctorName(n.doctorId), sub: n.motif + ' · ' + n.diagnostic }));
  S.prescriptions.forEach((p) =>
    items.push({
      date: p.date,
      kind: 'trt',
      title: 'Ordonnance — ' + doctorName(p.doctorId),
      sub: p.items.map((i) => `${i.medicament} (${i.posologie})`).join(', ')
    })
  );
  S.appointments
    .filter((a) => a.date < iso(TODAY) && ['confirme', 'termine'].includes(a.statut))
    .forEach((a) => items.push({ date: a.date, kind: 'cons', title: 'Rendez-vous — ' + doctorName(a.doctorId), sub: a.motif }));
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

const KINDS = { cons: ['Consultation', 'b-brand', ''], doc: ['Document', 'b-info', 't-doc'], trt: ['Traitement', 'b-warn', 't-trt'] };

function historyTab() {
  const items = timelineItems().filter((x) => S.tlFilter === 'tout' || x.kind === S.tlFilter);
  let year = null;
  const timeline = items
    .map((x) => {
      const y = x.date.slice(0, 4);
      const yearTitle = y !== year ? `<h2 class="tl-year">${y}</h2>` : '';
      year = y;
      const [label, badge, cls] = KINDS[x.kind];
      return (
        yearTitle +
        `<div class="tl-item ${cls}"><div class="tl-card"><div class="row between wrap gap-8"><span class="tl-date">${fmt(x.date, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span class="badge ${badge}">${label}</span></div>
      <div class="li-title mt-4">${esc(x.title)}</div><div class="li-sub">${esc(x.sub)}</div>
      ${x.docId ? `<button class="btn btn-ghost btn-sm mt-8 inline-btn" data-act="opendoc" data-id="${x.docId}">${ic('file')} Voir le document</button>` : ''}</div></div>`
      );
    })
    .join('');
  const chips = [
    ['tout', 'Tout'],
    ['cons', 'Consultations'],
    ['doc', 'Documents'],
    ['trt', 'Traitements']
  ]
    .map(
      ([key, label]) =>
        `<button class="chip ${S.tlFilter === key ? 'on' : ''}" data-act="tlf" data-v="${key}" aria-pressed="${S.tlFilter === key}">${label}</button>`
    )
    .join('');
  return `<div class="chips" role="group" aria-label="Filtrer l'historique">${chips}</div>
    ${timeline ? `<div class="timeline mt-24">${timeline}</div>` : emptyState('Votre historique se remplira avec vos documents, consultations et ordonnances.')}`;
}

function medicalTab(M) {
  return `<form class="form-grid" data-form="medical" novalidate>
      ${MEDICAL_FIELDS.map(([key, label, ph]) => `<div class="field"><label for="md-${key}">${label}</label><input id="md-${key}" class="input" placeholder="${ph}" value="${esc(M[key])}"></div>`).join('')}
      ${LIST_FIELDS.map(([key, label]) => `<div class="field"><label for="md-${key}">${label}</label><textarea id="md-${key}" class="input" placeholder="Un élément par ligne">${esc((M[key] || []).join('\n'))}</textarea></div>`).join('')}
      <p class="hint full">Ces informations sont visibles par vous et par les médecins qui vous suivent.</p>
      <span class="err-msg hide full" id="md-err"></span>
      <div class="full row" style="justify-content:flex-end"><button class="btn btn-primary" type="submit">Enregistrer</button></div></form>`;
}

function personalTab(M) {
  const field = ([key, label, type]) => {
    const input =
      type === 'sexe'
        ? `<select id="pf-sexe" class="input">${['', 'Femme', 'Homme'].map((v) => `<option value="${v}" ${M.sexe === v ? 'selected' : ''}>${v || '—'}</option>`).join('')}</select>`
        : `<input id="pf-${key}" type="${type}" class="input" value="${esc(M[key])}" ${type === 'date' ? `max="${iso(TODAY)}"` : ''}>`;
    return `<div class="field ${key === 'urgence' ? 'full' : ''}"><label for="pf-${key}">${label}</label>${input}</div>`;
  };
  return `<form class="form-grid" data-form="profil" novalidate>${PROFILE_FIELDS.map(field).join('')}
      <span class="err-msg hide full" id="pf-err"></span>
      <div class="full row" style="justify-content:flex-end"><button class="btn btn-secondary" type="reset">Annuler</button><button class="btn btn-primary" type="submit">Enregistrer</button></div></form>
    <div class="mt-24">${accountSettingsCard()}</div>`;
}

export function render() {
  const M = S.me;
  const tabs = [
    ['historique', 'Historique médical'],
    ['medical', 'Informations médicales'],
    ['perso', 'Informations personnelles']
  ];
  const content = S.profTab === 'historique' ? historyTab() : S.profTab === 'medical' ? medicalTab(M) : personalTab(M);
  const infos = [M.age != null ? M.age + ' ans' : '', M.sexe, M.ville].filter(Boolean).map(esc).join(' · ') || 'Complétez votre profil';
  const myDoctors = S.access.map((a) => S.doctors[a.doctorId]?.nom).filter(Boolean);

  return appShell(
    'profil',
    `<div class="card card-pad"><div class="patient-head">${avatar(fullName(M), M.color, 'xl')}
     <div class="grow"><h1 style="font-size:25px">${esc(fullName(M))}</h1><p class="muted">${infos}</p>
       <div class="row wrap gap-8 mt-8"><span class="badge b-brand">${ic('heart')} Groupe ${esc(M.groupe) || '—'}</span>${hasAllergy(M) ? `<span class="badge b-danger">${ic('alert')} Allergie : ${listOrDash(M.allergies)}</span>` : ''}${M.taille || M.poids ? `<span class="badge b-neutral">${esc([M.taille, M.poids].filter(Boolean).join(' · '))}</span>` : ''}</div></div>
     <div class="row wrap"><button class="btn btn-primary" data-act="proftab" data-v="perso">${ic('edit')} Modifier mes informations</button></div></div></div>
   <div class="grid g-main mt-24">
     <section class="card"><div class="tabs" role="tablist" style="padding:0 14px">${tabs.map(([key, label]) => `<button class="tab ${S.profTab === key ? 'on' : ''}" role="tab" aria-selected="${S.profTab === key}" data-act="proftab" data-v="${key}">${label}</button>`).join('')}</div>
       <div class="card-body" role="tabpanel" style="padding:22px">${content}</div></section>
     <aside class="stack gap-20">
       <div class="card"><div class="card-head"><h2>Résumé médical</h2></div><div class="card-body"><dl class="kv" style="margin:0">
         <dt>Groupe sanguin</dt><dd>${esc(M.groupe) || '—'}</dd><dt>Allergies</dt><dd class="text-danger">${listOrDash(M.allergies)}</dd><dt>Antécédents</dt><dd>${listOrDash(M.antecedents)}</dd><dt>Traitements</dt><dd>${listOrDash(M.traitements)}</dd><dt>Médecins</dt><dd>${listOrDash(myDoctors)}</dd></dl></div></div>
       <div class="card card-pad"><div class="row"><span class="ic-box t-coral">${ic('phone')}</span><div><div class="xs muted">Contact d'urgence</div><b class="small">${esc(M.urgence) || 'Non renseigné'}</b></div></div></div>
       <div class="banner info">${ic('shield')}<div class="small">Ces informations ne sont visibles que par vous et les médecins qui vous suivent.</div></div>
     </aside>
   </div>`
  );
}

export const actions = {
  proftab(el) {
    S.profTab = el.dataset.v;
    rerender();
  },
  tlf(el) {
    S.tlFilter = el.dataset.v;
    rerender();
  }
};

export const forms = {
  profil() {
    const data = readFields(
      'pf',
      PROFILE_FIELDS.map((f) => f[0])
    );
    markInvalid('pf-prenom', !data.prenom);
    markInvalid('pf-nom', !data.nom);
    markInvalid('pf-email', !isEmail(data.email));
    if (!data.prenom || !data.nom) return showError('pf-err', 'Le prénom et le nom sont obligatoires.');
    if (!isEmail(data.email)) return showError('pf-err', 'Adresse e-mail invalide.');
    return saveProfile(data).catch((err) => showError('pf-err', err.message));
  },
  // Informations médicales : chaque liste est saisie "un élément par ligne"
  medical() {
    const data = readFields(
      'md',
      MEDICAL_FIELDS.map((f) => f[0])
    );
    LIST_FIELDS.forEach(([key]) => {
      data[key] = document
        .getElementById('md-' + key)
        .value.split('\n')
        .map((x) => x.trim())
        .filter(Boolean);
    });
    return saveProfile(data).catch((err) => showError('md-err', err.message));
  }
};
