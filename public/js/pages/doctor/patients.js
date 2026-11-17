/* =====================================================================
   pages/doctor/patients.js — liste des patients du médecin (recherche + filtres)
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { avatar, emptyState } from '../../components/ui.js';
import { navigate, rerender } from '../../core/render.js';
import { S } from '../../state.js';
import { esc, fmt } from '../../utils/format.js';
import { ageText, lastAppointmentOf, nextAppointmentOf, sharedDocumentsOf } from './helpers.js';

function patientRow(p) {
  const next = nextAppointmentOf(p.id);
  const last = lastAppointmentOf(p.id);
  return `<tr data-act="openpat" data-id="${p.id}" tabindex="0" role="button" aria-label="Ouvrir le dossier de ${esc(p.nom)}">
    <td><div class="row">${avatar(p.nom, p.color)}<div><div class="li-title">${esc(p.nom)}</div><div class="li-sub">${[ageText(p), p.sexe, p.tel].filter(Boolean).map(esc).join(' · ')}</div></div></div></td>
    <td class="hide-m"><div class="pill-tags">${p.tags.map((x) => `<span class="badge ${x === 'Nouveau' ? 'b-info' : 'b-brand'}">${esc(x)}</span>`).join('')}</div></td>
    <td class="hide-m">${last ? fmt(last.date) : '—'}</td>
    <td>${next ? `<span class="small"><b>${fmt(next.date, { day: 'numeric', month: 'short' })}</b> · ${next.heure}</span>` : '<span class="muted small">—</span>'}</td>
    <td class="hide-m"><span class="row gap-4 small">${ic('file')} ${sharedDocumentsOf(p.id).length}</span></td>
    <td style="text-align:end">${ic('chevR', 'flip')}</td></tr>`;
}

export function render() {
  const all = Object.values(S.patients);
  const tags = ['Tous', ...new Set(all.flatMap((p) => p.tags))];
  const q = S.patQuery.toLowerCase();
  const list = all
    .filter((p) => S.patTag === 'Tous' || p.tags.includes(S.patTag))
    .filter((p) => !q || (p.nom + ' ' + p.tel + ' ' + p.tags.join(' ')).toLowerCase().includes(q))
    .sort((a, b) => a.nom.localeCompare(b.nom));

  const table = list.length
    ? `<div class="tbl-wrap"><table class="tbl"><caption class="sr">Liste de vos patients</caption><thead><tr><th scope="col">Patient</th><th scope="col" class="hide-m">Étiquettes</th><th scope="col" class="hide-m">Dernière consultation</th><th scope="col">Prochain RDV</th><th scope="col" class="hide-m">Documents</th><th scope="col"><span class="sr">Ouvrir</span></th></tr></thead>
       <tbody>${list.map(patientRow).join('')}</tbody></table></div>`
    : emptyState(
        all.length
          ? 'Aucun patient ne correspond à votre recherche.'
          : "Vous n'avez pas encore de patient. Ils apparaîtront ici dès qu'ils prendront rendez-vous avec vous.",
        'users'
      );

  return appShell(
    'patients',
    `<div class="page-head"><div><h1>Mes patients</h1><p>Les patients qui ont pris rendez-vous avec vous ou vous ont donné accès. Vous voyez seulement les documents qu'ils ont partagés.</p></div></div>
   <section class="card" aria-label="Patients">
     <div class="row wrap" style="padding:16px 18px;border-bottom:1px solid var(--line);gap:12px">
       <div class="input-ic grow" style="min-width:240px">${ic('search')}<input class="input" type="search" placeholder="Rechercher par nom, téléphone ou étiquette…" aria-label="Rechercher un patient" value="${esc(S.patQuery)}" data-act-input="patq"></div>
       <div class="chips" role="group" aria-label="Filtrer par étiquette">${tags.map((x) => `<button class="chip ${S.patTag === x ? 'on' : ''}" data-act="pattag" data-v="${esc(x)}" aria-pressed="${S.patTag === x}">${esc(x)}</button>`).join('')}</div>
     </div>
     ${table}
     <div class="row between small muted" style="padding:14px 18px;border-top:1px solid var(--line)"><span>${list.length} patient(s)</span><span>Cliquez sur une ligne pour ouvrir le dossier</span></div>
   </section>`
  );
}

export const actions = {
  openpat(el) {
    S.patTab = 'synthese';
    navigate('#/m/patients/' + el.dataset.id);
  },
  pattag(el) {
    S.patTag = el.dataset.v;
    rerender();
  }
};

export const inputs = {
  async patq(el) {
    S.patQuery = el.value;
    const position = el.selectionStart;
    await rerender();
    // Après avoir redessiné la page, on remet le curseur dans le champ de recherche
    const input = document.querySelector('[data-act-input=patq]');
    input.focus();
    input.setSelectionRange(position, position);
  }
};
