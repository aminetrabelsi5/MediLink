/* =====================================================================
   pages/patient/documents.js — coffre-fort médical
   CRUD complet : importer (Create), afficher (Read), modifier (Update),
   supprimer (Delete) + partage document par document.
   ===================================================================== */
import { documentPanel } from '../../components/documentPanel.js';
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { closeOverlay, confirmModal, doctorAvatar, emptyState, modal, openOverlay, toast } from '../../components/ui.js';
import { navigate, rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { hasAccess, S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { downloadBlob, markInvalid, readFileAsDataURL, showError } from '../../utils/dom.js';
import { esc, fmt, formatSize, iso, TODAY } from '../../utils/format.js';

const MAX_MB = 10;

/* ---------------- Partage (utilisé aussi par la prise de RDV et la page Partages) ---------------- */
export async function setDocumentShares(doc, share) {
  Object.assign(doc, await api.documents.setShares(doc.id, share));
  // Le serveur donne accès au dossier aux nouveaux médecins : on recharge la liste des accès
  if (share.some((id) => !hasAccess(id))) S.access = await api.access.list();
}
export const shareWith = (doc, doctorId) => setDocumentShares(doc, [...new Set([...doc.share, doctorId])]);
export const unshareWith = (doc, doctorId) =>
  setDocumentShares(
    doc,
    doc.share.filter((id) => id !== doctorId)
  );

/* ---------------- Affichage ---------------- */
const shareCell = (d) =>
  d.share.length ? `<div class="av-stack">${d.share.map((id) => doctorAvatar(id)).join('')}</div>` : `<span class="badge b-neutral">${ic('lock')} Privé</span>`;

function docRow(d) {
  const cat = CATS[d.categorie];
  return `<tr data-act="opendoc" data-id="${d.id}" tabindex="0" role="button" aria-label="Ouvrir ${esc(d.titre)}">
    <td class="tmain"><div class="row"><span class="doc-ic cat-${d.categorie}">${ic(cat.ic)}</span><div style="min-width:0"><div class="li-title">${esc(d.titre)}</div><div class="li-sub">${esc(d.type)} · ${esc(d.taille)}</div></div></div></td>
    <td class="hide-m"><span class="badge cat-${d.categorie}">${cat.s}</span></td>
    <td class="hide-m" style="white-space:nowrap">${fmt(d.date)}</td>
    <td class="hide-m small" style="max-width:150px">${esc(d.source)}</td>
    <td>${shareCell(d)}</td>
    <td style="text-align:end;white-space:nowrap"><button class="btn btn-ghost btn-icon btn-sm" data-act="sharedoc" data-id="${d.id}" aria-label="Partager ${esc(d.titre)}">${ic('share')}</button>${d.hasFile ? `<button class="btn btn-ghost btn-icon btn-sm" data-act="dl" data-id="${d.id}" aria-label="Télécharger ${esc(d.titre)}">${ic('download')}</button>` : ''}</td>
  </tr>`;
}

// Filtre par catégorie + recherche texte, du plus récent au plus ancien
function filteredDocuments() {
  let list = [...S.documents].sort((a, b) => b.date.localeCompare(a.date));
  if (S.docFilter !== 'tous') list = list.filter((d) => d.categorie === S.docFilter);
  const q = S.docQuery.trim().toLowerCase();
  if (q) list = list.filter((d) => (d.titre + ' ' + d.source).toLowerCase().includes(q));
  return list;
}

function documentList() {
  if (!S.documents.length) {
    return emptyState(
      "Aucun document pour l'instant. Importez votre première analyse, radio ou ordonnance.",
      'folder',
      `<button class="btn btn-primary btn-sm" data-act="upload">${ic('upload')} Importer un document</button>`
    );
  }
  const list = filteredDocuments();
  if (!list.length) return emptyState('Aucun document ne correspond à votre recherche.', 'search');
  return `<div class="tbl-wrap"><table class="tbl"><caption class="sr">Liste de vos documents</caption>
    <thead><tr><th scope="col">Document</th><th scope="col" class="hide-m">Catégorie</th><th scope="col" class="hide-m">Date</th><th scope="col" class="hide-m">Source</th><th scope="col">Partage</th><th scope="col" style="text-align:end">Actions</th></tr></thead>
    <tbody>${list.map(docRow).join('')}</tbody></table></div>
    <div class="row between small muted" style="padding:14px 18px;border-top:1px solid var(--line)"><span>${list.length} document(s) · classés du plus récent au plus ancien</span><span class="row gap-8">${ic('lock')} Privé par défaut</span></div>`;
}

export function render() {
  const count = (cat) => S.documents.filter((d) => d.categorie === cat).length;
  return appShell(
    'documents',
    `<div class="page-head"><div><h1>Coffre-fort médical</h1><p>Vos documents sont privés par défaut. Partagez-les uniquement avec les médecins de votre choix.</p></div>
     <div class="row wrap"><button class="btn btn-secondary" data-act="sharebulk">${ic('share')} Gérer les partages</button><button class="btn btn-primary" data-act="upload">${ic('upload')} Importer un document</button></div></div>
   <div class="grid g-side">
     <aside class="card" style="align-self:start" aria-label="Catégories"><div class="side-cats">
       <button class="cat-btn ${S.docFilter === 'tous' ? 'on' : ''}" data-act="docfilter" data-v="tous" aria-pressed="${S.docFilter === 'tous'}"><span class="sw t-brand">${ic('layout')}</span>Tous les documents<span class="n">${S.documents.length}</span></button>
       ${Object.entries(CATS)
         .map(
           ([key, c]) =>
             `<button class="cat-btn ${S.docFilter === key ? 'on' : ''}" data-act="docfilter" data-v="${key}" aria-pressed="${S.docFilter === key}"><span class="sw cat-${key}">${ic(c.ic)}</span>${c.l}<span class="n">${count(key)}</span></button>`
         )
         .join('')}
     </div></aside>
     <section class="card" style="min-width:0" aria-label="Documents">
       <div class="row wrap" style="padding:16px 18px;border-bottom:1px solid var(--line);gap:10px">
         <div class="input-ic grow" style="min-width:220px">${ic('search')}<input class="input" type="search" placeholder="Rechercher par titre, médecin, laboratoire…" aria-label="Rechercher un document" value="${esc(S.docQuery)}" data-act-input="docq"></div>
       </div>
       <div id="doclist" aria-live="polite">${documentList()}</div>
     </section>
   </div>`
  );
}

/* ---------------- Fenêtres : importer / modifier ---------------- */
const categoryOptions = (selected) =>
  Object.entries(CATS)
    .map(([key, c]) => `<option value="${key}" ${key === selected ? 'selected' : ''}>${c.s}</option>`)
    .join('');

export function uploadModal() {
  S.uploadFile = null; // aucun fichier choisi pour l'instant
  const shareChoices = S.access.length
    ? `<fieldset class="plain"><legend class="lbl">Partager avec <span class="muted" style="font-weight:400">(facultatif — privé par défaut)</span></legend><div class="chips mt-8">${S.access.map((a) => `<label class="chip"><input type="checkbox" value="${a.doctorId}" name="upshare"> ${esc(S.doctors[a.doctorId]?.nom)}</label>`).join('')}</div></fieldset>`
    : '';
  openOverlay(
    modal({
      title: 'Importer un document',
      subtitle: `Formats acceptés : PDF, JPG, PNG · ${MAX_MB} Mo maximum`,
      body: `<form class="stack gap-16" data-form="upload" id="upform" novalidate>
        <label class="dropzone" id="dz" data-drop="upload"><input type="file" class="sr" id="upfile" accept=".pdf,.jpg,.jpeg,.png" data-act-change="upfile">${ic('upload')}
          <div class="mt-8"><b>Glissez votre fichier ici</b> ou <span class="link-like">parcourez vos fichiers</span></div><div class="xs muted mt-4" id="dzname" aria-live="polite">Vous pouvez aussi prendre une photo depuis votre téléphone.</div></label>
        <div class="form-grid">
          <div class="field full"><label for="u1">Titre du document</label><input id="u1" class="input" placeholder="Ex. Bilan lipidique" required></div>
          <div class="field"><label for="u2">Catégorie</label><select id="u2" class="input">${categoryOptions('analyse')}</select></div>
          <div class="field"><label for="u3">Date de l'examen</label><input id="u3" type="date" class="input" value="${iso(TODAY)}" max="${iso(TODAY)}"></div>
          <div class="field full"><label for="u4">Laboratoire, centre ou médecin</label><input id="u4" class="input" placeholder="Ex. Laboratoire Carthage Analyses"></div>
        </div>
        ${shareChoices}
        <span class="err-msg hide" id="up-err"></span>
      </form>`,
      foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" type="submit" form="upform">${ic('upload')} Importer</button>`
    })
  );
}

function editModal(doc) {
  openOverlay(
    modal({
      title: 'Modifier le document',
      body: `<form class="form-grid" data-form="editdoc" id="editform" data-id="${doc.id}" novalidate>
        <div class="field full"><label for="e1">Titre</label><input id="e1" class="input" value="${esc(doc.titre)}"></div>
        <div class="field"><label for="e2">Catégorie</label><select id="e2" class="input">${categoryOptions(doc.categorie)}</select></div>
        <div class="field"><label for="e3">Date de l'examen</label><input id="e3" type="date" class="input" value="${doc.date}"></div>
        <div class="field full"><label for="e4">Laboratoire, centre ou médecin</label><input id="e4" class="input" value="${esc(doc.source)}"></div>
        <span class="err-msg hide full" id="edit-err"></span></form>`,
      foot: `<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" type="submit" form="editform">Enregistrer</button>`
    })
  );
}

// Fichier choisi (par clic ou glisser-déposer) : on l'affiche et on propose un titre
function selectFile(file) {
  if (!file) return;
  S.uploadFile = file;
  document.getElementById('dzname').textContent = '📄 ' + file.name + ' (' + formatSize(file.size) + ')';
  const title = document.getElementById('u1');
  if (!title.value) title.value = file.name.replace(/\.[^.]+$/, '');
}

const findDoc = (id) => S.documents.find((d) => d.id === id);

/* ---------------- Actions ---------------- */
export const actions = {
  upload: () => uploadModal(),
  opendoc: (el) => documentPanel(el.dataset.id),
  sharedoc(el, e) {
    e.stopPropagation(); // le clic ne doit pas aussi ouvrir la ligne du tableau
    documentPanel(el.dataset.id);
  },
  async dl(el, e) {
    e.stopPropagation();
    const doc = findDoc(el.dataset.id);
    downloadBlob(await api.documents.file(doc.id), doc.fileName || doc.titre);
    toast('Téléchargement lancé.');
  },
  editdoc: (el) => editModal(findDoc(el.dataset.id)),
  deldoc: (el) =>
    confirmModal({
      title: 'Supprimer ce document ?',
      message: 'Le document et son fichier seront définitivement supprimés.',
      confirmLabel: 'Supprimer',
      action: 'confirmdeldoc',
      id: el.dataset.id
    }),
  async confirmdeldoc(el) {
    await api.documents.remove(el.dataset.id);
    S.documents = S.documents.filter((d) => d.id !== el.dataset.id);
    closeOverlay();
    rerender();
    toast('Document supprimé.');
  },
  docfilter(el) {
    S.docFilter = el.dataset.v;
    rerender();
  },
  sharebulk: () => navigate('#/p/partages')
};

export const forms = {
  async upload() {
    const title = document.getElementById('u1').value.trim();
    const file = S.uploadFile;
    let error = '';
    if (!file) error = 'Veuillez choisir un fichier (PDF, JPG ou PNG).';
    else if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) error = 'Format non accepté (PDF, JPG ou PNG uniquement).';
    else if (file.size > MAX_MB * 1024 * 1024) error = `Fichier trop lourd (${MAX_MB} Mo maximum).`;
    else if (!title) error = 'Veuillez indiquer un titre.';
    markInvalid('u1', !title);
    if (error) return showError('up-err', error);

    try {
      const doc = await api.documents.create({
        titre: title,
        categorie: document.getElementById('u2').value,
        date: document.getElementById('u3').value || iso(TODAY),
        source: document.getElementById('u4').value.trim(),
        share: [...document.querySelectorAll('[name=upshare]:checked')].map((x) => x.value),
        fileName: file.name,
        fileData: await readFileAsDataURL(file) // le fichier, encodé en texte (base64)
      });
      S.documents.unshift(doc);
      if (doc.share.length) S.access = await api.access.list();
    } catch (err) {
      return showError('up-err', err.message);
    }
    closeOverlay();
    S.docFilter = 'tous';
    rerender();
    toast('Document ajouté à votre coffre-fort.');
  },

  async editdoc(form) {
    const data = {
      titre: document.getElementById('e1').value.trim(),
      categorie: document.getElementById('e2').value,
      date: document.getElementById('e3').value,
      source: document.getElementById('e4').value.trim()
    };
    markInvalid('e1', !data.titre);
    if (!data.titre || !data.date) return showError('edit-err', 'Le titre et la date sont obligatoires.');
    try {
      Object.assign(findDoc(form.dataset.id), await api.documents.update(form.dataset.id, data));
    } catch (err) {
      return showError('edit-err', err.message);
    }
    closeOverlay();
    rerender();
    toast('Document modifié.');
  }
};

export const inputs = {
  // Recherche en direct : on ne redessine que la liste (le champ garde le focus)
  docq(el) {
    S.docQuery = el.value;
    document.getElementById('doclist').innerHTML = documentList();
  }
};

export const changes = {
  upfile: (el) => selectFile(el.files[0]),
  // Interrupteur "partager avec ce médecin" (dans le panneau d'un document)
  async toggleshare(el) {
    const doc = findDoc(el.dataset.doc);
    const doctor = S.doctors[el.dataset.doctor];
    try {
      if (el.checked) await shareWith(doc, doctor.id);
      else await unshareWith(doc, doctor.id);
    } catch (err) {
      el.checked = !el.checked; // on remet l'interrupteur comme avant
      throw err;
    }
    toast(el.checked ? `Partagé avec ${doctor.nom}.` : `Partage retiré pour ${doctor.nom}.`);
    const list = document.getElementById('doclist');
    if (list && !document.querySelector('.modal.lg')) list.innerHTML = documentList();
  }
};

export const drops = { upload: selectFile };
