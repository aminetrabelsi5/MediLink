# MediLink Tunisie — Projet Web, Objectif 4



MediLink est une plateforme de **suivi médical partagé** entre patients et médecins.
Chacun crée son compte. Le patient importe ses documents médicaux (analyses, radios, ordonnances,
comptes rendus), prend ses rendez-vous en ligne et **décide quels médecins peuvent voir quels documents**.
Le médecin confirme les demandes de rendez-vous, consulte les documents partagés et rédige des notes
de consultation et des ordonnances, qui arrivent directement dans le dossier du patient.

**Objectif 4** : version quasi finale — vraie base de données relationnelle (SQLite), API REST
avec Express, frontend organisé en modules avec chargement à la demande, états de chargement,
animations, accessibilité, ESLint/Prettier et tests automatiques.

---

## 1. Installation et lancement

**Prérequis :** [Node.js](https://nodejs.org) **22.13 ou plus** (vérifier avec `node -v`). Aucune base de
données à installer : SQLite est intégré à Node.js.

```bash
cd MediLink
npm install             # installe les dépendances (Express, CORS, compression + outils de développement)
cp .env.example .env    # crée la configuration (sous Windows : copy .env.example .env)
npm start               # crée la base (si besoin) et lance le site : http://localhost:3000
```

**Premier lancement :** la base de données est **vide** (aucun compte de test). Ouvrez le site,
cliquez sur « Créer un compte » et créez au moins un compte **médecin** puis un compte **patient**.

| Commande | Rôle |
|---|---|
| `npm start` | lance le serveur (API + site) |
| `npm run dev` | lance le serveur et le redémarre à chaque modification du code |
| `npm run reset` | **vide** toute la base (comptes, documents, RDV, messages) et les fichiers importés — demande de taper `OUI` (ou `npm run reset -- --yes`) |
| `npm test` | lance les 39 tests automatiques de l'API (sur une base temporaire, la vraie base n'est pas touchée) |
| `npm run lint` | vérifie le code avec ESLint |
| `npm run format` | met en forme le code avec Prettier |

### Variables d'environnement (`.env`)

| Variable | Défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | port du serveur |
| `NODE_ENV` | `development` | en `production`, les fichiers du site sont mis en cache 7 jours |
| `DB_FILE` | `server/data/medilink.db` | fichier de la base SQLite |
| `UPLOAD_DIR` | `server/data/uploads` | dossier des fichiers importés |
| `CORS_ORIGINS` | `http://localhost:3000` | sites autorisés à appeler l'API (séparés par des virgules) |
| `SESSION_DAYS` | `7` | durée de validité d'une connexion |
| `MAX_UPLOAD_MB` | `10` | taille maximale d'un fichier importé |
| `APP_URL` | `http://localhost:3000` | adresse publique du site (utilisée dans le lien de réinitialisation envoyé par e-mail) |
| `AUTH_RATE_LIMIT` | `10` | tentatives autorisées par 15 min et par adresse IP (connexion, inscription, mot de passe oublié, contact) |
| `TRUST_PROXY` | `0` | `1` si le site est derrière un proxy (hébergeur) pour lire la vraie adresse IP |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | vide | serveur d'envoi d'e-mails. **Vide = les e-mails sont affichés dans la console du serveur** (pratique en local) |
| `MAIL_FROM` | `MediLink <no-reply@medilink.tn>` | expéditeur des e-mails |
| `CONTACT_EMAIL` | vide | si rempli, chaque message du formulaire de contact est aussi envoyé à cette adresse |

### Scénario de démonstration conseillé

1. Créer un compte **médecin** (spécialité, n° d'ordre, adresse du cabinet), puis se déconnecter.
2. Créer un compte **patient** → importer une image ou un PDF → l'aperçu s'affiche → le partager avec le médecin → prendre un rendez-vous.
3. Se connecter en **médecin** → le patient apparaît → confirmer le RDV → ouvrir le document → écrire une note et une ordonnance.
4. Revenir sur le compte patient → RDV « Confirmé », note et ordonnance dans l'historique et le coffre-fort.
5. **Mot de passe oublié** : se déconnecter → « Mot de passe oublié ? » → saisir l'e-mail → le lien apparaît dans la
   console du serveur (ou arrive par e-mail si SMTP est configuré) → l'ouvrir → choisir un nouveau mot de passe.

---

## 2. Choix techniques

| Partie | Technologie | Pourquoi |
|---|---|---|
| Frontend | HTML, CSS, **JavaScript moderne (modules ES)**, sans framework | Continuité avec les objectifs 2 et 3 ; chaque fichier importe explicitement ce qu'il utilise (`import` / `export`), ce qui rend le code facile à suivre. |
| Navigation | Routeur maison basé sur le `#` de l'adresse | Application « une seule page », pas de rechargement entre les pages. |
| Backend | **Node.js + Express 5** | Le framework web le plus utilisé avec Node : routes claires, middlewares. |
| Base de données | **SQLite** (module `node:sqlite` intégré à Node.js) | Vraie base relationnelle (tables, clés étrangères, transactions) dans un simple fichier : rien à installer. |
| Sécurité | mots de passe hachés (scrypt + sel), jetons de session qui expirent, contrôle des droits côté serveur, limitation des tentatives (anti force brute), CORS, en-têtes de sécurité (CSP…) | Chaque utilisateur ne voit que ses données. |
| Qualité | ESLint, Prettier, tests automatiques avec `node:test` | Code homogène et vérifié. |

Dépendances : `express`, `cors`, `compression`, `nodemailer` (e-mails), `motion` (animations) — et en développement : `eslint`, `prettier`.

---

## 3. Architecture du backend

```
Navigateur ──HTTP──► Express (server/app.js)
                       │  1. sécurité, compression, CORS, lecture du JSON
                       │  2. route   (routes/*.js)       : lit la requête, vérifie les données
                       │  3. middleware auth             : qui est connecté ? a-t-il le bon rôle ?
                       │  4. modèle  (models/*.js)       : requêtes SQL
                       ▼
                    SQLite (server/data/medilink.db) + fichiers (server/data/uploads/)
```

Une requête suit toujours le même chemin. Exemple : **le patient importe un document**

1. le navigateur envoie `POST /api/documents` avec le jeton `Authorization: Bearer …` ;
2. `requireAuth` retrouve l'utilisateur grâce au jeton (table `sessions`), `requireRole('patient')` vérifie son rôle ;
3. la route vérifie le titre, la catégorie, la date, le format et la taille du fichier ;
4. `utils/files.js` enregistre le fichier sur le disque sous un nom aléatoire ;
5. `documentModel.createDocument()` insère la ligne dans `documents` (+ `document_shares`) dans une **transaction** ;
6. la réponse JSON contient le document créé ; en cas d'erreur, `middleware/errors.js` renvoie `{ "error": "message" }` avec le bon code (400, 401, 403, 404, 409…).

```
server/
├── index.js            # démarrage (npm start)
├── app.js              # création de l'application Express et branchement des routes
├── config.js           # lecture du fichier .env
├── db/
│   ├── schema.sql      # création des tables
│   ├── database.js     # connexion SQLite + transactions
│   └── reset.js        # vider la base (npm run reset)
├── models/             # une "table" = un modèle : toutes les requêtes SQL sont ici
├── routes/             # les URL de l'API, la validation et les règles d'accès
├── middleware/         # auth.js (connexion / rôle), errors.js (erreurs), rateLimit.js (anti force brute)
└── utils/              # mots de passe, fichiers, validation, erreurs HTTP, mailer.js (e-mails)
```

### Base de données (12 tables)

| Table | Contenu | Relations |
|---|---|---|
| `users` | patients **et** médecins (colonne `role`) | — |
| `sessions` | jetons de connexion + date d'expiration | → `users` |
| `doctor_hours` | horaires du cabinet | → `users` (médecin) |
| `documents` | documents du coffre-fort (le fichier est sur le disque) | → `users` (patient), → `prescriptions` |
| `document_shares` | partage d'un document avec un médecin | **plusieurs à plusieurs** documents ↔ médecins |
| `access` | médecins autorisés par un patient | patient ↔ médecin (unique) |
| `appointments` | rendez-vous et leur statut | → patient, → médecin ; index unique : un seul RDV actif par créneau |
| `reminders` | rappels du patient | → patient |
| `notes` | notes de consultation | → patient, → médecin |
| `prescriptions` / `prescription_items` | ordonnance et ses médicaments | **un à plusieurs** |
| `messages` | formulaire de contact | — |
| `password_resets` | liens de réinitialisation (seule l'empreinte SHA-256 du jeton est stockée, valable 30 min, usage unique) | → `users` |

Toutes les clés étrangères utilisent `ON DELETE CASCADE` : supprimer un compte supprime automatiquement
toutes ses données.

---

## 4. Liste des routes de l'API

🔓 public · 👤 connecté · 🩺 médecin · 🧑 patient

| Méthode | URL | Rôle | Accès |
|---|---|---|---|
| POST | `/api/auth/register` | créer un compte | 🔓 |
| POST | `/api/auth/login` | se connecter (renvoie un jeton) | 🔓 |
| POST | `/api/auth/logout` | se déconnecter | 👤 |
| POST | `/api/auth/forgot-password` | demander un lien de réinitialisation (même réponse que l'e-mail existe ou non) | 🔓 |
| POST | `/api/auth/reset-password` | choisir un nouveau mot de passe avec le lien (ferme toutes les sessions ouvertes) | 🔓 |
| GET | `/api/auth/me` | son profil | 👤 |
| PUT | `/api/users/me` | modifier son profil | 👤 |
| PUT | `/api/users/me/password` | changer de mot de passe | 👤 |
| DELETE | `/api/users/me` | supprimer son compte (avec mot de passe) | 👤 |
| GET | `/api/doctors` | liste des médecins + créneaux déjà pris | 👤 |
| PUT | `/api/doctors/me/hours` | modifier les horaires du cabinet | 🩺 |
| GET | `/api/patients` | patients suivis par le médecin | 🩺 |
| GET | `/api/documents` | ses documents (patient) / documents partagés avec lui (médecin) | 👤 |
| POST | `/api/documents` | importer un document avec son fichier | 🧑 |
| GET | `/api/documents/:id/file` | télécharger le fichier | propriétaire ou médecin autorisé |
| PUT | `/api/documents/:id` | modifier titre, catégorie, date, source | 🧑 propriétaire |
| PUT | `/api/documents/:id/shares` | choisir les médecins qui voient le document | 🧑 propriétaire |
| DELETE | `/api/documents/:id` | supprimer le document et son fichier | 🧑 propriétaire |
| GET | `/api/appointments` | ses rendez-vous | 👤 |
| POST | `/api/appointments` | demander un rendez-vous | 🧑 |
| PATCH | `/api/appointments/:id` | changer le statut (patient : annuler ; médecin : confirmer, refuser, annuler, terminer) | 👤 concerné |
| GET / POST | `/api/reminders` | lister / créer des rappels | 🧑 |
| PUT / DELETE | `/api/reminders/:id` | modifier / supprimer un rappel | 🧑 propriétaire |
| GET / POST | `/api/access` | médecins autorisés / autoriser un médecin | 🧑 |
| DELETE | `/api/access/:doctorId` | retirer l'accès (et tous les partages) | 🧑 |
| GET | `/api/notes` | notes de consultation | 👤 |
| POST | `/api/notes` | écrire une note | 🩺 qui suit le patient |
| PUT / DELETE | `/api/notes/:id` | modifier / supprimer sa note | 🩺 auteur |
| GET | `/api/prescriptions` | ordonnances | 👤 |
| POST | `/api/prescriptions` | rédiger une ordonnance (ajoutée au coffre-fort du patient) | 🩺 qui suit le patient |
| POST | `/api/messages` | formulaire de contact | 🔓 |
| GET | `/api/health` | état du serveur et de la base (surveillance) | 🔓 |

Les routes de connexion, inscription, mot de passe oublié et contact sont **limitées** (`AUTH_RATE_LIMIT` essais / 15 min / IP) :
au-delà, réponse `429` avec l'en-tête `Retry-After`.

---

## 5. Architecture du frontend

```
public/
├── index.html            # page unique : squelette de chargement, lien d'évitement, <script type="module">
├── assets/              # favicon + images/ (photos WebP en 2 tailles)
├── css/style.css         # charte graphique (variables), composants, responsive, animations
└── js/
    ├── main.js           # point d'entrée
    ├── router.js         # navigation, pages protégées, chargement à la demande
    ├── state.js          # données de l'application (objet S) + loadData()
    ├── services/api.js   # TOUTES les requêtes vers l'API (un seul endroit)
    ├── core/             # gestion centralisée des événements, actions communes
    ├── components/       # éléments réutilisables : en-têtes, menu, fenêtres, avatars, panneau document,
    │                     #   photos (media.js), graphiques (charts.js)…
    ├── pages/
    │   ├── public/       # accueil, à propos, contact, légal, charte, 404
    │   ├── auth/         # connexion, inscription, mot de passe oublié
    │   ├── patient/      # tableau de bord, coffre-fort, RDV, prise de RDV, profil, partages, rappels
    │   └── doctor/       # tableau de bord, patients, dossier patient, agenda, profil
    └── utils/            # dates, validation, traductions, constantes, animations (motion.js)
```

**Principe d'une page** : chaque fichier de `pages/` exporte une fonction `render()` qui renvoie le HTML,
et ses propres actions (`actions`, `forms`…). Dans le HTML, un bouton porte `data-act="nomAction"` ;
`core/events.js` contient un seul écouteur de clics qui appelle la bonne action. Si l'action fait une requête,
le bouton affiche automatiquement un indicateur de chargement.

**Chargement à la demande (code splitting)** : un visiteur ne télécharge que les pages publiques.
Le code de l'espace patient (`pages/patient/`) ou médecin (`pages/doctor/`) n'est chargé qu'après la connexion,
avec `import()` dynamique (`router.js`). La page « Charte graphique » est aussi chargée seulement à l'ouverture.

---

## 6. Fonctionnalités

**Pages publiques** : accueil, à propos, contact (enregistré en base), mentions légales, charte graphique, 404,
inscription patient/médecin (indicateur de force du mot de passe), connexion, mot de passe oublié avec **lien de réinitialisation par e-mail**, menu mobile, FR / العربية.

**Espace patient** : tableau de bord ; coffre-fort avec **CRUD complet** des documents (import de vrais fichiers
PDF/JPG/PNG par clic ou glisser-déposer, aperçu, téléchargement, modification, suppression, recherche, filtres) ;
partage document par document ; prise de rendez-vous en 3 étapes avec les vrais créneaux libres ; annulation ;
profil, informations médicales et historique calculé ; rappels (CRUD) ; changement de mot de passe ; suppression du compte.

**Espace médecin** : tableau de bord ; liste des patients (recherche, étiquettes) ; dossier patient avec documents
partagés, **notes de consultation (créer / modifier / supprimer)** et ordonnances (imprimables) ; agenda de la semaine
(confirmer, refuser, annuler, marquer terminé) ; horaires du cabinet ; profil ; sécurité du compte.

**Expérience utilisateur** : squelette de chargement au démarrage, barre de progression pendant les chargements,
indicateur dans les boutons pendant les envois, messages de succès et d'erreur, états vides avec action proposée,
fenêtres de confirmation avant suppression, animations légères (apparition des pages, fenêtres, notifications,
sections de l'accueil) désactivées si l'utilisateur préfère réduire les animations.

**Accessibilité** : lien « Aller au contenu », focus déplacé sur le contenu à chaque changement de page,
titre de l'onglet mis à jour, fenêtres accessibles au clavier (Échap, focus gardé dans la fenêtre puis restauré),
erreurs annoncées (`role="alert"`, `aria-invalid`), labels sur tous les champs, `aria-current`, `aria-pressed`,
`aria-expanded`, contrastes vérifiés (WCAG AA).

**Performance** : compression gzip (ex. CSS 43 Ko → 10 Ko), chargement à la demande du code, préconnexion aux polices
(`display=swap`), icônes en SVG dans le code (aucune image à télécharger), aperçus de fichiers en `loading="lazy"`,
cache des fichiers en production.

---

## 7. Design « santé numérique »

**Identité visuelle** : bleu médical `#1062B8` (actions), turquoise `#13A39A` (accent), bleu nuit `#0A2540`
(sections sombres), fonds bleu très clair et dégradés bleu → turquoise. Titres en *Plus Jakarta Sans*, texte en *Inter*.
Toutes les couleurs sont des variables CSS (`:root` dans `style.css`) : changer une variable change tout le site.
Les couleurs des graphiques ont été validées (contraste, lisibilité pour les daltoniens).

**Décors liés au thème** (aucun décor « gratuit ») : croix médicales en filigrane, tracé d'**électrocardiogramme**
avec une impulsion qui le parcourt (accueil, bandeaux, connexion), halos bleu/turquoise qui dérivent lentement,
grille de points et halo sur la section sécurité, anneau dégradé autour de l'illustration d'accueil.

**Illustration de l'accueil** : dessin SVG plat, sans personne (`public/images/hero-illustration.svg` : dossier médical,
document, croix médicale, calendrier), aux couleurs `#0F6E77`, `#E7F2F3`, `#D6ECEE` et blanc.

**Photos** : 6 photos médicales réelles (consultation, poste de travail du médecin,
confiance/soin), choisies pour illustrer les vraies fonctions de MediLink. Optimisées en **WebP**, chacune en 2 tailles
(`srcset` : un téléphone télécharge la petite), avec largeur/hauteur fixées (aucun saut de mise en page) et chargement
différé sous la ligne de flottaison. Photos : [Unsplash](https://unsplash.com) (licence Unsplash, usage libre).

**Animations** :
- CSS : entrée du haut de page en cascade, cartes « aperçu » qui flottent, reflet sur les boutons, survol des cartes,
  ouverture des fenêtres, barres des graphiques qui se remplissent, point « en attente » qui pulse ;
- bibliothèque **[motion](https://motion.dev)** (`utils/motion.js`) : apparition des sections au défilement (en cascade)
  et **compteurs animés** des tableaux de bord. Elle est servie par notre serveur (`/vendor/motion.js`) et chargée
  **après** l'affichage : elle ne ralentit jamais le démarrage, et sans elle le contenu reste visible ;
- tout s'arrête si l'utilisateur a activé « réduire les animations » dans son système.

**Fond animé des espaces patient et médecin** (`components/medicalBackground.js`, composant *AnimatedMedicalBackground*) :
5 couches de vagues bleu/turquoise dessinées en SVG qui défilent à des vitesses et dans des sens différents tout en
montant et descendant doucement, halos lumineux, reflet qui traverse l'écran, croix médicales et particules qui flottent.
- Même composant pour les deux espaces ; seules les couleurs changent (CSS) : **patient** plus clair et apaisant,
  **médecin** bleu plus profond.
- Vagues sans couture : chaque vague est dessinée sur 2 périodes et décalée d'exactement une période en boucle.
- Créé **une seule fois** en dehors de la page : quand on navigue ou qu'une action redessine la page, l'animation continue sans repartir de zéro.
- Léger : seules les propriétés `transform` et `opacity` sont animées (prises en charge par la carte graphique).
  Mesure dans Chrome : ≈ 0,2 % de temps processeur sur le fil principal, tableau de bord affiché. Moins d'éléments sur mobile.
- Immobile si « réduire les animations » est activé ; masqué à l'impression ; ignoré par les lecteurs d'écran.

**Visualisation de données** : patient — documents du coffre-fort par catégorie (clic = coffre-fort filtré) ;
médecin — rendez-vous de la semaine par jour (aujourd'hui mis en évidence). Info-bulle au survol et au clavier,
tableau caché pour les lecteurs d'écran.

**Pourquoi pas Framer Motion, Lucide React, AOS, GSAP ou Swiper ?** Le site n'utilise pas React : Framer Motion et
Lucide React ne s'appliquent pas. `motion` est la version de Framer Motion pour JavaScript classique. Les icônes SVG
existantes forment déjà un jeu cohérent ; AOS ferait double emploi avec `motion` ; aucun effet ne nécessite GSAP ;
aucun contenu réel ne justifie un carrousel.

---

## 8. Tests réalisés et résultats

| Test | Résultat |
|---|---|
| `npm test` — **39 tests automatiques** dans 2 fichiers (inscription, connexion, sessions, mot de passe oublié et réinitialisation (lien à usage unique), limitation des tentatives (429), CRUD documents avec fichiers, droits d'accès entre patients et médecins, créneaux déjà pris, transitions de statut, notes, ordonnances, rappels, accès, profil, mot de passe, suppression de compte, CORS, JSON invalide, routes inconnues) | ✅ 39 / 39 |
| Scénario complet dans Chrome (**62 vérifications**) : toutes les pages, formulaires (vides puis remplis), import d'une vraie image, aperçu, modification, partage, prise de RDV, rappels, puis côté médecin confirmation, notes (créer/modifier/supprimer), ordonnance, horaires, agenda ; retour patient ; retrait d'accès ; suppression de document et de compte ; clavier (Échap, Tab) ; chargement à la demande | ✅ 62 / 62, aucune erreur JavaScript |
| Scénario final dans Chrome **depuis une base vide** (17 vérifications) : aucun compte de démonstration sur la page de connexion, inscription d'un médecin et d'une patiente, import et partage, RDV, mot de passe oublié → lien reçu → nouveau mot de passe → lien réutilisé refusé → connexion, confirmation du RDV, note, ordonnance, contact, suppression des comptes | ✅ 17 / 17 |
| Aperçu d'un PDF (avec la politique de sécurité CSP active) | ✅ |
| Affichage sans défilement horizontal en 375 px (mobile) et 820 px (tablette) sur 5 pages, et en 1366 px | ✅ |
| Audit d'accessibilité automatique (noms des boutons, labels, alt, ids, ordre des titres, contrastes y compris sur les dégradés) sur 20 pages | ✅ |
| Performance de l'accueil sans cache (avec photos) : premier affichage ≈ 0,6 s, plus grand élément ≈ 0,7 s, décalage de mise en page (CLS) = 0, 373 Ko transférés | ✅ |
| Animations : la bibliothèque se charge après l'affichage, les compteurs atteignent la vraie valeur ; avec « réduire les animations », rien n'est animé et la bibliothèque n'est pas téléchargée ; aucun contenu ne reste invisible | ✅ |
| `npm run lint` (ESLint) et `npm run format:check` (Prettier) | ✅ aucune erreur |

**Lighthouse** : ouvrir le site dans Chrome → `F12` → onglet **Lighthouse** → « Analyze page load ».
**Navigateurs** : testé sur Chrome (moteur Chromium, comme Edge). À vérifier aussi sur Firefox et Safari.

---

## 9. Limites (choix assumés pour un projet universitaire)

- Sans serveur SMTP configuré dans `.env`, les e-mails (lien de réinitialisation, copie des messages de contact) sont affichés dans la console du serveur au lieu d'être envoyés.
- La limitation des tentatives est gardée en mémoire : elle repart de zéro au redémarrage du serveur.
- Le site fonctionne en HTTP sur `localhost` ; en ligne, il faudrait l'héberger en HTTPS.
- SQLite convient très bien à ce projet ; pour beaucoup d'utilisateurs simultanés, on passerait à PostgreSQL (le code SQL des modèles changerait peu).
- La traduction arabe couvre surtout l'accueil et la navigation.
- Les médecins n'ont pas de photo de profil (la fonction n'existe pas) : leurs cartes affichent leurs initiales, sans photo inventée.
