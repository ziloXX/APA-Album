// Capa de persistencia en Cloud Firestore (argentina-album-ar, clientVersion: 2)
import { db as firebaseDb } from './firebase-config.js';
import { preparePackAward } from './visual/pack-award.js';

let _firestoreFns = null;
async function getFirestoreFns() {
  if (!_firestoreFns) _firestoreFns = await import('firebase/firestore');
  return _firestoreFns;
}

function notifyStateChanged() {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('apa:state-changed'));
  }
}

// ============================================
// USER DATA
// ============================================
export async function initUserData(uid, username) {
  const { doc, setDoc, serverTimestamp } = await getFirestoreFns();
  const userData = {
    username,
    createdAt: serverTimestamp(),
    lastEnvelopeDate: null,
    clientVersion: 2,
  };
  await Promise.all([
    setDoc(doc(firebaseDb, 'users', uid), userData, { merge: true }),
    setDoc(doc(firebaseDb, 'inventory', uid), { stickers: {}, clientVersion: 2 }, { merge: true }),
    setDoc(doc(firebaseDb, 'albums', uid), { pasted: [], clientVersion: 2 }, { merge: true }),
  ]);
  notifyStateChanged();
}

export async function getUserData(uid) {
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserData(uid, updates) {
  const { doc, setDoc } = await getFirestoreFns();
  await setDoc(doc(firebaseDb, 'users', uid), { ...updates, clientVersion: 2 }, { merge: true });
}

// ============================================
// INVENTORY
// ============================================
export async function getInventory(uid) {
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'inventory', uid));
  return snap.exists() ? snap.data().stickers || {} : {};
}

export async function subscribeToInventory(uid, callback) {
  const { doc, onSnapshot } = await getFirestoreFns();
  return onSnapshot(
    doc(firebaseDb, 'inventory', uid),
    (snap) => callback(snap.exists() ? snap.data().stickers || {} : {}),
    (err) => console.error('Error en snapshot de inventario:', err),
  );
}

export async function addStickersToInventory(uid, stickerIds) {
  const inventory = await getInventory(uid);
  stickerIds.forEach((id) => {
    const key = String(id);
    inventory[key] = (inventory[key] || 0) + 1;
  });

  const { doc, setDoc } = await getFirestoreFns();
  await setDoc(doc(firebaseDb, 'inventory', uid), { stickers: inventory, clientVersion: 2 }, { merge: true });
  notifyStateChanged();
  return inventory;
}

export async function removeStickersFromInventory(uid, stickerIds) {
  const inventory = await getInventory(uid);
  stickerIds.forEach((id) => {
    const key = String(id);
    if (inventory[key] && inventory[key] > 0) {
      inventory[key] -= 1;
      if (inventory[key] <= 0) delete inventory[key];
    }
  });

  const { doc, setDoc } = await getFirestoreFns();
  await setDoc(doc(firebaseDb, 'inventory', uid), { stickers: inventory, clientVersion: 2 }, { merge: true });
  notifyStateChanged();
  return inventory;
}

// ============================================
// ALBUM
// ============================================
export async function getAlbum(uid) {
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'albums', uid));
  return snap.exists() ? snap.data().pasted || [] : [];
}

export async function subscribeToAlbum(uid, callback) {
  const { doc, onSnapshot } = await getFirestoreFns();
  return onSnapshot(
    doc(firebaseDb, 'albums', uid),
    (snap) => callback(snap.exists() ? snap.data().pasted || [] : []),
    (err) => console.error('Error en snapshot de álbum:', err),
  );
}

export async function pasteSticker(uid, stickerId) {
  const album = await getAlbum(uid);
  const id = Number(stickerId);
  if (album.includes(id)) return album;

  const inventory = await getInventory(uid);
  if ((inventory[String(id)] || 0) < 1) {
    throw new Error('No tenés esta figurita en tu inventario para pegarla');
  }

  const nextAlbum = [...album, id];
  const { doc, setDoc, arrayUnion } = await getFirestoreFns();
  await setDoc(doc(firebaseDb, 'albums', uid), { pasted: arrayUnion(id), clientVersion: 2 }, { merge: true });
  notifyStateChanged();
  return nextAlbum;
}

export async function pasteMultipleStickers(uid, stickerIds) {
  const album = await getAlbum(uid);
  const inventory = await getInventory(uid);

  const newIds = [...new Set(stickerIds.map(Number))].filter(
    (id) => (inventory[String(id)] || 0) >= 1 && !album.includes(id),
  );
  if (newIds.length === 0) return album;

  const updatedAlbum = [...album, ...newIds];
  const { doc, setDoc, arrayUnion } = await getFirestoreFns();
  await setDoc(
    doc(firebaseDb, 'albums', uid),
    { pasted: arrayUnion(...newIds), clientVersion: 2 },
    { merge: true },
  );
  notifyStateChanged();
  return updatedAlbum;
}

// ============================================
// SOBRES DIARIOS & PACK AWARD 3D
// ============================================
export async function getLastEnvelopeDate(uid) {
  const data = await getUserData(uid);
  return data?.lastEnvelopeDate || null;
}

export async function setLastEnvelopeDate(uid, dateStr) {
  await updateUserData(uid, { lastEnvelopeDate: dateStr });
}

export function canOpenEnvelope(lastDate) {
  if (!lastDate) return true;
  return lastDate !== getTodayArgentina();
}

export function getTodayArgentina() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Argentina/Buenos_Aires',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getTimeUntilNextEnvelope() {
  const argTime = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).format(new Date());
  const [h, m, s] = argTime.split(':').map(Number);
  const totalSecondsLeft = Math.max(0, 24 * 3600 - (h * 3600 + m * 60 + s));
  return {
    hours: Math.floor(totalSecondsLeft / 3600),
    minutes: Math.floor((totalSecondsLeft % 3600) / 60),
    seconds: totalSecondsLeft % 60,
    totalMs: totalSecondsLeft * 1000,
  };
}

export async function claimVisualPack(uid, stickerIds, code = null) {
  const details = { date: getTodayArgentina(), code };
  const { doc, runTransaction } = await getFirestoreFns();

  const res = await runTransaction(firebaseDb, async (transaction) => {
    const refs = ['users', 'inventory', 'albums', 'redeemed'].map((name) => doc(firebaseDb, name, uid));
    const snaps = await Promise.all(refs.map((ref) => transaction.get(ref)));
    const result = preparePackAward(
      {
        user: snaps[0].exists() ? snaps[0].data() : null,
        inventory: snaps[1].data()?.stickers || {},
        album: snaps[2].data()?.pasted || [],
        codes: snaps[3].data()?.codes || [],
      },
      stickerIds,
      details,
    );
    transaction.set(refs[1], { stickers: result.inventory, clientVersion: 2 }, { merge: true });
    if (code) {
      transaction.set(refs[3], { codes: result.codes, clientVersion: 2 }, { merge: true });
    } else {
      transaction.set(refs[0], { lastEnvelopeDate: details.date, clientVersion: 2 }, { merge: true });
    }
    return { stickers: result.stickers, lastEnvelopeDate: result.user.lastEnvelopeDate };
  });

  notifyStateChanged();
  return res;
}

// ============================================
// TRADES & HISTORIAL
// ============================================
function toTimestampMs(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  if (typeof val.seconds === 'number') return val.seconds * 1000;
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function sortTradesByDateDesc(trades = [], primaryField = 'createdAt') {
  return [...trades].sort((a, b) => {
    const timeA = toTimestampMs(a?.[primaryField]) || toTimestampMs(a?.createdAt);
    const timeB = toTimestampMs(b?.[primaryField]) || toTimestampMs(b?.createdAt);
    return timeB - timeA;
  });
}

export async function createTrade(trade) {
  const userData = await getUserData(trade.fromUser);
  if (getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
    throw new Error('Tu cuenta está congelada temporalmente en la aduana por exceso de intercambios');
  }

  const tradeId = `trade_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const { doc, setDoc, serverTimestamp } = await getFirestoreFns();
  const tradeData = {
    ...trade,
    id: tradeId,
    status: 'open',
    createdAt: serverTimestamp(),
    clientVersion: 2,
  };
  await setDoc(doc(firebaseDb, 'trades', tradeId), tradeData);
  notifyStateChanged();
  return tradeData;
}

export async function getOpenTrades() {
  const { collection, query, where, getDocs } = await getFirestoreFns();
  const q = query(collection(firebaseDb, 'trades'), where('status', '==', 'open'));
  const snap = await getDocs(q);
  return sortTradesByDateDesc(
    snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    'createdAt',
  );
}

export async function subscribeToOpenTrades(callback) {
  const { collection, query, where, onSnapshot } = await getFirestoreFns();
  const q = query(collection(firebaseDb, 'trades'), where('status', '==', 'open'));
  return onSnapshot(
    q,
    (snap) =>
      callback(
        sortTradesByDateDesc(
          snap.docs.map((d) => ({ id: d.id, ...d.data() })),
          'createdAt',
        ),
      ),
    (err) => console.error('Error en snapshot de tradeos:', err),
  );
}

export async function getAvailableCountForUser(uid, stickerId) {
  const [inv, alb] = await Promise.all([getInventory(uid), getAlbum(uid)]);
  const total = inv[String(stickerId)] || 0;
  return alb.includes(Number(stickerId)) ? Math.max(0, total - 1) : total;
}

export async function acceptTrade(tradeId, acceptingUserId, acceptingUsername) {
  const userData = await getUserData(acceptingUserId);
  if (getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
    throw new Error('Tu cuenta está congelada temporalmente en la aduana por exceso de intercambios');
  }

  const hasAllStickers = async (uid, stickerIds) => {
    for (const id of stickerIds) {
      if ((await getAvailableCountForUser(uid, id)) <= 0) return false;
    }
    return true;
  };

  const { doc, getDoc: fsGetDoc, updateDoc } = await getFirestoreFns();
  const tradeRef = doc(firebaseDb, 'trades', tradeId);
  const tradeSnap = await fsGetDoc(tradeRef);
  const trade = tradeSnap.exists() ? tradeSnap.data() : null;
  if (!trade || trade.status !== 'open') throw new Error('Intercambio no disponible');

  if (!(await hasAllStickers(acceptingUserId, trade.requesting))) {
    throw new Error('No tenés copias repetidas suficientes para aceptar este intercambio');
  }
  if (!(await hasAllStickers(trade.fromUser, trade.offering))) {
    throw new Error('El creador ya no tiene las figuritas ofrecidas');
  }

  await removeStickersFromInventory(acceptingUserId, trade.requesting);
  await addStickersToInventory(acceptingUserId, trade.offering);
  await removeStickersFromInventory(trade.fromUser, trade.offering);
  await addStickersToInventory(trade.fromUser, trade.requesting);

  await updateDoc(tradeRef, {
    status: 'accepted',
    toUser: acceptingUserId,
    toUsername: acceptingUsername,
    acceptedAt: new Date().toISOString(),
    clientVersion: 2,
  });

  const nowIso = new Date().toISOString();
  const creatorData = await getUserData(trade.fromUser);
  if (creatorData) {
    const ts = [...(creatorData.tradeTimestamps || []), nowIso].slice(-20);
    await updateUserData(trade.fromUser, { tradeTimestamps: ts });
  }
  if (userData) {
    const ts = [...(userData.tradeTimestamps || []), nowIso].slice(-20);
    await updateUserData(acceptingUserId, { tradeTimestamps: ts });
  }

  notifyStateChanged();
  return trade;
}

export async function cancelTrade(tradeId) {
  const { doc, updateDoc } = await getFirestoreFns();
  await updateDoc(doc(firebaseDb, 'trades', tradeId), { status: 'cancelled', clientVersion: 2 });
  notifyStateChanged();
}

export async function getCompletedTrades(pageSize = 5, lastDoc = null) {
  const { collection, query, where, orderBy, limit, startAfter, getDocs } = await getFirestoreFns();
  const q = lastDoc
    ? query(
        collection(firebaseDb, 'trades'),
        where('status', '==', 'accepted'),
        orderBy('acceptedAt', 'desc'),
        startAfter(lastDoc),
        limit(pageSize),
      )
    : query(
        collection(firebaseDb, 'trades'),
        where('status', '==', 'accepted'),
        orderBy('acceptedAt', 'desc'),
        limit(pageSize),
      );

  try {
    const snap = await getDocs(q);
    const trades = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (lastDoc || trades.length > 0) {
      return {
        trades,
        lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
        hasMore: snap.docs.length === pageSize,
      };
    }
  } catch (err) {
    console.warn('Fallback de historial de tradeos sin índice/acceptedAt:', err);
  }

  const fallbackSnap = await getDocs(
    query(collection(firebaseDb, 'trades'), where('status', '==', 'accepted')),
  );
  const allAccepted = sortTradesByDateDesc(
    fallbackSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    'acceptedAt',
  );
  return {
    trades: allAccepted.slice(0, pageSize),
    lastDoc: null,
    hasMore: false,
  };
}

// ============================================
// CODES
// ============================================
export async function getRedeemedCodes(uid) {
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'redeemed', uid));
  return snap.exists() ? snap.data().codes || [] : [];
}

export async function addRedeemedCode(uid, code) {
  const codes = await getRedeemedCodes(uid);
  if (codes.includes(code)) return false;
  codes.push(code);

  const { doc, setDoc } = await getFirestoreFns();
  await setDoc(doc(firebaseDb, 'redeemed', uid), { codes, clientVersion: 2 }, { merge: true });
  return true;
}

// ============================================
// LEADERBOARD & LICUADORA
// ============================================
export async function getAllUsersProgress() {
  const { collection, getDocs } = await getFirestoreFns();
  const [usersSnap, albumsSnap] = await Promise.all([
    getDocs(collection(firebaseDb, 'users')),
    getDocs(collection(firebaseDb, 'albums')),
  ]);
  const users = {};
  usersSnap.forEach((d) => {
    users[d.id] = { uid: d.id, username: d.data().username || 'Coleccionista' };
  });
  const progress = [];
  albumsSnap.forEach((d) => {
    if (users[d.id]) {
      progress.push({
        uid: d.id,
        username: users[d.id].username,
        pastedCount: (d.data().pasted || []).length,
      });
    }
  });
  return progress.sort((a, b) =>
    b.pastedCount !== a.pastedCount ? b.pastedCount - a.pastedCount : a.username.localeCompare(b.username),
  );
}

export async function blendStickersInDb(uid, removeStickerIds, addStickerId) {
  const inv = await getInventory(uid);
  const alb = await getAlbum(uid);
  const counts = {};
  for (const id of removeStickerIds) counts[id] = (counts[id] || 0) + 1;

  for (const [idStr, required] of Object.entries(counts)) {
    const owned = inv[idStr] || 0;
    const available = alb.includes(Number(idStr)) ? Math.max(0, owned - 1) : owned;
    if (available < required) {
      throw new Error('No tenés suficientes copias disponibles para licuar');
    }
  }

  await removeStickersFromInventory(uid, removeStickerIds);
  await addStickersToInventory(uid, [addStickerId]);
}

export function getAduanaLockStatus(tradeTimestamps, currentTime = Date.now()) {
  if (!tradeTimestamps || tradeTimestamps.length < 4) {
    return { isLocked: false, expiresAt: null };
  }
  const times = tradeTimestamps
    .map((t) => new Date(t).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => a - b);

  let lockExpiry = 0;
  const fortyEightHoursMs = 48 * 60 * 60 * 1000;
  const twentyFourHoursMs = 24 * 60 * 60 * 1000;

  for (let i = times.length - 1; i >= 3; i--) {
    if (times[i] - times[i - 3] < fortyEightHoursMs) {
      lockExpiry = Math.max(lockExpiry, times[i] + twentyFourHoursMs);
    }
  }
  return lockExpiry > currentTime
    ? { isLocked: true, expiresAt: new Date(lockExpiry).toISOString() }
    : { isLocked: false, expiresAt: null };
}
