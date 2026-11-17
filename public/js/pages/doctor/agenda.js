/* =====================================================================
   pages/doctor/agenda.js — agenda de la semaine + horaires du cabinet
   Chaque RDV est placé dans la grille selon son heure (position calculée en pixels).
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { avatar, closeOverlay, emptyState, modal, openOverlay, statusBadge, toast } from '../../components/ui.js';
import { rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { S } from '../../state.js';
import { markInvalid, showError } from '../../utils/dom.js';
import { cap, esc, fmt, fmtLong, iso, listOrDash, parse, TODAY } from '../../utils/format.js';
import { requestItem } from './dashboard.js';
import { patientName, pendingRequests, sharedDocumentsOf, sortedAppointments } from './helpers.js';

const FIRST_HOUR = 8;
const LAST_HOUR = 18;
const ROW_HEIGHT = 72; // hauteur d'une heure en pixels

// Lundi de la semaine affichée (offset = nombre de semaines avant/après aujourd'hui)
function weekStart(offset) {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return d;
}

function dayColumn(date) {
  const isToday = date === iso(TODAY);
  const events = sortedAppointments().filter((a) => a.date === date && !['refuse', 'annule'].includes(a.statut));
  const blocks = events.map((a) => {
    const [h, m] = a.heure.split(':').map(Number);
    const top = (h - FIRST_HOUR + m / 60) * ROW_HEIGHT;
    const height = Math.max((a.duree / 60) * ROW_HEIGHT - 3, 24);
    return `<div class="ev ${a.statut}" style="top:${top}px;height:${height}px" data-act="evdetail" data-id="${a.id}" role="button" tabindex="0" aria-label="${a.heure}, ${esc(patientName(a.patientId))}, ${esc(a.motif)}">
      <b>${a.heure} · ${esc(patientName(a.patientId))}</b>${height > 34 ? `<span>${esc(a.motif)}</span>` : ''}</div>`;
  });
  const now = new Date();
  const nowHour = now.getHours() + now.getMinutes() / 60; // ligne rouge = heure actuelle
  const nowLine =
    isToday && nowHour >= FIRST_HOUR && nowHour <= LAST_HOUR
      ? `<div class="now-line" style="top:${(nowHour - FIRST_HOUR) * ROW_HEIGHT}px" aria-hidden="true"></div>`
      : '';
  return `<div class="cal-col ${isToday ? 'today' : ''}" style="height:${(LAST_HOUR - FIRST_HOUR) * ROW_HEIGHT}px">${blocks.join('')}${nowLine}</div>`;
}

export function render() {
  const start = weekStart(S.weekOffset);
  const days = [...Array(6)].map((_, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return iso(d);
  });
  const end = parse(days[5]);
  const pending = pendingRequests();
  const hours = [...Array(LAST_HOUR - FIRST_HOUR)].map((_, i) => `<div>${String(FIRST_HOUR + i).padStart(2, '0')}:00</div>`).join('');

  return appShell(
    'agenda',
    `<div class="page-head"><div><h1>Agenda & rendez-vous</h1><p>Les demandes des patients arrivent ici : confirmez-les ou refusez-les.</p></div>
     <div class="row wrap"><button class="btn btn-primary" data-act="dispo">${ic('sliders')} Mes horaires</button></div></div>
   <div class="grid g-main agenda-grid">
     <section class="card" style="min-width:0;overflow:hidden" aria-label="Agenda de la semaine">
       <div class="row wrap between" style="padding:14px 18px;gap:12px"><div class="row gap-8">
         <button class="btn btn-secondary btn-icon btn-sm" data-act="week" data-v="-1" aria-label="Semaine précédente">${ic('chevL', 'flip')}</button>
         <button class="btn btn-secondary btn-sm" data-act="week" data-v="0">Aujourd'hui</button>
         <button class="btn btn-secondary btn-icon btn-sm" data-act="week" data-v="1" aria-label="Semaine suivante">${ic('chevR', 'flip')}</button>
         <b style="margin-inline-start:6px" aria-live="polite">${start.getDate()} – ${fmt(end, { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
         <span class="small muted">Vue semaine</span></div>
       <div class="tbl-wrap"><div style="min-width:720px">
         <div class="cal"><div class="cal-h" style="border-inline-start:0"></div>${days
           .map((x) => {
             const d = parse(x);
             return `<div class="cal-h ${x === iso(TODAY) ? 'today' : ''}">${fmt(d, { weekday: 'short' })}<b>${d.getDate()}</b></div>`;
           })
           .join('')}</div>
         <div class="cal" style="border-top:0"><div class="cal-hours" aria-hidden="true">${hours}</div>${days.map(dayColumn).join('')}</div></div></div>
       <div class="row between wrap" style="padding:12px 18px;border-top:1px solid var(--line)"><div class="legend"><span><i class="lg-confirme"></i>Confirmé</span><span><i class="lg-attente"></i>En attente</span><span><i class="lg-termine"></i>Terminé</span></div><span class="xs muted">Cliquez sur un rendez-vous pour le gérer</span></div>
     </section>
     <aside class="stack gap-20">
       <section class="card" aria-labelledby="h-pending"><div class="card-head"><h2 id="h-pending">Demandes en attente</h2><span class="badge b-warn">${pending.length}</span></div>
         ${pending.map((a) => requestItem(a, { weekday: 'long', day: 'numeric', month: 'short' })).join('') || emptyState('Aucune demande en attente.')}
       </section>
       <section class="card card-pad"><h2 class="card-title">Horaires du cabinet</h2><dl class="kv mt-12" style="margin:12px 0 0">${(S.me.horaires || []).map((h) => `<dt>${esc(h.jour)}</dt><dd class="normal">${esc(h.heures)}</dd>`).join('')}</dl>
         <button class="btn btn-soft btn-sm mt-16" data-act="dispo">${ic('edit')} Modifier</button></section>
     </aside>
   </div>`
  );
}

export const actions = {
  week(el) {
    const v = Number(el.dataset.v);
    S.weekOffset = v === 0 ? 0 : S.weekOffset + v;
    rerender();
  },
  // Fenêtre "détails" d'un RDV avec les boutons adaptés à son statut
  evdetail(el) {
    const a = S.appointments.find((x) => x.id === el.dataset.id);
    const p = S.patients[a.patientId] || { nom: 'Patient', allergies: [] };
    const canFinish = a.statut === 'confirme' && a.date <= iso(TODAY);
    openOverlay(
      modal({
        title: 'Rendez-vous — ' + esc(p.nom),
        subtitle: cap(fmtLong(a.date)) + ' · ' + a.heure + ' (' + a.duree + ' min)',
        body: `<div class="row">${avatar(p.nom, p.color, 'lg')}<div class="grow"><b>${esc(p.nom)}</b><div class="small muted">${[p.age != null ? p.age + ' ans' : '', p.tel].filter(Boolean).map(esc).join(' · ')}</div></div>${statusBadge(a.statut)}</div>
          <dl class="kv mt-16"><dt>Motif</dt><dd>${esc(a.motif)}</dd><dt>Allergies</dt><dd>${listOrDash(p.allergies)}</dd><dt>Documents partagés</dt><dd>${sharedDocumentsOf(a.patientId).length}</dd></dl>`,
        foot: `${['attente', 'confirme'].includes(a.statut) ? `<button class="btn btn-danger" data-act="refuse" data-id="${a.id}">${a.statut === 'attente' ? 'Refuser' : 'Annuler le RDV'}</button>` : '<span></span>'}
          <div class="row gap-8"><a class="btn btn-secondary" href="#/m/patients/${a.patientId}" data-act="closeov">Ouvrir le dossier</a>
          ${a.statut === 'attente' ? `<button class="btn btn-success" data-act="confirm" data-id="${a.id}">${ic('check')} Confirmer</button>` : ''}
          ${canFinish ? `<button class="btn btn-success" data-act="finish" data-id="${a.id}">${ic('check')} Terminé</button>` : ''}</div>`
      })
    );
    document.querySelector('#overlay-root .modal-foot').style.justifyContent = 'space-between';
  },
  // Horaires du cabinet : un champ texte par ligne
  dispo() {
    openOverlay(
      modal({
        title: 'Horaires du cabinet',
        subtitle: 'Ces horaires sont affichés dans votre agenda.',
        body: `<form class="stack gap-12" data-form="hours" id="hoursform" novalidate>${S.me.horaires.map((h, i) => `<div class="field"><label for="hr-${i}">${esc(h.jour)}</label><input id="hr-${i}" class="input" value="${esc(h.heures)}"></div>`).join('')}<span class="err-msg hide" id="hr-err"></span></form>`,
        foot: '<button class="btn btn-secondary" data-act="closeov">Annuler</button><button class="btn btn-primary" type="submit" form="hoursform">Enregistrer</button>'
      })
    );
  }
};

export const forms = {
  async hours() {
    const horaires = S.me.horaires.map((h, i) => ({ jour: h.jour, heures: document.getElementById('hr-' + i).value.trim() || 'Fermé' }));
    horaires.forEach((_, i) => markInvalid('hr-' + i, false));
    try {
      S.me.horaires = await api.doctors.updateHours(horaires);
    } catch (err) {
      return showError('hr-err', err.message);
    }
    closeOverlay();
    rerender();
    toast('Horaires mis à jour.');
  }
};
