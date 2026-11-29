// Capa de persistencia unificada (Firebase en producción o localStorage en Modo Demo)
import { IS_DEMO_MODE, db as firebaseDb } from './firebase-config.js';
import { preparePackAward } from './visual/pack-award.js';

let _demoFns = null;
async function getDemoFns() {
  if (!_demoFns) _demoFns = await import('./demo-mode.js');
  return _demoFns;
}

let _firestoreFns = null;
async function getFirestoreFns() {
  if (!_firestoreFns) _firestoreFns = await import('firebase/firestore');
  return _firestoreFns;
}

function demoPath(path) {
  return { path };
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
  const userData = {
    username,
    createdAt: new Date().toISOString(),
    lastEnvelopeDate: null,
    clientVersion: 2,
  };
  const inventoryData = { stickers: {}, clientVersion: 2 };
  const albumData = { pasted: [], clientVersion: 2 };

  if (IS_DEMO_MODE) {
    const { demoSetDoc } = await getDemoFns();
    await demoSetDoc(demoPath(`users/${uid}`), userData);
    await demoSetDoc(demoPath(`inventory/${uid}`), inventoryData);
    await demoSetDoc(demoPath(`albums/${uid}`), albumData);
  } else {
    const { doc, setDoc, serverTimestamp } = await getFirestoreFns();
    userData.createdAt = serverTimestamp();
    await setDoc(doc(firebaseDb, 'users', uid), userData);
    await setDoc(doc(firebaseDb, 'inventory', uid), inventoryData);
    await setDoc(doc(firebaseDb, 'albums', uid), albumData);
  }
  notifyStateChanged();
}

export async function getUserData(uid) {
  if (IS_DEMO_MODE) {
    const { demoGetDoc } = await getDemoFns();
    const snap = await demoGetDoc(demoPath(`users/${uid}`));
    return snap.exists() ? snap.data() : null;
  }
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

export async function updateUserData(uid, updates) {
  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`users/${uid}`), updates);
  } else {
    const { doc, updateDoc } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'users', uid), { ...updates, clientVersion: 2 });
  }
}

// ============================================
// INVENTORY
// ============================================
export async function getInventory(uid) {
  if (IS_DEMO_MODE) {
    const { demoGetDoc } = await getDemoFns();
    const snap = await demoGetDoc(demoPath(`inventory/${uid}`));
    return snap.exists() ? snap.data().stickers || {} : {};
  }
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'inventory', uid));
  return snap.exists() ? snap.data().stickers || {} : {};
}

export async function subscribeToInventory(uid, callback) {
  if (IS_DEMO_MODE) {
    const { demoOnSnapshot } = await getDemoFns();
    return demoOnSnapshot(demoPath(`inventory/${uid}`), (snap) => {
      callback(snap.exists() ? snap.data().stickers || {} : {});
    });
  }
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

  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`inventory/${uid}`), { stickers: inventory });
  } else {
    const { doc, updateDoc } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'inventory', uid), { stickers: inventory, clientVersion: 2 });
  }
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

  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`inventory/${uid}`), { stickers: inventory });
  } else {
    const { doc, updateDoc } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'inventory', uid), { stickers: inventory, clientVersion: 2 });
  }
  notifyStateChanged();
  return inventory;
}

// ============================================
// ALBUM
// ============================================
export async function getAlbum(uid) {
  if (IS_DEMO_MODE) {
    const { demoGetDoc } = await getDemoFns();
    const snap = await demoGetDoc(demoPath(`albums/${uid}`));
    return snap.exists() ? snap.data().pasted || [] : [];
  }
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'albums', uid));
  return snap.exists() ? snap.data().pasted || [] : [];
}

export async function subscribeToAlbum(uid, callback) {
  if (IS_DEMO_MODE) {
    const { demoOnSnapshot } = await getDemoFns();
    return demoOnSnapshot(demoPath(`albums/${uid}`), (snap) => {
      callback(snap.exists() ? snap.data().pasted || [] : []);
    });
  }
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
  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`albums/${uid}`), { pasted: nextAlbum });
  } else {
    const { doc, updateDoc, arrayUnion } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'albums', uid), { pasted: arrayUnion(id), clientVersion: 2 });
  }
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
  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`albums/${uid}`), { pasted: updatedAlbum });
  } else {
    const { doc, updateDoc, arrayUnion } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'albums', uid), { pasted: arrayUnion(...newIds), clientVersion: 2 });
  }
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
  if (IS_DEMO_MODE) return true;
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
  if (IS_DEMO_MODE) {
    const { demoAwardPack } = await getDemoFns();
    const res = await demoAwardPack(uid, stickerIds, details);
    notifyStateChanged();
    return res;
  }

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
      transaction.update(refs[0], { lastEnvelopeDate: details.date, clientVersion: 2 });
    }
    return { stickers: result.stickers, lastEnvelopeDate: result.user.lastEnvelopeDate };
  });
  notifyStateChanged();
  return res;
}

// ============================================
// TRADES & HISTORIAL
// ============================================
export async function createTrade(trade) {
  const userData = await getUserData(trade.fromUser);
  if (!IS_DEMO_MODE && getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
    throw new Error('Tu cuenta está congelada temporalmente en la aduana por exceso de intercambios');
  }

  const tradeId = `trade_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const tradeData = {
    ...trade,
    id: tradeId,
    status: 'open',
    createdAt: new Date().toISOString(),
    clientVersion: 2,
  };

  if (IS_DEMO_MODE) {
    const { demoSetDoc } = await getDemoFns();
    await demoSetDoc(demoPath(`trades/${tradeId}`), tradeData);
  } else {
    const { doc, setDoc, serverTimestamp } = await getFirestoreFns();
    tradeData.createdAt = serverTimestamp();
    await setDoc(doc(firebaseDb, 'trades', tradeId), tradeData);
  }
  notifyStateChanged();
  return tradeData;
}

export async function getOpenTrades() {
  if (IS_DEMO_MODE) {
    const { demoGetCollection } = await getDemoFns();
    const result = await demoGetCollection(null, 'trades');
    return result.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((t) => t.status === 'open')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  const { collection, query, where, getDocs, orderBy } = await getFirestoreFns();
  const q = query(collection(firebaseDb, 'trades'), where('status', '==', 'open'), orderBy('createdAt', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function subscribeToOpenTrades(callback) {
  if (IS_DEMO_MODE) {
    const trades = await getOpenTrades();
    callback(trades);
    return () => {};
  }
  const { collection, query, where, orderBy, onSnapshot } = await getFirestoreFns();
  const q = query(collection(firebaseDb, 'trades'), where('status', '==', 'open'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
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
  if (!IS_DEMO_MODE && getAduanaLockStatus(userData?.tradeTimestamps).isLocked) {
    throw new Error('Tu cuenta está congelada temporalmente en la aduana por exceso de intercambios');
  }

  const hasAllStickers = async (uid, stickerIds) => {
    for (const id of stickerIds) {
      if ((await getAvailableCountForUser(uid, id)) <= 0) return false;
    }
    return true;
  };

  let trade = null;
  if (IS_DEMO_MODE) {
    const { demoGetDoc, demoUpdateDoc } = await getDemoFns();
    const snap = await demoGetDoc(demoPath(`trades/${tradeId}`));
    trade = snap.exists() ? snap.data() : null;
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

    await demoUpdateDoc(demoPath(`trades/${tradeId}`), {
      status: 'accepted',
      toUser: acceptingUserId,
      toUsername: acceptingUsername,
      acceptedAt: new Date().toISOString(),
    });
  } else {
    const { doc, getDoc: fsGetDoc, updateDoc } = await getFirestoreFns();
    const tradeRef = doc(firebaseDb, 'trades', tradeId);
    const tradeSnap = await fsGetDoc(tradeRef);
    trade = tradeSnap.exists() ? tradeSnap.data() : null;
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
  }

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
  if (IS_DEMO_MODE) {
    const { demoUpdateDoc } = await getDemoFns();
    await demoUpdateDoc(demoPath(`trades/${tradeId}`), { status: 'cancelled' });
  } else {
    const { doc, updateDoc } = await getFirestoreFns();
    await updateDoc(doc(firebaseDb, 'trades', tradeId), { status: 'cancelled', clientVersion: 2 });
  }
  notifyStateChanged();
}

export async function getCompletedTrades(pageSize = 5, lastDoc = null) {
  if (IS_DEMO_MODE) {
    const { demoGetCollection } = await getDemoFns();
    const result = await demoGetCollection(null, 'trades');

    const completed = result.docs
      .map((d) => ({ id: d.id, ...d.data(), _snapshot: d }))
      .filter((t) => t.status === 'accepted')
      .sort((a, b) => {
        const timeA = a.acceptedAt ? new Date(a.acceptedAt).getTime() : new Date(a.createdAt || 0).getTime();
        const timeB = b.acceptedAt ? new Date(b.acceptedAt).getTime() : new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });

    let startIndex = 0;
    if (lastDoc) startIndex = completed.findIndex((t) => t.id === lastDoc.id) + 1;

    const pageItems = completed.slice(startIndex, startIndex + pageSize);
    const hasMore = startIndex + pageSize < completed.length;
    const nextLastDoc = pageItems.length > 0 ? pageItems[pageItems.length - 1]._snapshot : null;

    return {
      trades: pageItems.map(({ _snapshot, ...t }) => t),
      lastDoc: nextLastDoc,
      hasMore,
    };
  }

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

  const snap = await getDocs(q);
  const trades = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return {
    trades,
    lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
    hasMore: snap.docs.length === pageSize,
  };
}

// ============================================
// CODES
// ============================================
export async function getRedeemedCodes(uid) {
  if (IS_DEMO_MODE) {
    const { demoGetDoc } = await getDemoFns();
    const snap = await demoGetDoc(demoPath(`redeemed/${uid}`));
    return snap.exists() ? snap.data().codes || [] : [];
  }
  const { doc, getDoc } = await getFirestoreFns();
  const snap = await getDoc(doc(firebaseDb, 'redeemed', uid));
  return snap.exists() ? snap.data().codes || [] : [];
}

export async function addRedeemedCode(uid, code) {
  const codes = await getRedeemedCodes(uid);
  if (codes.includes(code)) return false;
  codes.push(code);

  if (IS_DEMO_MODE) {
    const { demoSetDoc } = await getDemoFns();
    await demoSetDoc(demoPath(`redeemed/${uid}`), { codes });
  } else {
    const { doc, setDoc } = await getFirestoreFns();
    await setDoc(doc(firebaseDb, 'redeemed', uid), { codes, clientVersion: 2 }, { merge: true });
  }
  return true;
}

// ============================================
// LEADERBOARD & LICUADORA
// ============================================
export async function getAllUsersProgress() {
  if (IS_DEMO_MODE) {
    const { demoGetCollection } = await getDemoFns();
    const [usersSnap, albumsSnap] = await Promise.all([
      demoGetCollection(null, 'users'),
      demoGetCollection(null, 'albums'),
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
