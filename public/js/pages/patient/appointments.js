/* =====================================================================
   pages/patient/appointments.js — liste des rendez-vous du patient
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { closeOverlay, dateTile, doctorAvatar, emptyState, modal, openOverlay, statusBadge, toast } from '../../components/ui.js';
import { setAppointmentStatus } from '../../core/actions.js';
import { navigate, rerender } from '../../core/render.js';
import { S } from '../../state.js';
import { cap, esc, fmtLong, iso, TODAY } from '../../utils/format.js';

const sortByDate = (list) => [...list].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));

// RDV à venir = date >= aujourd'hui et encore actifs (en attente ou confirmés)
export const upcomingAppointments = () => sortByDate(S.appointments).filter((a) => a.date >= iso(TODAY) && ['attente', 'confirme'].includes(a.statut));

export function render() {
  const upcoming = upcomingAppointments();
  const past = sortByDate(S.appointments)
    .filter((a) => !upcoming.includes(a))
    .reverse();
  const list = S.rdvTab === 'avenir' ? upcoming : past;
  const tab = (key, label, count, color) =>
    `<button class="tab ${S.rdvTab === key ? 'on' : ''}" role="tab" aria-selected="${S.rdvTab === key}" data-act="rdvtab" data-v="${key}">${label} <span class="badge ${color}">${count}</span></button>`;

  const rows = list.map((a) => {
    const d = S.doctors[a.doctorId];
    const buttons =
      S.rdvTab === 'avenir'
        ? `<button class="btn btn-secondary btn-sm" data-act="rdvdetail" data-id="${a.id}">Détails</button><button class="btn btn-danger btn-sm" data-act="cancelrdv" data-id="${a.id}">Annuler</button>`
        : `<button class="btn btn-secondary btn-sm" data-act="rebook" data-doctor="${a.doctorId}">${ic('repeat')} Reprendre RDV</button>`;
    return `<div class="list-item">${dateTile(a.date)}
      <div class="grow"><div class="row gap-8 wrap"><span class="li-title" style="font-size:15.5px">${esc(d.nom)}</span>${statusBadge(a.statut)}</div><div class="li-sub">${esc(d.spec)} · ${esc(d.ville)}</div>
        <div class="small mt-4 row gap-16 wrap" style="color:var(--ink-2)"><span class="row gap-4">${ic('clock')} ${a.heure}</span><span>${esc(a.motif)}</span></div></div>
      <div class="row wrap gap-8">${buttons}</div></div>`;
  });

  return appShell(
    'rdv',
    `<div class="page-head"><div><h1>Mes rendez-vous</h1><p>Prenez, suivez et annulez vos rendez-vous sans passer par le téléphone.</p></div><a class="btn btn-primary" href="#/p/rdv/nouveau">${ic('calplus')} Prendre rendez-vous</a></div>
   <div class="card"><div class="tabs" role="tablist" style="padding:0 14px">${tab('avenir', 'À venir', upcoming.length, 'b-brand')}${tab('passes', 'Passés', past.length, 'b-neutral')}</div>
     <div role="tabpanel">${rows.join('') || emptyState(S.rdvTab === 'avenir' ? 'Aucun rendez-vous à venir.' : 'Aucun rendez-vous passé.')}</div>
   </div>
   <div class="banner info mt-20" style="margin-top:20px">${ic('info')}<div>Une demande reste « En attente » jusqu'à ce que le médecin la confirme. Le statut change alors ici et dans votre tableau de bord.</div></div>`
  );
}

export const actions = {
  rdvtab(el) {
    S.rdvTab = el.dataset.v;
    rerender();
  },
  rdvdetail(el) {
    const a = S.appointments.find((x) => x.id === el.dataset.id);
    const d = S.doctors[a.doctorId];
    openOverlay(
      modal({
        title: 'Détails du rendez-vous',
        body: `<div class="row">${doctorAvatar(d.id, 'lg')}<div><b>${esc(d.nom)}</b><div class="small muted">${esc(d.spec)}</div></div>${statusBadge(a.statut)}</div>
          <dl class="kv mt-16"><dt>Date</dt><dd>${cap(fmtLong(a.date))}</dd><dt>Heure</dt><dd>${a.heure} (${a.duree} min)</dd><dt>Motif</dt><dd>${esc(a.motif)}</dd><dt>Adresse</dt><dd>${esc(d.adresse) || '—'}</dd><dt>Téléphone</dt><dd>${esc(d.tel) || '—'}</dd></dl>`,
        foot: '<button class="btn btn-primary" data-act="closeov">Fermer</button>'
      })
    );
  },
  cancelrdv(el) {
    const a = S.appointments.find((x) => x.id === el.dataset.id);
    openOverlay(
      modal({
        title: 'Annuler ce rendez-vous ?',
        subtitle: `${esc(S.doctors[a.doctorId].nom)} · ${fmtLong(a.date)} à ${a.heure}`,
        alert: true,
        body: '<p class="small muted">Le cabinet verra l\'annulation et le créneau sera libéré.</p>',
        foot: `<button class="btn btn-secondary" data-act="closeov">Garder le RDV</button><button class="btn btn-danger-solid" data-act="docancel" data-id="${a.id}">Confirmer l'annulation</button>`
      })
    );
  },
  async docancel(el) {
    await setAppointmentStatus(el.dataset.id, 'annule');
    closeOverlay();
    rerender();
    toast('Rendez-vous annulé.');
  },
  rebook(el) {
    Object.assign(S.booking, { step: 2, doctorId: el.dataset.doctor, date: null, slot: null });
    navigate('#/p/rdv/nouveau');
  }
};
