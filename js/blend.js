// Lógica pura de fusión para la Licuadora de Repetidas (reglas reales WCOP 2026)
import { STICKERS, RARITY_META, getStickerRarity } from './data.js';

export const RARITY_LEVELS = {
  comun: 1,
  era: 2,
  rara: 3,
  super_rara: 4,
  ultra_rara: 5,
};

export const LEVEL_TO_RARITY = {
  1: 'comun',
  2: 'era',
  3: 'rara',
  4: 'super_rara',
  5: 'ultra_rara',
};

/**
 * Indica si la combinación actual incluye al menos dos JUSTFRANCO (desbloquea elección libre).
 * @param {Array<{name?: string} | null>} stickers
 * @returns {boolean}
 */
export function isTwoFrancoBlend(stickers) {
  if (!Array.isArray(stickers)) return false;
  return stickers.filter((s) => s?.name === 'JUSTFRANCO').length >= 2;
}

/**
 * Calcula los pesos normalizados por nivel de rareza (1..5) según los ingredientes ingresados.
 * @param {string[]} inputRarities
 * @returns {{ weights: Record<number, number>, minLevel: number, maxAllowedLevel: number }}
 */
export function computeBlendWeights(inputRarities) {
  const inputLevels = inputRarities.map((r) => RARITY_LEVELS[r] || 1);
  const minLevel = Math.min(...inputLevels);
  const maxLevel = Math.max(...inputLevels);

  const superRaraCount = inputRarities.filter((r) => r === 'super_rara').length;
  const containsUltra = inputRarities.includes('ultra_rara');
  const isFrancoAllowed = containsUltra || superRaraCount === 3;
  const maxAllowedLevel = isFrancoAllowed ? Math.min(5, maxLevel + 1) : Math.min(4, maxLevel + 1);

  const rawWeights = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const level of inputLevels) {
    rawWeights[level] += 0.6;

    if (level + 1 <= maxAllowedLevel) {
      rawWeights[level + 1] += 0.25;
    } else {
      rawWeights[level] += 0.25;
    }

    if (level - 1 >= 1) {
      rawWeights[level - 1] += 0.15;
    } else {
      rawWeights[level] += 0.15;
    }
  }

  for (let lvl = 1; lvl <= 5; lvl++) {
    if (lvl < minLevel) rawWeights[lvl] = 0;
  }

  let total = Object.values(rawWeights).reduce((acc, val) => acc + val, 0);
  if (total <= 0) {
    rawWeights[minLevel] = 1;
    total = 1;
  }

  const weights = {};
  for (let lvl = 1; lvl <= 5; lvl++) {
    weights[lvl] = rawWeights[lvl] / total;
  }

  return { weights, minLevel, maxAllowedLevel };
}

/**
 * Devuelve las probabilidades por rareza (en porcentaje entero/decimal) para mostrar en la UI.
 * @param {Array<object | null>} slotStickers
 * @returns {{ mode: 'incomplete'|'weighted'|'choice', filledCount: number, odds: Array<{rarity: string, label: string, accent: string, pct: number}> }}
 */
export function getBlendOddsSummary(slotStickers) {
  const valid = (slotStickers || []).filter(Boolean);
  if (valid.length === 0) {
    return { mode: 'incomplete', filledCount: 0, odds: [] };
  }
  if (valid.length === 3 && isTwoFrancoBlend(valid)) {
    return {
      mode: 'choice',
      filledCount: 3,
      odds: [
        {
          rarity: 'ultra_rara',
          label: 'Elección libre (2× JUSTFRANCO)',
          accent: RARITY_META.ultra_rara.accent,
          pct: 100,
        },
      ],
    };
  }

  const rarities = valid.map((s) => getStickerRarity(s));
  const { weights } = computeBlendWeights(rarities);
  const odds = Object.entries(weights)
    .filter(([, w]) => w > 0.0001)
    .map(([lvl, w]) => {
      const rarity = LEVEL_TO_RARITY[Number(lvl)];
      const meta = RARITY_META[rarity];
      return {
        rarity,
        label: meta.label,
        accent: meta.accent,
        pct: Math.round(w * 1000) / 10,
      };
    })
    .sort((a, b) => b.pct - a.pct);

  return {
    mode: valid.length === 3 ? 'weighted' : 'incomplete',
    filledCount: valid.length,
    odds,
  };
}

/**
 * Ejecuta la ruleta de la Licuadora sobre 3 figuritas válidas, sin repetir ninguno de los IDs de entrada.
 * @param {Array<object>} blenderStickers
 * @param {() => number} [rng]
 * @returns {number} ID de la figurita resultante
 */
export function calculateBlendResult(blenderStickers, rng = Math.random) {
  if (!Array.isArray(blenderStickers) || blenderStickers.length !== 3 || blenderStickers.some((s) => !s)) {
    throw new Error('Se necesitan 3 figuritas para licuar');
  }

  const inputRarities = blenderStickers.map((s) => getStickerRarity(s));
  const inputIds = blenderStickers.map((s) => s.id);
  const { weights, minLevel } = computeBlendWeights(inputRarities);

  const roll = rng();
  let cumulative = 0;
  let selectedLevel = minLevel;

  for (let lvl = 1; lvl <= 5; lvl++) {
    if (weights[lvl] <= 0) continue;
    cumulative += weights[lvl];
    if (roll <= cumulative) {
      selectedLevel = lvl;
      break;
    }
  }

  const selectedRarity = LEVEL_TO_RARITY[selectedLevel];
  let pool = STICKERS.filter((s) => getStickerRarity(s) === selectedRarity && !inputIds.includes(s.id));

  if (pool.length === 0) {
    for (let lvl = minLevel; lvl <= 5; lvl++) {
      const rarity = LEVEL_TO_RARITY[lvl];
      pool = STICKERS.filter((s) => getStickerRarity(s) === rarity && !inputIds.includes(s.id));
      if (pool.length > 0) break;
    }
  }

  if (pool.length === 0) {
    pool = STICKERS.filter((s) => !inputIds.includes(s.id));
  }

  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx].id;
}
