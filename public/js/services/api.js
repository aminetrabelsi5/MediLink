/* =====================================================================
   services/api.js — TOUTES les communications avec le serveur passent par ici
   Après la connexion, le serveur donne un "jeton" (token). On le garde dans le
   navigateur (localStorage) et on l'envoie avec chaque requête pour prouver qui on est.
   ===================================================================== */
const API_URL = '/api';
const TOKEN_KEY = 'medilink-token';

// Lecture / écriture du jeton (try/catch : le stockage peut être bloqué par le navigateur)
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible : la session durera le temps de l'onglet */
  }
}

// Envoie une requête HTTP et renvoie le JSON de la réponse (ou lève une erreur avec le message du serveur)
async function request(method, url, data) {
  const options = { method, headers: { 'Content-Type': 'application/json' } };
  const token = getToken();
  if (token) options.headers.Authorization = 'Bearer ' + token;
  if (data) options.body = JSON.stringify(data);

  let response;
  try {
    response = await fetch(API_URL + url, options);
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifiez votre connexion.');
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(json.error || 'Erreur du serveur (' + response.status + ')');
    error.status = response.status;
    throw error;
  }
  return json;
}

const get = (url) => request('GET', url);
const post = (url, data) => request('POST', url, data);
const put = (url, data) => request('PUT', url, data);
const patch = (url, data) => request('PATCH', url, data);
const del = (url, data) => request('DELETE', url, data);
const enc = encodeURIComponent;

// Une entrée par ressource de l'API REST (voir README : liste des routes)
export const api = {
  auth: {
    register: (data) => post('/auth/register', data),
    login: (email, password) => post('/auth/login', { email, password }),
    logout: () => post('/auth/logout'),
    forgotPassword: (email) => post('/auth/forgot-password', { email }),
    resetPassword: (token, password) => post('/auth/reset-password', { token, password }),
    me: () => get('/auth/me')
  },
  users: {
    update: (data) => put('/users/me', data),
    changePassword: (currentPassword, newPassword) => put('/users/me/password', { currentPassword, newPassword }),
    remove: (password) => del('/users/me', { password })
  },
  doctors: {
    list: () => get('/doctors'),
    updateHours: (horaires) => put('/doctors/me/hours', { horaires })
  },
  patients: {
    list: () => get('/patients')
  },
  documents: {
    list: () => get('/documents'),
    create: (data) => post('/documents', data),
    update: (id, data) => put(`/documents/${enc(id)}`, data),
    setShares: (id, share) => put(`/documents/${enc(id)}/shares`, { share }),
    remove: (id) => del(`/documents/${enc(id)}`),
    // Le fichier n'est pas du JSON : on le récupère sous forme de "Blob"
    async file(id) {
      const response = await fetch(`${API_URL}/documents/${enc(id)}/file`, { headers: { Authorization: 'Bearer ' + getToken() } });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || 'Fichier indisponible.');
      return response.blob();
    }
  },
  appointments: {
    list: () => get('/appointments'),
    create: (data) => post('/appointments', data),
    setStatus: (id, statut) => patch(`/appointments/${enc(id)}`, { statut })
  },
  reminders: {
    list: () => get('/reminders'),
    create: (data) => post('/reminders', data),
    update: (id, data) => put(`/reminders/${enc(id)}`, data),
    remove: (id) => del(`/reminders/${enc(id)}`)
  },
  access: {
    list: () => get('/access'),
    grant: (doctorId) => post('/access', { doctorId }),
    revoke: (doctorId) => del(`/access/${enc(doctorId)}`)
  },
  notes: {
    list: () => get('/notes'),
    create: (data) => post('/notes', data),
    update: (id, data) => put(`/notes/${enc(id)}`, data),
    remove: (id) => del(`/notes/${enc(id)}`)
  },
  prescriptions: {
    list: () => get('/prescriptions'),
    create: (data) => post('/prescriptions', data)
  },
  messages: {
    send: (data) => post('/messages', data)
  }
};
