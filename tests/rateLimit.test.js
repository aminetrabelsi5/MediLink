/* =====================================================================
   rateLimit.test.js — la protection anti-force brute bloque les essais en rafale
   (fichier séparé : chaque fichier de test tourne dans son propre processus,
   on peut donc y fixer une limite très basse)
   ===================================================================== */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'medilink-ratelimit-'));
process.env.DB_FILE = path.join(tmpDir, 'test.db');
process.env.UPLOAD_DIR = path.join(tmpDir, 'uploads');
process.env.AUTH_RATE_LIMIT = '3';

const { createApp } = await import('../server/app.js');
const { db } = await import('../server/db/database.js');

let server, baseUrl;
before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://localhost:${server.address().port}`;
});
after(() => {
  server.close();
  db.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('après 3 mauvais mots de passe, la 4e tentative est bloquée (429)', async () => {
  const tryLogin = () =>
    fetch(baseUrl + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'x@test.tn', password: 'faux' })
    });
  for (let i = 0; i < 3; i++) assert.equal((await tryLogin()).status, 401);
  const blocked = await tryLogin();
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});
