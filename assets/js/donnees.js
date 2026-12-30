'use strict';
// Données : clients, visites (avec leurs pièces) et documents, conservés dans localStorage.
// Les fichiers (photos et PDF) sont dans IndexedDB : voir fichiers.js.

const newRoom = name => ({
  id: newId(), name, clean: 'non_evalue', clutter: 'non_evalue',
  flags: [], otherFlag: false, otherFlagText: '', observationNotes: '',
  work: [], otherWork: false, otherWorkText: '', workNotes: '',
  pests: {}, pestOtherText: '', pestNotes: '', notes: '', photos: [],
});

function seed() {
  const c = { id: newId(), name: 'Camille Martin (exemple)', type: 'particulier', firstName: 'Camille', lastName: 'Martin (exemple)', phone: '', email: '', address: 'Adresse fictive — à renseigner', notes: 'Dossier fictif pour présenter le fonctionnement.', created: today() };
  const k = newRoom('Cuisine'), s = newRoom('Salon / Séjour');
  k.clutter = 'important';
  k.work = ['Tri / Désencombrement', 'Rangement', 'Nettoyage'];
  k.pests = { 'Blattes / Cafards': 'suspecte' };
  k.pestNotes = 'Exemple : traces suspectes derrière les meubles (à vérifier).';
  k.notes = 'Placards à réorganiser et zones difficiles d’accès.';
  s.work = ['Rangement', 'Optimisation de l’espace'];
  return {
    clients: [c],
    visits: [{ id: newId(), clientId: c.id, date: today(), status: 'brouillon', generalNotes: 'Démonstration avec des informations entièrement fictives.', rooms: [k, s], created: today(), updated: now() }],
    documents: [],
  };
}

// Vérifie et complète des données lues (stockage local ou fichier de sauvegarde).
// Une donnée étrangère ne doit jamais arriver telle quelle dans la page.
function normalize(raw) {
  if (!raw || !Array.isArray(raw.clients) || !Array.isArray(raw.visits)) throw Error('Format non reconnu');
  const text = x => typeof x === 'string' || typeof x === 'number' ? String(x) : '';
  const ident = x => { if (!/^[\w-]{1,64}$/.test(text(x))) throw Error('Identifiant invalide'); return text(x); };
  const oneOf = (list, x) => list.some(([v]) => v === x) ? x : list[0][0];
  const texts = x => Array.isArray(x) ? x.map(text).filter(Boolean) : [];
  const list = x => Array.isArray(x) ? x : [];
  const room = r => ({
    id: ident(r.id), name: text(r.name) || 'Pièce',
    clean: oneOf(CLEAN, r.clean), clutter: oneOf(CLUTTER, r.clutter),
    flags: texts(r.flags), otherFlag: !!r.otherFlag, otherFlagText: text(r.otherFlagText), observationNotes: text(r.observationNotes),
    work: texts(r.work), otherWork: !!r.otherWork, otherWorkText: text(r.otherWorkText), workNotes: text(r.workNotes),
    pests: Object.fromEntries(Object.entries(r.pests || {}).map(([k, v]) => [k, oneOf(PEST_STATUS, v)])),
    pestOtherText: text(r.pestOtherText), pestNotes: text(r.pestNotes), notes: text(r.notes),
    photos: list(r.photos).map(p => ({ id: ident(p.id), kind: p.kind === 'after' ? 'after' : 'before', created: text(p.created) })),
  });
  return {
    clients: raw.clients.map(c => ({
      id: ident(c.id), name: text(c.name) || 'Sans nom', type: oneOf(CLIENT_TYPES, c.type), phone: text(c.phone),
      email: text(c.email), address: text(c.address), notes: text(c.notes), created: text(c.created),
      civility: oneOf(CIVILITIES, c.civility), lastName: text(c.lastName), firstName: text(c.firstName),
      company: text(c.company), siret: text(c.siret), contactRole: text(c.contactRole), billingAddress: text(c.billingAddress),
    })),
    visits: raw.visits.map(v => ({
      id: ident(v.id), clientId: ident(v.clientId), date: text(v.date), status: v.status === 'terminee' ? 'terminee' : 'brouillon',
      generalNotes: text(v.generalNotes), rooms: list(v.rooms).map(room), created: text(v.created), updated: text(v.updated),
    })),
    documents: list(raw.documents).map(x => ({
      id: ident(x.id), clientId: ident(x.clientId), visitId: x.visitId ? ident(x.visitId) : '', kind: oneOf(DOC_TYPES, x.kind),
      date: text(x.date), number: text(x.number), amount: Number.isFinite(x.amount) ? x.amount : null,
      fileId: ident(x.fileId), fileName: text(x.fileName), size: Number(x.size) || 0, created: text(x.created), updated: text(x.updated),
    })),
  };
}

function loadState() {
  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch { /* stockage bloqué par le navigateur */ }
  if (!stored) return seed();
  try { return normalize(JSON.parse(stored)); }
  catch {
    // Ne jamais écraser des données illisibles : on en garde une copie.
    try { localStorage.setItem(KEY_ILLISIBLE, stored); } catch { /* plus de place */ }
    return seed();
  }
}

let state = loadState();
let saveOk = true;

function showSaveState() {
  const s = document.getElementById('save-state');
  if (!s) return;
  s.textContent = saveOk ? 'Enregistré sur cet appareil' : 'NON enregistré';
  s.classList.toggle('error', !saveOk);
}

// Renvoie false si l'enregistrement a échoué.
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saveOk = true;
  } catch {
    saveOk = false;
    toast('Stockage saturé ou bloqué : modification NON enregistrée.');
  }
  showSaveState();
  return saveOk;
}

const clientById = x => state.clients.find(c => c.id === x);
const visitById = x => state.visits.find(v => v.id === x);
const documentById = x => state.documents.find(x2 => x2.id === x);
const roomById = (v, r) => v?.rooms.find(x => x.id === r);
const visitsOf = c => state.visits.filter(v => v.clientId === c).sort((a, b) => b.date.localeCompare(a.date));
const documentsOf = c => state.documents.filter(x => x.clientId === c).sort((a, b) => b.date.localeCompare(a.date));

const photoIds = visits => visits.flatMap(v => v.rooms.flatMap(r => r.photos.map(p => p.id)));
const allFileIds = s => [...photoIds(s.visits), ...s.documents.map(x => x.fileId)];

// Remplace l'état, puis efface les fichiers devenus inutiles.
// Si l'enregistrement échoue, l'ancien état est rétabli et aucun fichier n'est effacé.
async function replaceState(next) {
  const before = state;
  state = next;
  if (!persist()) { state = before; return false; }
  const kept = new Set(allFileIds(next));
  await removeFiles(allFileIds(before).filter(x => !kept.has(x)));
  return true;
}

const deleteClient = cid => replaceState({
  clients: state.clients.filter(c => c.id !== cid),
  visits: state.visits.filter(v => v.clientId !== cid),
  documents: state.documents.filter(x => x.clientId !== cid),
});

// Les devis et factures d'une visite supprimée restent dans le dossier du client.
const deleteVisit = vid => replaceState({
  clients: state.clients,
  visits: state.visits.filter(v => v.id !== vid),
  documents: state.documents.map(x => x.visitId === vid ? { ...x, visitId: '' } : x),
});

const deleteDocument = did => replaceState({ ...state, documents: state.documents.filter(x => x.id !== did) });

const deleteRoom = (vid, rid) => replaceState({
  ...state,
  visits: state.visits.map(v => v.id === vid ? { ...v, updated: now(), rooms: v.rooms.filter(r => r.id !== rid) } : v),
});

const deletePhoto = (vid, rid, pid) => replaceState({
  ...state,
  visits: state.visits.map(v => v.id !== vid ? v : {
    ...v, updated: now(), rooms: v.rooms.map(r => r.id !== rid ? r : { ...r, photos: r.photos.filter(p => p.id !== pid) }),
  }),
});
