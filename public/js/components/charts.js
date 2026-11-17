/* =====================================================================
   components/charts.js — petits graphiques en HTML/CSS (sans bibliothèque)
   - barres horizontales : documents du coffre-fort par catégorie (patient)
   - colonnes : rendez-vous de la semaine (médecin)
   Chaque barre affiche une info-bulle au survol ou au focus clavier,
   et un tableau caché permet aux lecteurs d'écran de lire les données.
   ===================================================================== */
import { esc } from '../utils/format.js';
import { ic } from './icons.js';

// Petit tableau invisible à l'écran, lu par les lecteurs d'écran
const srTable = (caption, headers, rows) =>
  `<table class="sr"><caption>${esc(caption)}</caption><thead><tr>${headers.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
   <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/* Barres horizontales
   rows : [{ key, label, icon, value, tip }] — "action" = action lancée au clic (ex. filtrer le coffre-fort) */
export function barList({ title, rows, unit, action }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<div class="chart-bars" role="group" aria-label="${esc(title)}">
    ${rows
      .map(
        (r) => `<button class="bar-row" data-act="${action}" data-v="${r.key}" data-tip="${esc(r.tip)}" aria-label="${esc(r.tip)}">
          <span class="bar-label">${ic(r.icon)}${esc(r.label)}</span>
          <span class="bar-track" aria-hidden="true"><span class="bar-fill" style="--w:${(r.value / max) * 100}%"></span></span>
          <span class="bar-value">${r.value}</span></button>`
      )
      .join('')}
    ${srTable(
      title,
      ['Catégorie', unit],
      rows.map((r) => [r.label, r.value])
    )}
  </div>`;
}

/* Colonnes (une par jour)
   days : [{ short, long, value, tip, isToday }] */
export function columnChart({ title, days }) {
  const max = Math.max(1, ...days.map((d) => d.value));
  return `<div class="chart-cols" role="group" aria-label="${esc(title)}">
    <div class="cols-plot">
      ${days
        .map(
          (d) => `<div class="col ${d.isToday ? 'today' : ''}" tabindex="0" data-tip="${esc(d.tip)}" aria-label="${esc(d.tip)}">
            <span class="col-value">${d.value}</span>
            <span class="col-bar" style="--h:${Math.max(d.value ? 6 : 0, (d.value / max) * 100)}%"></span></div>`
        )
        .join('')}
    </div>
    <div class="cols-axis" aria-hidden="true">${days.map((d) => `<span class="${d.isToday ? 'today' : ''}">${esc(d.short)}${d.isToday ? "<b>Aujourd'hui</b>" : ''}</span>`).join('')}</div>
    ${srTable(
      title,
      ['Jour', 'Rendez-vous'],
      days.map((d) => [d.long, d.value])
    )}
  </div>`;
}
