// Lógica de apertura de sobres 3D diarios/canjeados, vitrina de acabados y canje de códigos
import { getRandomStickers, getPackSize, getSticker } from './data.js';
import { getCurrentUser } from './auth.js';
import {
  getLastEnvelopeDate,
  canOpenEnvelope,
  getTimeUntilNextEnvelope,
  getAlbum,
  getInventory,
  pasteMultipleStickers,
  getRedeemedCodes,
  claimVisualPack,
} from './store.js';
import { showToast, setButtonLoading } from './ui-utils.js';
import { mountPackExperience } from './visual/pack-experience.js';
import { inspectSticker } from './visual/inspector.js';

const VALID_CODES = [
  'X7K2M',
  'R9P4W',
  'B3N8F',
  'T5Q1J',
  'H6V9C',
  'D2L7Y',
  'G4S8A',
  'F1W3E',
  'N8K5R',
  'P7M2T',
  'J9B6V',
  'L3H4X',
  'Q5D1N',
  'W8F7G',
  'A2C9S',
  'Y6E3K',
  'V4R8P',
  'M1T5L',
  'S7J2H',
  'E9W6B',
];

let experience = null;
let timer = null;
let revision = 0;
let currentCode = null;
let lastDate = null;
let redeemBusy = false;

export function disposeSobres() {
  revision++;
  clearInterval(timer);
  timer = null;
  experience?.dispose();
  experience = null;
}

export async function initSobres() {
  disposeSobres();
  const user = getCurrentUser();
  if (!user) return;
  const ownRevision = revision;

  const host = document.getElementById('envelope-container');
  host.classList.remove('hidden');

  wireFinishesShowcase();
  document.getElementById('btn-redeem-code').onclick = redeemCode;

  try {
    const loadedDate = await getLastEnvelopeDate(user.uid);
    if (ownRevision !== revision || getCurrentUser()?.uid !== user.uid) return;
    lastDate = loadedDate;
    currentCode = null;
    mountExperience(user, host);
  } catch {
    if (ownRevision === revision) {
      host.innerHTML =
        '<div class="v-error-box"><p class="v-app-timer">No pudimos cargar tu sobre.</p><button type="button" class="btn btn-primary">Reintentar</button></div>';
      host.querySelector('button').onclick = initSobres;
    }
  }
}

function wireFinishesShowcase() {
  document.querySelectorAll('#finishes-showcase [data-sticker]').forEach((button) => {
    button.onclick = () => {
      const sticker = getSticker(Number(button.dataset.sticker));
      if (sticker) inspectSticker(sticker);
    };
  });
}

function mountExperience(user, host) {
  experience?.dispose();
  clearInterval(timer);
  const ownRevision = revision;
  const initiallyAvailable = Boolean(currentCode) || canOpenEnvelope(lastDate);

  experience = mountPackExperience(host, {
    repeatable: false,
    canOpen: initiallyAvailable,
    async draw() {
      if (getCurrentUser()?.uid !== user.uid) {
        throw new Error('Tu sesión cambió. Volvé a cargar la página.');
      }
      const size = getPackSize();
      const ids = getRandomStickers(size.count);
      const result = await claimVisualPack(user.uid, ids, currentCode);
      if (ownRevision === revision && getCurrentUser()?.uid === user.uid) {
        lastDate = result.lastEnvelopeDate;
      }
      return { stickers: result.stickers, type: size.type };
    },
    async onPaste(receipt) {
      if (getCurrentUser()?.uid !== user.uid) throw new Error('Tu sesión cambió.');
      const [album, inventory] = await Promise.all([getAlbum(user.uid), getInventory(user.uid)]);
      const ids = [...new Set(receipt.stickers.map((s) => s.id))].filter(
        (id) => !album.includes(id) && (inventory[id] || 0) > 0,
      );
      await pasteMultipleStickers(user.uid, ids);
      return ids;
    },
    onComplete() {
      if (ownRevision !== revision) return;
      currentCode = null;
      const actions = host.querySelector('.v-result-actions');
      if (!actions) return;

      const albumBtn = document.createElement('button');
      albumBtn.type = 'button';
      albumBtn.className = 'v-button v-button-ghost';
      albumBtn.textContent = 'Ver álbum →';
      albumBtn.onclick = () => document.querySelector('.nav-link[data-page="album"]')?.click();
      actions.append(albumBtn);

      if (canOpenEnvelope(lastDate)) {
        const daily = document.createElement('button');
        daily.type = 'button';
        daily.className = 'v-button v-button-ghost';
        daily.textContent = 'Ir al sobre del día →';
        daily.onclick = initSobres;
        actions.append(daily);
      }
    },
  });

  function tick() {
    const button = host.querySelector('.v-open');
    const note = host.querySelector('.v-open-note');
    const unavailable = !currentCode && !canOpenEnvelope(lastDate);
    experience?.setCanOpen(!unavailable);

    if (button && !button.hidden && !experience?.busy) {
      button.disabled = unavailable;
      button.classList.toggle('v-open--cooldown', unavailable);

      if (unavailable) {
        const time = getTimeUntilNextEnvelope();
        const hhmmss = [time.hours, time.minutes, time.seconds]
          .map((n) => String(n).padStart(2, '0'))
          .join(':');
        const countdownEl = button.querySelector('.v-open-countdown');
        if (countdownEl) {
          countdownEl.textContent = hhmmss;
        } else {
          button.innerHTML = `<span class="v-open-cooldown-label">Próximo sobre en</span><strong class="v-open-countdown">${hhmmss}</strong>`;
        }
        if (note) {
          note.textContent = 'Podés girar el sobre en 3D o canjear un código de victoria abajo.';
        }
      } else {
        button.innerHTML = currentCode
          ? 'Abrir sobre de regalo <span>↗</span>'
          : 'Abrir sobre <span>↗</span>';
        if (note) {
          note.textContent = 'Arrastrá el borde superior para cortar o girá el sobre para inspeccionarlo.';
        }
      }
    }
  }
  tick();
  timer = setInterval(tick, 1000);
}

async function redeemCode() {
  const user = getCurrentUser();
  if (!user || redeemBusy) return;
  if (experience?.busy) {
    showToast('Esperá a que termine la apertura.', 'info');
    return;
  }

  const input = document.getElementById('redeem-code-input');
  const button = document.getElementById('btn-redeem-code');
  const code = input.value.trim().toUpperCase();
  if (!code) {
    showToast('Ingresá un código para canjear', 'warning');
    return;
  }
  if (!VALID_CODES.includes(code)) {
    showToast('Código inválido', 'error');
    return;
  }

  redeemBusy = true;
  setButtonLoading(button, true);
  try {
    const redeemed = await getRedeemedCodes(user.uid);
    if (redeemed.includes(code)) {
      showToast('Ya canjeaste este código', 'error');
      return;
    }
    currentCode = code;
    input.value = '';
    const host = document.getElementById('envelope-container');
    mountExperience(user, host);
    showToast('Código listo: abrí tu sobre de regalo arriba', 'success');
    host.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    showToast('No se pudo verificar el código', 'error');
  } finally {
    redeemBusy = false;
    setButtonLoading(button, false);
  }
}
