// Centro de Tradeos, Inventario, Licuadora de Repetidas e Historial
import { IS_DEMO_MODE } from './firebase-config.js';
import { STICKERS, RARITY_META, getSticker, getStickerImageUrl, getStickerRarity } from './data.js';
import { getCurrentUser } from './auth.js';
import {
  getInventory,
  getAlbum,
  createTrade,
  getOpenTrades,
  acceptTrade,
  cancelTrade,
  subscribeToInventory,
  subscribeToAlbum,
  subscribeToOpenTrades,
  getCompletedTrades,
  blendStickersInDb,
  getUserData,
  getAduanaLockStatus,
} from './store.js';
import { isTwoFrancoBlend, getBlendOddsSummary, calculateBlendResult } from './blend.js';
import { createStickerCardHTML, showToast, openModal, closeModal, launchConfetti } from './ui-utils.js';
import { inspectSticker } from './visual/inspector.js';
import { playSound } from './visual/sound.js';

let myInventory = {};
let myAlbum = [];
let allOpenTrades = [];
let selectedOffers = new Set();
let selectedRequests = new Set();

let currentSubscribedUid = null;
let unsubInventory = null;
let unsubAlbum = null;
let unsubTrades = null;

let currentCompletedPage = 1;
let completedPageCursors = [null];
let isFetchingCompleted = false;

let blenderSlots = [null, null, null];

export async function initTradeos() {
  const user = getCurrentUser();
  if (!user) return;

  try {
    [myInventory, myAlbum, allOpenTrades] = await Promise.all([
      getInventory(user.uid),
      getAlbum(user.uid),
      getOpenTrades(),
    ]);

    await checkTradeLock();
    renderRepeatedCarousel();
    renderAllTrades(allOpenTrades, user.uid);
    initCarouselScroll();
    initTradeListeners();
    initBlender();

    if (currentSubscribedUid !== user.uid) {
      unsubInventory?.();
      unsubAlbum?.();
      unsubTrades?.();
      currentSubscribedUid = user.uid;

      unsubInventory = await subscribeToInventory(user.uid, (inv) => {
        myInventory = inv;
        checkTradeLock();
        renderRepeatedCarousel();
        renderAllTrades(allOpenTrades, user.uid);
      });

      unsubAlbum = await subscribeToAlbum(user.uid, (album) => {
        myAlbum = album;
        renderRepeatedCarousel();
        renderAllTrades(allOpenTrades, user.uid);
      });

      unsubTrades = await subscribeToOpenTrades((trades) => {
        allOpenTrades = trades;
        renderAllTrades(allOpenTrades, user.uid);
        renderRepeatedCarousel();
      });
    }

    currentCompletedPage = 1;
    completedPageCursors = [null];
    await loadCompletedTradesPage(1);
    setupCompletedTradesListeners();
  } catch (err) {
    console.error('Error al cargar tradeos:', err);
    showToast('Error al cargar tradeos', 'error');
  }
}

function getInventoryStickers() {
  const user = getCurrentUser();
  const lockedCounts = {};
  if (user) {
    allOpenTrades.forEach((trade) => {
      if (trade.fromUser === user.uid && trade.status === 'open') {
        (trade.offering || []).forEach((id) => {
          lockedCounts[id] = (lockedCounts[id] || 0) + 1;
        });
      }
    });
  }

  const list = [];
  for (const sticker of STICKERS) {
    const owned = myInventory[String(sticker.id)] || 0;
    const isPasted = myAlbum.includes(sticker.id);
    const free = (isPasted ? Math.max(0, owned - 1) : owned) - (lockedCounts[sticker.id] || 0);
    if (free > 0) {
      list.push({ ...sticker, availableCount: free, rarity: getStickerRarity(sticker) });
    }
  }
  return list;
}

function getAvailableCountMap() {
  const map = {};
  for (const s of getInventoryStickers()) map[s.id] = s.availableCount;
  return map;
}

function renderRepeatedCarousel() {
  const container = document.getElementById('my-repeated-carousel');
  const noRepeated = document.getElementById('no-repeated');
  const wrap = document.querySelector('.carousel-container');
  if (!container || !noRepeated) return;

  const inventoryStickers = getInventoryStickers();
  if (inventoryStickers.length === 0) {
    container.innerHTML = '';
    noRepeated.classList.remove('hidden');
    wrap?.classList.add('hidden');
    return;
  }

  noRepeated.classList.add('hidden');
  wrap?.classList.remove('hidden');

  container.innerHTML = inventoryStickers
    .map(
      (s) => `
      <button type="button" class="carousel-item" data-sticker-id="${s.id}" data-rarity="${s.rarity}">
        <div class="carousel-card-wrapper">
          ${createStickerCardHTML(s)}
        </div>
        <span class="carousel-count-badge">×${s.availableCount}</span>
      </button>
    `,
    )
    .join('');

  container.querySelectorAll('.carousel-item').forEach((item) => {
    item.addEventListener('click', () => {
      const sticker = getSticker(Number(item.dataset.stickerId));
      if (sticker) inspectSticker(sticker);
    });
  });
}

function initCarouselScroll() {
  const container = document.getElementById('my-repeated-carousel');
  const btnPrev = document.getElementById('btn-repeated-prev');
  const btnNext = document.getElementById('btn-repeated-next');
  if (!container || !btnPrev || !btnNext) return;

  btnPrev.onclick = () => container.scrollBy({ left: -240, behavior: 'smooth' });
  btnNext.onclick = () => container.scrollBy({ left: 240, behavior: 'smooth' });
}

function renderAllTrades(trades, myUid) {
  const container = document.getElementById('all-trades');
  const noTrades = document.getElementById('no-trades');
  if (!container || !noTrades) return;

  if (trades.length === 0) {
    container.innerHTML = '';
    noTrades.classList.remove('hidden');
    container.classList.add('hidden');
    return;
  }

  noTrades.classList.add('hidden');
  container.classList.remove('hidden');
  const availableMap = getAvailableCountMap();

  container.innerHTML = trades
    .map((trade) => {
      const isMine = trade.fromUser === myUid;
      const canAccept =
        !isMine &&
        (trade.requesting || []).every((id) => (availableMap[id] || 0) >= 1);
      return createTradeCardHTML(trade, isMine, canAccept);
    })
    .join('');

  container.querySelectorAll('.btn-cancel-trade').forEach((btn) => {
    btn.onclick = async () => {
      try {
        await cancelTrade(btn.dataset.tradeId);
        showToast('Intercambio cancelado', 'info');
        if (IS_DEMO_MODE) initTradeos();
      } catch {
        showToast('Error al cancelar intercambio', 'error');
      }
    };
  });

  container.querySelectorAll('.btn-accept-trade').forEach((btn) => {
    btn.onclick = () => handleAcceptTrade(btn.dataset.tradeId);
  });

  container.querySelectorAll('.trade-sticker-visual[data-sticker-id]').forEach((el) => {
    el.onclick = () => {
      const sticker = getSticker(Number(el.dataset.stickerId));
      if (sticker) inspectSticker(sticker);
    };
  });
}

async function handleAcceptTrade(tradeId) {
  const user = getCurrentUser();
  if (!user) return;

  if (!IS_DEMO_MODE) {
    const userData = await getUserData(user.uid);
    if (getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
      showToast('Tu cuenta está congelada temporalmente en la aduana', 'error');
      return;
    }
  }

  try {
    await acceptTrade(tradeId, user.uid, user.username);
    showToast('¡Intercambio completado! Revisá tu inventario.', 'success');
    playSound('paste');
    if (IS_DEMO_MODE) {
      await initTradeos();
    } else {
      currentCompletedPage = 1;
      completedPageCursors = [null];
      await loadCompletedTradesPage(1);
    }
  } catch (err) {
    showToast(err.message || 'No se pudo aceptar el intercambio', 'error');
  }
}

function createTradeCardHTML(trade, isMine, canAccept) {
  const offerStickers = (trade.offering || []).map((id) => getSticker(id)).filter(Boolean);
  const requestStickers = (trade.requesting || []).map((id) => getSticker(id)).filter(Boolean);
  const timeAgo = getTimeAgo(trade.createdAt);

  return `
    <div class="trade-card ${isMine ? 'trade-card--own' : ''} ${canAccept ? 'trade-card--ready' : ''}" data-trade-id="${trade.id}">
      <div class="trade-card-header">
        <span class="trade-username">${trade.fromUsername || 'Coleccionista'}</span>
        <span class="trade-time">${timeAgo}</span>
      </div>
      <div class="trade-card-body compact">
        <div class="trade-stickers trade-offering">
          <span class="trade-label">Ofrece</span>
          <div class="trade-sticker-list">
            ${offerStickers
              .map(
                (s) => `
              <button type="button" class="trade-sticker-visual" data-sticker-id="${s.id}" title="${s.name} (ver 3D)">
                <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="trade-sticker-img" />
                <span class="trade-sticker-name">${s.name}</span>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
        <div class="trade-arrow-icon" aria-hidden="true">⇄</div>
        <div class="trade-stickers trade-requesting">
          <span class="trade-label">Busca</span>
          <div class="trade-sticker-list">
            ${requestStickers
              .map(
                (s) => `
              <button type="button" class="trade-sticker-visual" data-sticker-id="${s.id}" title="${s.name} (ver 3D)">
                <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="trade-sticker-img" />
                <span class="trade-sticker-name">${s.name}</span>
              </button>
            `,
              )
              .join('')}
          </div>
        </div>
      </div>
      <div class="trade-card-actions">
        ${
          isMine
            ? `<button type="button" class="btn btn-sm btn-danger btn-cancel-trade" data-trade-id="${trade.id}">Cancelar</button>`
            : `<button type="button" class="btn btn-sm btn-accent btn-accept-trade" data-trade-id="${trade.id}" ${
                canAccept ? '' : 'disabled title="Necesitás una copia extra de la figurita buscada"'
              }>${canAccept ? 'Aceptar intercambio ✓' : 'Te falta la repetida'}</button>`
        }
      </div>
    </div>
  `;
}

// ---- Crear intercambio ----
function initTradeListeners() {
  const createBtn = document.getElementById('btn-create-trade');
  const closeBtn = document.getElementById('btn-close-trade-modal');
  const submitBtn = document.getElementById('btn-submit-trade');
  const closePickerBtn = document.getElementById('btn-close-picker-modal');

  if (createBtn) createBtn.onclick = openCreateTradeModal;
  if (closeBtn) closeBtn.onclick = () => closeModal('trade-modal');
  if (submitBtn) submitBtn.onclick = submitTrade;
  if (closePickerBtn) closePickerBtn.onclick = () => closeModal('sticker-picker-modal');
}

function openCreateTradeModal() {
  selectedOffers = new Set();
  selectedRequests = new Set();

  const offerSlot = document.getElementById('trade-offer-slot');
  const requestSlot = document.getElementById('trade-request-slot');
  if (offerSlot) {
    offerSlot.innerHTML = '<span class="slot-text">Toca para elegir</span>';
    offerSlot.onclick = () => openPickerModal('offer');
  }
  if (requestSlot) {
    requestSlot.innerHTML = '<span class="slot-text">Toca para elegir</span>';
    requestSlot.onclick = () => openPickerModal('request');
  }

  updateSubmitButton();
  openModal('trade-modal');
}

function openPickerModal(mode) {
  const pickerTitle = document.getElementById('picker-title');
  const pickerGrid = document.getElementById('picker-grid');
  if (!pickerTitle || !pickerGrid) return;

  if (mode === 'offer') {
    pickerTitle.textContent = 'Seleccioná una repetida para ofrecer';
    const invStickers = getInventoryStickers();
    pickerGrid.innerHTML =
      invStickers.length === 0
        ? '<p class="empty-state">No tenés copias disponibles para ofrecer.</p>'
        : invStickers
            .map(
              (s) => `
          <div class="picker-item ${selectedOffers.has(s.id) ? 'selected' : ''}" data-id="${s.id}">
            <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="picker-img" />
            <span class="picker-name">${s.name}</span>
            <span class="picker-badge">×${s.availableCount}</span>
          </div>
        `,
            )
            .join('');
  } else {
    pickerTitle.textContent = 'Seleccioná la figurita que buscás';
    pickerGrid.innerHTML = STICKERS.map(
      (s) => `
      <div class="picker-item ${selectedRequests.has(s.id) ? 'selected' : ''}" data-id="${s.id}">
        <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="picker-img" />
        <span class="picker-name">${s.name}</span>
      </div>
    `,
    ).join('');
  }

  pickerGrid.querySelectorAll('.picker-item').forEach((item) => {
    item.onclick = () => {
      const id = Number(item.dataset.id);
      const sticker = getSticker(id);
      if (!sticker) return;
      if (mode === 'offer') {
        selectedOffers = new Set([id]);
        document.getElementById('trade-offer-slot').innerHTML =
          `<div class="trade-slot-preview">${createStickerCardHTML(sticker)}</div>`;
      } else {
        selectedRequests = new Set([id]);
        document.getElementById('trade-request-slot').innerHTML =
          `<div class="trade-slot-preview">${createStickerCardHTML(sticker)}</div>`;
      }
      closeModal('sticker-picker-modal');
      updateSubmitButton();
    };
  });

  openModal('sticker-picker-modal');
}

function updateSubmitButton() {
  const btn = document.getElementById('btn-submit-trade');
  if (btn) btn.disabled = selectedOffers.size === 0 || selectedRequests.size === 0;
}

async function submitTrade() {
  const user = getCurrentUser();
  if (!user || selectedOffers.size === 0 || selectedRequests.size === 0) return;

  if (!IS_DEMO_MODE) {
    const userData = await getUserData(user.uid);
    if (getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
      showToast('Tu cuenta está congelada temporalmente en la aduana', 'error');
      return;
    }
  }

  try {
    await createTrade({
      fromUser: user.uid,
      fromUsername: user.username,
      offering: Array.from(selectedOffers),
      requesting: Array.from(selectedRequests),
    });
    closeModal('trade-modal');
    showToast('¡Oferta publicada en el tablón!', 'success');
    if (IS_DEMO_MODE) await initTradeos();
  } catch {
    showToast('Error al publicar oferta', 'error');
  }
}

async function autoCancelMyTrades() {
  const user = getCurrentUser();
  if (!user) return;
  const mine = allOpenTrades.filter((t) => t.fromUser === user.uid && t.status === 'open');
  if (mine.length === 0) return;
  for (const t of mine) {
    try {
      await cancelTrade(t.id);
    } catch {
      // noop
    }
  }
  showToast('Tus intercambios activos fueron cancelados por seguridad', 'warning');
}

async function checkTradeLock() {
  const user = getCurrentUser();
  if (!user) return;
  const lockCard = document.getElementById('trade-lock-card');
  const intercambiosSection = document.querySelector('.intercambios-section');
  const completedTradesSection = document.querySelector('.completed-trades-section');
  if (!lockCard) return;

  if (IS_DEMO_MODE) {
    lockCard.classList.add('hidden');
    intercambiosSection?.classList.remove('hidden');
    completedTradesSection?.classList.remove('hidden');
    return;
  }

  const userData = await getUserData(user.uid);
  const lockStatus = getAduanaLockStatus(userData?.tradeTimestamps);
  if (lockStatus.isLocked) {
    lockCard.classList.remove('hidden');
    intercambiosSection?.classList.add('hidden');
    completedTradesSection?.classList.add('hidden');
    await autoCancelMyTrades();
  } else {
    lockCard.classList.add('hidden');
    intercambiosSection?.classList.remove('hidden');
    completedTradesSection?.classList.remove('hidden');
  }
}

function getTimeAgo(dateVal) {
  if (!dateVal) return '';
  const date =
    typeof dateVal.toDate === 'function'
      ? dateVal.toDate()
      : dateVal.seconds
        ? new Date(dateVal.seconds * 1000)
        : new Date(dateVal);
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (Number.isNaN(diff) || diff < 0) return '';
  if (diff < 60) return 'Hace un momento';
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
  return `Hace ${Math.floor(diff / 86400)} d`;
}

function formatTradeDate(dateVal) {
  if (!dateVal) return '-';
  const date =
    typeof dateVal.toDate === 'function'
      ? dateVal.toDate()
      : dateVal.seconds
        ? new Date(dateVal.seconds * 1000)
        : new Date(dateVal);
  if (Number.isNaN(date.getTime())) return '-';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${d}/${m} ${h}:${min}`;
}

async function loadCompletedTradesPage(page) {
  if (isFetchingCompleted) return;
  isFetchingCompleted = true;
  const btnPrev = document.getElementById('btn-prev-completed');
  const btnNext = document.getElementById('btn-next-completed');
  const indicator = document.getElementById('completed-page-indicator');

  if (btnPrev) btnPrev.disabled = true;
  if (btnNext) btnNext.disabled = true;
  if (indicator) indicator.textContent = 'Cargando…';

  try {
    const cursor = completedPageCursors[page - 1] || null;
    const { trades, lastDoc, hasMore } = await getCompletedTrades(5, cursor);
    if (page > 1 && trades.length === 0) {
      isFetchingCompleted = false;
      await loadCompletedTradesPage(page - 1);
      return;
    }
    if (lastDoc) completedPageCursors[page] = lastDoc;
    currentCompletedPage = page;
    renderCompletedTrades(trades);

    if (indicator) indicator.textContent = `Página ${currentCompletedPage}`;
    if (btnPrev) btnPrev.disabled = currentCompletedPage === 1;
    if (btnNext) btnNext.disabled = !hasMore;

    const pag = document.getElementById('completed-trades-pagination');
    if (pag) pag.classList.toggle('hidden', !(hasMore || currentCompletedPage > 1));
  } catch (err) {
    console.error('Error al cargar historial:', err);
  } finally {
    isFetchingCompleted = false;
  }
}

function renderCompletedTrades(trades) {
  const tbody = document.getElementById('completed-trades-tbody');
  const emptyState = document.getElementById('completed-trades-empty');
  if (!tbody) return;

  if (trades.length === 0) {
    tbody.innerHTML = '';
    emptyState?.classList.remove('hidden');
    return;
  }
  emptyState?.classList.add('hidden');

  tbody.innerHTML = trades
    .map((trade) => {
      const offer = getSticker(trade.offering?.[0]);
      const req = getSticker(trade.requesting?.[0]);
      const offerHtml = offer
        ? `<div class="completed-trades-sticker-visual" data-name="${offer.name}"><img src="${getStickerImageUrl(offer)}" alt="${offer.name}" class="completed-trades-sticker-img" /></div>`
        : '<span>-</span>';
      const reqHtml = req
        ? `<div class="completed-trades-sticker-visual" data-name="${req.name}"><img src="${getStickerImageUrl(req)}" alt="${req.name}" class="completed-trades-sticker-img" /></div>`
        : '<span>-</span>';
      return `
      <tr>
        <td class="completed-trades-username">${trade.fromUsername || 'Anónimo'}</td>
        <td>${offerHtml}</td>
        <td class="completed-trades-exchange-symbol">⇄</td>
        <td>${reqHtml}</td>
        <td class="completed-trades-username">${trade.toUsername || 'Anónimo'}</td>
        <td class="completed-trades-date">${formatTradeDate(trade.acceptedAt || trade.createdAt)}</td>
      </tr>
    `;
    })
    .join('');
}

function setupCompletedTradesListeners() {
  const btnPrev = document.getElementById('btn-prev-completed');
  const btnNext = document.getElementById('btn-next-completed');
  if (btnPrev) {
    btnPrev.onclick = () => {
      if (currentCompletedPage > 1 && !isFetchingCompleted) loadCompletedTradesPage(currentCompletedPage - 1);
    };
  }
  if (btnNext) {
    btnNext.onclick = () => {
      if (!isFetchingCompleted) loadCompletedTradesPage(currentCompletedPage + 1);
    };
  }
}

// ============================================================
// LICUADORA DE REPETIDAS
// ============================================================
export function initBlender() {
  blenderSlots = [null, null, null];
  renderBlenderSlots();
  const btnBlend = document.getElementById('btn-blend');
  if (btnBlend) btnBlend.onclick = handleBlendClick;
}

function renderBlenderSlots() {
  for (let i = 0; i < 3; i++) {
    const slotEl = document.getElementById(`blender-slot-${i}`);
    if (!slotEl) continue;

    const sticker = blenderSlots[i];
    if (sticker) {
      slotEl.className = 'blender-slot filled';
      slotEl.innerHTML = `<div class="blender-slot-card">${createStickerCardHTML(sticker)}</div><span class="blender-remove-hint">Quitar</span>`;
      slotEl.onclick = () => {
        blenderSlots[i] = null;
        renderBlenderSlots();
      };
    } else {
      slotEl.className = 'blender-slot empty';
      slotEl.innerHTML = '<div class="blender-slot-plus">+</div><div class="blender-slot-text">Agregar</div>';
      slotEl.onclick = () => openBlenderPicker(i);
    }
  }
  renderBlenderOdds();
  updateBlenderButton();
}

function renderBlenderOdds() {
  const oddsEl = document.getElementById('blender-odds');
  if (!oddsEl) return;

  const summary = getBlendOddsSummary(blenderSlots);
  if (summary.filledCount === 0) {
    oddsEl.innerHTML =
      '<p class="blender-odds-hint">Cargá hasta 3 repetidas para calcular tus probabilidades reales de fusión.</p>';
    return;
  }

  oddsEl.innerHTML = `
    <div class="blender-odds-header">
      <span>Probabilidades de salida (${summary.filledCount}/3 ingredientes)</span>
      ${summary.mode === 'choice' ? '<strong class="blender-odds-special">★ Premio elegible</strong>' : ''}
    </div>
    <div class="blender-odds-bars">
      ${summary.odds
        .map(
          (item) => `
        <div class="blender-odd-row">
          <span class="blender-odd-label" style="color:${item.accent}">${item.label}</span>
          <div class="blender-odd-track"><div class="blender-odd-fill" style="width:${item.pct}%;background:${item.accent}"></div></div>
          <span class="blender-odd-pct">${item.pct}%</span>
        </div>
      `,
        )
        .join('')}
    </div>
  `;
}

function updateBlenderButton() {
  const btn = document.getElementById('btn-blend');
  if (!btn) return;
  const filled = blenderSlots.every((s) => s !== null);
  btn.disabled = !filled;
  btn.textContent =
    filled && isTwoFrancoBlend(blenderSlots)
      ? '⚡ LICUAR Y ELEGIR PREMIO ⚡'
      : '⚡ LICUAR FIGURITAS ⚡';
}

function openBlenderPicker(slotIndex) {
  const pickerTitle = document.getElementById('picker-title');
  const pickerGrid = document.getElementById('picker-grid');
  if (!pickerTitle || !pickerGrid) return;

  pickerTitle.textContent = `Elegir ingrediente (${slotIndex + 1}/3)`;
  const alreadySelectedCounts = {};
  blenderSlots.forEach((s, idx) => {
    if (s && idx !== slotIndex) alreadySelectedCounts[s.id] = (alreadySelectedCounts[s.id] || 0) + 1;
  });

  const candidates = getInventoryStickers()
    .map((s) => ({ ...s, availableCount: Math.max(0, s.availableCount - (alreadySelectedCounts[s.id] || 0)) }))
    .filter((s) => s.availableCount > 0);

  if (candidates.length === 0) {
    pickerGrid.innerHTML = '<p class="empty-state">No tenés copias repetidas disponibles para este espacio.</p>';
  } else {
    pickerGrid.innerHTML = candidates
      .map(
        (s) => `
      <div class="picker-item" data-id="${s.id}">
        <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="picker-img" />
        <span class="picker-name">${s.name}</span>
        <span class="picker-badge">×${s.availableCount}</span>
      </div>
    `,
      )
      .join('');
  }

  pickerGrid.querySelectorAll('.picker-item').forEach((item) => {
    item.onclick = () => {
      const sticker = getSticker(Number(item.dataset.id));
      if (sticker) {
        blenderSlots[slotIndex] = sticker;
        renderBlenderSlots();
      }
      closeModal('sticker-picker-modal');
    };
  });

  openModal('sticker-picker-modal');
}

async function handleBlendClick() {
  const user = getCurrentUser();
  if (!user || blenderSlots.some((s) => s === null)) return;

  const btn = document.getElementById('btn-blend');
  const slotsContainer = document.getElementById('blender-slots-container');
  if (btn) btn.disabled = true;
  slotsContainer?.classList.add('blending');

  await new Promise((resolve) => setTimeout(resolve, 900));
  slotsContainer?.classList.remove('blending');

  if (isTwoFrancoBlend(blenderSlots)) {
    openPrizeChoicePicker(user.uid);
    return;
  }

  try {
    const resultId = calculateBlendResult(blenderSlots);
    const removeIds = blenderSlots.map((s) => s.id);
    await blendStickersInDb(user.uid, removeIds, resultId);

    const resultSticker = getSticker(resultId);
    blenderSlots = [null, null, null];
    if (IS_DEMO_MODE) await initTradeos();
    else renderBlenderSlots();

    playSound('blend');
    showToast(`¡Fusión exitosa! Obtuviste a ${resultSticker.name}`, 'success');
    launchConfetti();
    inspectSticker(resultSticker);
  } catch (err) {
    console.error(err);
    showToast(err.message || 'Error al licuar figuritas', 'error');
    if (btn) btn.disabled = false;
  }
}

function openPrizeChoicePicker(uid) {
  const pickerTitle = document.getElementById('picker-title');
  const pickerGrid = document.getElementById('picker-grid');
  if (!pickerTitle || !pickerGrid) return;

  pickerTitle.textContent = '¡ELEGÍ TU PREMIO! (Fusión 2× JUSTFRANCO)';
  const choices = STICKERS.filter((s) => s.id !== 39);

  pickerGrid.innerHTML = choices
    .map(
      (s) => `
    <div class="picker-item" data-id="${s.id}">
      <img src="${getStickerImageUrl(s)}" alt="${s.name}" class="picker-img" />
      <span class="picker-name">${s.name}</span>
      <span class="picker-sub">${RARITY_META[getStickerRarity(s)]?.shortLabel || ''}</span>
    </div>
  `,
    )
    .join('');

  pickerGrid.querySelectorAll('.picker-item').forEach((item) => {
    item.onclick = async () => {
      const chosen = getSticker(Number(item.dataset.id));
      const removeIds = blenderSlots.map((s) => s.id);
      try {
        await blendStickersInDb(uid, removeIds, chosen.id);
        blenderSlots = [null, null, null];
        closeModal('sticker-picker-modal');
        if (IS_DEMO_MODE) await initTradeos();
        else renderBlenderSlots();

        playSound('gold');
        showToast(`¡Fusión completada! Elegiste a ${chosen.name}`, 'success');
        launchConfetti();
        inspectSticker(chosen);
      } catch {
        showToast('Error al completar la fusión', 'error');
        closeModal('sticker-picker-modal');
      }
    };
  });

  openModal('sticker-picker-modal');
}
