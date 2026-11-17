/* =====================================================================
   pages/doctor/dashboard.js — tableau de bord du médecin
   + actions sur les rendez-vous (confirmer, refuser…) utilisées aussi par l'agenda
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { closeOverlay, emptyState, statusBadge, toast } from '../../components/ui.js';
import { setAppointmentStatus } from '../../core/actions.js';
import { rerender } from '../../core/render.js';
import { fullName, S } from '../../state.js';
import { CATS } from '../../utils/constants.js';
import { cap, esc, fmt, fmtLong, iso, TODAY } from '../../utils/format.js';
import { t } from '../../utils/i18n.js';
import { ageText, patientAvatar, patientName, pendingRequests, sortedAppointments } from './helpers.js';

// Bloc "demande de RDV" avec les boutons Accepter / Refuser (réutilisé dans l'agenda)
export const requestItem = (a, dateFormat = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  `<div class="list-item" style="align-items:flex-start">${patientAvatar(a.patientId, 'sm')}<div class="grow"><div class="li-title">${esc(patientName(a.patientId))}</div>
    <div class="li-sub">${cap(fmt(a.date, dateFormat))} · ${a.heure} — ${esc(a.motif)}</div>
    <div class="row gap-8 mt-8"><button class="btn btn-success btn-sm" data-act="confirm" data-id="${a.id}">${ic('check')} Accepter</button><button class="btn btn-danger btn-sm" data-act="refuse" data-id="${a.id}">Refuser</button></div></div></div>`;

export function render() {
  const today = sortedAppointments().filter((a) => a.date === iso(TODAY) && !['refuse', 'annule'].includes(a.statut));
  const pending = pendingRequests();
  const nextIndex = today.findIndex((a) => a.statut !== 'termine');
  const recentDocs = [...S.documents].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const kpis = [
    ['calendar', 't-brand', today.length, "RDV aujourd'hui", '#/m/agenda'],
    ['clock', 't-amber', pending.length, 'Demandes en attente', '#/m/agenda'],
    ['users', 't-mint', Object.keys(S.patients).length, 'Patients', '#/m/patients'],
    ['file', 't-sky', S.documents.length, 'Documents partagés avec vous', '#/m/patients']
  ];

  const schedule = today.map(
    (
      a,
      i
    ) => `<div class="sched-item ${a.statut === 'termine' ? 'past' : ''} ${i === nextIndex ? 'next' : ''}"><div class="time">${a.heure}<div class="xs muted" style="font-weight:500">${a.duree} min</div></div>
      <div class="row" style="min-width:0">${patientAvatar(a.patientId)}<div style="min-width:0"><div class="row gap-8 wrap"><span class="li-title">${esc(patientName(a.patientId))}</span>${statusBadge(a.statut)}${i === nextIndex ? '<span class="badge b-info">Prochain</span>' : ''}</div>
        <div class="li-sub">${esc(a.motif)}${S.patients[a.patientId] ? ' · ' + ageText(S.patients[a.patientId]) : ''}</div></div></div>
      <div class="row gap-8">${a.statut === 'attente' ? `<button class="btn btn-success btn-sm" data-act="confirm" data-id="${a.id}">${ic('check')} Confirmer</button>` : `<a class="btn btn-secondary btn-sm" href="#/m/patients/${a.patientId}">Dossier</a>`}</div></div>`
  );

  return appShell(
    'dashboard',
    `<div class="page-head"><div><h1>${t('Bonjour')} ${esc(fullName(S.me))}</h1><p>${cap(fmtLong(TODAY))} · ${today.length} rendez-vous aujourd'hui${today[nextIndex] ? `, prochain à <b>${today[nextIndex].heure}</b>` : ''}</p></div>
     <div class="row wrap"><a class="btn btn-secondary" href="#/m/patients">${ic('users')} Mes patients</a><a class="btn btn-primary" href="#/m/agenda">${ic('calendar')} Ouvrir l'agenda</a></div></div>
   <div class="grid g-4 kpis">
     ${kpis.map(([icon, color, value, label, href]) => `<a class="card kpi" href="${href}"><span class="k-ic ${color}">${ic(icon)}</span><div><div class="k-val">${value}</div><div class="k-lbl">${label}</div></div></a>`).join('')}
   </div>
   <div class="grid g-main mt-24">
     <section class="card" aria-labelledby="h-today"><div class="card-head"><h2 id="h-today">Programme du jour</h2><div class="legend"><span><i style="background:var(--mint-500)"></i>Confirmé</span><span><i style="background:var(--amber-500)"></i>En attente</span></div></div>
       ${schedule.join('') || emptyState("Aucun rendez-vous aujourd'hui.")}
     </section>
     <div class="stack gap-20">
       <section class="card" aria-labelledby="h-req"><div class="card-head"><h2 id="h-req">Demandes de rendez-vous</h2><span class="badge b-warn">${pending.length}</span></div>
         ${pending.map((a) => requestItem(a)).join('') || emptyState('Aucune demande en attente.')}
       </section>
       <section class="card" aria-labelledby="h-shared"><div class="card-head"><h2 id="h-shared">Documents récemment partagés</h2></div>
         ${recentDocs.map((d) => `<a class="list-item click plain-link" href="#/m/patients/${d.patientId}"><span class="doc-ic cat-${d.categorie}">${ic(CATS[d.categorie].ic)}</span><div class="grow"><div class="li-title">${esc(d.titre)}</div><div class="li-sub">${esc(patientName(d.patientId))} · ${fmt(d.date, { day: 'numeric', month: 'short' })}</div></div>${ic('chevR', 'flip')}</a>`).join('') || emptyState("Aucun document partagé pour l'instant.")}
       </section>
     </div>
   </div>`
  );
}

// Actions sur un rendez-vous (boutons du tableau de bord, de l'agenda et de la fenêtre "détails")
export const actions = {
  async confirm(el, e) {
    e.stopPropagation();
    const a = await setAppointmentStatus(el.dataset.id, 'confirme');
    closeOverlay();
    rerender();
    toast(`Rendez-vous confirmé — ${patientName(a.patientId)} le verra dans son espace.`);
  },
  // Refuser une demande en attente, ou annuler un RDV déjà confirmé
  async refuse(el, e) {
    e.stopPropagation();
    const current = S.appointments.find((x) => x.id === el.dataset.id);
    const statut = current.statut === 'attente' ? 'refuse' : 'annule';
    await setAppointmentStatus(current.id, statut);
    closeOverlay();
    rerender();
    toast(statut === 'refuse' ? 'Demande refusée.' : 'Rendez-vous annulé.');
  },
  async finish(el) {
    await setAppointmentStatus(el.dataset.id, 'termine');
    closeOverlay();
    rerender();
    toast('Rendez-vous marqué comme terminé.');
  }
};
