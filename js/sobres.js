// Lógica de apertura de sobres 3D, escenarios demo, vitrina de acabados y canje de códigos
import { IS_DEMO_MODE } from './firebase-config.js';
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
  'WCOP26',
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

const DEMO_SCENARIOS = [
  { id: 'random', label: 'Sorpresa (probabilidades reales)' },
  { id: 'finishes', label: 'Muestra de acabados (3)' },
  { id: 'captains', label: 'Capitanes + Dorado' },
  { id: 'four', label: 'Sobre Chetado (4 figuritas)' },
  { id: 'two', label: 'Sobre Fallido (2 figuritas)' },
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

function buildScenarioPack(scenarioId) {
  const presets = {
    finishes: { ids: [4, 27, 13], type: 'normal' },
    captains: { ids: [1, 2, 13], type: 'normal' },
    four: { ids: [6, 1, 27, 13], type: 'chetado' },
    two: { ids: [48, 64], type: 'fallido' },
  };
  if (presets[scenarioId]) return presets[scenarioId];
  const size = getPackSize();
  return { ids: getRandomStickers(size.count), type: size.type };
}

export async function initSobres() {
  disposeSobres();
  const user = getCurrentUser();
  if (!user) return;
  const ownRevision = revision;

  const host = document.getElementById('envelope-container');
  host.classList.remove('hidden');

  const demoHint = document.getElementById('redeem-demo-hint');
  if (demoHint) demoHint.classList.toggle('hidden', !IS_DEMO_MODE);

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

  experience = mountPackExperience(host, {
    repeatable: IS_DEMO_MODE,
    scenarios: IS_DEMO_MODE ? DEMO_SCENARIOS : null,
    async draw(scenarioId) {
      if (getCurrentUser()?.uid !== user.uid) {
        throw new Error('Tu sesión cambió. Volvé a cargar la página.');
      }
      const pack = IS_DEMO_MODE ? buildScenarioPack(scenarioId) : buildScenarioPack('random');
      const result = await claimVisualPack(user.uid, pack.ids, currentCode);
      if (ownRevision === revision && getCurrentUser()?.uid === user.uid) {
        lastDate = result.lastEnvelopeDate;
      }
      return { stickers: result.stickers, type: pack.type };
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

      if (!IS_DEMO_MODE && canOpenEnvelope(lastDate)) {
        const daily = document.createElement('button');
        daily.type = 'button';
        daily.className = 'v-button v-button-ghost';
        daily.textContent = 'Ir al sobre del día →';
        daily.onclick = initSobres;
        actions.append(daily);
      }
    },
  });

  if (IS_DEMO_MODE) return;

  const countdown = document.createElement('p');
  countdown.className = 'v-app-timer';
  host.append(countdown);

  function tick() {
    const button = host.querySelector('.v-open');
    const unavailable = !currentCode && !canOpenEnvelope(lastDate);
    if (button && !button.hidden && !experience?.busy) {
      button.disabled = unavailable;
      button.textContent = unavailable
        ? 'El próximo sobre te espera'
        : currentCode
          ? 'Abrir sobre de regalo ↗'
          : 'Abrir sobre ↗';
    }
    countdown.hidden = !unavailable;
    if (unavailable) {
      const time = getTimeUntilNextEnvelope();
      countdown.textContent = `Próximo sobre en ${[time.hours, time.minutes, time.seconds]
        .map((n) => String(n).padStart(2, '0'))
        .join(':')}`;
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
