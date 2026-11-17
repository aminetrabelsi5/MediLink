/* =====================================================================
   utils/dom.js — petites fonctions pour manipuler la page
   ===================================================================== */

// Affiche un message d'erreur sous un formulaire (role="alert" : lu par les lecteurs d'écran)
export function showError(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.setAttribute('role', 'alert');
  el.classList.remove('hide');
}
export function hideError(id) {
  document.getElementById(id)?.classList.add('hide');
}

// Marque un champ comme invalide (bordure rouge + information pour les lecteurs d'écran)
export function markInvalid(id, invalid) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('err', invalid);
  el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
}

// Lit plusieurs champs dont les ids sont "<prefixe>-<clé>" et renvoie { clé: valeur }
export function readFields(prefix, keys) {
  const data = {};
  keys.forEach((key) => (data[key] = document.getElementById(`${prefix}-${key}`).value.trim()));
  return data;
}

// Pendant une requête : le bouton affiche un indicateur de chargement et ne peut pas être recliqué
export async function withBusy(button, work) {
  if (!button || button.classList.contains('loading')) return work();
  button.classList.add('loading');
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    return await work();
  } finally {
    button.classList.remove('loading');
    button.disabled = false;
    button.removeAttribute('aria-busy');
  }
}

// Télécharge un fichier reçu du serveur
export function downloadBlob(blob, filename) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Lit un fichier choisi par l'utilisateur et le renvoie sous forme de texte "data:...;base64,..."
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.readAsDataURL(file);
  });
}
