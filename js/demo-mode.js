// Almacenamiento local simulado para el Modo Demo interactivo (sin Firebase).
// Incluye datos iniciales realistas (álbum parcialmente lleno, repetidas, tradeos y ranking).
import { IS_DEMO_MODE } from './firebase-config.js';
import { preparePackAward } from './visual/pack-award.js';

export { IS_DEMO_MODE };

export const DEMO_VISITOR_USER = {
  uid: 'demo_visitor',
  username: 'Visitante',
  displayName: 'Visitante',
};

const LS_PREFIX = 'apa_album_demo_v2_';
const LS_USERS_KEY = `${LS_PREFIX}users`;
const LS_CURRENT_USER_KEY = `${LS_PREFIX}current_user`;
const LS_DOCS_KEY = `${LS_PREFIX}docs`;
const LS_SEEDED_KEY = `${LS_PREFIX}seeded`;

const _authListeners = new Set();
const _snapshotListeners = new Map();

function _getJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function _setJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar límites de almacenamiento en navegación privada
  }
}

function _notifyAuthListeners(user) {
  for (const cb of _authListeners) {
    try {
      cb(user);
    } catch (err) {
      console.error('[demo-mode] error en auth listener', err);
    }
  }
}

function _makeDocSnapshot(path, data) {
  return {
    exists: () => data !== undefined && data !== null,
    data: () => (data ? { ...data } : undefined),
    id: path.split('/').pop(),
  };
}

function _notifySnapshotListeners(path, data) {
  const listeners = _snapshotListeners.get(path);
  if (!listeners) return;
  const snap = _makeDocSnapshot(path, data);
  for (const cb of listeners) {
    try {
      cb(snap);
    } catch (err) {
      console.error('[demo-mode] error en snapshot listener', err);
    }
  }
}

function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/**
 * Construye los documentos semilla de un entorno demo listo para probar todas las secciones.
 */
export function buildDemoSeedDocs(nowMs = Date.now()) {
  const minsAgo = (m) => new Date(nowMs - m * 60000).toISOString();
  const hoursAgo = (h) => new Date(nowMs - h * 3600000).toISOString();

  return {
    'users/demo_visitor': {
      username: 'Visitante',
      createdAt: hoursAgo(48),
      lastEnvelopeDate: null,
      clientVersion: 2,
    },
    'albums/demo_visitor': {
      // 14 figuritas pegadas distribuidas por categorías y acabados
      pasted: [1, 4, 5, 7, 14, 15, 19, 27, 31, 40, 48, 53, 62, 63],
    },
    'inventory/demo_visitor': {
      // Incluye 4 figuritas listas para pegar (2, 6, 10, 20) y 12 copias extra para tradear/licuar
      stickers: {
        1: 2,
        2: 1,
        4: 2,
        5: 2,
        6: 1,
        7: 2,
        10: 1,
        14: 3,
        15: 2,
        19: 2,
        20: 1,
        27: 2,
        31: 2,
        40: 2,
        48: 2,
      },
    },
    'redeemed/demo_visitor': { codes: [] },

    // Coleccionistas de la comunidad en el ranking
    'users/demo_paua': { username: 'Paua', createdAt: hoursAgo(240), lastEnvelopeDate: null },
    'albums/demo_paua': { pasted: range(1, 52) },
    'inventory/demo_paua': { stickers: { 13: 2, 22: 2, 3: 2, 50: 2 } },

    'users/demo_hsbt': { username: 'HSBT', createdAt: hoursAgo(220), lastEnvelopeDate: null },
    'albums/demo_hsbt': { pasted: range(1, 41) },
    'inventory/demo_hsbt': { stickers: { 3: 2, 25: 2 } },

    'users/demo_haxlolo': { username: 'haxlolo', createdAt: hoursAgo(200), lastEnvelopeDate: null },
    'albums/demo_haxlolo': { pasted: range(1, 33) },
    'inventory/demo_haxlolo': { stickers: { 21: 2, 42: 2 } },

    'users/demo_justfranco': { username: 'JustFranco', createdAt: hoursAgo(180), lastEnvelopeDate: null },
    'albums/demo_justfranco': { pasted: range(1, 26) },
    'inventory/demo_justfranco': { stickers: { 60: 2, 64: 2 } },

    'users/demo_enzonana': { username: 'Enzonana', createdAt: hoursAgo(160), lastEnvelopeDate: null },
    'albums/demo_enzonana': { pasted: range(1, 19) },
    'inventory/demo_enzonana': { stickers: {} },

    'users/demo_raichy': { username: 'Raichy', createdAt: hoursAgo(140), lastEnvelopeDate: null },
    'albums/demo_raichy': { pasted: range(1, 9) },
    'inventory/demo_raichy': { stickers: {} },

    // Intercambios activos (los 3 primeros se pueden aceptar directo con el inventario inicial)
    'trades/trade_seed_1': {
      id: 'trade_seed_1',
      fromUser: 'demo_paua',
      fromUsername: 'Paua',
      offering: [13], // JUSTFRANCO Dorada
      requesting: [1], // HSBT (Visitante tiene extra)
      status: 'open',
      createdAt: minsAgo(18),
    },
    'trades/trade_seed_2': {
      id: 'trade_seed_2',
      fromUser: 'demo_haxlolo',
      fromUsername: 'haxlolo',
      offering: [21], // ARG NBTeam 2010 Foil
      requesting: [14], // ZILOXX (Visitante tiene extra)
      status: 'open',
      createdAt: minsAgo(45),
    },
    'trades/trade_seed_3': {
      id: 'trade_seed_3',
      fromUser: 'demo_hsbt',
      fromUsername: 'HSBT',
      offering: [3], // el pauasito Holográfica
      requesting: [15], // ILSB (Visitante tiene extra)
      status: 'open',
      createdAt: hoursAgo(2),
    },
    'trades/trade_seed_4': {
      id: 'trade_seed_4',
      fromUser: 'demo_justfranco',
      fromUsername: 'JustFranco',
      offering: [60], // TOPLEL TOPKEK
      requesting: [13], // JUSTFRANCO Dorada
      status: 'open',
      createdAt: hoursAgo(4),
    },

    // Historial de intercambios completados (6 registros para demostrar paginación de 5)
    'trades/trade_hist_1': {
      id: 'trade_hist_1',
      fromUser: 'demo_paua',
      fromUsername: 'Paua',
      toUser: 'demo_hsbt',
      toUsername: 'HSBT',
      offering: [24],
      requesting: [8],
      status: 'accepted',
      createdAt: hoursAgo(6),
      acceptedAt: hoursAgo(5),
    },
    'trades/trade_hist_2': {
      id: 'trade_hist_2',
      fromUser: 'demo_haxlolo',
      fromUsername: 'haxlolo',
      toUser: 'demo_enzonana',
      toUsername: 'Enzonana',
      offering: [44],
      requesting: [12],
      status: 'accepted',
      createdAt: hoursAgo(9),
      acceptedAt: hoursAgo(8),
    },
    'trades/trade_hist_3': {
      id: 'trade_hist_3',
      fromUser: 'demo_justfranco',
      fromUsername: 'JustFranco',
      toUser: 'demo_paua',
      toUsername: 'Paua',
      offering: [68],
      requesting: [18],
      status: 'accepted',
      createdAt: hoursAgo(14),
      acceptedAt: hoursAgo(13),
    },
    'trades/trade_hist_4': {
      id: 'trade_hist_4',
      fromUser: 'demo_enzonana',
      fromUsername: 'Enzonana',
      toUser: 'demo_raichy',
      toUsername: 'Raichy',
      offering: [55],
      requesting: [38],
      status: 'accepted',
      createdAt: hoursAgo(20),
      acceptedAt: hoursAgo(19),
    },
    'trades/trade_hist_5': {
      id: 'trade_hist_5',
      fromUser: 'demo_hsbt',
      fromUsername: 'HSBT',
      toUser: 'demo_haxlolo',
      toUsername: 'haxlolo',
      offering: [26],
      requesting: [33],
      status: 'accepted',
      createdAt: hoursAgo(26),
      acceptedAt: hoursAgo(25),
    },
    'trades/trade_hist_6': {
      id: 'trade_hist_6',
      fromUser: 'demo_raichy',
      fromUsername: 'Raichy',
      toUser: 'demo_justfranco',
      toUsername: 'JustFranco',
      offering: [65],
      requesting: [49],
      status: 'accepted',
      createdAt: hoursAgo(32),
      acceptedAt: hoursAgo(30),
    },
  };
}

export function ensureDemoSeeded() {
  if (!IS_DEMO_MODE) return;
  try {
    if (localStorage.getItem(LS_SEEDED_KEY) === '1' && _getJSON(LS_DOCS_KEY)) {
      if (!_getJSON(LS_CURRENT_USER_KEY)) _setJSON(LS_CURRENT_USER_KEY, DEMO_VISITOR_USER);
      return;
    }
  } catch {
    return;
  }
  const docs = buildDemoSeedDocs();
  _setJSON(LS_DOCS_KEY, docs);
  _setJSON(LS_USERS_KEY, {
    visitante: { ...DEMO_VISITOR_USER, password: 'demo_password' },
  });
  _setJSON(LS_CURRENT_USER_KEY, DEMO_VISITOR_USER);
  try {
    localStorage.setItem(LS_SEEDED_KEY, '1');
  } catch {
    // noop
  }
}

export function resetDemoState() {
  try {
    localStorage.removeItem(LS_SEEDED_KEY);
    localStorage.removeItem(LS_DOCS_KEY);
    localStorage.removeItem(LS_USERS_KEY);
    localStorage.removeItem(LS_CURRENT_USER_KEY);
  } catch {
    // noop
  }
  ensureDemoSeeded();
  _notifyAuthListeners(DEMO_VISITOR_USER);
}

// ── AUTH DEMO ────────────────────────────────────────────────
export function demoGetCurrentUser() {
  ensureDemoSeeded();
  return _getJSON(LS_CURRENT_USER_KEY, DEMO_VISITOR_USER);
}

export function demoOnAuthStateChanged(_auth, callback) {
  _authListeners.add(callback);
  const currentUser = demoGetCurrentUser();
  setTimeout(() => callback(currentUser), 0);
  return () => _authListeners.delete(callback);
}

// ── FIRESTORE DEMO ───────────────────────────────────────────
function _getAllDocs() {
  ensureDemoSeeded();
  return _getJSON(LS_DOCS_KEY, {});
}

function _saveAllDocs(docs) {
  _setJSON(LS_DOCS_KEY, docs);
}

export function demoDoc(_db, collection, docId) {
  return { path: `${collection}/${docId}`, collection, id: docId };
}

export async function demoGetDoc(ref) {
  const docs = _getAllDocs();
  const data = docs[ref.path] ?? null;
  return _makeDocSnapshot(ref.path, data);
}

export async function demoSetDoc(ref, data, options = {}) {
  const docs = _getAllDocs();
  if (options.merge && docs[ref.path]) {
    docs[ref.path] = { ...docs[ref.path], ...data };
  } else {
    docs[ref.path] = { ...data };
  }
  _saveAllDocs(docs);
  _notifySnapshotListeners(ref.path, docs[ref.path]);
}

export async function demoUpdateDoc(ref, updates) {
  const docs = _getAllDocs();
  if (!docs[ref.path]) {
    throw new Error(`demo/document-not-found: ${ref.path}`);
  }
  docs[ref.path] = { ...docs[ref.path], ...updates };
  _saveAllDocs(docs);
  _notifySnapshotListeners(ref.path, docs[ref.path]);
}

export async function demoDeleteDoc(ref) {
  const docs = _getAllDocs();
  delete docs[ref.path];
  _saveAllDocs(docs);
  _notifySnapshotListeners(ref.path, null);
}

export function demoOnSnapshot(ref, callback) {
  if (!_snapshotListeners.has(ref.path)) {
    _snapshotListeners.set(ref.path, new Set());
  }
  _snapshotListeners.get(ref.path).add(callback);

  const docs = _getAllDocs();
  const data = docs[ref.path] ?? null;
  setTimeout(() => callback(_makeDocSnapshot(ref.path, data)), 0);

  return () => {
    const set = _snapshotListeners.get(ref.path);
    if (set) {
      set.delete(callback);
      if (set.size === 0) _snapshotListeners.delete(ref.path);
    }
  };
}

export async function demoGetCollection(_db, collection) {
  const allDocs = _getAllDocs();
  const prefix = `${collection}/`;
  const results = [];
  for (const [docPath, data] of Object.entries(allDocs)) {
    if (docPath.startsWith(prefix)) {
      results.push(_makeDocSnapshot(docPath, data));
    }
  }
  return {
    docs: results,
    forEach: (cb) => results.forEach(cb),
    empty: results.length === 0,
    size: results.length,
  };
}

export async function demoAwardPack(uid, ids, details) {
  const docs = _getAllDocs();
  const userPath = `users/${uid}`;
  const inventoryPath = `inventory/${uid}`;
  const codesPath = `redeemed/${uid}`;
  const result = preparePackAward(
    {
      user: docs[userPath] || null,
      inventory: docs[inventoryPath]?.stickers || {},
      album: docs[`albums/${uid}`]?.pasted || [],
      codes: docs[codesPath]?.codes || [],
    },
    ids,
    { ...details, allowRepeatDaily: true },
  );
  docs[userPath] = result.user;
  docs[inventoryPath] = { ...docs[inventoryPath], stickers: result.inventory };
  docs[codesPath] = { ...docs[codesPath], codes: result.codes };
  _saveAllDocs(docs);
  [userPath, inventoryPath, codesPath].forEach((p) => _notifySnapshotListeners(p, docs[p]));
  return { stickers: result.stickers, lastEnvelopeDate: result.user.lastEnvelopeDate };
}
