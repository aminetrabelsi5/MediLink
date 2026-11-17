/* =====================================================================
   main.js — point d'entrée du site (chargé par index.html)
   Organisation du code :
     services/   communication avec l'API (un seul fichier : api.js)
     state.js    données de l'application (objet S)
     core/       événements, actions communes, rafraîchissement de la page
     components/ morceaux d'interface réutilisables (en-têtes, fenêtres, avatars…)
     pages/      une page = un fichier (son HTML + ses actions)
     utils/      petites fonctions (dates, validation, traductions…)
   ===================================================================== */
import { startApp } from './router.js';

startApp();
