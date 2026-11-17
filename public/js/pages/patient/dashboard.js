/* =====================================================================
   pages/patient/dashboard.js — tableau de bord du patient
   ===================================================================== */
import { barList } from '../../components/charts.js';
import { ic } from '../../components/icons.js';
import { appShell } from '../../components/layout.js';
import { ecgLine } from '../../components/media.js';
import { dateTile, doctorAvatar, emptyState, statusBadge, toast } from '../../components/ui.js';
import { navigate } from '../../core/render.js';
import { S } from '../../state.js';
import { CATS, REMINDER_TYPES } from '../../utils/constants.js';
import { cap, esc, fmt, fmtLong, listOrDash, TODAY } from '../../utils/format.js';
import { t } from '../../utils/i18n.js';
import { upcomingAppointments } from './appointments.js';

function nextAppointmentCard(next) {
  if (!next) return emptyState('Aucun rendez-vous à venir.', '', `<a class="btn btn-primary btn-sm" href="#/p/rdv/nouveau">Prendre rendez-vous</a>`);
  const doctor = S.doctors[next.doctorId];
  return `<div class="card-body"><div class="next-rdv">${dateTile(next.date)}
      <div class="grow"><div class="row gap-8 wrap"><b style="font-size:16px">${esc(doctor.nom)}</b>${statusBadge(next.statut)}</div>
        <div class="muted small mt-4">${esc(doctor.spec)} · ${esc(doctor.adresse)}</div>
        <div class="row gap-16 mt-8 small wrap" style="color:var(--ink-2)"><span class="row gap-4">${ic('clock')} ${cap(fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long' }))} · ${next.heure}</span><span class="row gap-4">${ic('clipboard')} ${esc(next.motif)}</span></div></div></div>
    <div class="row wrap mt-16 gap-8"><button class="btn btn-secondary btn-sm" data-act="rdvdetail" data-id="${next.id}">${t('Détails')}</button><button class="btn btn-danger btn-sm" data-act="cancelrdv" data-id="${next.id}" style="margin-inline-start:auto">Annuler</button></div></div>`;
}

// Graphique : nombre de documents du coffre-fort par catégorie (clic = coffre-fort filtré sur la catégorie)
function vaultChart() {
  if (!S.documents.length) return '';
  const rows = Object.entries(CATS).map(([key, c]) => {
    const docs = S.documents.filter((d) => d.categorie === key);
    const shared = docs.filter((d) => d.share.length).length;
    return { key, label: c.l, icon: c.ic, value: docs.length, tip: `${c.l} : ${docs.length} document(s), dont ${shared} partagé(s)` };
  });
  return `<section class="card" aria-labelledby="h-chart" data-animate><div class="card-head"><h2 id="h-chart">Mon coffre-fort par catégorie</h2><span class="xs muted">${S.documents.length} documents</span></div>
    <div class="card-body">${barList({ title: 'Documents par catégorie', rows, unit: 'Documents', action: 'chartfilter' })}</div></section>`;
}

export function render() {
  const upcoming = upcomingAppointments();
  const authorized = S.access.map((a) => a.doctorId).filter((id) => S.doctors[id]);
  const activeReminders = S.reminders.filter((r) => r.actif);
  const recentDocs = [...S.documents].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const kpis = [
    ['folder', 't-brand', S.documents.length, t('Documents'), '#/p/documents'],
    ['calendar', 't-mint', upcoming.length, t('RDV à venir'), '#/p/rdv'],
    ['share', 't-sky', authorized.length, t('Médecins autorisés'), '#/p/partages'],
    ['bell', 't-amber', activeReminders.length, t('Rappels actifs'), '#/p/rappels']
  ];

  return appShell(
    'dashboard',
    `<div class="welcome">${ecgLine('welcome-ecg')}<div><h1 class="welcome-title">${t('Bonjour')} ${esc(S.me.prenom)}</h1><p>${S.lang === 'ar' ? t("Votre santé du jour en un coup d'œil.") : cap(fmtLong(TODAY)) + ' · ' + t("Votre santé du jour en un coup d'œil.")}</p></div>
     <div class="row wrap"><a class="btn btn-white" href="#/p/documents?upload=1">${ic('upload')} ${t('Importer un document')}</a><a class="btn btn-translucent" href="#/p/rdv/nouveau">${ic('calplus')} ${t('Prendre rendez-vous')}</a></div></div>
   <div class="grid g-4 kpis mt-24" data-animate="group">
     ${kpis.map(([icon, color, value, label, href]) => `<a class="card kpi" href="${href}"><span class="k-ic ${color}">${ic(icon)}</span><div><div class="k-val" data-count="${value}">${value}</div><div class="k-lbl">${label}</div></div></a>`).join('')}
   </div>
   <div class="grid g-main mt-24">
     <div class="stack gap-20">
       <section class="card" aria-labelledby="h-next"><div class="card-head"><h2 id="h-next">${t('Prochain rendez-vous')}</h2><a class="small" href="#/p/rdv"><b>${t('Voir tout')}</b></a></div>
         ${nextAppointmentCard(upcoming[0])}
       </section>
       ${vaultChart()}
       <section class="card" aria-labelledby="h-docs"><div class="card-head"><h2 id="h-docs">${t('Documents récents')}</h2><a class="small" href="#/p/documents"><b>${t('Voir tout')}</b></a></div>
         ${recentDocs.map((d) => `<div class="list-item click" data-act="opendoc" data-id="${d.id}" role="button" tabindex="0"><span class="doc-ic cat-${d.categorie}">${ic(CATS[d.categorie].ic)}</span><div class="grow"><div class="li-title">${esc(d.titre)}</div><div class="li-sub">${CATS[d.categorie].s} · ${fmt(d.date)} · ${esc(d.source)}</div></div>${d.share.length ? `<div class="av-stack hide-m">${d.share.map((id) => doctorAvatar(id)).join('')}</div>` : '<span class="badge b-neutral hide-m">Privé</span>'}${ic('chevR', 'flip')}</div>`).join('') || emptyState('Votre coffre-fort est vide.', '', '<a class="btn btn-primary btn-sm" href="#/p/documents?upload=1">Importer un document</a>')}
       </section>
     </div>
     <div class="stack gap-20">
       <section class="card" aria-labelledby="h-rem"><div class="card-head"><h2 id="h-rem">${t('Rappels du jour')}</h2><a class="small" href="#/p/rappels"><b>${t('Gérer')}</b></a></div>
         ${
           activeReminders
             .slice(0, 3)
             .map(
               (r) =>
                 `<div class="list-item"><span class="ic-box ${REMINDER_TYPES[r.type][1]}">${ic(REMINDER_TYPES[r.type][0])}</span><div class="grow"><div class="li-title">${esc(r.titre)}</div><div class="li-sub">${esc(r.detail)}</div></div><button class="btn btn-soft btn-sm" data-act="donerap" aria-label="Marquer « ${esc(r.titre)} » comme fait">Fait</button></div>`
             )
             .join('') || emptyState('Aucun rappel actif.')
         }
       </section>
       <section class="card" aria-labelledby="h-docs2"><div class="card-head"><h2 id="h-docs2">${t('Mes médecins')}</h2><a class="small" href="#/p/partages"><b>${t('Accès')}</b></a></div>
         ${
           authorized
             .map((id) => {
               const d = S.doctors[id];
               const n = S.documents.filter((x) => x.share.includes(id)).length;
               return `<div class="list-item">${doctorAvatar(id, '')}<div class="grow"><div class="li-title">${esc(d.nom)}</div><div class="li-sub">${esc(d.spec)} · ${n} ${t('documents partagés')}</div></div><span class="badge b-success dot">Autorisé</span></div>`;
             })
             .join('') || emptyState('Aucun médecin autorisé.')
         }
       </section>
       <section class="card card-pad"><div class="row"><span class="ic-box t-coral">${ic('alert')}</span><div><b class="small">Informations vitales</b><div class="small muted">Groupe ${esc(S.me.groupe) || 'non renseigné'} · Allergies : <b class="text-danger">${listOrDash(S.me.allergies)}</b></div><a class="small" href="#/p/profil" data-act="proftab" data-v="medical">Compléter mes informations médicales</a></div></div></section>
     </div>
   </div>`
  );
}

export const actions = {
  // Clic sur une barre du graphique : ouvre le coffre-fort filtré sur cette catégorie
  chartfilter(el) {
    S.docFilter = el.dataset.v;
    navigate('#/p/documents');
  },
  // "Fait" sur un rappel du jour : simple confirmation visuelle
  donerap(el) {
    el.outerHTML = `<span class="badge b-success">${ic('check')} Fait</span>`;
    toast('Prise enregistrée. Bravo !');
  }
};
