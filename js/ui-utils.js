// Utilidades de UI: toasts, modales, confetti y render de cartas de figurita
import { RARITY_META, getStickerImageUrl, getStickerRarity } from './data.js';

export function showToast(message, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✓', error: '✕', info: '★', warning: '!' };

  const iconEl = document.createElement('span');
  iconEl.className = 'toast-icon';
  iconEl.textContent = icons[type] || icons.info;

  const msgEl = document.createElement('span');
  msgEl.className = 'toast-message';
  msgEl.textContent = message;

  toast.append(iconEl, msgEl);
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('toast-show'));
  setTimeout(() => {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}

export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('hidden');
  requestAnimationFrame(() => modal.classList.add('modal-active'));
  document.body.style.overflow = 'hidden';
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove('modal-active');
  setTimeout(() => {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }, 260);
}

export function setButtonLoading(btn, loading) {
  if (!btn) return;
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  btn.disabled = Boolean(loading);
  if (text) text.classList.toggle('hidden', loading);
  if (loader) loader.classList.toggle('hidden', !loading);
}

export function launchConfetti() {
  const container = document.getElementById('confetti-container');
  if (!container) return;
  container.innerHTML = '';
  const colors = ['#9ed8ee', '#dfc077', '#74acdf', '#ffffff', '#6dd5a0', '#b7a9ff'];

  for (let i = 0; i < 64; i++) {
    const confetto = document.createElement('div');
    confetto.className = 'confetto';
    confetto.style.setProperty('--x', `${Math.random() * 100}vw`);
    confetto.style.setProperty('--delay', `${Math.random() * 0.4}s`);
    confetto.style.setProperty('--duration', `${1.4 + Math.random() * 1.8}s`);
    confetto.style.setProperty('--rotation', `${Math.random() * 720}deg`);
    confetto.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    const size = 6 + Math.random() * 6;
    confetto.style.width = `${size}px`;
    confetto.style.height = `${size}px`;
    container.appendChild(confetto);
  }
  setTimeout(() => {
    container.innerHTML = '';
  }, 3600);
}

export function createStickerCardHTML(sticker, options = {}) {
  const {
    isEmpty = false,
    isReady = false,
    isNew = false,
    isRepeated = false,
    count = 0,
    selectable = false,
    selected = false,
  } = options;

  const rarity = getStickerRarity(sticker);
  const numStr = `#${String(sticker.number).padStart(2, '0')}`;

  if (isEmpty) {
    return `
      <div class="sticker-slot sticker-slot--empty" data-sticker-id="${sticker.id}" data-rarity="${rarity}">
        <span class="sticker-slot__num">${numStr}</span>
        <div class="sticker-slot__placeholder">★</div>
        <span class="sticker-slot__name">${sticker.name}</span>
      </div>
    `;
  }

  const badges = [];
  if (isReady) badges.push('<span class="badge badge-ready">PEGAR</span>');
  if (isNew) badges.push('<span class="badge badge-new">NUEVA</span>');
  if (isRepeated) badges.push('<span class="badge badge-repeated">REPETIDA</span>');
  if (count > 1) badges.push(`<span class="badge badge-count">×${count}</span>`);

  const imgSrc = getStickerImageUrl(sticker);
  const selectClass = selectable ? 'sticker-selectable' : '';
  const selectedClass = selected ? 'sticker-selected' : '';
  const readyClass = isReady ? 'sticker-slot--ready' : '';
  const rarityTitle = RARITY_META[rarity]?.label || 'Satinada';

  return `
    <div class="sticker-slot sticker-slot--filled ${readyClass} ${selectClass} ${selectedClass}"
         data-sticker-id="${sticker.id}"
         data-rarity="${rarity}"
         title="${sticker.name} · ${rarityTitle}">
      <img src="${imgSrc}" alt="${sticker.name}" loading="lazy">
      ${badges.join('')}
    </div>
  `;
}

export function formatTimeUnit(n) {
  return String(n).padStart(2, '0');
}
