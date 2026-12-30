'use strict';
// Réactions aux gestes de l'utilisateur, puis démarrage. Chargé en dernier.
const currentVisit = () => visitById(visitId);
const currentRoom = () => roomById(currentVisit(), roomId);
const touchVisit = () => { currentVisit().updated = now(); return persist(); };

function openModal(x) {
  modal = x;
  render();
  document.querySelector('.modal input, .modal textarea, .modal select, .modal button')?.focus();
}
function closeModal() { modal = ''; pendingBackup = null; render(); }

// ---------- Boutons simples ----------
const ACTIONS = {
  addClient: () => go('clientNew'),
  editClient: () => go('clientEdit'),
  addVisit() {
    if (!state.clients.length) { toast('Commencez par créer une fiche client.'); go('clientNew'); return; }
    clientId = null;
    go('visitNew');
  },
  addDocument() { documentId = null; go('documentForm'); },
  complete() { const v = currentVisit(); v.status = v.status === 'terminee' ? 'brouillon' : 'terminee'; touchVisit(); render(); },
  print: printVisit,
  async export() {
    toast('Préparation de la sauvegarde…');
    try {
      const { count, missing } = await exportBackup();
      render();
      toast(missing ? `Sauvegarde créée, mais ${plural(missing, 'fichier')} introuvable(s).` : `Sauvegarde créée avec ${plural(count, 'fichier')} (photos et PDF). Vérifiez vos téléchargements.`);
    } catch { toast('La sauvegarde a échoué. Aucun fichier n’a été créé.'); }
  },
  closeModal,
  confirm: () => CONFIRM[modal]?.(),
};
for (const m of ['addRoom', 'renameRoom', 'editGeneral', 'deleteRoom', 'deleteVisit', 'deleteClient', 'reset']) ACTIONS[m] = () => openModal(m);

// ---------- Validation des fenêtres ----------
const modalValue = () => document.getElementById('modal-value').value.trim();
const CONFIRM = {
  addRoom() {
    const r = newRoom(modalValue() || document.getElementById('modal-room-type').value);
    currentVisit().rooms.push(r);
    roomId = r.id;
    if (touchVisit()) toast('Pièce ajoutée');
    closeModal();
  },
  renameRoom() {
    const name = modalValue();
    if (!name) { toast('Saisissez un nom.'); return; }
    currentRoom().name = name;
    touchVisit();
    closeModal();
  },
  editGeneral() { currentVisit().generalNotes = modalValue(); touchVisit(); closeModal(); },
  async deleteRoom() { if (await deleteRoom(visitId, roomId)) toast('Pièce supprimée'); closeModal(); },
  async deleteDocument() { if (await deleteDocument(documentId)) toast('Document supprimé'); closeModal(); },
  async deleteVisit() {
    const cid = currentVisit().clientId;
    if (!await deleteVisit(visitId)) { closeModal(); return; }
    clientById(cid) ? go('clientDetail', { clientId: cid }) : go('visits');
    toast('Visite supprimée');
  },
  async deleteClient() {
    if (!await deleteClient(clientId)) { closeModal(); return; }
    clientId = null;
    go('clients');
    toast('Dossier client supprimé');
  },
  async reset() {
    if (!await replaceState(seed())) { closeModal(); return; }
    // Efface aussi les éventuels fichiers orphelins et l'ancienne copie illisible.
    await removeFiles(await listFileIds().catch(() => []));
    localStorage.removeItem(KEY_ILLISIBLE);
    go('home');
    toast('Démo réinitialisée');
  },
  async import() {
    let ok = false;
    try { ok = await restoreBackup(pendingBackup); } catch { /* message ci-dessous */ }
    pendingBackup = null;
    if (ok) go('clients'); else closeModal();
    toast(ok ? 'Sauvegarde restaurée' : 'Restauration impossible : vos données actuelles sont conservées.');
  },
};

// ---------- Fichiers ----------
async function uploadPhotos(input) {
  const vid = visitId, rid = roomId, kind = input.dataset.photo;
  let added = 0, failed = 0;
  for (const f of [...input.files]) {
    const pid = newId();
    try {
      await putFiles([[pid, await resizePhoto(f)]]);
      const v = visitById(vid), r = roomById(v, rid);
      if (!r) { await removeFiles([pid]); return; }
      r.photos.push({ id: pid, kind, created: today() });
      v.updated = now();
      if (persist()) added++;
      else { r.photos.pop(); await removeFiles([pid]); failed++; }
    } catch { failed++; }
  }
  if (page === 'visitDetail' && visitId === vid && roomId === rid) { const y = window.scrollY; render(); window.scrollTo(0, y); }
  toast(failed ? `${plural(failed, 'photo')} non enregistrée(s) sur l’appareil.` : `${plural(added, 'photo')} ajoutée(s)`);
}

async function chooseBackup(input) {
  const file = input.files[0];
  input.value = '';
  if (!file) return;
  try { pendingBackup = await readBackup(file); }
  catch { toast('Ce fichier n’est pas une sauvegarde valide. Rien n’a été modifié.'); return; }
  openModal('import');
}

async function downloadDocument(did) {
  const x = documentById(did), url = await fileUrl(x.fileId).catch(() => '');
  if (!url) { toast('Fichier introuvable sur cet appareil.'); return; }
  const a = document.createElement('a');
  a.href = url;
  a.download = fileSafe([labelOf(DOC_TYPES, x.kind), x.number, x.date].filter(Boolean).join(' ')) + '.pdf';
  a.click();
}

// ---------- Formulaires ----------
const FORMS = {
  'client-form'(f) {
    const get = k => (f.get(k) || '').trim();
    const pro = f.get('type') === 'professionnel', ifPro = k => pro ? get(k) : '';
    const vals = {
      type: pro ? 'professionnel' : 'particulier', civility: get('civility'), lastName: get('lastName'), firstName: get('firstName'),
      company: ifPro('company'), siret: ifPro('siret').replace(/\s/g, ''), contactRole: ifPro('contactRole'),
      phone: get('phone'), address: get('address'), billingAddress: get('billingAddress'), email: get('email'), notes: get('notes'),
    };
    if (!(pro ? vals.company : vals.lastName)) { toast(pro ? 'La raison sociale est obligatoire.' : 'Le nom est obligatoire.'); return; }
    if (vals.siret && !/^\d{14}$/.test(vals.siret)) { toast('Le SIRET doit comporter 14 chiffres.'); document.getElementById('c-siret').focus(); return; }
    // Nom affiché partout dans l'application.
    vals.name = pro ? vals.company : [vals.firstName, vals.lastName].filter(Boolean).join(' ');
    let c = clientById(clientId);
    if (page === 'clientEdit') Object.assign(c, vals);
    else state.clients.unshift(c = { id: newId(), created: today(), ...vals });
    const ok = persist();
    go('clientDetail', { clientId: c.id });
    if (ok) toast('Fiche client enregistrée');
  },
  'visit-form'(f) {
    const v = { id: newId(), clientId: f.get('clientId'), date: f.get('date') || today(), status: 'brouillon', generalNotes: f.get('generalNotes') || '', rooms: [newRoom(f.get('firstroom'))], created: today(), updated: now() };
    state.visits.unshift(v);
    const ok = persist();
    go('visitDetail', { visitId: v.id });
    if (ok) toast('Évaluation créée');
  },
  async 'document-form'(f, form) {
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    const old = documentById(documentId), cid = clientId, file = f.get('file');
    try {
      const x = { ...(old || { id: newId(), clientId: cid, created: today() }), kind: f.get('kind'), date: f.get('date'), number: f.get('number').trim(), amount: f.get('amount') === '' ? null : Number(f.get('amount')), visitId: f.get('visitId'), updated: now() };
      const replaced = file && file.size > 0;
      if (!old && !replaced) throw Error('Choisissez un fichier PDF.');
      if (replaced) {
        const blob = await readPdf(file);
        Object.assign(x, { fileId: newId(), fileName: file.name, size: file.size });
        await putFiles([[x.fileId, blob]]);
      }
      // L'ancien PDF n'est effacé qu'une fois le nouveau enregistré.
      if (!await replaceState({ ...state, documents: [x, ...state.documents.filter(y => y.id !== x.id)] })) {
        if (replaced) await removeFiles([x.fileId]);
        submit.disabled = false;
        return;
      }
      go('clientDetail', { clientId: cid });
      toast('Document enregistré');
    } catch (err) {
      submit.disabled = false;
      toast(err instanceof DOMException ? 'Le PDF n’a pas pu être enregistré sur cet appareil.' : err.message);
    }
  },
};

// ---------- Événements ----------
// [attribut, fonction] : le premier qui correspond à l'élément touché est exécuté.
const CLICKS = [
  ['sectionJump', k => document.getElementById('room-' + k)?.scrollIntoView({ behavior: 'smooth', block: 'start' })],
  ['nav', p => go(p)],
  ['action', a => ACTIONS[a]?.()],
  ['openClient', x => go('clientDetail', { clientId: x })],
  ['openVisit', x => go('visitDetail', { visitId: x })],
  ['addForClient', x => go('visitNew', { clientId: x })],
  ['editDocument', x => { documentId = x; go('documentForm'); }],
  ['deleteDocument', x => { documentId = x; openModal('deleteDocument'); }],
  ['downloadDocument', downloadDocument],
  ['selectRoom', x => { roomId = x; render(); document.querySelector('.room-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }],
  ['deletePhoto', async x => { const ok = await deletePhoto(visitId, roomId, x), y = window.scrollY; render(); window.scrollTo(0, y); if (ok) toast('Photo supprimée'); }],
];

document.addEventListener('click', e => {
  const el = e.target.closest('button');
  if (!el) return;
  const found = CLICKS.find(([k]) => el.dataset[k] !== undefined);
  if (found) { e.preventDefault(); found[1](el.dataset[found[0]]); }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal) closeModal(); });

document.addEventListener('submit', e => {
  const handler = FORMS[e.target.id];
  if (!handler) return;
  e.preventDefault();
  askPersistentStorage();
  handler(new FormData(e.target), e.target);
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.matches('[data-search]')) {
    filter = el.value;
    const pos = el.selectionStart;
    render();
    const x = document.querySelector('[data-search]');
    x.focus();
    x.setSelectionRange(pos, pos);
    return;
  }
  const r = currentRoom();
  if (!r) return;
  if (el.matches('[data-room-field]')) { r[el.dataset.roomField] = el.value; touchVisit(); }
  if (el.matches('[data-other-text]')) {
    r[el.dataset.otherText] = el.value;
    if (el.value.trim()) { // écrire une précision coche la case correspondante
      const target = el.dataset.otherCheckTarget, pest = el.dataset.otherPest;
      if (target) r[target] = true;
      if (pest) r.pests[pest] ??= 'suspecte';
      const box = el.parentElement.querySelector('input[type=checkbox]');
      if (box) box.checked = true;
    }
    touchVisit();
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.matches('[data-client-type]')) { showClientType(el.form, el.value === 'professionnel'); return; }
  if (el.matches('[data-import]')) { chooseBackup(el); return; }
  if (el.matches('[data-photo]')) { uploadPhotos(el); return; }
  const r = currentRoom();
  if (!r) return;
  if (el.matches('[data-other-check]')) { r[el.dataset.otherCheck] = el.checked; touchVisit(); }
  else if (el.matches('[data-room-check]')) {
    const set = new Set(r[el.dataset.roomCheck]);
    el.checked ? set.add(el.value) : set.delete(el.value);
    r[el.dataset.roomCheck] = [...set];
    touchVisit();
  } else if (el.matches('[data-pest]')) {
    if (el.checked) r.pests[el.dataset.pest] = 'suspecte'; else delete r.pests[el.dataset.pest];
    touchVisit();
    refreshPestRow(el, r);
  } else if (el.matches('[data-pest-status]')) { r.pests[el.dataset.pestStatus] = el.value; touchVisit(); }
});

// Adapte la fiche au type choisi, sans perdre ce qui est déjà saisi.
function showClientType(form, pro) {
  form.querySelectorAll('[data-pro-only]').forEach(x => { x.hidden = !pro; });
  form.querySelectorAll('[data-private-only]').forEach(x => { x.hidden = pro; });
  form.elements.company.required = pro;
  form.elements.lastName.required = !pro;
}

// Affiche ou masque le statut sans redessiner la page (la position reste stable).
function refreshPestRow(el, r) {
  const row = el.closest('.pest-row');
  row.outerHTML = pestRow(row.querySelector('[data-pest]').dataset.pest, r);
}
document.addEventListener('focusout', e => {
  const row = e.target.closest?.('.pest-row');
  if (e.target.matches('[data-other-pest]') && e.target.value.trim() && row && !row.querySelector('[data-pest-status]') && !row.contains(e.relatedTarget)) refreshPestRow(e.target, currentRoom());
});

// Une autre fenêtre a modifié les données : on les relit pour ne pas les écraser.
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = loadState(); render(); } });

render();
if (localStorage.getItem(KEY_ILLISIBLE)) toast('D’anciennes données illisibles ont été mises de côté sur cet appareil.');

// Mode hors ligne : seulement en HTTPS, pour ne pas gêner le développement local.
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
