/* =====================================================================
   pages/doctor/patientRecord.js — dossier d'un patient (vu par son médecin)
   Notes de consultation : créer, modifier, supprimer. Ordonnances : créer, imprimer.
   ===================================================================== */
import { documentPanel } from '../../components/documentPanel.js';
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { avatar, closeOverlay, confirmModal, emptyState, modal, openOverlay, toast } from '../../components/ui.js';
import { rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { fullName, hasAllergy, loadData, S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { markInvalid, showError } from '../../utils/dom.js';
import { cap, esc, fmt, fmtLong, listOrDash, TODAY } from '../../utils/format.js';
import { t } from '../../utils/i18n.js';
import { ageText, nextAppointmentOf, sharedDocumentsOf } from './helpers.js';

const byDateDesc = (a, b) => b.date.localeCompare(a.date);

function summaryTab(p, notes, docs) {
  const last = notes[0];
  return `<div class="grid g-2">
    <div class="card card-pad"><h2 class="card-title">Informations médicales</h2><dl class="kv mt-12" style="margin-bottom:0"><dt>Groupe sanguin</dt><dd>${esc(p.groupe) || '—'}</dd><dt>Allergies</dt><dd class="${hasAllergy(p) ? 'text-danger' : ''}">${listOrDash(p.allergies)}</dd><dt>Antécédents</dt><dd>${listOrDash(p.antecedents)}</dd><dt>Traitements</dt><dd>${listOrDash(p.traitements)}</dd></dl></div>
    <div class="card card-pad"><h2 class="card-title">Dernière consultation</h2>${
      last
        ? `<p class="small muted mt-4">${fmt(last.date)}</p><p class="mt-12 small"><b>Motif :</b> ${esc(last.motif)}</p><p class="mt-8 small"><b>Diagnostic :</b> ${esc(last.diagnostic)}</p><p class="mt-8 small"><b>Conduite à tenir :</b> ${esc(last.conduite)}</p><button class="btn btn-ghost btn-sm mt-12 inline-btn" data-act="pattab" data-v="consultations">Voir toutes les notes ${ic('arrowR', 'flip')}</button>`
        : `<p class="muted small mt-12">Aucune note pour l'instant.</p><button class="btn btn-soft btn-sm mt-12" data-act="newnote" data-id="${p.id}">${ic('plus')} Rédiger une note</button>`
    }</div>
    <div class="card" style="grid-column:1/-1"><div class="card-head"><h2>Derniers documents partagés</h2><button class="btn btn-ghost btn-sm" data-act="pattab" data-v="documents">${t('Voir tout')}</button></div>
      ${
        docs
          .slice(0, 3)
          .map(
            (d) =>
              `<div class="list-item click" data-act="viewdocmed" data-id="${d.id}" role="button" tabindex="0"><span class="doc-ic cat-${d.categorie}">${ic(CATS[d.categorie].ic)}</span><div class="grow"><div class="li-title">${esc(d.titre)}</div><div class="li-sub">${CATS[d.categorie].s} · ${fmt(d.date)} · ${esc(d.source)}</div></div><span class="btn btn-secondary btn-sm" aria-hidden="true">${ic('eye')} Consulter</span></div>`
          )
          .join('') || emptyState('Aucun document partagé par le patient.')
      }</div></div>`;
}

function documentsTab(p, docs) {
  return `<div class="banner info">${ic('shield')}<div class="small">Vous voyez uniquement les documents que ${esc(p.nom)} a choisi de partager avec vous.</div></div>
    <div class="grid g-3 mt-16">${docs.map((d) => `<button class="doc-card column" data-act="viewdocmed" data-id="${d.id}"><span class="doc-ic cat-${d.categorie}">${ic(CATS[d.categorie].ic)}</span><div><div class="li-title">${esc(d.titre)}</div><div class="li-sub mt-4">${CATS[d.categorie].s} · ${fmt(d.date)}</div><div class="li-sub">${esc(d.source)}</div></div></button>`).join('') || emptyState('Aucun document partagé.')}</div>`;
}

function notesTab(p, notes) {
  return `<div class="row between"><h2 class="small-title">Notes de consultation</h2><button class="btn btn-primary btn-sm" data-act="newnote" data-id="${p.id}">${ic('plus')} Nouvelle note</button></div>
    <div class="stack gap-12 mt-16">${
      notes
        .map(
          (
            n
          ) => `<article class="card card-pad"><div class="row between wrap"><div class="row gap-8"><span class="ic-box t-brand">${ic('edit')}</span><div><b>${esc(n.motif)}</b><div class="xs muted">${cap(fmtLong(n.date))} · ${esc(fullName(S.me))}</div></div></div><span class="badge b-brand">${esc(n.diagnostic)}</span></div>
      <dl class="kv mt-16" style="margin-bottom:0"><dt>Examen</dt><dd class="normal">${esc(n.examen)}</dd><dt>Conduite</dt><dd class="normal">${esc(n.conduite)}</dd></dl>
      <div class="row gap-8 mt-12" style="justify-content:flex-end"><button class="btn btn-ghost btn-sm" data-act="editnote" data-id="${n.id}">${ic('edit')} Modifier</button><button class="btn btn-ghost btn-sm text-danger" data-act="delnote" data-id="${n.id}">${ic('trash')} Supprimer</button></div></article>`
        )
        .join('') || emptyState('Aucune note de consultation.')
    }</div>`;
}

function prescriptionsTab(p, prescriptions) {
  return `<div class="row between"><h2 class="small-title">Ordonnances</h2><button class="btn btn-primary btn-sm" data-act="newrx" data-id="${p.id}">${ic('plus')} Rédiger une ordonnance</button></div>
    <div class="stack gap-12 mt-16">${
      prescriptions
        .map(
          (
            o
          ) => `<article class="card"><div class="card-head"><div class="row gap-8"><span class="doc-ic cat-ordonnance">${ic('rx')}</span><div><b class="small">Ordonnance du ${fmt(o.date, { day: 'numeric', month: 'long', year: 'numeric' })}</b><div class="xs muted">${o.items.length} médicament(s) · transmise au coffre-fort du patient</div></div></div><button class="btn btn-ghost btn-sm" data-act="print">${ic('printer')} Imprimer</button></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th scope="col">Médicament</th><th scope="col">Posologie</th><th scope="col">Durée</th></tr></thead><tbody>${o.items.map((i) => `<tr class="static"><td><b>${esc(i.medicament)}</b></td><td>${esc(i.posologie)}</td><td>${esc(i.duree)}</td></tr>`).join('')}</tbody></table></div></article>`
        )
        .join('') || emptyState('Aucune ordonnance.')
    }</div>`;
}

export function render(patientId) {
  const p = S.patients[patientId];
  if (!p)
    return appShell(
      'patients',
      `<div class="card">${emptyState('Ce patient ne fait pas partie de votre patientèle.', 'users', '<a class="btn btn-primary" href="#/m/patients">Retour à mes patients</a>')}</div>`
    );
  const docs = sharedDocumentsOf(p.id);
  const notes = S.notes.filter((n) => n.patientId === p.id).sort(byDateDesc);
  const prescriptions = S.prescriptions.filter((o) => o.patientId === p.id).sort(byDateDesc);
  const next = nextAppointmentOf(p.id);
  const tabs = [
    ['synthese', 'Synthèse'],
    ['documents', 'Documents partagés', docs.length],
    ['consultations', 'Consultations', notes.length],
    ['ordonnances', 'Ordonnances', prescriptions.length]
  ];
  const content = {
    synthese: () => summaryTab(p, notes, docs),
    documents: () => documentsTab(p, docs),
    consultations: () => notesTab(p, notes),
    ordonnances: () => prescriptionsTab(p, prescriptions)
  }[S.patTab]();

  return appShell(
    'patients',
    `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="#/m/patients">Patients</a>${ic('chevR', 'flip')}<span>${esc(p.nom)}</span></nav>
   <div class="card card-pad"><div class="patient-head">${avatar(p.nom, p.color, 'xl')}
     <div class="grow"><div class="row gap-8 wrap"><h1 style="font-size:25px">${esc(p.nom)}</h1>${p.tags.map((x) => `<span class="badge b-brand">${esc(x)}</span>`).join('')}</div><p class="muted">${[ageText(p), p.sexe, p.tel, p.email].filter(Boolean).map(esc).join(' · ')}</p>
       <div class="row wrap gap-16 mt-8 small"><span class="row gap-4">${ic('calendar')} Prochain RDV : <b>${next ? fmt(next.date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + next.heure : 'aucun'}</b></span><span class="row gap-4">${ic('heart')} Groupe ${esc(p.groupe) || '—'}</span></div></div>
     <div class="row wrap"><button class="btn btn-secondary" data-act="newrx" data-id="${p.id}">${ic('rx')} Ordonnance</button><button class="btn btn-primary" data-act="newnote" data-id="${p.id}">${ic('edit')} Nouvelle note</button></div></div>
     ${hasAllergy(p) ? `<div class="banner danger mt-16" role="note">${ic('alert')}<div><b>Allergie signalée : ${listOrDash(p.allergies)}</b> — à vérifier avant toute prescription.</div></div>` : ''}
     <div class="banner info mt-12">${ic('shield')}<div class="small"><b>${docs.length} document(s) partagé(s)</b> par le patient, qui peut retirer ce partage à tout moment.</div></div>
   </div>
   <section class="card" style="margin-top:24px"><div class="tabs" role="tablist" style="padding:0 14px">${tabs.map(([key, label, n]) => `<button class="tab ${S.patTab === key ? 'on' : ''}" role="tab" aria-selected="${S.patTab === key}" data-act="pattab" data-v="${key}">${label}${n != null ? ` <span class="badge b-neutral">${n}</span>` : ''}</button>`).join('')}</div>
     <div class="card-body" role="tabpanel" style="padding:22px">${content}</div></section>`
  );
}

/* ---------------- Fenêtres : note et ordonnance ---------------- */
function noteModal(patient, note = null) {
  const v = note || { motif: '', examen: '', diagnostic: '', conduite: '' };
  const clean = (x) => (x === '—' ? '' : esc(x));
  openOverlay(
    modal({
      title: note ? 'Modifier la note' : 'Nouvelle note de consultation',
      subtitle: esc(patient.nom) + ' · ' + cap(fmtLong(note ? note.date : TODAY)),
      large: true,
      body: `<form class="form-grid" data-form="note" id="noteform" data-patient="${patient.id}" data-note="${note ? note.id : ''}" novalidate>
        <div class="field full"><label for="n1">Motif de consultation</label><input id="n1" class="input" maxlength="200" value="${clean(v.motif)}" placeholder="Ex. Contrôle après traitement"></div>
        <div class="field full"><label for="n2">Examen clinique</label><textarea id="n2" class="input" placeholder="Constantes, auscultation…">${clean(v.examen)}</textarea></div>
        <div class="field"><label for="n3">Diagnostic</label><input id="n3" class="input" maxlength="200" value="${clean(v.diagnostic)}" placeholder="Ex. Asthme contrôlé"></div>
        ${note ? '' : '<div class="field"><label for="n4">Prochain contrôle</label><select id="n4" class="input"><option>Dans 1 mois</option><option>Dans 3 mois</option><option>Dans 6 mois</option><option>Non nécessaire</option></select></div>'}
        <div class="field full"><label for="n5">Conduite à tenir</label><textarea id="n5" class="input" placeholder="Traitement, conseils, examens complémentaires…">${clean(v.conduite)}</textarea></div>
        <span class="err-msg hide full" id="n-err"></span></form>`,
      foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" type="submit" form="noteform">Enregistrer la note</button>`
    })
  );
}

const rxLine = () =>
  `<fieldset class="rxl form-grid"><legend class="sr">Médicament</legend><div class="field"><label>Médicament<input class="input" placeholder="Ex. Seretide 250 µg"></label></div><div class="field"><label>Posologie<input class="input" placeholder="Ex. 2 inhalations/jour"></label></div><div class="field"><label>Durée<input class="input" placeholder="Ex. 1 mois"></label></div></fieldset>`;

export const actions = {
  pattab(el) {
    S.patTab = el.dataset.v;
    rerender();
  },
  viewdocmed: (el) => documentPanel(el.dataset.id, true),
  newnote: (el) => noteModal(S.patients[el.dataset.id]),
  editnote(el) {
    const note = S.notes.find((n) => n.id === el.dataset.id);
    noteModal(S.patients[note.patientId], note);
  },
  delnote: (el) =>
    confirmModal({
      title: 'Supprimer cette note ?',
      message: 'La note sera définitivement supprimée du dossier.',
      confirmLabel: 'Supprimer',
      action: 'confirmdelnote',
      id: el.dataset.id
    }),
  async confirmdelnote(el) {
    await api.notes.remove(el.dataset.id);
    S.notes = S.notes.filter((n) => n.id !== el.dataset.id);
    closeOverlay();
    rerender();
    toast('Note supprimée.');
  },
  newrx(el) {
    const p = S.patients[el.dataset.id];
    const allergy = hasAllergy(p) ? `<div class="banner danger">${ic('alert')}<div class="small"><b>Allergie : ${listOrDash(p.allergies)}</b></div></div>` : '';
    openOverlay(
      modal({
        title: 'Rédiger une ordonnance',
        subtitle: esc(p.nom) + (p.age != null ? ' · ' + p.age + ' ans' : ''),
        large: true,
        body: `<div class="stack gap-16">${allergy}<div id="rxlines" class="stack gap-12">${rxLine()}</div>
          <button class="btn btn-ghost btn-sm" style="align-self:flex-start" data-act="addrx">${ic('plus')} Ajouter un médicament</button><span class="err-msg hide" id="rx-err"></span></div>`,
        foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" data-act="saverx" data-id="${p.id}">${ic('check')} Valider et transmettre</button>`
      })
    );
  },
  addrx: () => document.getElementById('rxlines').insertAdjacentHTML('beforeend', rxLine()),
  async saverx(el) {
    // Chaque ligne = médicament, posologie, durée ; on garde les lignes où le médicament est rempli
    const items = [...document.querySelectorAll('.rxl')]
      .map((line) => [...line.querySelectorAll('input')].map((i) => i.value.trim()))
      .filter(([medicament]) => medicament)
      .map(([medicament, posologie, duree]) => ({ medicament, posologie, duree }));
    if (!items.length) return showError('rx-err', 'Ajoutez au moins un médicament.');
    try {
      await api.prescriptions.create({ patientId: el.dataset.id, items });
      await loadData(); // le serveur a aussi créé le document dans le coffre-fort du patient
    } catch (err) {
      return showError('rx-err', err.message);
    }
    closeOverlay();
    S.patTab = 'ordonnances';
    rerender();
    toast('Ordonnance transmise au coffre-fort du patient.');
  }
};

export const forms = {
  async note(form) {
    const motif = document.getElementById('n1').value.trim();
    markInvalid('n1', !motif);
    if (!motif) return showError('n-err', 'Le motif de consultation est obligatoire.');
    const nextCheck = document.getElementById('n4');
    const data = {
      motif,
      examen: document.getElementById('n2').value.trim(),
      diagnostic: document.getElementById('n3').value.trim(),
      conduite: document.getElementById('n5').value.trim() + (nextCheck ? ` Prochain contrôle : ${nextCheck.value.toLowerCase()}.` : '')
    };
    try {
      if (form.dataset.note) {
        Object.assign(
          S.notes.find((n) => n.id === form.dataset.note),
          await api.notes.update(form.dataset.note, data)
        );
      } else {
        S.notes.unshift(await api.notes.create({ ...data, patientId: form.dataset.patient }));
      }
    } catch (err) {
      return showError('n-err', err.message);
    }
    closeOverlay();
    S.patTab = 'consultations';
    rerender();
    toast(form.dataset.note ? 'Note modifiée.' : 'Note enregistrée. Le patient la voit dans son historique.');
  }
};
