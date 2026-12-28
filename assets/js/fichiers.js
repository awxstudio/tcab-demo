'use strict';
// Photos et PDF, conservés dans IndexedDB.
// La base garde son nom et son format de la V0.6 pour retrouver les photos existantes.
let dbPromise;
const fileUrls = {};

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('tcab_prototype_photos', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('photos');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = undefined; reject(req.error); };
  });
  return dbPromise;
}

async function withFiles(mode, work) {
  const base = await openDb();
  return new Promise((resolve, reject) => {
    const tx = base.transaction('photos', mode);
    const req = work(tx.objectStore('photos'));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

const getFile = fid => withFiles('readonly', s => s.get(fid));
const listFileIds = () => withFiles('readonly', s => s.getAllKeys());
// entries : [[identifiant, fichier], ...]. Tout est enregistré, ou rien.
const putFiles = entries => withFiles('readwrite', s => { for (const [fid, blob] of entries) s.put(blob, fid); });

function forgetUrl(fid) {
  if (fileUrls[fid]) URL.revokeObjectURL(fileUrls[fid]);
  delete fileUrls[fid];
}

async function removeFiles(ids) {
  ids.forEach(forgetUrl);
  if (!ids.length) return;
  try { await withFiles('readwrite', s => { for (const fid of ids) s.delete(fid); }); }
  catch { toast('Certains fichiers n’ont pas pu être effacés de l’appareil.'); }
}

async function fileUrl(fid) {
  if (!fileUrls[fid]) {
    const blob = await getFile(fid);
    if (!blob) return '';
    fileUrls[fid] ??= URL.createObjectURL(blob);
  }
  return fileUrls[fid];
}

// Relie les images et les liens PDF affichés à leurs fichiers.
async function displayFiles(root = document) {
  for (const e of root.querySelectorAll('[data-photo-img],[data-file-link]')) {
    const fid = e.dataset.photoImg || e.dataset.fileLink;
    const url = await fileUrl(fid).catch(() => '');
    if (e.matches('img')) { if (url) e.src = url; }
    else if (url) { e.href = url; e.removeAttribute('aria-disabled'); }
    else e.textContent = 'Fichier introuvable';
  }
}

// Réduit une photo à 1440 pixels maximum pour économiser la place.
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const im = new Image(), url = URL.createObjectURL(file);
    im.onload = () => {
      const factor = Math.min(1, 1440 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * factor);
      c.height = Math.round(im.height * factor);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? resolve(b) : reject(Error('Image non prise en charge')), 'image/jpeg', .78);
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(Error('Image non prise en charge')); };
    im.src = url;
  });
}

// Vérifie le contenu du fichier, pas seulement son extension.
async function readPdf(file) {
  if (file.size > TAILLE_MAX_PDF) throw Error('Ce PDF dépasse 20 Mo.');
  const start = new TextDecoder('latin1').decode(await file.slice(0, 1024).arrayBuffer());
  if (!start.includes('%PDF-')) throw Error('Ce fichier n’est pas un PDF.');
  return new Blob([await file.arrayBuffer()], { type: 'application/pdf' });
}

// Demande au navigateur de ne pas effacer les données de lui-même.
function askPersistentStorage() {
  navigator.storage?.persist?.().catch(() => {});
}
