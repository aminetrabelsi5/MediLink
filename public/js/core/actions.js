/* =====================================================================
   core/actions.js — actions communes à tout le site
   (langue, menu mobile, fenêtres, déconnexion, connexion…)
   ===================================================================== */
import { ic } from '../components/icons.js';
import { closeOverlay, toast } from '../components/ui.js';
import { api, setToken } from '../services/api.js';
import { clearData, homeOf, loadData, S } from '../state.js';
import { navigate, rerender } from './render.js';

// Connexion : le serveur vérifie le mot de passe et renvoie un jeton qu'on garde
export async function logIn(email, password) {
  const { token, user } = await api.auth.login(email, password);
  setToken(token);
  await loadData();
  navigate(homeOf());
  toast(`Connexion réussie. Bonjour ${user.prenom} !`);
}

// Change le statut d'un rendez-vous (patient : annuler ; médecin : confirmer, refuser…)
export async function setAppointmentStatus(id, statut) {
  const updated = await api.appointments.setStatus(id, statut);
  Object.assign(
    S.appointments.find((a) => a.id === id),
    updated
  );
  return updated;
}

// Enregistre des modifications du profil et met l'écran à jour
export async function saveProfile(data) {
  S.me = await api.users.update(data);
  rerender();
  toast('Informations enregistrées.');
}

export const actions = {
  lang(el) {
    S.lang = el.dataset.v;
    rerender();
  },
  menu() {
    S.menuOpen = !S.menuOpen;
    rerender();
  },
  // Fermer une fenêtre : clic sur le fond grisé ou sur un bouton "Fermer"
  closeov(el, e) {
    if (e.target === el || el.tagName === 'BUTTON' || el.tagName === 'A') closeOverlay();
  },
  closeovr() {
    closeOverlay();
    rerender();
  },
  togglepw(el) {
    const input = document.getElementById(el.dataset.target);
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    el.setAttribute('aria-pressed', String(show));
    el.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
    el.innerHTML = ic(show ? 'eyeoff' : 'eye');
  },
  async logout() {
    try {
      await api.auth.logout();
    } catch {
      /* même si le serveur ne répond pas, on se déconnecte localement */
    }
    setToken(null);
    clearData();
    navigate('#/');
    toast('Vous êtes déconnecté(e).');
  },
  print: () => window.print(),
  // Lien "Aller au contenu" : on déplace le focus sans changer l'adresse (qui sert au routeur)
  skip(el, e) {
    e.preventDefault();
    document.getElementById('contenu')?.focus();
  }
};
