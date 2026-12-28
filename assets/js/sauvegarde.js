'use strict';
// Sauvegarde complète (fiches, photos et PDF) dans un seul fichier, et restauration.
const FORMAT_SAUVEGARDE = 'tcab-sauvegarde';

const toBase64 = blob => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});

const fromBase64 = async (data, type) => (await fetch(`data:${type};base64,${data}`)).blob();

// Renvoie { blob, count, missing }.
async function buildBackup() {
  const snapshot = JSON.parse(JSON.stringify(state));
  const head = { format: FORMAT_SAUVEGARDE, formatVersion: 1, appVersion: VERSION, exportedAt: now(), ...snapshot };
  const parts = [JSON.stringify(head).slice(0, -1), ',"files":{'];
  let count = 0, missing = 0;
  for (const fid of allFileIds(snapshot)) {
    const blob = await getFile(fid);
    if (!blob) { missing++; continue; }
    parts.push((count++ ? ',' : '') + JSON.stringify(fid) + ':' + JSON.stringify(await toBase64(blob)));
  }
  parts.push('}}');
  return { blob: new Blob(parts, { type: 'application/json' }), count, missing };
}

async function exportBackup() {
  const { blob, count, missing } = await buildBackup();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sauvegarde-tcab-${today()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  try { localStorage.setItem(KEY_SAUVEGARDE, now()); } catch { /* simple repère d'affichage */ }
  return { count, missing };
}

// Lit et vérifie une sauvegarde SANS rien modifier.
async function readBackup(file) {
  const raw = JSON.parse(await file.text());
  if (raw?.format && (raw.format !== FORMAT_SAUVEGARDE || raw.formatVersion !== 1)) throw Error('Version de sauvegarde inconnue');
  const next = normalize(raw);
  const source = raw.files && typeof raw.files === 'object' ? raw.files : {};
  const pdfs = new Set(next.documents.map(x => x.fileId));
  const files = [], available = new Set();
  let missing = 0;
  for (const fid of new Set(allFileIds(next))) {
    const data = Object.hasOwn(source, fid) ? source[fid] : null;
    if (typeof data === 'string') {
      files.push([fid, await fromBase64(data, pdfs.has(fid) ? 'application/pdf' : 'image/jpeg')]);
      available.add(fid);
    } else if (await getFile(fid)) available.add(fid); // déjà sur l'appareil
    else missing++;
  }
  // Une photo absente disparaît de la fiche ; un document garde ses informations.
  for (const v of next.visits) for (const r of v.rooms) r.photos = r.photos.filter(p => available.has(p.id));
  return { next, files, missing, exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '' };
}

async function restoreBackup({ next, files }) {
  const already = new Set(await listFileIds());
  await putFiles(files);
  files.forEach(([fid]) => forgetUrl(fid));
  if (await replaceState(next)) return true;
  await removeFiles(files.map(([fid]) => fid).filter(fid => !already.has(fid)));
  return false;
}
