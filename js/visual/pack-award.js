import { describePack } from './pack-session.js';

export function preparePackAward(snapshot, ids, { date, code = null, allowRepeatDaily = false }) {
  if (!snapshot.user) throw new Error('No se encontró tu cuenta. Volvé a iniciar sesión.');
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 4) throw new Error('Sobre inválido');
  if (!code && !allowRepeatDaily && snapshot.user.lastEnvelopeDate === date) {
    throw new Error('Ya abriste tu sobre de hoy.');
  }
  if (code && snapshot.codes.includes(code)) throw new Error('Ya canjeaste este código.');

  const stickers = describePack(ids, snapshot.album, snapshot.inventory);
  const inventory = { ...snapshot.inventory };
  ids.forEach((id) => {
    inventory[id] = (inventory[id] || 0) + 1;
  });

  return {
    inventory,
    stickers,
    user: code ? { ...snapshot.user } : { ...snapshot.user, lastEnvelopeDate: date },
    codes: code ? [...snapshot.codes, code] : [...snapshot.codes],
  };
}
