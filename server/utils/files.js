/* =====================================================================
   files.js — enregistrement des fichiers importés sur le disque
   Le navigateur envoie le fichier encodé en texte ("data URL" base64).
   On le décode, on vérifie son format et sa taille, puis on l'écrit dans uploads/.
   ===================================================================== */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { HttpError } from './httpError.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

// Formats acceptés : extension -> type MIME
export const ALLOWED_TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };

function formatSize(bytes) {
  if (bytes > 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1).replace('.', ',') + ' Mo';
  return Math.max(1, Math.round(bytes / 1024)) + ' Ko';
}

// Enregistre le fichier et renvoie ses informations (nom sur le disque, type, taille)
export function saveUploadedFile(fileName, dataUrl) {
  const ext = path
    .extname(String(fileName || ''))
    .slice(1)
    .toLowerCase();
  if (!ALLOWED_TYPES[ext]) throw new HttpError(400, 'Format non accepté (PDF, JPG ou PNG uniquement).');

  const base64 = String(dataUrl || '').split(',')[1] || '';
  const buffer = Buffer.from(base64, 'base64');
  if (!buffer.length) throw new HttpError(400, 'Fichier vide ou illisible.');
  if (buffer.length > config.maxUploadMb * 1024 * 1024) throw new HttpError(400, `Fichier trop lourd (${config.maxUploadMb} Mo maximum).`);

  // Nom aléatoire sur le disque : on n'utilise jamais le nom choisi par l'utilisateur (sécurité)
  const storedName = crypto.randomUUID() + '.' + ext;
  fs.writeFileSync(path.join(config.uploadDir, storedName), buffer);
  return { filePath: storedName, fileName: path.basename(String(fileName)).slice(0, 150), type: ext.toUpperCase(), taille: formatSize(buffer.length) };
}

export function fileFullPath(storedName) {
  return path.join(config.uploadDir, path.basename(storedName));
}

export function deleteFile(storedName) {
  if (storedName) fs.rm(fileFullPath(storedName), { force: true }, () => {});
}

export function mimeTypeOf(storedName) {
  return ALLOWED_TYPES[path.extname(storedName).slice(1).toLowerCase()] || 'application/octet-stream';
}
