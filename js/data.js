// Datos completos del álbum (68 figuritas, 9 categorías, 5 acabados)
import { assetUrl } from './assets.js';

/** Cantidad base de figuritas por sobre diario */
export const DAILY_STICKER_COUNT = 3;

/** Metadatos visuales y etiquetas de las 5 rarezas / acabados 3D */
export const RARITY_META = {
  comun: { label: 'Satinada', shortLabel: 'Satinada', tier: 1, accent: '#9ed8ee' },
  era: { label: 'Edición Histórica', shortLabel: 'Histórica', tier: 2, accent: '#b7c8d6' },
  rara: { label: 'Escudo Foil', shortLabel: 'Escudo Foil', tier: 3, accent: '#62c3f0' },
  super_rara: { label: 'Holográfica', shortLabel: 'Holográfica', tier: 4, accent: '#a89bff' },
  ultra_rara: { label: 'Edición Dorada', shortLabel: 'Dorada', tier: 5, accent: '#e5c470' },
};

/** Todas las 68 figuritas de la colección WCOP 2026 */
export const STICKERS = [
  // ── CAPITANES ──────────────────────────────────────────────
  { id: 1, name: 'HSBT', category: 'capitan', tier: 'Capitán', number: 1, image: 'assets/stickers/hsbt.jpg', description: 'El líder indiscutido. Estrategia pura y mano firme en cada batalla.' },
  { id: 2, name: 'haxlolo', category: 'capitan', tier: 'Capitán', number: 2, image: 'assets/stickers/haxlolo.jpg', description: 'Visión de juego sobrenatural. Siempre un paso adelante del rival.' },
  { id: 3, name: 'el pauasito', category: 'capitan', tier: 'Capitán', number: 3, image: 'assets/stickers/elpauasito.jpg', description: 'Carisma y talento a partes iguales. La voz del equipo.' },

  // ── TITULARES ──────────────────────────────────────────────
  { id: 4, name: 'ENZONANA', category: 'titular', tier: 'SM OU', number: 4, image: 'assets/stickers/enzonana.jpg', description: 'WCAP CHAMPION | SM OU' },
  { id: 5, name: 'DESTRO16', category: 'titular', tier: 'ORAS OU', number: 5, image: 'assets/stickers/destro16.jpg', description: 'ROAPL RISING STAR | ORAS OU' },
  { id: 6, name: 'CROSSIA', category: 'titular', tier: 'SV UBERS', number: 6, image: 'assets/stickers/crossia.jpg', description: 'UBERS WINTER LEAGUE CHAMPION | SV UBERS' },
  { id: 7, name: 'ACR1', category: 'titular', tier: 'SV OU', number: 7, image: 'assets/stickers/acr1.jpg', description: 'FRIENDSHIP ENJOYER | SV OU' },
  { id: 8, name: 'GABRIELOPEZ', category: 'titular', tier: 'SM OU', number: 8, image: 'assets/stickers/gabrielopez.jpg', description: 'WCAP CHAMPION | SM OU' },
  { id: 9, name: 'HSBT', category: 'titular', tier: 'SV OU', number: 9, image: 'assets/stickers/hsbt-titular.jpg', description: 'WCAP CHAMPION | SV OU' },
  { id: 10, name: 'MAXISC23', category: 'titular', tier: 'SS SV OU', number: 10, image: 'assets/stickers/maxisc23.jpg', description: 'WCOP MAIN EVENTER | SS SV OU' },
  { id: 11, name: 'HAXLOLO', category: 'titular', tier: 'SV UU OU', number: 11, image: 'assets/stickers/haxlolo-titular.jpg', description: '2-1 WCOP POOLS | SV UU OU' },
  { id: 12, name: 'TORYYY', category: 'titular', tier: 'SV OU', number: 12, image: 'assets/stickers/toryyy.jpg', description: 'PROUD APA PLAYER | SV OU' },
  { id: 13, name: 'JUSTFRANCO', category: 'titular', tier: 'SV UU', number: 13, image: 'assets/stickers/justfranco.jpg', description: 'TIEBREAKER LEGEND | ULTRA RARE GOLDEN BALLER' },

  // ── SUPLENTES ──────────────────────────────────────────────
  { id: 14, name: 'ZILOXX', category: 'suplente', tier: 'SV OU', number: 14, image: 'assets/stickers/ziloxx.jpg', description: 'APA FOUNDER | SV OU' },
  { id: 15, name: 'ILSB', category: 'suplente', tier: 'SS SV OU | SV UBERS', number: 15, image: 'assets/stickers/ilsb.jpg', description: 'WCAP CHAMPION | SS SV OU | SV UBERS' },
  { id: 16, name: 'SOUJI/AKUMU', category: 'suplente', tier: 'SM OU', number: 16, image: 'assets/stickers/souji.jpg', description: 'WCAP CHAMPION | SM OU' },
  { id: 17, name: 'HATE=Sylveon', category: 'suplente', tier: 'SV UBERS', number: 17, image: 'assets/stickers/hatesylveon.jpg', description: 'SKILUSH | SV UBERS' },
  { id: 18, name: 'OLD LEMONS', category: 'suplente', tier: 'SS OU | ORAS OU', number: 18, image: 'assets/stickers/oldlemons.jpg', description: 'WCAP WINNER | SS OU | ORAS OU' },

  // ── EXTRAS ─────────────────────────────────────────────────
  { id: 19, name: 'RAICHY', category: 'extra', tier: 'SS OU', number: 19, image: 'assets/stickers/electricitycat.jpg', description: 'SS OU - ADV WC CHAMPION' },
  { id: 20, name: 'ELECTRICITYCAT', category: 'extra', tier: 'ORAS OU', number: 20, image: 'assets/stickers/raichy.jpg', description: 'ORAS OU - TRIPLE ORASPL WINNER' },

  // ── LOGOS PATRIOS ──────────────────────────────────────────
  { id: 21, name: 'ARG NBTeam 2010', category: 'patrio', tier: 'Logo', number: 21, image: 'assets/stickers/arg_nbteam_2010.jpg', description: 'Escudo histórico' },
  { id: 22, name: 'RoA Olympics 2019', category: 'patrio', tier: 'Logo', number: 22, image: 'assets/stickers/roa_olympics_2019.jpg', description: 'Escudo histórico' },
  { id: 23, name: 'Wcop 2020', category: 'patrio', tier: 'Logo', number: 23, image: 'assets/stickers/wcop_2020.jpg', description: 'Escudo WCOP' },
  { id: 24, name: 'Wcop 2021 y 2023', category: 'patrio', tier: 'Logo', number: 24, image: 'assets/stickers/wcop_2021_2023.jpg', description: 'Escudo WCOP' },
  { id: 25, name: 'Wcop 2022', category: 'patrio', tier: 'Logo', number: 25, image: 'assets/stickers/wcop_2022.jpg', description: 'Escudo WCOP' },
  { id: 26, name: 'Wcop 2024', category: 'patrio', tier: 'Logo', number: 26, image: 'assets/stickers/wcop_2024.jpg', description: 'Escudo WCOP' },
  { id: 27, name: 'Wcop 2025 y 2026', category: 'patrio', tier: 'Logo', number: 27, image: 'assets/stickers/wcop_2025_2026.jpg', description: 'Escudo oficial' },
  { id: 28, name: 'Wcap 2025', category: 'patrio', tier: 'Logo', number: 28, image: 'assets/stickers/wcap_2025.jpg', description: 'Escudo WCAP' },
  { id: 29, name: 'RBYWcop 2025', category: 'patrio', tier: 'Logo', number: 29, image: 'assets/stickers/rbywcop_2025.jpg', description: 'Escudo RBY WCOP' },
  { id: 30, name: 'LTWcop 2025', category: 'patrio', tier: 'Logo', number: 30, image: 'assets/stickers/ltwcop_2025.jpg', description: 'Escudo LT WCOP' },

  // ── NET BATTLE ERA ─────────────────────────────────────────
  { id: 31, name: 'DARKTHUNDER', category: 'netbattle', tier: 'Net Battle', number: 31, image: 'assets/stickers/darkthunder.jpg', description: 'Net Battle Era Player' },
  { id: 32, name: 'DEATHWING', category: 'netbattle', tier: 'Net Battle', number: 32, image: 'assets/stickers/deathwing.jpg', description: 'Net Battle Era Player' },
  { id: 33, name: 'FRANCIS', category: 'netbattle', tier: 'Net Battle', number: 33, image: 'assets/stickers/francis.jpg', description: 'Net Battle Era Player' },
  { id: 34, name: 'KAI', category: 'netbattle', tier: 'Net Battle', number: 34, image: 'assets/stickers/kai.jpg', description: 'Net Battle Era Player' },
  { id: 35, name: 'MACEWINDU', category: 'netbattle', tier: 'Net Battle', number: 35, image: 'assets/stickers/macewindu.jpg', description: 'Net Battle Era Player' },
  { id: 36, name: 'VIAGRA', category: 'netbattle', tier: 'Net Battle', number: 36, image: 'assets/stickers/viagra.jpg', description: 'Net Battle Era Player' },
  { id: 37, name: 'MALVIN', category: 'netbattle', tier: 'Net Battle', number: 37, image: 'assets/stickers/malvin.jpg', description: 'Net Battle Era Player' },
  { id: 38, name: 'RAICHY', category: 'netbattle', tier: 'Net Battle', number: 38, image: 'assets/stickers/raichy-netbattle.jpg', description: 'Net Battle Era Player' },
  { id: 39, name: 'madaraxD', category: 'netbattle', tier: 'Net Battle', number: 39, image: 'assets/stickers/madaraxd.jpg', description: 'Net Battle Era Player' },

  // ── PANDORA ERA (2014-2016) ────────────────────────────────
  { id: 40, name: 'COV3RRIDE', category: 'pandora', tier: 'Pandora', number: 40, image: 'assets/stickers/coverride.jpg', description: 'Pandora Era Player' },
  { id: 41, name: 'ENZONANA', category: 'pandora', tier: 'Pandora', number: 41, image: 'assets/stickers/enzonana-pandora.jpg', description: 'Pandora Era Player' },
  { id: 42, name: 'IVOPOST', category: 'pandora', tier: 'Pandora', number: 42, image: 'assets/stickers/ivopost.jpg', description: 'Pandora Era Player' },
  { id: 43, name: 'SM LARVITAR', category: 'pandora', tier: 'Pandora', number: 43, image: 'assets/stickers/larvitar.jpg', description: 'Pandora Era Player' },
  { id: 44, name: 'NICOTHEREAPER', category: 'pandora', tier: 'Pandora', number: 44, image: 'assets/stickers/nicothereaper.jpg', description: 'Pandora Era Player' },
  { id: 45, name: 'EL OCTAVO MES', category: 'pandora', tier: 'Pandora', number: 45, image: 'assets/stickers/eloctavomes.jpg', description: 'Pandora Era Player' },
  { id: 46, name: 'IKU ZU-!', category: 'pandora', tier: 'Pandora', number: 46, image: 'assets/stickers/pato.jpg', description: 'Pandora Era Player' },
  { id: 47, name: 'SHINGU METEORAITO', category: 'pandora', tier: 'Pandora', number: 47, image: 'assets/stickers/shingu.jpg', description: 'Pandora Era Player' },

  // ── SMOGON ERA (2019-2025) ─────────────────────────────────
  { id: 48, name: 'ALENPA', category: 'smogon', tier: 'Smogon', number: 48, image: 'assets/stickers/alenpa.jpg', description: 'Smogon Era Player' },
  { id: 49, name: 'LARVII', category: 'smogon', tier: 'Smogon', number: 49, image: 'assets/stickers/larvii-smogon.jpg', description: 'Smogon Era Player' },
  { id: 50, name: 'ENZUNO', category: 'smogon', tier: 'Smogon', number: 50, image: 'assets/stickers/enzuno.jpg', description: 'Smogon Era Player' },
  { id: 51, name: 'VOLG', category: 'smogon', tier: 'Smogon', number: 51, image: 'assets/stickers/volg.jpg', description: 'Smogon Era Player' },
  { id: 52, name: 'ADE50', category: 'smogon', tier: 'Smogon', number: 52, image: 'assets/stickers/ade50.jpg', description: 'Smogon Era Player' },
  { id: 53, name: 'ZILOXX', category: 'smogon', tier: 'Smogon', number: 53, image: 'assets/stickers/ziloxx-smogon.jpg', description: 'Smogon Era Player' },
  { id: 54, name: 'RAICHY', category: 'smogon', tier: 'Smogon', number: 54, image: 'assets/stickers/raichy-smogon.jpg', description: 'Smogon Era Player' },
  { id: 55, name: 'ENZONANA', category: 'smogon', tier: 'Smogon', number: 55, image: 'assets/stickers/enzonana-smogon.jpg', description: 'Smogon Era Player' },
  { id: 56, name: 'FILI', category: 'smogon', tier: 'Smogon', number: 56, image: 'assets/stickers/fili.jpg', description: 'Smogon Era Player' },
  { id: 57, name: 'FACHERO2003', category: 'smogon', tier: 'Smogon', number: 57, image: 'assets/stickers/fachero2003.jpg', description: 'Smogon Era Player' },
  { id: 58, name: 'LUCHIK', category: 'smogon', tier: 'Smogon', number: 58, image: 'assets/stickers/luchik.jpg', description: 'Smogon Era Player' },
  { id: 59, name: 'ELECTRICITYCAT', category: 'smogon', tier: 'Smogon', number: 59, image: 'assets/stickers/ecat-smogon.jpg', description: 'Smogon Era Player' },
  { id: 60, name: 'TOPLEL TOPKEK', category: 'smogon', tier: 'Smogon', number: 60, image: 'assets/stickers/toplel.jpg', description: 'Smogon Era Player' },
  { id: 61, name: 'KYUNDAI', category: 'smogon', tier: 'Smogon', number: 61, image: 'assets/stickers/kyundai.jpg', description: 'Smogon Era Player' },

  // ── PICARDIAS ──────────────────────────────────────────────
  { id: 62, name: 'WILLY', category: 'picardias', tier: 'Picardías', number: 62, image: 'assets/stickers/willy.jpg', description: 'Picardías Era Player' },
  { id: 63, name: 'FILI', category: 'picardias', tier: 'Picardías', number: 63, image: 'assets/stickers/fili-picardias.jpg', description: 'Picardías Era Player' },
  { id: 64, name: 'CHARRO', category: 'picardias', tier: 'Picardías', number: 64, image: 'assets/stickers/charro.jpg', description: 'Picardías Era Player' },
  { id: 65, name: 'TLTK', category: 'picardias', tier: 'Picardías', number: 65, image: 'assets/stickers/tltk.jpg', description: 'Picardías Era Player' },
  { id: 66, name: 'NANA CONK', category: 'picardias', tier: 'Picardías', number: 66, image: 'assets/stickers/nanaconk.jpg', description: 'Picardías Era Player' },
  { id: 67, name: 'BANNED DEUCERS', category: 'picardias', tier: 'Picardías', number: 67, image: 'assets/stickers/banneddeucers.jpg', description: 'Picardías Era Player' },
  { id: 68, name: 'CHINCHILLA HINAMARU', category: 'picardias', tier: 'Picardías', number: 68, image: 'assets/stickers/chinchilla.jpg', description: 'Picardías Era Player' },
];

export const CATEGORIES = {
  capitan: 'CAPITANES',
  titular: 'TITULARES',
  suplente: 'SUPLENTES',
  extra: 'EXTRAS',
  patrio: 'LOGOS PATRIOS',
  netbattle: 'NET BATTLE ERA',
  pandora: 'PANDORA ERA',
  smogon: 'SMOGON ERA',
  picardias: 'PICARDÍAS',
};

export const STICKERS_BY_CATEGORY = {
  capitan: STICKERS.filter((s) => s.category === 'capitan'),
  titular: STICKERS.filter((s) => s.category === 'titular'),
  suplente: STICKERS.filter((s) => s.category === 'suplente'),
  extra: STICKERS.filter((s) => s.category === 'extra'),
  patrio: STICKERS.filter((s) => s.category === 'patrio'),
  netbattle: STICKERS.filter((s) => s.category === 'netbattle'),
  pandora: STICKERS.filter((s) => s.category === 'pandora'),
  smogon: STICKERS.filter((s) => s.category === 'smogon'),
  picardias: STICKERS.filter((s) => s.category === 'picardias'),
};

export function getSticker(id) {
  return STICKERS.find((s) => s.id === id);
}

export function getStickerImageUrl(sticker) {
  return sticker?.image ? assetUrl(sticker.image) : '';
}

export function getStickerRarity(sticker) {
  if (!sticker) return 'comun';
  if (sticker.name === 'JUSTFRANCO') return 'ultra_rara';
  if (sticker.category === 'capitan') return 'super_rara';
  if (sticker.category === 'patrio') return 'rara';
  if (['netbattle', 'pandora', 'smogon', 'picardias'].includes(sticker.category)) return 'era';
  return 'comun';
}

export function getRarityLabel(rarity) {
  return RARITY_META[rarity]?.label || RARITY_META.comun.label;
}

/**
 * Sortea `count` IDs de figuritas respetando las probabilidades reales:
 * 5% Ultra Rara, 10% Súper Rara, 20% Rara, 25% Común, 40% Era.
 */
export function getRandomStickers(count, rng = Math.random) {
  const ids = [];
  const comunes = STICKERS.filter((s) => getStickerRarity(s) === 'comun');
  const eras = STICKERS.filter((s) => getStickerRarity(s) === 'era');
  const raras = STICKERS.filter((s) => getStickerRarity(s) === 'rara');
  const superRaras = STICKERS.filter((s) => getStickerRarity(s) === 'super_rara');
  const ultraRaras = STICKERS.filter((s) => getStickerRarity(s) === 'ultra_rara');

  for (let i = 0; i < count; i++) {
    const roll = rng();
    let pool = comunes;
    if (roll < 0.05 && ultraRaras.length > 0) pool = ultraRaras;
    else if (roll < 0.15 && superRaras.length > 0) pool = superRaras;
    else if (roll < 0.35 && raras.length > 0) pool = raras;
    else if (roll < 0.6 && comunes.length > 0) pool = comunes;
    else if (eras.length > 0) pool = eras;

    const index = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
    ids.push(pool[index].id);
  }

  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

/**
 * Tamaño dinámico de sobre: 5% Chetado (4), 5% Fallido (2), 90% Normal (3).
 */
export function getPackSize(rng = Math.random) {
  const roll = rng();
  if (roll < 0.05) return { count: 4, type: 'chetado' };
  if (roll < 0.1) return { count: 2, type: 'fallido' };
  return { count: DAILY_STICKER_COUNT, type: 'normal' };
}
