/* =====================================================================
   pages/patient/sharing.js — partages & consentement
   Le patient voit quels médecins ont accès à son dossier et peut retirer un accès.
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { closeOverlay, confirmModal, doctorAvatar, emptyState, modal, openOverlay, toast } from '../../components/ui.js';
import { rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { accessFor, S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { esc, fmt } from '../../utils/format.js';

function doctorCard(id) {
  const d = S.doctors[id];
  const docs = S.documents.filter((x) => x.share.includes(id));
  return `<div class="card"><div class="card-body"><div class="row">${doctorAvatar(id, 'lg')}<div class="grow"><h2 class="li-title" style="font-size:16px">${esc(d.nom)}</h2><div class="li-sub">${esc(d.spec)} · ${esc(d.ville)}</div></div><span class="badge b-success dot">Accès actif</span></div>
     <dl class="kv mt-16" style="margin-bottom:0"><dt>Autorisé depuis</dt><dd>${fmt(accessFor(id).since, { day: 'numeric', month: 'long', year: 'numeric' })}</dd><dt>Documents</dt><dd>${docs.length} document(s) partagé(s)</dd></dl>
     <div class="stack gap-4 mt-12">${docs
       .slice(0, 3)
       .map((x) => `<div class="row small gap-8"><span class="doc-ic cat-${x.categorie} mini">${ic(CATS[x.categorie].ic)}</span>${esc(x.titre)}</div>`)
       .join('')}</div></div>
   <div class="row card-actions"><button class="btn btn-secondary btn-sm" data-act="managedoc" data-id="${id}">${ic('sliders')} Gérer les documents</button><button class="btn btn-danger btn-sm" data-act="revoke" data-id="${id}">Retirer l'accès</button></div></div>`;
}

export function render() {
  const ids = S.access.map((a) => a.doctorId).filter((id) => S.doctors[id]);
  return appShell(
    'partages',
    `<div class="page-head"><div><h1>Partages & consentement</h1><p>Les médecins qui peuvent voir certains de vos documents. Vous pouvez retirer un accès à tout moment.</p></div><a class="btn btn-secondary" href="#/p/documents">${ic('folder')} Partager depuis le coffre-fort</a></div>
   <div class="grid g-2">${ids.map(doctorCard).join('') || `<div class="card">${emptyState("Aucun médecin n'a accès à votre dossier.", 'shield')}</div>`}</div>
   <div class="banner info" style="margin-top:24px">${ic('info')}<div>Pour partager un nouveau document, ouvrez-le dans votre coffre-fort et activez le médecin concerné. Rien n'est partagé sans votre action.</div></div>`
  );
}

export const actions = {
  revoke(el) {
    confirmModal({
      title: `Retirer l'accès à ${esc(S.doctors[el.dataset.id].nom)} ?`,
      message: "Ce médecin ne pourra plus consulter aucun de vos documents. Les notes et ordonnances qu'il a déjà rédigées restent dans votre dossier.",
      confirmLabel: "Retirer l'accès",
      action: 'dorevoke',
      id: el.dataset.id
    });
  },
  async dorevoke(el) {
    const doctorId = el.dataset.id;
    await api.access.revoke(doctorId); // le serveur retire aussi tous les partages de documents
    S.access = S.access.filter((a) => a.doctorId !== doctorId);
    S.documents.forEach((d) => (d.share = d.share.filter((id) => id !== doctorId)));
    closeOverlay();
    rerender();
    toast('Accès retiré.');
  },
  // Liste de tous les documents avec un interrupteur de partage pour ce médecin
  managedoc(el) {
    const id = el.dataset.id;
    const rows = [...S.documents]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(
        (
          d
        ) => `<div class="list-item" style="padding:12px 0"><span class="doc-ic cat-${d.categorie}">${ic(CATS[d.categorie].ic)}</span><div class="grow"><div class="li-title small">${esc(d.titre)}</div><div class="li-sub xs">${CATS[d.categorie].s} · ${fmt(d.date)}</div></div>
      <label class="switch"><span class="sr">Partager « ${esc(d.titre)} »</span><input type="checkbox" ${d.share.includes(id) ? 'checked' : ''} data-act-change="toggleshare" data-doc="${d.id}" data-doctor="${id}"><span></span></label></div>`
      );
    openOverlay(
      modal({
        title: 'Documents partagés avec ' + esc(S.doctors[id].nom),
        subtitle: 'Activez ou désactivez le partage de chaque document.',
        large: true,
        body: rows.join('') || emptyState('Aucun document dans votre coffre-fort.'),
        foot: '<button class="btn btn-primary" data-act="closeovr">Terminer</button>'
      })
    );
  }
};
