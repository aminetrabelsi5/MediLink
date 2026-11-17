/* =====================================================================
   api.test.js — tests automatiques de l'API (commande : npm test)
   Utilise le lanceur de tests intégré à Node.js (node:test), sans dépendance.
   Les tests tournent sur une base TEMPORAIRE : la vraie base n'est jamais modifiée.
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

const { createApp } = await import('../server/app.js');
const { seedDatabase } = await import('../server/db/seed.js');
const { db } = await import('../server/db/database.js');

let server, baseUrl;

// Petite fonction pour appeler l'API
async function api(method, url, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch(baseUrl + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const isJson = (res.headers.get('content-type') || '').includes('json');
  return { status: res.status, body: isJson ? await res.json() : await res.text(), headers: res.headers };
}
const login = async (email, password = 'Demo1234') => (await api('POST', '/api/auth/login', { body: { email, password } })).body.token;

// Un petit fichier PNG encodé en base64 (comme l'envoie le navigateur)
const PNG = 'data:image/png;base64,' + Buffer.from('\x89PNG\r\n\x1a\nfake-image').toString('base64');
const tomorrowPlus = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1); // pas de dimanche
  return d.toISOString().slice(0, 10);
};

before(async () => {
  seedDatabase();
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});
after(() => {
  server.close();
  db.close(); // on ferme la base avant de supprimer le dossier temporaire (obligatoire sous Windows)
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('Authentification', () => {
  test('refuse une route protégée sans jeton (401)', async () => {
    const r = await api('GET', '/api/documents');
    assert.equal(r.status, 401);
  });
  test('refuse un mauvais mot de passe (401)', async () => {
    const r = await api('POST', '/api/auth/login', { body: { email: 'salma.benali@exemple.tn', password: 'faux' } });
    assert.equal(r.status, 401);
  });
  test("refuse un mot de passe faible à l'inscription (400)", async () => {
    const r = await api('POST', '/api/auth/register', { body: { role: 'patient', prenom: 'A', nom: 'B', email: 'a@b.tn', password: 'abc' } });
    assert.equal(r.status, 400);
  });
  test('inscription, profil, e-mail en double, déconnexion', async () => {
    const r = await api('POST', '/api/auth/register', {
      body: { role: 'patient', prenom: 'Nadia', nom: 'Test', email: 'Nadia@Test.tn', password: 'Secret123' }
    });
    assert.equal(r.status, 201);
    assert.ok(r.body.token);
    assert.equal(r.body.user.email, 'nadia@test.tn');
    assert.equal(r.body.user.password_hash, undefined, 'le hash ne doit jamais être renvoyé');

    const me = await api('GET', '/api/auth/me', { token: r.body.token });
    assert.equal(me.body.prenom, 'Nadia');

    const dup = await api('POST', '/api/auth/register', { body: { role: 'patient', prenom: 'N', nom: 'T', email: 'nadia@test.tn', password: 'Secret123' } });
    assert.equal(dup.status, 409);

    await api('POST', '/api/auth/logout', { token: r.body.token });
    assert.equal((await api('GET', '/api/auth/me', { token: r.body.token })).status, 401);
  });
});

describe('Documents (CRUD + fichiers + droits)', () => {
  let salma, karim, leila, docId;
  before(async () => {
    salma = await login('salma.benali@exemple.tn');
    karim = await login('karim.haddad@exemple.tn');
    leila = await login('leila.mansour@exemple.tn');
  });

  test('lecture : le patient voit ses 12 documents', async () => {
    const r = await api('GET', '/api/documents', { token: salma });
    assert.equal(r.status, 200);
    assert.equal(r.body.length, 12);
  });
  test('création refusée sans fichier ou avec un mauvais format', async () => {
    const noFile = await api('POST', '/api/documents', { token: salma, body: { titre: 'X', categorie: 'analyse', date: '2026-01-01' } });
    assert.equal(noFile.status, 400);
    const exe = await api('POST', '/api/documents', {
      token: salma,
      body: { titre: 'X', categorie: 'analyse', date: '2026-01-01', fileName: 'a.exe', fileData: PNG }
    });
    assert.equal(exe.status, 400);
  });
  test('création avec un fichier PNG', async () => {
    const r = await api('POST', '/api/documents', {
      token: salma,
      body: { titre: 'Radio test', categorie: 'radio', date: '2026-01-01', fileName: 'scan.png', fileData: PNG }
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.hasFile, true);
    assert.equal(r.body.type, 'PNG');
    docId = r.body.id;
  });
  test('le propriétaire télécharge le fichier', async () => {
    const r = await api('GET', `/api/documents/${docId}/file`, { token: salma });
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /image\/png/);
  });
  test('un médecin ne voit pas un document non partagé', async () => {
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: karim })).status, 404);
  });
  test('partage puis accès du médecin', async () => {
    const r = await api('PUT', `/api/documents/${docId}/shares`, { token: salma, body: { share: ['d1'] } });
    assert.deepEqual(r.body.share, ['d1']);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: karim })).status, 200);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: leila })).status, 404, 'un autre médecin ne le voit pas');
  });
  test('modification des informations', async () => {
    const r = await api('PUT', `/api/documents/${docId}`, {
      token: salma,
      body: { titre: 'Radio modifiée', categorie: 'radio', date: '2026-02-02', source: 'Clinique' }
    });
    assert.equal(r.status, 200);
    assert.equal(r.body.titre, 'Radio modifiée');
  });
  test('un médecin ne peut ni modifier ni supprimer un document', async () => {
    assert.equal((await api('DELETE', `/api/documents/${docId}`, { token: karim })).status, 403);
  });
  test('suppression par le propriétaire', async () => {
    assert.equal((await api('DELETE', `/api/documents/${docId}`, { token: salma })).status, 200);
    assert.equal((await api('GET', `/api/documents/${docId}/file`, { token: salma })).status, 404);
  });
});

describe('Rendez-vous', () => {
  let salma, karim, rdvId;
  const date = tomorrowPlus(30);
  before(async () => {
    salma = await login('salma.benali@exemple.tn');
    karim = await login('karim.haddad@exemple.tn');
  });

  test('refuse une date passée', async () => {
    const r = await api('POST', '/api/appointments', { token: salma, body: { doctorId: 'd1', date: '2020-01-06', heure: '09:00' } });
    assert.equal(r.status, 400);
  });
  test('création : statut "attente" imposé par le serveur', async () => {
    const r = await api('POST', '/api/appointments', { token: salma, body: { doctorId: 'd1', date, heure: '09:00', motif: 'Test', statut: 'confirme' } });
    assert.equal(r.status, 201);
    assert.equal(r.body.statut, 'attente');
    rdvId = r.body.id;
  });
  test('refuse un créneau déjà réservé (409)', async () => {
    const r = await api('POST', '/api/appointments', { token: salma, body: { doctorId: 'd1', date, heure: '09:00' } });
    assert.equal(r.status, 409);
  });
  test('le patient ne peut pas confirmer lui-même', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: salma, body: { statut: 'confirme' } })).status, 400);
  });
  test('le médecin confirme, le patient voit le nouveau statut', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: karim, body: { statut: 'confirme' } })).body.statut, 'confirme');
    const list = (await api('GET', '/api/appointments', { token: salma })).body;
    assert.equal(list.find((a) => a.id === rdvId).statut, 'confirme');
  });
  test('le patient annule', async () => {
    assert.equal((await api('PATCH', `/api/appointments/${rdvId}`, { token: salma, body: { statut: 'annule' } })).body.statut, 'annule');
  });
});

describe('Notes, ordonnances, rappels, accès', () => {
  let salma, karim, leila, noteId;
  before(async () => {
    salma = await login('salma.benali@exemple.tn');
    karim = await login('karim.haddad@exemple.tn');
    leila = await login('leila.mansour@exemple.tn');
  });

  test('un patient ne peut pas écrire de note (403)', async () => {
    assert.equal((await api('POST', '/api/notes', { token: salma, body: { patientId: 'p1', motif: 'x' } })).status, 403);
  });
  test('un médecin qui ne suit pas le patient est refusé (403)', async () => {
    assert.equal((await api('POST', '/api/notes', { token: leila, body: { patientId: 'p2', motif: 'x' } })).status, 403);
  });
  test('note : création, modification, suppression', async () => {
    const created = await api('POST', '/api/notes', { token: karim, body: { patientId: 'p1', motif: 'Contrôle', diagnostic: 'RAS' } });
    assert.equal(created.status, 201);
    noteId = created.body.id;
    const updated = await api('PUT', `/api/notes/${noteId}`, { token: karim, body: { motif: 'Contrôle modifié' } });
    assert.equal(updated.body.motif, 'Contrôle modifié');
    assert.ok(
      (await api('GET', '/api/notes', { token: salma })).body.some((n) => n.id === noteId),
      'le patient voit la note'
    );
    assert.equal((await api('DELETE', `/api/notes/${noteId}`, { token: karim })).status, 200);
  });
  test('ordonnance avec ses lignes + document créé dans le coffre-fort du patient', async () => {
    const r = await api('POST', '/api/prescriptions', {
      token: karim,
      body: { patientId: 'p1', items: [{ medicament: 'Doliprane 1 g', posologie: '3/jour', duree: '5 jours' }] }
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.items.length, 1);
    const docs = (await api('GET', '/api/documents', { token: salma })).body;
    assert.ok(docs.some((d) => d.prescriptionId === r.body.id));
  });
  test('rappels : CRUD complet', async () => {
    const c = await api('POST', '/api/reminders', { token: salma, body: { type: 'med', titre: 'Vitamine D', detail: '08:00' } });
    assert.equal(c.status, 201);
    const u = await api('PUT', `/api/reminders/${c.body.id}`, { token: salma, body: { actif: false } });
    assert.equal(u.body.actif, false);
    assert.equal((await api('DELETE', `/api/reminders/${c.body.id}`, { token: salma })).status, 200);
    assert.equal((await api('PUT', `/api/reminders/${c.body.id}`, { token: salma, body: { actif: true } })).status, 404);
  });
  test('accès : autoriser puis retirer un médecin', async () => {
    assert.equal((await api('POST', '/api/access', { token: salma, body: { doctorId: 'd2' } })).status, 201);
    assert.equal((await api('POST', '/api/access', { token: salma, body: { doctorId: 'd2' } })).status, 409);
    assert.equal((await api('DELETE', '/api/access/d2', { token: salma })).status, 200);
  });
});

describe('Compte utilisateur', () => {
  test('profil : rôle non modifiable, e-mail déjà pris refusé', async () => {
    const token = await login('salma.benali@exemple.tn');
    const r = await api('PUT', '/api/users/me', { token, body: { role: 'medecin', ville: 'Sfax', allergies: ['Pénicilline', ''] } });
    assert.equal(r.body.role, 'patient');
    assert.equal(r.body.ville, 'Sfax');
    assert.deepEqual(r.body.allergies, ['Pénicilline']);
    assert.equal((await api('PUT', '/api/users/me', { token, body: { email: 'karim.haddad@exemple.tn' } })).status, 409);
  });
  test('changement de mot de passe puis suppression du compte', async () => {
    const reg = await api('POST', '/api/auth/register', { body: { role: 'medecin', prenom: 'Test', nom: 'Doc', email: 'doc@test.tn', password: 'Secret123' } });
    const token = reg.body.token;
    assert.equal((await api('PUT', '/api/users/me/password', { token, body: { currentPassword: 'mauvais', newPassword: 'Nouveau123' } })).status, 400);
    assert.equal((await api('PUT', '/api/users/me/password', { token, body: { currentPassword: 'Secret123', newPassword: 'Nouveau123' } })).status, 200);
    assert.ok(await login('doc@test.tn', 'Nouveau123'));
    assert.equal((await api('DELETE', '/api/users/me', { token, body: { password: 'Nouveau123' } })).status, 200);
    assert.equal((await api('POST', '/api/auth/login', { body: { email: 'doc@test.tn', password: 'Nouveau123' } })).status, 401);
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
    const r = await fetch(baseUrl + '/../server/data/medilink.db');
    assert.notEqual(r.status, 200);
  });
});
