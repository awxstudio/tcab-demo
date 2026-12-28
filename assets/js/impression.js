'use strict';
// Compte rendu imprimable de TOUTE la visite, préparé à part de l'écran.
const PAGE_TITLE = document.title;

function clearPrint() {
  document.getElementById('print-root').innerHTML = '';
  document.body.classList.remove('impression');
  document.title = PAGE_TITLE;
}

function printRoom(r) {
  const line = (label, value) => value ? `<p class="multiline"><strong>${label} :</strong> ${esc(value)}</p>` : '';
  const other = (on, text) => on ? [text.trim() ? `Autre : ${text.trim()}` : 'Autre'] : [];
  const pests = Object.entries(r.pests).map(([p, s]) => `${p === 'Autre nuisible' && r.pestOtherText ? r.pestOtherText : p} (${labelOf(PEST_STATUS, s).toLowerCase()})`);
  const photos = (kind, label) => {
    const list = r.photos.filter(p => p.kind === kind);
    return list.length ? `<h4>${label}</h4><div class="print-photos">${list.map(p => `<img data-photo-img="${p.id}" alt=""/>`).join('')}</div>` : '';
  };
  return `<section class="print-room"><h2>${esc(r.name)}</h2>
${line('Propreté', labelOf(CLEAN, r.clean))}${line('Encombrement', labelOf(CLUTTER, r.clutter))}
${line('Points observés', [...r.flags, ...other(r.otherFlag, r.otherFlagText)].join(', '))}${line('Note sur l’état', r.observationNotes)}
${line('Travaux', [...r.work, ...other(r.otherWork, r.otherWorkText)].join(', '))}${line('Note sur les travaux', r.workNotes)}
${line('Nuisibles', pests.join(', '))}${line('Note sur les nuisibles', r.pestNotes)}${line('Observations', r.notes)}
${photos('before', 'Avant l’intervention')}${photos('after', 'Après l’intervention')}</section>`;
}

async function preparePrint(v) {
  const c = clientById(v.clientId), root = document.getElementById('print-root');
  root.innerHTML = `<header class="print-head"><img src="${LOGO}" alt=""/><div><p>Très chers amis blasés</p><h1>${esc(c?.name || 'Client supprimé')}</h1><p>Visite du ${dateFR(v.date)} · ${v.status === 'terminee' ? 'Terminée' : 'Brouillon'}</p>${c?.address ? `<p>${esc(c.address)}</p>` : ''}</div></header>
${v.generalNotes ? `<section><h2>Observations générales</h2><p class="multiline">${esc(v.generalNotes)}</p></section>` : ''}${v.rooms.map(printRoom).join('')}
<p class="print-foot">Les observations relatives aux nuisibles ne constituent pas un diagnostic.</p>`;
  await displayFiles(root);
  await Promise.all([...root.querySelectorAll('img')].map(im => im.getAttribute('src') ? im.decode().catch(() => {}) : im.remove()));
  document.title = fileSafe(`Visite ${c?.name || ''} ${v.date}`); // nom proposé pour le PDF
  document.body.classList.add('impression');
}

async function printVisit() {
  const v = visitById(visitId);
  if (!v) return;
  await preparePrint(v);
  window.print();
}
