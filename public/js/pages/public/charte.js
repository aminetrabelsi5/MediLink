/* =====================================================================
   pages/public/charte.js — charte graphique (couleurs, composants, typographie)
   Page rarement visitée : elle est chargée seulement quand on l'ouvre (lazy loading).
   ===================================================================== */
import { ic, logo } from '../../components/icons.js';
import { langSwitch } from '../../components/layout.js';

export function render() {
  const sw = [
    ['Bleu médical', '#1062B8', '#fff', 'Primaire — actions, liens, navigation active'],
    ['Bleu nuit', '#0A2540', '#fff', 'Titres, sections sombres'],
    ['Turquoise santé', '#13A39A', '#0A2540', 'Accent — succès, éléments graphiques'],
    ['Corail alerte', '#E8634F', '#0A2540', 'Alertes, allergies, erreurs'],
    ['Ambre', '#F2A93B', '#0A2540', 'En attente, rappels'],
    ['Dégradé MediLink', 'linear-gradient(135deg,#0B4A85,#1062B8 45%,#0E7C7B)', '#fff', "Bandeaux, appels à l'action"]
  ];
  const neu = [
    ['Encre', '#0F2338'],
    ['Texte secondaire', '#56677A'],
    ['Bordure', '#DDE6F0'],
    ['Fond', '#F3F7FC'],
    ['Bleu 50', '#F3F8FE'],
    ['Blanc', '#FFFFFF']
  ];
  return `<main id="contenu" tabindex="-1" style="background:var(--bg);min-height:100vh;display:block"><div class="container" style="padding-top:36px;padding-bottom:56px;max-width:1240px">
   <div class="row between wrap">${logo()}<div class="row">${langSwitch()}<a class="btn btn-secondary btn-sm" href="#/">Retour au site</a></div></div>
   <h1 class="mt-24" style="font-size:34px">Charte graphique & composants</h1><p class="muted mt-8">Référence visuelle utilisée sur toutes les pages du prototype.</p>
   <section id="ch-colors" class="mt-24"><h2 style="font-size:20px">Couleurs</h2>
     <div class="grid mt-16" style="grid-template-columns:repeat(6,1fr);gap:14px">${sw.map(([n, h, tc, u]) => `<div class="sw-card"><div class="c" style="background:${h};color:${tc}"><span class="hex">${h.startsWith('linear') ? '#1062B8 → #0E7C7B' : h}</span></div><div class="t"><b>${n}</b><span class="muted">${u}</span></div></div>`).join('')}</div>
     <div class="grid mt-16" style="grid-template-columns:repeat(6,1fr);gap:14px">${neu.map(([n, h]) => `<div class="sw-card"><div class="c" style="background:${h};height:54px;color:${['#0F2338', '#56677A'].includes(h) ? '#fff' : '#14262D'}">${h}</div><div class="t"><b>${n}</b></div></div>`).join('')}</div></section>
   <section id="ch-comp" class="mt-24 grid g-2" style="margin-top:32px">
     <div class="card card-pad"><h2 style="font-size:18px">Boutons</h2>
       <div class="row wrap mt-16"><button class="btn btn-primary">${ic('calplus')} Prendre rendez-vous</button><button class="btn btn-secondary">Annuler</button><button class="btn btn-soft">Action douce</button></div>
       <div class="row wrap mt-12"><button class="btn btn-ghost">${ic('share')} Partager</button><button class="btn btn-success btn-sm">${ic('check')} Confirmer</button><button class="btn btn-danger btn-sm">Retirer l'accès</button><button class="btn btn-primary btn-sm" disabled>Désactivé</button></div>
       <h2 style="font-size:18px" class="mt-24">Badges de statut</h2>
       <div class="row wrap mt-12 gap-8"><span class="badge dot b-success">Confirmé</span><span class="badge dot b-warn">En attente</span><span class="badge dot b-danger">Annulé</span><span class="badge dot b-neutral">Terminé</span><span class="badge b-info">Nouveau</span><span class="badge b-brand">Asthme</span><span class="badge b-neutral">${ic('lock')} Privé</span></div>
       <h2 style="font-size:18px" class="mt-24">Icônes (trait 1,8 px, angles arrondis)</h2>
       <div class="row wrap mt-12 gap-8">${['home', 'folder', 'calendar', 'user', 'users', 'steth', 'flask', 'scan', 'rx', 'clipboard', 'share', 'shield', 'lock', 'bell', 'history', 'syringe', 'upload', 'search'].map((n) => `<span class="ic-box t-brand" title="${n}">${ic(n)}</span>`).join('')}</div>
     </div>
     <div class="card card-pad"><h2 style="font-size:18px">Formulaires</h2>
       <div class="stack gap-12 mt-16"><div class="field"><label for="ch-mail">Adresse e-mail</label><div class="input-ic">${ic('mail')}<input id="ch-mail" class="input" placeholder="vous@exemple.tn"></div><span class="hint">Texte d'aide sous le champ.</span></div>
       <div class="field"><label for="ch-err">Champ en erreur</label><input id="ch-err" class="input err" aria-invalid="true" value="salma@"><span class="err-msg">Adresse e-mail invalide.</span></div>
       <div class="row between"><label class="check"><input type="checkbox" checked> Case à cocher</label><label class="row gap-8 small"><span class="switch"><input type="checkbox" checked aria-label="Interrupteur"><span></span></span> Interrupteur</label><div class="seg"><button class="on">Liste</button><button>Grille</button></div></div></div>
       <h2 style="font-size:18px" class="mt-24">Cartes</h2>
       <div class="grid g-2 mt-12"><div class="card kpi"><span class="k-ic t-brand">${ic('folder')}</span><div><div class="k-val">12</div><div class="k-lbl">Documents</div></div></div><div class="card"><div class="list-item"><span class="doc-ic cat-analyse">${ic('flask')}</span><div class="grow"><div class="li-title">Bilan sanguin</div><div class="li-sub">Analyse · 28 oct.</div></div></div></div></div>
     </div>
   </section>
   <section id="ch-type" class="card card-pad mt-24" style="margin-top:24px"><h2 style="font-size:18px">Typographie</h2>
     <div class="grid g-2 mt-16"><div><div class="xs muted">TITRES — Plus Jakarta Sans, Bold, interlettrage −2 %</div><div style="font-family:var(--font-display);font-weight:700;font-size:40px;color:var(--brand-900);letter-spacing:-.03em;line-height:1.1">Votre dossier médical</div><div style="font-family:var(--font-display);font-weight:700;font-size:24px;color:var(--brand-900)">Titre de section — 24 px</div><div style="font-family:var(--font-display);font-weight:600;font-size:16px;color:var(--brand-900)">Titre de carte — 16 px</div></div>
     <div><div class="xs muted">TEXTE — Inter Regular / Medium / SemiBold</div><p style="font-size:15px;margin-top:6px">Corps de texte 15 px, interligne 1,55 : MediLink centralise vos analyses, radios, ordonnances et rendez-vous.</p><p class="small muted mt-8">Texte secondaire 13 px — métadonnées, dates, sources.</p><p class="mt-12" lang="ar" dir="rtl" style="font-family:var(--font-ar);font-size:17px">ملفك الطبي، أخيرًا في مكان واحد — Noto Sans Arabic</p></div></div></section>
  </div></main>`;
}
