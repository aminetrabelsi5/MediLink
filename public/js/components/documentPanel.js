/* =====================================================================
   components/documentPanel.js — panneau latéral qui affiche un document
   Utilisé par le patient (avec partage, modification, suppression)
   et par le médecin (lecture seule).
   ===================================================================== */
import { api } from '../services/api.js';
import { S } from '../state.js';
import { CATS } from '../utils/constants.js';
import { esc, fmt } from '../utils/format.js';
import { ic } from './icons.js';
import { doctorAvatar, openOverlay } from './ui.js';

export function documentPanel(id, asDoctor = false) {
  const d = S.documents.find((x) => x.id === id);
  if (!d) return;
  const cat = CATS[d.categorie];

  const preview = d.hasFile
    ? '<div class="preview-loading"><span class="spinner" aria-hidden="true"></span> Chargement de l\'aperçu…</div>'
    : `<div class="row between"><b style="color:var(--brand-900)">${esc(d.source)}</b><span>${fmt(d.date)}</span></div>
       <div class="mt-12" style="font-weight:600;color:var(--ink)">${esc(d.titre)}</div>
       <div class="xs muted mt-12" style="text-align:center">Aucun fichier joint (document créé sans fichier).</div>`;

  const sharing = asDoctor
    ? `<div class="banner info">${ic('shield')}<div class="small">Document partagé avec vous par le patient, avec son accord.</div></div>`
    : `<div><div class="row between"><h3 class="small-title">Partagé avec</h3><span class="xs muted">Votre consentement, document par document</span></div>
        <div class="stack mt-12" style="border:1px solid var(--line);border-radius:12px">
        ${Object.values(S.doctors)
          .map(
            (
              doc
            ) => `<div class="list-item" style="padding:12px 14px">${doctorAvatar(doc.id)}<div class="grow"><div class="li-title small">${esc(doc.nom)}</div><div class="li-sub xs">${esc(doc.spec)}</div></div>
          <label class="switch"><span class="sr">Partager avec ${esc(doc.nom)}</span><input type="checkbox" ${d.share.includes(doc.id) ? 'checked' : ''} data-act-change="toggleshare" data-doc="${d.id}" data-doctor="${doc.id}"><span></span></label></div>`
          )
          .join('')}
        </div></div>`;

  const ownerButtons = asDoctor
    ? '<span></span>'
    : `<div class="row gap-8"><button class="btn btn-danger btn-sm" data-act="deldoc" data-id="${d.id}">${ic('trash')} Supprimer</button><button class="btn btn-secondary btn-sm" data-act="editdoc" data-id="${d.id}">${ic('edit')} Modifier</button></div>`;

  openOverlay(
    `<div class="drawer" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-head" style="padding-bottom:16px;border-bottom:1px solid var(--line)"><div class="row"><span class="doc-ic cat-${d.categorie}">${ic(cat.ic)}</span>
        <div><h2 class="modal-title" id="modal-title" style="font-size:17px">${esc(d.titre)}</h2><p class="xs muted">${cat.s} · ${esc(d.type)} · ${esc(d.taille)}</p></div></div>
        <button class="btn btn-ghost btn-icon btn-sm" data-act="closeov" aria-label="Fermer">${ic('x')}</button></div>
      <div class="modal-body stack gap-20" style="flex:1">
        <div class="doc-preview" id="doc-preview">${preview}</div>
        <dl class="kv" style="margin:0"><dt>Date de l'examen</dt><dd>${fmt(d.date, { day: 'numeric', month: 'long', year: 'numeric' })}</dd><dt>Source</dt><dd>${esc(d.source)}</dd><dt>Catégorie</dt><dd>${cat.s}</dd>${d.fileName ? `<dt>Fichier</dt><dd>${esc(d.fileName)}</dd>` : ''}</dl>
        ${sharing}
      </div>
      <div class="modal-foot" style="justify-content:space-between">${ownerButtons}
        <div class="row gap-8">${d.hasFile ? `<button class="btn btn-secondary btn-sm" data-act="dl" data-id="${d.id}">${ic('download')} Télécharger</button>` : ''}<button class="btn btn-primary btn-sm" data-act="closeov">Fermer</button></div></div>
    </div>`,
    true
  );
  if (d.hasFile) showFilePreview(d);
}

// Affiche le vrai fichier dans le panneau : image, ou PDF dans un cadre
async function showFilePreview(d) {
  const box = document.getElementById('doc-preview');
  try {
    const url = URL.createObjectURL(await api.documents.file(d.id));
    if (!document.body.contains(box)) return; // panneau fermé entre-temps
    box.classList.add('has-file');
    box.innerHTML =
      d.type === 'PDF'
        ? `<iframe src="${url}" title="Aperçu du PDF : ${esc(d.titre)}" loading="lazy"></iframe>`
        : `<img src="${url}" alt="${esc(d.titre)}" loading="lazy" decoding="async">`;
  } catch (err) {
    box.innerHTML = `<p class="err-msg">${esc(err.message)}</p>`;
  }
}
