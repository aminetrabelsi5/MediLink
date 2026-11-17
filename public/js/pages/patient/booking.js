/* =====================================================================
   pages/patient/booking.js — prise de rendez-vous en 3 étapes
   1. choisir un médecin  2. choisir un créneau libre  3. motif et confirmation
   ===================================================================== */
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { doctorAvatar, emptyState, toast } from '../../components/ui.js';
import { rerender } from '../../core/render.js';
import { api } from '../../services/api.js';
import { emptyBooking, hasAccess, loadData, S } from '../../state.js';
import { SLOTS } from '../../utils/constants.js';
import { cap, esc, fmt, fmtLong, iso, parse, TODAY } from '../../utils/format.js';
import { shareWith } from './documents.js';

const MOTIFS = ['Consultation de suivi', 'Première consultation', "Renouvellement d'ordonnance", "Résultats d'analyses", 'Certificat médical', 'Autre'];

// Les 7 prochains jours ouvrables (pas le dimanche), à partir de demain
function nextDays() {
  const days = [];
  const d = new Date(TODAY);
  d.setDate(d.getDate() + 1);
  while (days.length < 7) {
    if (d.getDay() !== 0) days.push(iso(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

// Créneaux d'une journée ; "taken" = déjà réservé (le serveur envoie la liste des créneaux occupés : busy)
function slotsFor(doctorId, date) {
  const list = parse(date).getDay() === 6 ? SLOTS.slice(0, 7) : SLOTS; // samedi : matin seulement
  const busy = S.doctors[doctorId].busy || [];
  return list.map((h) => ({ h, taken: busy.includes(`${date} ${h}`) }));
}

const footer = (back, next) => `<div class="modal-foot static-foot">${back}${next}</div>`;
const backButton = (step) => `<button class="btn btn-ghost" data-act="bookstep" data-v="${step}">${ic('chevL', 'flip')} Retour</button>`;

function stepDoctor(B) {
  const q = B.q.toLowerCase();
  const doctors = Object.values(S.doctors).filter((d) => !q || (d.nom + d.spec + d.ville).toLowerCase().includes(q));
  return `<div class="card"><div class="card-head"><h2>1. Choisissez un médecin</h2></div><div class="card-body">
      <div class="input-ic">${ic('search')}<input class="input" type="search" placeholder="Nom du médecin ou spécialité" aria-label="Rechercher un médecin" value="${esc(B.q)}" data-act-input="bookq"></div>
      <div class="grid g-2 mt-16" style="gap:12px" role="radiogroup" aria-label="Médecins">${doctors.map((d) => `<button class="doc-card ${B.doctorId === d.id ? 'on' : ''}" role="radio" aria-checked="${B.doctorId === d.id}" data-act="pickdoc" data-id="${d.id}">${doctorAvatar(d.id, '')}<div class="grow"><div class="li-title">${esc(d.nom)}</div><div class="li-sub">${esc(d.spec)} · ${esc(d.ville)}</div>${hasAccess(d.id) ? '<div class="row gap-8 mt-8"><span class="badge b-brand">Déjà consulté</span></div>' : ''}</div></button>`).join('') || emptyState('Aucun médecin trouvé.')}</div>
    </div>${footer('<span></span>', `<button class="btn btn-primary" data-act="bookstep" data-v="2" ${B.doctorId ? '' : 'disabled'}>Continuer ${ic('arrowR', 'flip')}</button>`)}</div>`;
}

function stepSlot(B, doctor, days) {
  const slots = slotsFor(B.doctorId, B.date);
  const slotButtons = (list) =>
    list
      .map(
        (s) =>
          `<button class="slot ${B.slot === s.h ? 'on' : ''}" data-act="pickslot" data-v="${s.h}" aria-pressed="${B.slot === s.h}" ${s.taken ? `disabled aria-label="${s.h} indisponible"` : ''}>${s.h}</button>`
      )
      .join('');
  const morning = slots.filter((s) => s.h < '13');
  const afternoon = slots.filter((s) => s.h > '13');
  return `<div class="card"><div class="card-head"><h2>2. Choisissez un créneau</h2><span class="small muted">${esc(doctor.nom)}</span></div><div class="card-body">
      <div class="lbl" id="lbl-date">Date</div><div class="days mt-8" role="group" aria-labelledby="lbl-date">${days
        .map((x) => {
          const d = parse(x);
          return `<button class="day ${B.date === x ? 'on' : ''}" data-act="pickday" data-v="${x}" aria-pressed="${B.date === x}" aria-label="${fmtLong(x)}"><span>${fmt(d, { weekday: 'short' })}</span><b>${d.getDate()}</b><span>${fmt(d, { month: 'short' })}</span></button>`;
        })
        .join('')}</div>
      <div class="row between mt-24"><div class="lbl">Créneaux disponibles — ${cap(fmtLong(B.date))}</div><span class="xs muted">Durée : 30 min</span></div>
      <div class="xs muted mt-8">Matin</div><div class="slots mt-8">${slotButtons(morning)}</div>
      ${afternoon.length ? `<div class="xs muted mt-16">Après-midi</div><div class="slots mt-8">${slotButtons(afternoon)}</div>` : ''}
    </div>${footer(backButton(1), `<button class="btn btn-primary" data-act="bookstep" data-v="3" ${B.slot ? '' : 'disabled'}>Continuer ${ic('arrowR', 'flip')}</button>`)}</div>`;
}

function stepConfirm(B, doctor) {
  return `<div class="card"><div class="card-head"><h2>3. Motif et confirmation</h2></div><div class="card-body stack gap-16">
      <div class="field"><label for="bm">Motif de la consultation</label><select id="bm" class="input" data-act-change="bookmotif">${MOTIFS.map((m) => `<option ${B.motif === m ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field"><label for="bn">Message pour le médecin <span class="muted" style="font-weight:400">(facultatif)</span></label><textarea id="bn" class="input" maxlength="250" placeholder="Ex. : essoufflement à l'effort depuis une semaine." data-act-input="booknote">${esc(B.note)}</textarea></div>
      <div class="banner info">${ic('shield')}<div><b>Consentement de partage</b><label class="check mt-8"><input type="checkbox" ${B.shareRecent ? 'checked' : ''} data-act-change="bookshare"> Autoriser ${esc(doctor.nom)} à consulter mes 3 documents les plus récents avant le rendez-vous.</label><div class="xs muted mt-4">Vous pourrez modifier ou retirer cette autorisation à tout moment depuis « Partages & consentement ».</div></div></div>
    </div>${footer(backButton(2), `<button class="btn btn-primary" data-act="bookconfirm">${ic('check')} Envoyer la demande</button>`)}</div>`;
}

function stepDone(B, doctor) {
  return `<div class="card card-pad success-card"><span class="ic-box t-mint big-check">${ic('check')}</span>
      <h2 class="mt-16" style="font-size:24px">Demande envoyée !</h2><p class="muted mt-8">Votre demande auprès de ${esc(doctor.nom)} pour le ${fmtLong(B.date)} à ${B.slot} est <b>en attente de confirmation</b> par le cabinet.</p>
      <div class="row mt-24" style="justify-content:center"><a class="btn btn-primary" href="#/p/rdv" data-act="bookreset">Voir mes rendez-vous</a><a class="btn btn-secondary" href="#/p/dashboard" data-act="bookreset">Tableau de bord</a></div></div>`;
}

export function render() {
  const B = S.booking;
  const days = nextDays();
  if (B.doctorId && !S.doctors[B.doctorId]) Object.assign(B, emptyBooking());
  if (B.doctorId && !B.date) B.date = days[0];
  const doctor = B.doctorId ? S.doctors[B.doctorId] : null;
  const body = B.step === 1 ? stepDoctor(B) : B.step === 2 ? stepSlot(B, doctor, days) : B.step === 3 ? stepConfirm(B, doctor) : stepDone(B, doctor);
  const stepLabel = (n, label) =>
    `<div class="st ${B.step === n ? 'on' : B.step > n ? 'done' : ''}" ${B.step === n ? 'aria-current="step"' : ''}><span class="n">${B.step > n ? ic('check') : n}</span>${label}</div>`;

  return appShell(
    'rdv',
    `<nav class="crumbs" aria-label="Fil d'Ariane"><a href="#/p/rdv">Rendez-vous</a>${ic('chevR', 'flip')}<span>Nouveau rendez-vous</span></nav>
    <div class="page-head"><div><h1>Prendre rendez-vous</h1><p>Trois étapes, moins d'une minute.</p></div></div>
    <div class="stepper">${stepLabel(1, 'Médecin')}<span class="st-line"></span>${stepLabel(2, 'Créneau')}<span class="st-line"></span>${stepLabel(3, 'Confirmation')}</div>
    <div class="grid g-main">${body}
      <aside class="card summary-card" style="align-self:start" aria-label="Récapitulatif"><div class="card-head"><h2>Récapitulatif</h2></div><div class="card-body" style="padding-top:6px">
        <div class="sum-row">${ic('steth')}<div><div class="xs muted">Médecin</div><b class="small">${doctor ? esc(doctor.nom) : '—'}</b>${doctor ? `<div class="xs muted">${esc(doctor.spec)}</div>` : ''}</div></div>
        <div class="sum-row">${ic('calendar')}<div><div class="xs muted">Date</div><b class="small">${B.date && B.step > 1 ? cap(fmtLong(B.date)) : '—'}</b></div></div>
        <div class="sum-row">${ic('clock')}<div><div class="xs muted">Heure</div><b class="small">${B.slot || '—'}</b></div></div>
        <div class="sum-row">${ic('pin')}<div><div class="xs muted">Lieu</div><b class="small">${doctor ? esc(doctor.adresse) || '—' : '—'}</b></div></div>
      </div></aside></div>`
  );
}

export const actions = {
  pickdoc(el) {
    Object.assign(S.booking, { doctorId: el.dataset.id, date: null, slot: null });
    rerender();
  },
  pickday(el) {
    Object.assign(S.booking, { date: el.dataset.v, slot: null });
    rerender();
  },
  pickslot(el) {
    S.booking.slot = el.dataset.v;
    rerender();
  },
  bookstep(el) {
    S.booking.step = Number(el.dataset.v);
    rerender();
  },
  async bookconfirm() {
    const B = S.booking;
    try {
      const appointment = await api.appointments.create({ doctorId: B.doctorId, date: B.date, heure: B.slot, motif: B.motif + (B.note ? ' — ' + B.note : '') });
      S.appointments.push(appointment);
    } catch (err) {
      // Ex. : le créneau a été pris entre-temps -> on recharge les créneaux et on revient à l'étape 2
      toast(err.message, true);
      await loadData();
      Object.assign(B, { slot: null, step: 2 });
      return rerender();
    }
    // Consentement : partager les 3 documents les plus récents avec ce médecin
    if (B.shareRecent) {
      const recent = [...S.documents].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      for (const doc of recent) await shareWith(doc, B.doctorId);
    }
    B.step = 4;
    rerender();
    toast('Demande de rendez-vous envoyée.');
  },
  bookreset() {
    S.booking = emptyBooking();
    S.rdvTab = 'avenir';
  }
};

export const inputs = {
  async bookq(el) {
    S.booking.q = el.value;
    const position = el.selectionStart;
    await rerender();
    // Après avoir redessiné la page, on remet le curseur dans le champ de recherche
    const input = document.querySelector('[data-act-input=bookq]');
    input.focus();
    input.setSelectionRange(position, position);
  },
  booknote(el) {
    S.booking.note = el.value;
  }
};

export const changes = {
  bookmotif(el) {
    S.booking.motif = el.value;
  },
  bookshare(el) {
    S.booking.shareRecent = el.checked;
  }
};
