/* =====================================================================
   api.test.js — tests automatiques de l'API (commande : npm test)
   Utilise le lanceur de tests intégré à Node.js (node:test), sans dépendance.
   Les tests tournent sur une base TEMPORAIRE vide : ils créent leurs propres
   comptes. La vraie base n'est jamais modifiée.
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';

// 1) Base et dossier de fichiers temporaires, AVANT de charger le serveur (config.js lit ces variables)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medilink-test-'));
process.env.DB_FILE = path.join(tmpDir, 'test.db');
process.env.UPLOAD_DIR = path.join(tmpDir, 'uploads');
process.env.AUTH_RATE_LIMIT = '1000'; // pas de blocage anti-force brute ici (testé dans rateLimit.test.js)
process.env.SMTP_HOST = ''; // aucun e-mail réellement envoyé pendant les tests

const { createApp } = await import('../server/app.js');
const { db } = await import('../server/db/database.js');
const { resetDatabase } = await import('../server/db/reset.js');
const { createResetToken } = await import('../server/models/passwordResetModel.js');

let server, baseUrl;
const PASSWORD = 'Secret123';

// Petite fonction pour appeler l'API
async function api(method, url, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(baseUrl + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const isJson = (res.headers.get('content-type') || '').includes('json');
  return { status: res.status, body: isJson ? await res.json() : await res.text(), headers: res.headers };
}
// Crée un compte et renvoie { token, id }
async function register(role, email, extra = {}) {
  const r = await api('POST', '/api/auth/register', { body: { role, prenom: 'Test', nom: email.split('@')[0], email, password: PASSWORD, ...extra } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return { token: r.body.token, id: r.body.user.id };
}
const login = async (email, password = PASSWORD) => (await api('POST', '/api/auth/login', { body: { email, password } })).body.token;

// Un petit fichier PNG encodé en base64 (comme l'envoie le navigateur)
const PNG = 'data:image/png;base64,' + Buffer.from('\x89PNG\r\n\x1a\nfake-image').toString('base64');
// Une date dans N jours (jamais un dimanche : le cabinet est fermé)
const inDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Comptes utilisés par les tests
const U = {};

before(async () => {
  resetDatabase();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
  U.patient = await register('patient', 'patient@test.tn', { naissance: '1990-05-12' });
  U.patient2 = await register('patient', 'patient2@test.tn');
  U.doctor = await register('medecin', 'doctor@test.tn', { spec: 'Médecine générale' });
  U.doctor2 = await register('medecin', 'doctor2@test.tn', { spec: 'Cardiologie' });
});
after(() => {
  server.close();
  db.close(); // on ferme la base avant de supprimer le dossier temporaire (obligatoire sous Windows)
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Serveur', () => {
  test('GET /api/health répond', async () => {
    const r = await api('GET', '/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.body.database, 'ok');
  });
});

describe('Authentification', () => {
  test('refuse une route protégée sans jeton (401)', async () => {
    assert.equal((await api('GET', '/api/documents')).status, 401);
  });
  test('refuse un mauvais mot de passe (401)', async () => {
    assert.equal((await api('POST', '/api/auth/login', { body: { email: 'patient@test.tn', password: 'faux' } })).status, 401);
  });
  test("refuse un mot de passe faible à l'inscription (400)", async () => {
    const r = await api('POST', '/api/auth/register', { body: { role: 'patient', prenom: 'A', nom: 'B', email: 'a@b.tn', password: 'abc' } });
    assert.equal(r.status, 400);
  });
  test('inscription, profil, e-mail en double (insensible à la casse), déconnexion', async () => {
    const r = await api('POST', '/api/auth/register', { body: { role: 'patient', prenom: 'Nadia', nom: 'Test', email: 'Nadia@Test.tn', password: PASSWORD } });
    assert.equal(r.status, 201);
    assert.equal(r.body.user.email, 'nadia@test.tn');
    assert.equal(r.body.user.password_hash, undefined, 'le hash ne doit jamais être renvoyé');
    assert.equal((await api('GET', '/api/auth/me', { token: r.body.token })).body.prenom, 'Nadia');
    const dup = await api('POST', '/api/auth/register', { body: { role: 'patient', prenom: 'N', nom: 'T', email: 'nadia@test.tn', password: PASSWORD } });
    assert.equal(dup.status, 409);
    await api('POST', '/api/auth/logout', { token: r.body.token });
    assert.equal((await api('GET', '/api/auth/me', { token: r.body.token })).status, 401);
  });
});

describe('Mot de passe oublié', () => {
  test('même réponse que le compte existe ou non', async () => {
    const known = await api('POST', '/api/auth/forgot-password', { body: { email: 'patient2@test.tn' } });
    const unknown = await api('POST', '/api/auth/forgot-password', { body: { email: 'personne@test.tn' } });
    assert.equal(known.status, 200);
    assert.deepEqual(known.body, unknown.body);
  });
  test('réinitialisation avec un jeton valide, usage unique, anciennes sessions fermées', async () => {
    const oldToken = await login('patient2@test.tn');
    const { token } = createResetToken(U.patient2.id); // le jeton que la personne recevrait par e-mail
    assert.equal((await api('POST', '/api/auth/reset-password', { body: { token, password: 'faible' } })).status, 400);
    assert.equal((await api('POST', '/api/auth/reset-password', { body: { token, password: 'Nouveau123' } })).status, 200);
    assert.equal((await api('POST', '/api/auth/reset-password', { body: { token, password: 'Encore123' } })).status, 400, "le lien ne sert qu'une fois");
    assert.equal((await api('GET', '/api/auth/me', { token: oldToken })).status, 401, 'les anciennes sessions sont fermées');
    assert.ok(await login('patient2@test.tn', 'Nouveau123'));
    U.patient2.token = await login('patient2@test.tn', 'Nouveau123');
  });
  test('jeton inventé refusé', async () => {
    assert.equal((await api('POST', '/api/auth/reset-password', { body: { token: 'abc', password: 'Nouveau123' } })).status, 400);
  });
});

describe('Documents (CRUD + fichiers + droits)', () => {
  let docId;
  test('création refusée sans fichier ou avec un mauvais format', async () => {
    assert.equal((await api('POST', '/api/documents', { token: U.patient.token, body: { titre: 'X', categorie: 'analyse', date: '2026-01-01' } })).status, 400);
    const exe = await api('POST', '/api/documents', {
      token: U.patient.token,
      body: { titre: 'X', categorie: 'analyse', date: '2026-01-01', fileName: 'a.exe', fileData: PNG }
    });
    assert.equal(exe.status, 400);
  });
  test('création avec un fichier PNG, puis lecture', async () => {
    const r = await api('POST', '/api/documents', {
      token: U.patient.token,
      body: { titre: 'Radio test', categorie: 'radio', date: '2026-01-01', fileName: 'scan.png', fileData: PNG }
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.hasFile, true);
    docId = r.body.id;
    const list = await api('GET', '/api/documents', { token: U.patient.token });
    assert.equal(list.body.length, 1);
  });
  test('le propriétaire télécharge le fichier', async () => {
    const r = await api('GET', `/api/documents/${docId}/file`, { token: U.patient.token });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /image\/png/);
  });
  test('un autre patient et un médecin non autorisé ne voient pas le fichier', async () => {
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: U.patient2.token })).status, 404);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: U.doctor.token })).status, 404);
  });
  test('partage avec un médecin : lui seul y a accès (et reçoit l’accès au dossier)', async () => {
    const r = await api('PUT', `/api/documents/${docId}/shares`, { token: U.patient.token, body: { share: [U.doctor.id] } });
    assert.deepEqual(r.body.share, [U.doctor.id]);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: U.doctor.token })).status, 200);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: U.doctor2.token })).status, 404);
    const access = await api('GET', '/api/access', { token: U.patient.token });
    assert.ok(access.body.some((a) => a.doctorId === U.doctor.id));
  });
  test('modification des informations', async () => {
    const r = await api('PUT', `/api/documents/${docId}`, {
      token: U.patient.token,
      body: { titre: 'Radio modifiée', categorie: 'radio', date: '2026-02-02', source: 'Clinique' }
    });
    assert.equal(r.body.titre, 'Radio modifiée');
  });
  test('un médecin ne peut pas supprimer un document (403)', async () => {
    assert.equal((await api('DELETE', `/api/documents/${docId}`, { token: U.doctor.token })).status, 403);
  });
  test('suppression par le propriétaire', async () => {
    assert.equal((await api('DELETE', `/api/documents/${docId}`, { token: U.patient.token })).status, 200);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: U.patient.token })).status, 404);
  });
});

describe('Rendez-vous', () => {
  let rdvId;
  const date = inDays(30);
  test('la liste des médecins contient les comptes médecins', async () => {
    const r = await api('GET', '/api/doctors', { token: U.patient.token });
    assert.deepEqual(r.body.map((d) => d.id).sort(), [U.doctor.id, U.doctor2.id].sort());
  });
  test('refuse une date passée', async () => {
    const r = await api('POST', '/api/appointments', { token: U.patient.token, body: { doctorId: U.doctor.id, date: '2020-01-06', heure: '09:00' } });
    assert.equal(r.status, 400);
  });
  test('création : statut "attente" imposé par le serveur', async () => {
    const r = await api('POST', '/api/appointments', {
      token: U.patient.token,
      body: { doctorId: U.doctor.id, date, heure: '09:00', motif: 'Test', statut: 'confirme' }
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.statut, 'attente');
    rdvId = r.body.id;
  });
  test('refuse un créneau déjà réservé (409)', async () => {
    const r = await api('POST', '/api/appointments', { token: U.patient2.token, body: { doctorId: U.doctor.id, date, heure: '09:00' } });
    assert.equal(r.status, 409);
  });
  test('le patient ne peut pas confirmer lui-même', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: U.patient.token, body: { statut: 'confirme' } })).status, 400);
  });
  test('le médecin voit le patient et confirme le RDV', async () => {
    const patients = await api('GET', '/api/patients', { token: U.doctor.token });
    assert.ok(patients.body.some((p) => p.id === U.patient.id));
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: U.doctor.token, body: { statut: 'confirme' } })).body.statut, 'confirme');
    const list = (await api('GET', '/api/appointments', { token: U.patient.token })).body;
    assert.equal(list.find((a) => a.id === rdvId).statut, 'confirme');
  });
  test('un autre médecin ne peut pas toucher ce RDV', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: U.doctor2.token, body: { statut: 'annule' } })).status, 404);
  });
  test('le patient annule', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: U.patient.token, body: { statut: 'annule' } })).body.statut, 'annule');
  });
});

describe('Notes, ordonnances, rappels, accès', () => {
  test('un patient ne peut pas écrire de note (403)', async () => {
    assert.equal((await api('POST', '/api/notes', { token: U.patient.token, body: { patientId: U.patient.id, motif: 'x' } })).status, 403);
  });
  test('un médecin qui ne suit pas le patient est refusé (403)', async () => {
    assert.equal((await api('POST', '/api/notes', { token: U.doctor2.token, body: { patientId: U.patient.id, motif: 'x' } })).status, 403);
  });
  test('note : création, modification, suppression', async () => {
    const created = await api('POST', '/api/notes', { token: U.doctor.token, body: { patientId: U.patient.id, motif: 'Contrôle', diagnostic: 'RAS' } });
    assert.equal(created.status, 201);
    const id = created.body.id;
    assert.equal((await api('PUT', `/api/notes/${id}`, { token: U.doctor.token, body: { motif: 'Contrôle modifié' } })).body.motif, 'Contrôle modifié');
    assert.ok(
      (await api('GET', '/api/notes', { token: U.patient.token })).body.some((n) => n.id === id),
      'le patient voit la note'
    );
    assert.equal((await api('DELETE', `/api/notes/${id}`, { token: U.doctor.token })).status, 200);
  });
  test('ordonnance avec ses lignes + document créé dans le coffre-fort du patient', async () => {
    const r = await api('POST', '/api/prescriptions', {
      token: U.doctor.token,
      body: { patientId: U.patient.id, items: [{ medicament: 'Doliprane 1 g', posologie: '3/jour', duree: '5 jours' }] }
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.items.length, 1);
    const docs = (await api('GET', '/api/documents', { token: U.patient.token })).body;
    assert.ok(docs.some((d) => d.prescriptionId === r.body.id));
  });
  test('rappels : CRUD complet', async () => {
    const c = await api('POST', '/api/reminders', { token: U.patient.token, body: { type: 'med', titre: 'Vitamine D', detail: '08:00' } });
    assert.equal(c.status, 201);
    assert.equal((await api('PUT', `/api/reminders/${c.body.id}`, { token: U.patient.token, body: { actif: false } })).body.actif, false);
    assert.equal((await api('DELETE', `/api/reminders/${c.body.id}`, { token: U.patient.token })).status, 200);
    assert.equal((await api('PUT', `/api/reminders/${c.body.id}`, { token: U.patient.token, body: { actif: true } })).status, 404);
  });
  test('accès : autoriser puis retirer un médecin', async () => {
    assert.equal((await api('POST', '/api/access', { token: U.patient.token, body: { doctorId: U.doctor2.id } })).status, 201);
    assert.equal((await api('POST', '/api/access', { token: U.patient.token, body: { doctorId: U.doctor2.id } })).status, 409);
    assert.equal((await api('DELETE', `/api/access/${U.doctor2.id}`, { token: U.patient.token })).status, 200);
  });
  test('horaires du cabinet modifiables par le médecin', async () => {
    const r = await api('PUT', '/api/doctors/me/hours', { token: U.doctor.token, body: { horaires: [{ jour: 'Lun – Ven', heures: '09:00 – 17:00' }] } });
    assert.equal(r.status, 200);
    assert.equal(r.body[0].heures, '09:00 – 17:00');
  });
});

describe('Compte utilisateur', () => {
  test('profil : rôle non modifiable, listes nettoyées, e-mail déjà pris refusé', async () => {
    const r = await api('PUT', '/api/users/me', { token: U.patient.token, body: { role: 'medecin', ville: 'Sfax', allergies: ['Pénicilline', ''] } });
    assert.equal(r.body.role, 'patient');
    assert.equal(r.body.ville, 'Sfax');
    assert.deepEqual(r.body.allergies, ['Pénicilline']);
    assert.equal((await api('PUT', '/api/users/me', { token: U.patient.token, body: { email: 'doctor@test.tn' } })).status, 409);
  });
  test('changement de mot de passe puis suppression du compte (et de ses données)', async () => {
    const { token } = await register('medecin', 'temp@test.tn');
    assert.equal((await api('PUT', '/api/users/me/password', { token, body: { currentPassword: 'mauvais', newPassword: 'Nouveau123' } })).status, 400);
    assert.equal((await api('PUT', '/api/users/me/password', { token, body: { currentPassword: PASSWORD, newPassword: 'Nouveau123' } })).status, 200);
    assert.ok(await login('temp@test.tn', 'Nouveau123'));
    assert.equal((await api('DELETE', '/api/users/me', { token, body: { password: 'Nouveau123' } })).status, 200);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: 'temp@test.tn', password: 'Nouveau123' } })).status, 401);
  });
});

describe('Divers', () => {
  test('formulaire de contact : validation et enregistrement', async () => {
    assert.equal((await api('POST', '/api/messages', { body: { nom: 'A' } })).status, 400);
    assert.equal((await api('POST', '/api/messages', { body: { nom: 'Amine', email: 'a@b.tn', message: 'Bonjour, ceci est un test.' } })).status, 201);
  });
  test('route inconnue -> 404 JSON', async () => {
    const r = await api('GET', '/api/nimporte');
    assert.equal(r.status, 404);
    assert.ok(r.body.error);
  });
  test('JSON invalide -> 400', async () => {
    const res = await fetch(baseUrl + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
    assert.equal(res.status, 400);
  });
  test('CORS : origine autorisée acceptée, autre origine ignorée', async () => {
    const ok = await fetch(baseUrl + '/api/messages', {
      method: 'OPTIONS',
      headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'POST' }
    });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:3000');
    const ko = await fetch(baseUrl + '/api/messages', {
      method: 'OPTIONS',
      headers: { Origin: 'https://site-pirate.com', 'Access-Control-Request-Method': 'POST' }
    });
    assert.equal(ko.headers.get('access-control-allow-origin'), null);
  });
  test("la base de données n'est pas accessible depuis le navigateur", async () => {
    assert.notEqual((await fetch(baseUrl + '/../server/data/medilink.db')).status, 200);
  });
});
