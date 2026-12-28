'use strict';
// Petites fonctions utilisées partout.
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ICONS.home}</svg>`;

// À utiliser pour TOUT texte saisi avant de l'insérer dans la page.
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const newId = () => typeof crypto !== 'undefined' && crypto.randomUUID
  ? crypto.randomUUID()
  : Date.now().toString(36) + Math.random().toString(36).slice(2);

const labelOf = (list, value) => (list.find(([v]) => v === value) || ['', ''])[1];
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;
const now = () => new Date().toISOString();

// Date du jour à l'heure locale, au format AAAA-MM-JJ.
function today() {
  const t = new Date();
  return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, '0'), String(t.getDate()).padStart(2, '0')].join('-');
}

// Accepte « 2026-12-28 » comme une date avec heure.
function dateFR(s) {
  if (!s) return 'Date à définir';
  const t = new Date(s.length === 10 ? s + 'T12:00:00' : s);
  return Number.isNaN(t.getTime()) ? esc(s) : new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(t);
}

const euros = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
const fileSize = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko';
const fileSafe = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function toast(msg) {
  document.querySelectorAll('.toast').forEach(e => e.remove());
  const e = document.createElement('div');
  e.className = 'toast';
  e.setAttribute('role', 'status');
  e.textContent = msg;
  document.body.append(e);
  setTimeout(() => e.remove(), 4500);
}
