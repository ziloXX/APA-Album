// Vista del Álbum digital: filtros por estado, pegado rápido 1-click e inspección 3D
import { STICKERS, STICKERS_BY_CATEGORY, getSticker } from './data.js';
import { getCurrentUser } from './auth.js';
import { getAlbum, getInventory, pasteSticker, pasteMultipleStickers, getUserData } from './store.js';
import { createStickerCardHTML, showToast } from './ui-utils.js';
import { inspectSticker } from './visual/inspector.js';
import { playSound } from './visual/sound.js';

let albumData = [];
let inventoryData = {};
let isViewMode = false;
let currentFilter = 'all';

const STANDARD_SECTIONS = [
  { id: 'sec-titulares', gridId: 'grid-titulares', list: () => STICKERS_BY_CATEGORY.titular },
  { id: 'sec-suplentes', gridId: 'grid-suplentes', list: () => STICKERS_BY_CATEGORY.suplente },
  { id: 'sec-patrio', gridId: 'grid-patrio', list: () => STICKERS_BY_CATEGORY.patrio },
  { id: 'sec-netbattle', gridId: 'grid-netbattle', list: () => STICKERS_BY_CATEGORY.netbattle },
  { id: 'sec-pandora', gridId: 'grid-pandora', list: () => STICKERS_BY_CATEGORY.pandora },
  { id: 'sec-smogon', gridId: 'grid-smogon', list: () => STICKERS_BY_CATEGORY.smogon },
  { id: 'sec-picardias', gridId: 'grid-picardias', list: () => STICKERS_BY_CATEGORY.picardias },
];

export async function initAlbum() {
  const user = getCurrentUser();
  if (!user) return;

  const urlParams = new URLSearchParams(window.location.search);
  const viewUserId = urlParams.get('viewUserId');
  isViewMode = Boolean(viewUserId && viewUserId !== user.uid);
  const targetUid = isViewMode ? viewUserId : user.uid;

  if (isViewMode && currentFilter === 'ready') currentFilter = 'all';

  bindToolbarEvents();

  try {
    [albumData, inventoryData] = await Promise.all([getAlbum(targetUid), getInventory(targetUid)]);

    const backBar = document.getElementById('album-back-bar');
    const title = document.querySelector('.album-header__title');
    if (isViewMode) {
      const targetUser = await getUserData(targetUid);
      if (title) {
        title.innerHTML = `Álbum de<br><span class="album-viewing-name">${targetUser?.username || 'Coleccionista'}</span>`;
      }
      if (backBar) backBar.classList.remove('hidden');
    } else {
      if (title) title.innerHTML = 'Álbum de<br>Figuritas';
      if (backBar) backBar.classList.add('hidden');
    }

    renderAlbum();
    updateProgress();
  } catch (err) {
    console.error('Error al cargar álbum:', err);
    showToast('Error al cargar el álbum', 'error');
  }
}

function getReadyToPasteIds() {
  if (isViewMode) return [];
  return STICKERS.filter((s) => !albumData.includes(s.id) && (inventoryData[String(s.id)] || 0) > 0).map(
    (s) => s.id,
  );
}

function bindToolbarEvents() {
  const backBtn = document.getElementById('btn-back-leaderboard');
  if (backBtn) {
    backBtn.onclick = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('viewUserId');
      window.history.replaceState({}, '', url);
      document.querySelector('.nav-link[data-page="leaderboard"]')?.click();
    };
  }

  document.querySelectorAll('.album-filter-btn').forEach((btn) => {
    btn.onclick = () => {
      currentFilter = btn.dataset.filter || 'all';
      renderAlbum();
    };
  });

  document.querySelectorAll('.album-cat-pill').forEach((pill) => {
    pill.onclick = () => {
      const target = document.getElementById(pill.dataset.target);
      if (currentFilter !== 'all') {
        currentFilter = 'all';
        renderAlbum();
      }
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });

  const bulkBtn = document.getElementById('btn-paste-ready');
  if (bulkBtn) {
    bulkBtn.onclick = handlePasteAllReady;
  }
}

function matchesFilter(sticker) {
  const isPasted = albumData.includes(sticker.id);
  const owned = inventoryData[String(sticker.id)] || 0;
  if (currentFilter === 'pasted') return isPasted;
  if (currentFilter === 'ready') return !isPasted && owned > 0;
  if (currentFilter === 'missing') return !isPasted && owned === 0;
  return true;
}

function renderAlbum() {
  const readyIds = getReadyToPasteIds();
  const pastedCount = albumData.length;
  const missingCount = STICKERS.filter(
    (s) => !albumData.includes(s.id) && (inventoryData[String(s.id)] || 0) === 0,
  ).length;

  // Actualizar estado y contadores de filtros
  document.querySelectorAll('.album-filter-btn').forEach((btn) => {
    const f = btn.dataset.filter;
    btn.classList.toggle('active', f === currentFilter);
    btn.hidden = isViewMode && f === 'ready';
    const countSpan = btn.querySelector('.filter-count');
    if (countSpan) {
      if (f === 'all') countSpan.textContent = String(STICKERS.length);
      if (f === 'pasted') countSpan.textContent = String(pastedCount);
      if (f === 'ready') countSpan.textContent = String(readyIds.length);
      if (f === 'missing') countSpan.textContent = String(missingCount);
    }
  });

  const bulkBtn = document.getElementById('btn-paste-ready');
  if (bulkBtn) {
    bulkBtn.hidden = isViewMode || readyIds.length === 0;
    bulkBtn.textContent = `Pegar disponibles (${readyIds.length}) ↗`;
  }

  let visibleCount = 0;

  // Sección destacada superior (Raichy + Capitanes + ECAT)
  const topRowAll = [getSticker(19), ...STICKERS_BY_CATEGORY.capitan, getSticker(20)].filter(Boolean);
  const topSec = document.getElementById('sec-top');
  const topVisible = currentFilter === 'all' ? topRowAll : topRowAll.filter(matchesFilter);
  if (topSec) {
    topSec.hidden = topVisible.length === 0;
    if (topVisible.length > 0) {
      renderSectionGrid('grid-top-row', topVisible, currentFilter === 'all');
      visibleCount += topVisible.length;
    }
  }

  // Secciones estándar
  for (const sec of STANDARD_SECTIONS) {
    const raw = sec.list();
    const list = currentFilter === 'all' ? raw : raw.filter(matchesFilter);
    const secEl = document.getElementById(sec.id);
    if (secEl) secEl.hidden = list.length === 0;
    if (list.length > 0) {
      renderSectionGrid(sec.gridId, list, true);
      visibleCount += list.length;
    }
  }

  const emptyMsg = document.getElementById('album-empty-filter');
  if (emptyMsg) {
    emptyMsg.classList.toggle('hidden', visibleCount > 0);
  }
}

function renderSectionGrid(gridId, stickers, _keepLayout) {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  grid.classList.toggle('sticker-grid--filtered', currentFilter !== 'all');
  grid.innerHTML = stickers
    .map((sticker) => {
      const isPasted = albumData.includes(sticker.id);
      const owned = inventoryData[String(sticker.id)] || 0;
      const isReady = !isViewMode && !isPasted && owned > 0;
      return createStickerCardHTML(sticker, {
        isEmpty: !isPasted && !isReady,
        isReady,
        count: isPasted ? Math.max(0, owned - 1) : 0,
      });
    })
    .join('');

  grid.querySelectorAll('.sticker-slot').forEach((slot) => {
    slot.addEventListener('click', () => {
      const stickerId = Number(slot.dataset.stickerId);
      if (stickerId) handleStickerClick(stickerId, slot);
    });
  });
}

function handleStickerClick(stickerId, slotEl) {
  const sticker = getSticker(stickerId);
  if (!sticker) return;

  const isPasted = albumData.includes(stickerId);
  const owned = inventoryData[String(stickerId)] || 0;

  if (isPasted) {
    inspectSticker(sticker);
  } else if (!isViewMode && owned > 0) {
    pasteSingleFromInventory(sticker, slotEl);
  } else if (!isViewMode) {
    showToast(`Todavía te falta ${sticker.name}. Abrí sobres o buscá un tradeo.`, 'info');
  }
}

async function pasteSingleFromInventory(sticker, slotEl) {
  const user = getCurrentUser();
  if (!user) return;
  try {
    slotEl.classList.add('sticker-slot--pasting');
    albumData = await pasteSticker(user.uid, sticker.id);
    playSound('paste');
    showToast(`¡${sticker.name} pegado al álbum!`, 'success');
    renderAlbum();
    updateProgress();
  } catch (err) {
    console.error('Error al pegar:', err);
    showToast(err.message || 'No se pudo pegar la figurita', 'error');
    slotEl.classList.remove('sticker-slot--pasting');
  }
}

async function handlePasteAllReady() {
  const user = getCurrentUser();
  if (!user || isViewMode) return;
  const readyIds = getReadyToPasteIds();
  if (readyIds.length === 0) return;

  try {
    albumData = await pasteMultipleStickers(user.uid, readyIds);
    playSound('paste');
    showToast(`¡${readyIds.length} figurita${readyIds.length > 1 ? 's' : ''} pegadas al álbum!`, 'success');
    renderAlbum();
    updateProgress();
  } catch (err) {
    showToast(err.message || 'No se pudieron pegar las figuritas', 'error');
  }
}

function updateProgress() {
  const count = albumData.length;
  const total = STICKERS.length;
  const pct = Math.round((count / total) * 100);

  const countEl = document.getElementById('progress-count');
  const totalEl = document.getElementById('progress-total');
  const pctEl = document.getElementById('progress-pct');
  const fillEl = document.getElementById('progress-fill');
  const navProgEl = document.getElementById('nav-progress');

  if (countEl) countEl.textContent = String(count);
  if (totalEl) totalEl.textContent = String(total);
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (navProgEl && !isViewMode) navProgEl.textContent = `${count} / ${total}`;
}
