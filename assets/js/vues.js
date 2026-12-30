'use strict';
// Écrans de l'application. Chaque fonction renvoie du HTML ; les actions sont dans app.js.

// Écran affiché et éléments sélectionnés.
let page = 'home', clientId = null, visitId = null, roomId = null, documentId = null;
let filter = '', modal = '', pendingBackup = null;

// ---------- Éléments communs ----------
const button = (label, action, k, cls = 'primary') => `<button type="button" class="btn ${cls}" data-action="${action}">${k ? icon(k) : ''}${label}</button>`;
const options = (list, value) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('');
const statusPill = v => `<span class="pill ${v.status === 'terminee' ? 'green' : ''}">${v.status === 'terminee' ? 'Terminée' : 'Brouillon'}</span>`;
const crumbs = (...items) => `<div class="crumb">${items.join(icon('chevron'))}</div>`;
const crumbNav = (p, label) => `<button data-nav="${p}">${label}</button>`;
const crumbClient = c => `<button data-open-client="${c.id}">${esc(c.name)}</button>`;

function initials(c) {
  const n = (c?.name || '?').replace(/\s*\(exemple\)/, '').trim().split(/\s+/);
  return esc((n[0]?.[0] || '?') + (n.length > 1 ? n[n.length - 1][0] : ''));
}

function navButton(p, label, k) {
  const active = p === page || (p === 'clients' && /^(client|document)/.test(page)) || (p === 'visits' && page.startsWith('visit'));
  return `<button class="${active ? 'active' : ''}" data-nav="${p}">${icon(k)}<span>${label}</span></button>`;
}

function header(title, sub, buttons = '') {
  return `<div class="heading-row"><div><span class="badge-demo">✦ Version de démonstration</span><h1>${title}</h1><p>${sub}</p></div>${buttons ? `<div class="actions">${buttons}</div>` : ''}</div>`;
}

function shell(inner) {
  document.getElementById('app').innerHTML = `
<div class="layout">
  <aside class="sidebar">
    <div class="brand"><img src="${LOGO}" alt="Cachet doré Très chers amis blasés"/><div><strong>Très chers<br>amis blasés</strong><span>Espace professionnel</span></div></div>
    <nav class="nav">${navButton('home', 'Tableau de bord', 'home')}${navButton('clients', 'Mes clients', 'clients')}${navButton('visits', 'Visites & évaluations', 'visits')}${navButton('settings', 'Paramètres', 'settings')}</nav>
    <div class="sidebar-bottom"><strong>Prototype • Version ${VERSION}</strong><p>Vos données de démonstration restent uniquement dans ce navigateur.</p></div>
  </aside>
  <main class="main">
    <header class="topbar"><div class="notice"><span class="eyebrow">TRÈS CHERS AMIS BLASÉS</span><div>Application de gestion des interventions</div></div><span class="status" id="save-state"></span></header>
    <div class="content">${inner}<p class="footnote">Prototype de démonstration : sans serveur ni synchronisation. Ne pas saisir de vraies données personnelles, factures ou photographies privées à ce stade.</p></div>
  </main>
  <nav class="bottom-nav">${navButton('home', 'Accueil', 'home')}${navButton('clients', 'Clients', 'clients')}${navButton('visits', 'Visites', 'visits')}${navButton('settings', 'Réglages', 'settings')}</nav>
</div>${modalView()}`;
  showSaveState();
}

// ---------- Accueil ----------
function metric(label, value, k) {
  return `<div class="metric"><div class="tiny-icon">${icon(k)}</div><span class="cap">${label}</span><strong>${value}</strong><span class="cap">Dans cette démonstration</span></div>`;
}

function homeView() {
  const rooms = state.visits.reduce((a, v) => a + v.rooms.length, 0);
  const recent = [...state.visits].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 4);
  return header('Bonjour,', 'Votre espace de travail pour accompagner chaque lieu vers plus de sérénité.', button('Nouvelle fiche client', 'addClient', 'add') + button('Nouvelle visite', 'addVisit', 'clipboard', 'ghost')) + `
<div class="cards3">${metric('Clients', state.clients.length, 'clients')}${metric('Évaluations', state.visits.length, 'clipboard')}${metric('Pièces suivies', rooms, 'room')}</div>
<div class="split">
  <section class="panel"><div class="panel-header"><h2>Dernières évaluations</h2><button class="inline-link" data-nav="visits">Tout voir ${icon('chevron')}</button></div>
    ${recent.map(v => { const c = clientById(v.clientId); return `<div class="recent-item"><div class="avatar">${initials(c)}</div><div class="grow"><strong>${esc(c?.name || 'Client supprimé')}</strong><small>${dateFR(v.date)} · ${plural(v.rooms.length, 'pièce')}</small></div><button data-open-visit="${v.id}" class="btn mini">Ouvrir</button></div>`; }).join('') || '<p class="muted">Aucune visite pour le moment.</p>'}
  </section>
  <section class="panel"><div class="panel-header"><h2>Votre outil, à votre image</h2></div>
    <div class="welcome"><img class="seal" src="${LOGO}" alt=""/><div><strong>Une maison, une histoire.</strong><p>Clients, pièces, nuisibles, photos, devis et factures réunis dans une seule interface.</p></div></div>
    <div class="tip">Pensez à faire une sauvegarde complète depuis les réglages après vos essais.</div>
  </section>
</div>`;
}

// ---------- Clients ----------
const contactName = c => [c.civility ? labelOf(CIVILITIES, c.civility) : '', c.firstName, c.lastName].filter(Boolean).join(' ');
const siretFR = s => String(s || '').replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, '$1 $2 $3 $4');

function clientsView() {
  const q = filter.toLowerCase();
  const found = state.clients.filter(c => [c.name, contactName(c), c.address, c.type].join(' ').toLowerCase().includes(q));
  return header('Mes clients', 'Un dossier par foyer ou établissement, avec les coordonnées et l’historique.', button('Ajouter un client', 'addClient', 'add')) + `
<div class="tool-row"><label class="search">${icon('search')}<input type="search" data-search placeholder="Rechercher un client..." value="${esc(filter)}" aria-label="Rechercher un client"/></label><span class="muted small">${plural(found.length, 'résultat')}</span></div>
${found.length ? `<div class="grid-cards">${found.map(clientCard).join('')}</div>` : `<div class="empty">${icon('clients')}<h3>Aucun client trouvé</h3><p>Ajoutez un client pour créer sa première évaluation.</p>${button('Nouveau client', 'addClient', 'add')}</div>`}`;
}

function clientCard(c) {
  return `<article class="client-card">
  <div class="card-top"><div class="avatar">${initials(c)}</div><div class="grow"><strong>${esc(c.name)}</strong><small>${labelOf(CLIENT_TYPES, c.type)} · ${plural(visitsOf(c.id).length, 'visite')} · ${plural(documentsOf(c.id).length, 'document')}</small></div></div>
  <div class="card-meta"><span>${icon('pin')}${esc(c.address || 'Adresse non renseignée')}</span>${c.phone ? `<span>${icon('phone')}${esc(c.phone)}</span>` : ''}</div>
  <div class="card-actions"><button data-open-client="${c.id}" class="btn mini primary">${icon('clients')} Ouvrir le dossier</button><button data-add-for-client="${c.id}" class="btn mini">${icon('add')} Nouvelle visite</button></div>
</article>`;
}

function clientDetailView() {
  const c = clientById(clientId);
  if (!c) return '<p>Client introuvable.</p>';
  const visits = visitsOf(c.id), docs = documentsOf(c.id);
  const line = (label, value) => `<div><dt>${label}</dt><dd>${esc(value || 'Non renseigné')}</dd></div>`;
  const identity = c.type === 'professionnel'
    ? line('SIRET', siretFR(c.siret)) + line('Personne à contacter', [contactName(c), c.contactRole].filter(Boolean).join(' · '))
    : c.lastName ? line('Identité', contactName(c)) : '';
  return crumbs(crumbNav('clients', 'Clients'), 'Dossier client') + `
<div class="visit-head"><div><span class="eyebrow">DOSSIER CLIENT</span><h1>${esc(c.name)}</h1><p class="muted small head-note">${labelOf(CLIENT_TYPES, c.type)}</p></div>
  <div class="actions">${button('Modifier', 'editClient', 'edit', 'ghost')}<button class="btn primary" data-add-for-client="${c.id}">${icon('add')}Nouvelle visite</button></div></div>
<div class="stack">
  <section class="panel"><h2>Coordonnées</h2><dl class="infos">${identity}${line('Téléphone', c.phone)}${line('E-mail', c.email)}${line('Adresse d’intervention', c.address)}${c.billingAddress ? line('Adresse de facturation', c.billingAddress) : ''}${line('Notes internes', c.notes)}</dl></section>
  <section class="panel"><div class="panel-header"><h2>Visites</h2><span class="muted small">${plural(visits.length, 'visite')}</span></div>
    ${visits.map(v => `<div class="recent-item"><div class="avatar">${icon('clipboard')}</div><div class="grow"><strong>${dateFR(v.date)}</strong><small>${plural(v.rooms.length, 'pièce')}</small></div>${statusPill(v)}<button data-open-visit="${v.id}" class="btn mini">Ouvrir</button></div>`).join('') || '<p class="muted small">Aucune visite pour le moment.</p>'}
  </section>
  <section class="panel"><div class="panel-header"><h2>Documents</h2>${button('Ajouter un PDF', 'addDocument', 'add', 'mini')}</div>
    <p class="note">Copies des devis et factures. Les originaux restent dans le logiciel de facturation.</p>
    ${docs.map(documentRow).join('') || '<p class="muted small">Aucun document pour le moment.</p>'}
  </section>
  <section class="panel danger-zone"><div><h2>Supprimer le dossier</h2><p>Efface le client, ses visites, ses photos et ses documents de cet appareil.</p></div>${button('Supprimer', 'deleteClient', 'trash', 'danger')}</section>
</div>`;
}

function documentRow(x) {
  const v = visitById(x.visitId);
  const details = [dateFR(x.date), x.amount === null ? '' : euros(x.amount), v ? `Visite du ${dateFR(v.date)}` : ''].filter(Boolean).join(' · ');
  return `<div class="recent-item document-row"><div class="avatar">${icon('file')}</div>
  <div class="grow"><strong>${labelOf(DOC_TYPES, x.kind)}${x.number ? ` n° ${esc(x.number)}` : ''}</strong><small>${details}</small><small>${esc(x.fileName)} (${fileSize(x.size)})</small></div>
  <div class="actions"><a class="btn mini primary" data-file-link="${x.fileId}" aria-disabled="true" target="_blank" rel="noopener">Ouvrir</a><button class="btn mini" data-download-document="${x.id}" aria-label="Télécharger">${icon('download')}</button><button class="btn mini" data-edit-document="${x.id}" aria-label="Modifier">${icon('edit')}</button><button class="btn mini danger" data-delete-document="${x.id}" aria-label="Supprimer">${icon('trash')}</button></div></div>`;
}

function clientFormView(edit) {
  const c = edit ? clientById(clientId) : { name: '', type: 'particulier', phone: '', email: '', address: '', notes: '' };
  if (!c) return '<p>Client introuvable.</p>';
  const pro = c.type === 'professionnel', proOnly = `data-pro-only ${pro ? '' : 'hidden'}`;
  // Fiche d'avant la V0.7.1 : son nom unique est repris dans le champ principal.
  const old = !c.lastName && !c.firstName && !c.company;
  const company = c.company || (old && pro ? c.name : ''), lastName = c.lastName || (old && !pro ? c.name : '');
  const cancel = edit ? `data-open-client="${c.id}"` : 'data-nav="clients"';
  return crumbs(crumbNav('clients', 'Clients'), ...(edit ? [crumbClient(c), 'Modifier'] : ['Nouveau dossier'])) + header(edit ? 'Modifier la fiche client' : 'Créer une fiche client', 'Informations générales, modifiables à tout moment.') + `
<form id="client-form" class="form-panel"><div class="form-grid">
  <fieldset class="type-choice full"><legend>Type de client</legend>${CLIENT_TYPES.map(([v, l]) => `<label><input type="radio" name="type" value="${v}" data-client-type ${v === c.type ? 'checked' : ''}/><span>${l}</span></label>`).join('')}</fieldset>
  <div class="field" ${proOnly}><label for="c-company">Raison sociale *</label><input id="c-company" name="company" ${pro ? 'required' : ''} maxlength="120" placeholder="Ex. : Résidence des Pins" value="${esc(company)}"/></div>
  <div class="field" ${proOnly}><label for="c-siret">SIRET</label><input id="c-siret" name="siret" inputmode="numeric" maxlength="20" placeholder="14 chiffres" value="${esc(siretFR(c.siret))}"/></div>
  <h3 class="form-subtitle full" ${proOnly}>Personne à contacter</h3>
  <div class="field"><label for="c-civility">Civilité</label><select id="c-civility" name="civility">${options(CIVILITIES, c.civility || '')}</select></div>
  <div class="field" ${proOnly}><label for="c-role">Fonction</label><input id="c-role" name="contactRole" maxlength="80" placeholder="Ex. : gérante, syndic" value="${esc(c.contactRole)}"/></div>
  <div class="field"><label for="c-lastname">Nom<span ${pro ? 'hidden' : ''} data-private-only> *</span></label><input id="c-lastname" name="lastName" ${pro ? '' : 'required'} maxlength="120" value="${esc(lastName)}"/></div>
  <div class="field"><label for="c-firstname">Prénom</label><input id="c-firstname" name="firstName" maxlength="80" value="${esc(c.firstName)}"/></div>
  <div class="field"><label for="c-phone">Téléphone</label><input id="c-phone" name="phone" type="tel" value="${esc(c.phone)}" placeholder="06 ..."/></div>
  <div class="field full"><label for="c-address">Adresse d’intervention</label><input id="c-address" name="address" value="${esc(c.address)}" placeholder="Rue, code postal et ville"/></div>
  <div class="field full"><label for="c-billing">Adresse de facturation (si différente)</label><input id="c-billing" name="billingAddress" value="${esc(c.billingAddress)}" placeholder="Rue, code postal et ville"/></div>
  <div class="field full"><label for="c-email">E-mail</label><input id="c-email" name="email" type="email" value="${esc(c.email)}" placeholder="nom@exemple.fr"/></div>
  <div class="field full"><label for="c-notes">Notes internes</label><textarea id="c-notes" name="notes" placeholder="Informations utiles...">${esc(c.notes)}</textarea></div>
</div><div class="form-foot"><p>* Champ obligatoire</p><div class="actions"><button type="button" class="btn" ${cancel}>Annuler</button><button class="btn primary" type="submit">${icon('save')}${edit ? 'Enregistrer' : 'Créer le client'}</button></div></div></form>`;
}

// ---------- Documents ----------
function documentFormView() {
  const c = clientById(clientId), x = documentById(documentId);
  if (!c) return '<p>Client introuvable.</p>';
  const visits = [['', 'Aucune visite précise'], ...visitsOf(c.id).map(v => [v.id, `Visite du ${dateFR(v.date)}`])];
  return crumbs(crumbNav('clients', 'Clients'), crumbClient(c), x ? 'Modifier le document' : 'Nouveau document') + header(x ? 'Modifier le document' : 'Ajouter un document', 'Rangez ici la copie PDF d’un devis ou d’une facture.') + `
<form id="document-form" class="form-panel"><div class="form-grid">
  <div class="field"><label for="d-kind">Type de document</label><select id="d-kind" name="kind">${options(DOC_TYPES, x?.kind || 'devis')}</select></div>
  <div class="field"><label for="d-date">Date du document *</label><input id="d-date" name="date" type="date" required value="${esc(x?.date || today())}"/></div>
  <div class="field"><label for="d-number">Numéro</label><input id="d-number" name="number" maxlength="60" placeholder="Ex. : F-2027-001" value="${esc(x?.number)}"/></div>
  <div class="field"><label for="d-amount">Montant TTC (€)</label><input id="d-amount" name="amount" type="number" step="0.01" inputmode="decimal" value="${x?.amount ?? ''}"/></div>
  <div class="field full"><label for="d-visit">Visite liée</label><select id="d-visit" name="visitId">${options(visits, x?.visitId || '')}</select></div>
  <div class="field full"><label for="d-file">Fichier PDF ${x ? '(laisser vide pour garder l’actuel)' : '*'}</label><input id="d-file" name="file" type="file" accept="application/pdf,.pdf" ${x ? '' : 'required'}/>${x ? `<small class="muted">Actuel : ${esc(x.fileName)}</small>` : ''}</div>
</div><div class="form-foot"><p>PDF uniquement, 20 Mo maximum</p><div class="actions"><button type="button" class="btn" data-open-client="${c.id}">Annuler</button><button class="btn primary" type="submit">${icon('save')}Enregistrer</button></div></div></form>`;
}

// ---------- Visites ----------
function visitsView() {
  const all = [...state.visits].sort((a, b) => b.date.localeCompare(a.date));
  return header('Visites & évaluations', 'Retrouvez les pièces examinées, vos observations et les points à traiter.', button('Nouvelle évaluation', 'addVisit', 'add')) + (all.length
    ? `<div class="grid-cards">${all.map(v => `<article class="visit-card"><div class="card-top"><div class="avatar">${icon('clipboard')}</div><div class="grow"><strong>${esc(clientById(v.clientId)?.name || 'Client supprimé')}</strong><small>${dateFR(v.date)}</small></div>${statusPill(v)}</div><div class="card-meta"><span>${icon('room')}${plural(v.rooms.length, 'pièce')}</span><span>${icon('clock')}Dernière mise à jour : ${dateFR(v.updated)}</span></div><div class="card-actions"><button data-open-visit="${v.id}" class="btn mini primary">${icon('edit')} Ouvrir la fiche</button></div></article>`).join('')}</div>`
    : `<div class="empty">${icon('clipboard')}<h3>Aucune évaluation</h3><p>Ajoutez une fiche client puis commencez votre première visite.</p>${button('Créer une visite', 'addVisit', 'add')}</div>`);
}

function visitFormView() {
  return crumbs(crumbNav('visits', 'Visites'), 'Nouvelle évaluation') + header('Nouvelle évaluation', 'Choisissez le client et la date, puis ajoutez les pièces une à une.') + `
<form id="visit-form" class="form-panel"><div class="form-grid">
  <div class="field full"><label for="v-client">Client concerné *</label><select id="v-client" name="clientId" required>${options([['', 'Sélectionner un client'], ...state.clients.map(c => [c.id, c.name])], clientId || '')}</select></div>
  <div class="field"><label for="v-date">Date de la visite</label><input id="v-date" name="date" type="date" value="${today()}"/></div>
  <div class="field"><label for="v-firstroom">Première pièce</label><select id="v-firstroom" name="firstroom">${options(ROOM_TYPES.map(r => [r, r]), 'Cuisine')}</select></div>
  <div class="field full"><label for="v-notes">Observations générales (facultatif)</label><textarea id="v-notes" name="generalNotes" placeholder="Contexte de la visite, objectifs du client..."></textarea></div>
</div><div class="form-foot"><p>Vous pourrez ajouter autant de pièces que nécessaire.</p><button class="btn primary" type="submit">${icon('add')} Commencer la visite</button></div></form>`;
}

function visitDetailView() {
  const v = visitById(visitId);
  if (!v) return '<p>Fiche introuvable.</p>';
  const c = clientById(v.clientId), r = roomById(v, roomId) || v.rooms[0];
  roomId = r?.id || null;
  return crumbs(crumbNav('visits', 'Visites'), ...(c ? [crumbClient(c)] : []), 'Fiche d’évaluation') + `
<div class="visit-head"><div><span class="eyebrow">FICHE D'INTERVENTION</span><h1>${esc(c?.name || 'Client supprimé')}</h1><p class="muted small head-note">${dateFR(v.date)} · ${plural(v.rooms.length, 'pièce')} · ${statusPill(v)}</p></div>
  <div class="actions">${button('Imprimer / PDF', 'print', 'print', 'ghost')}${button(v.status === 'terminee' ? 'Repasser en brouillon' : 'Marquer terminée', 'complete', 'save')}${button('Supprimer', 'deleteVisit', 'trash', 'danger')}</div></div>
<div class="visit-banner"><div><span class="eyebrow">OBSERVATIONS GÉNÉRALES</span><p class="multiline">${esc(v.generalNotes || 'Aucune observation générale pour le moment.')}</p></div>${button('Modifier', 'editGeneral', 'edit', 'mini')}</div>
<div class="panel-header rooms-title"><h2>Les pièces du logement</h2><span class="muted small">Sélectionnez une pièce pour la compléter</span></div>
<div class="room-list">${v.rooms.map(q => `<button data-select-room="${q.id}" class="room-tab ${q.id === roomId ? 'active' : ''}">${icon('room')}${esc(q.name)}</button>`).join('')}<button class="room-tab add" data-action="addRoom">${icon('add')} Ajouter une pièce</button></div>
${r ? roomEditor(r) : `<div class="empty"><h3>Ajoutez une première pièce</h3>${button('Ajouter une pièce', 'addRoom', 'add')}</div>`}`;
}

// ---------- Pièce ----------
const checkGroup = (items, selected, field) => `<div class="checks">${items.map(i => `<label class="checkline"><input type="checkbox" data-room-check="${field}" value="${esc(i)}" ${selected.includes(i) ? 'checked' : ''}/><span>${esc(i)}</span></label>`).join('')}</div>`;
const roomSelect = (key, label, list, r) => `<div class="field"><label for="champ-${key}">${label}</label><select id="champ-${key}" data-room-field="${key}">${options(list, r[key])}</select></div>`;
const roomNotes = (key, label, hint, r, cls = '') => `<div class="field ${cls}"><label for="champ-${key}">${label}</label><textarea id="champ-${key}" rows="4" data-room-field="${key}" placeholder="${hint}">${esc(r[key])}</textarea></div>`;
const extraOther = (checkedKey, textKey, hint, r) => `<div class="other-inline"><label class="checkline"><input type="checkbox" data-other-check="${checkedKey}" ${r[checkedKey] ? 'checked' : ''}/><span>Autre</span></label><input type="text" class="other-text" data-other-text="${textKey}" data-other-check-target="${checkedKey}" value="${esc(r[textKey])}" placeholder="${hint}" aria-label="${hint}" maxlength="250"/></div>`;
const roomSection = (key, num, label, title, body) => `<section class="room-section" id="room-${key}"><div class="section-label">0${num} / ${label}</div><h3>${title}</h3>${body}</section>`;

function pestRow(p, r) {
  const selected = Object.hasOwn(r.pests, p);
  return `<div class="pest-row"><label class="checkline"><input type="checkbox" data-pest="${esc(p)}" ${selected ? 'checked' : ''}/><span>${esc(p)}</span></label>${p === 'Autre nuisible' ? `<input type="text" class="other-text pest-other-text" data-other-text="pestOtherText" data-other-pest="${p}" value="${esc(r.pestOtherText)}" maxlength="250" placeholder="Préciser le nuisible…" aria-label="Préciser le type de nuisible"/>` : ''}${selected ? `<select data-pest-status="${esc(p)}" aria-label="Statut ${esc(p)}">${options(PEST_STATUS, r.pests[p])}</select>` : ''}</div>`;
}

function photoSet(r, kind, label) {
  return `<div class="subheading">${label}</div><div class="photo-grid"><label class="photo-add">${icon('camera')}<span>Ajouter une photo</span><input hidden type="file" data-photo="${kind}" accept="image/*" capture="environment" multiple/></label>${r.photos.filter(p => p.kind === kind).map(p => `<div class="photo-tile"><img data-photo-img="${p.id}" alt="Photographie de la pièce"/><button data-delete-photo="${p.id}" aria-label="Supprimer cette photographie">×</button></div>`).join('')}</div>`;
}

function roomEditor(r) {
  const jumps = [['observation', 'État'], ['travaux', 'Travaux'], ['nuisibles', 'Nuisibles'], ['notes', 'Notes'], ['photos', 'Photos']];
  return `<article class="room-panel">
<div class="room-panel-header"><div><span class="eyebrow">ÉVALUATION PAR PIÈCE</span><h2>${esc(r.name)}</h2><p>Chaque information est rattachée uniquement à cette pièce.</p></div><div class="actions">${button('Renommer', 'renameRoom', 'edit', 'mini')}<button class="btn mini danger" data-action="deleteRoom" aria-label="Supprimer cette pièce">${icon('trash')}</button></div></div>
<nav class="room-quicknav" aria-label="Accès rapide aux rubriques de cette pièce"><span class="room-quicknav-label">Accès rapide</span><div class="room-quicknav-links">${jumps.map(([k, l]) => `<button type="button" data-section-jump="${k}">${l}</button>`).join('')}</div></nav>
${roomSection('observation', 1, 'Observation', 'État général de la pièce', `<div class="form-grid tight">${roomSelect('clean', 'État de propreté', CLEAN, r)}${roomSelect('clutter', 'Encombrement', CLUTTER, r)}</div><div class="subheading" style="margin-top:23px">Points particuliers observés</div>${checkGroup(FLAGS, r.flags, 'flags')}${extraOther('otherFlag', 'otherFlagText', 'Préciser une autre observation…', r)}${roomNotes('observationNotes', 'Note — État de la pièce', 'Détails sur l’état général, les observations ou les contraintes…', r, 'section-note')}`)}
${roomSection('travaux', 2, 'Prestation', 'Travaux à prévoir ou à réaliser', checkGroup(WORK, r.work, 'work') + extraOther('otherWork', 'otherWorkText', 'Préciser un autre travail…', r) + roomNotes('workNotes', 'Note — Travaux / Prestation', 'Demandes, précisions et recommandations concernant les travaux…', r, 'section-note'))}
${roomSection('nuisibles', 3, 'Vigilance', 'Nuisibles et parasites', `<p class="note">Cochez uniquement un type de nuisible si des indices sont signalés. Précisez s'il s'agit d'une suspicion ou d'une observation. Cela ne constitue pas un diagnostic.</p><div class="pest-grid">${PESTS.map(p => pestRow(p, r)).join('')}</div>${roomNotes('pestNotes', 'Note — Vigilance et nuisibles', 'Emplacement des indices, précautions, observations ou informations signalées…', r, 'section-note')}<div class="tip">En cas de risque sanitaire ou d'infestation suspectée, il est possible de ne pas intervenir et d'orienter le client vers un professionnel compétent.</div>`)}
${roomSection('notes', 4, 'Notes', 'Observations libres', roomNotes('notes', 'Commentaires sur cette pièce', 'Points importants, demandes du client, recommandations...', r))}
${roomSection('photos', 5, 'Photographies', 'Avant / Après', `<p class="note">Les images sont enregistrées uniquement sur l'appareil utilisé. Ne photographiez pas de logements réels pour ce test.</p>${photoSet(r, 'before', 'Avant l’intervention')}<div class="divider"></div>${photoSet(r, 'after', 'Après l’intervention')}`)}
</article>`;
}

// ---------- Réglages ----------
function settingsView() {
  let last = null;
  try { last = localStorage.getItem(KEY_SAUVEGARDE); } catch { /* stockage bloqué */ }
  return header('Paramètres', 'Sauvegarde et données de l’application.') + `<div class="settings-list">
<section class="panel"><h2>Sauvegarde complète</h2><p>Un seul fichier avec les clients, visites, photos et documents PDF. Conservez-le ailleurs que sur la tablette (ordinateur, clé USB…). Ce fichier n’est pas protégé par un mot de passe.</p><p><strong>Dernière sauvegarde demandée :</strong> ${last ? dateFR(last) : 'aucune'}</p>
<div class="actions panel-actions">${button('Sauvegarder', 'export', 'download')}<label class="btn ghost">${icon('file')}Restaurer une sauvegarde<input class="visually-hidden" type="file" data-import accept="application/json,.json"/></label></div></section>
<section class="panel"><h2>Données de démonstration</h2><p>Efface toutes les fiches, photos et documents de cet appareil, puis recrée l’exemple fictif.</p><div class="actions panel-actions">${button('Réinitialiser la démo', 'reset', 'trash', 'danger')}</div></section>
<section class="panel"><h2>Confidentialité</h2><p>Cette version n'est pas destinée à recueillir de vraies informations sur des clients. Avant la mise en service, nous prévoirons un accès par mot de passe, une base de données sécurisée, une durée de conservation et des sauvegardes automatiques.</p></section></div>`;
}

// ---------- Fenêtres de confirmation et de saisie ----------
function modalConfig() {
  const c = clientById(clientId), v = visitById(visitId), x = documentById(documentId);
  switch (modal) {
    case 'addRoom': return { title: 'Ajouter une pièce', desc: 'Vous pourrez la renommer ensuite.', ok: 'Ajouter', body: `<div class="field"><label for="modal-room-type">Type de pièce</label><select id="modal-room-type">${options(ROOM_TYPES.map(t => [t, t]))}</select></div><div class="field"><label for="modal-value">Nom personnalisé (facultatif)</label><input id="modal-value" maxlength="120" placeholder="Ex. : Cuisine principale"/></div>` };
    case 'renameRoom': return { title: 'Renommer la pièce', desc: 'Donnez un nom précis, par exemple « Chambre des enfants ».', ok: 'Valider', body: `<div class="field"><label for="modal-value">Nom de la pièce</label><input id="modal-value" maxlength="120" value="${esc(roomById(v, roomId)?.name)}"/></div>` };
    case 'editGeneral': return { title: 'Observations générales', desc: 'Remarques concernant l’ensemble de la visite.', ok: 'Valider', body: `<div class="field"><label for="modal-value">Observations</label><textarea id="modal-value">${esc(v?.generalNotes)}</textarea></div>` };
    case 'deleteRoom': return { danger: true, title: 'Supprimer cette pièce ?', desc: 'Toutes ses notes et photos seront définitivement supprimées.' };
    case 'deleteVisit': return { danger: true, title: 'Supprimer cette visite ?', desc: `La visite du ${dateFR(v?.date)}, ses pièces et ses photos seront définitivement supprimées. Les devis et factures restent dans le dossier client.` };
    case 'deleteDocument': return { danger: true, title: 'Supprimer ce document ?', desc: `La copie « ${esc(x?.fileName)} » sera définitivement supprimée.` };
    case 'deleteClient': return { danger: true, title: 'Supprimer ce client ?', desc: `Le dossier « ${esc(c?.name)} » sera définitivement supprimé, avec ${plural(visitsOf(clientId).length, 'visite')}, ${plural(photoIds(visitsOf(clientId)).length, 'photo')} et ${plural(documentsOf(clientId).length, 'document')}.` };
    case 'reset': return { danger: true, title: 'Réinitialiser la démonstration ?', desc: 'Toutes les fiches, photos et documents de cet appareil seront définitivement effacés.' };
    case 'import': { const { next, missing, exportedAt } = pendingBackup; return { danger: true, ok: 'Remplacer mes données', title: 'Restaurer cette sauvegarde ?', desc: `${exportedAt ? `Sauvegarde du ${dateFR(exportedAt)}. ` : ''}Elle contient ${plural(next.clients.length, 'client')}, ${plural(next.visits.length, 'visite')}, ${plural(photoIds(next.visits).length, 'photo')} et ${plural(next.documents.length, 'document')}.${missing ? ` Attention : ${plural(missing, 'fichier')} introuvable(s) dans la sauvegarde.` : ''} Elle remplacera TOUTES les données actuelles de cet appareil.` }; }
    default: return null;
  }
}

function modalView() {
  const m = modalConfig();
  if (!m) return '';
  return `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-label="${m.title}"><h2>${m.title}</h2><p>${m.desc}</p>${m.body || ''}<div class="modal-actions">${button('Annuler', 'closeModal', '', '')}${button(m.ok || 'Supprimer', 'confirm', '', m.danger ? 'danger' : 'primary')}</div></div></div>`;
}

// ---------- Affichage ----------
const VIEWS = {
  home: homeView, clients: clientsView, clientDetail: clientDetailView,
  clientNew: () => clientFormView(false), clientEdit: () => clientFormView(true), documentForm: documentFormView,
  visits: visitsView, visitNew: visitFormView, visitDetail: visitDetailView, settings: settingsView,
};

function render() {
  clearPrint();
  shell((VIEWS[page] || homeView)());
  displayFiles();
}

function go(p, extra = {}) {
  page = p;
  filter = '';
  modal = '';
  if (extra.clientId) clientId = extra.clientId;
  if (extra.visitId) { visitId = extra.visitId; roomId = visitById(visitId)?.rooms[0]?.id || null; }
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}
