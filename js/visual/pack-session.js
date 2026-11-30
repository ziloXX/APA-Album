import { RARITY_META, getSticker, getStickerRarity } from '../data.js';

export function describePack(ids, album = [], inventory = {}) {
  const seen = new Set(album);
  Object.entries(inventory).forEach(([id, count]) => { if (count > 0) seen.add(Number(id)); });
  return ids.map(id => {
    const sticker = getSticker(id);
    if (!sticker) throw new Error('Figurita desconocida');
    const isNew = !seen.has(id);
    seen.add(id);
    return { ...sticker, rarity: getStickerRarity(sticker), isNew, isRepeated: !isNew };
  });
}

/** Ordena las figuritas de menor a mayor rareza para dejar la mejor para el final de la pila. */
export function orderPackForReveal(stickers = []) {
  return [...stickers].sort((a, b) => {
    const tierA = RARITY_META[a?.rarity || getStickerRarity(a)]?.tier ?? 1;
    const tierB = RARITY_META[b?.rarity || getStickerRarity(b)]?.tier ?? 1;
    return tierA - tierB;
  });
}

export class PackSession {
  state = 'ready';
  receipt = null;
  revealed = new Set();

  async open(draw) {
    if (this.state !== 'ready') return null;
    this.state = 'opening';
    try {
      const receipt = await draw();
      if (!receipt?.stickers?.length) throw new Error('El sobre no contiene figuritas');
      this.receipt = receipt;
      this.state = 'revealing';
      return receipt;
    } catch (error) {
      this.state = 'ready';
      throw error;
    }
  }

  reveal(index) {
    if (!['revealing', 'complete'].includes(this.state) || !Number.isInteger(index) || index < 0 || index >= this.receipt.stickers.length || this.revealed.has(index)) return false;
    this.revealed.add(index);
    if (this.revealed.size === this.receipt.stickers.length) this.state = 'complete';
    return true;
  }

  revealAll() { this.receipt?.stickers.forEach((_, index) => this.reveal(index)); }
}
