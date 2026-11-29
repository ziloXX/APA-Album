// Gestión de sesión: auto-login en Modo Demo o Firebase Auth en producción
import { IS_DEMO_MODE, auth as firebaseAuth, db as firebaseDb } from './firebase-config.js';
import { ensureDemoSeeded, demoGetCurrentUser, demoOnAuthStateChanged, resetDemoState } from './demo-mode.js';
import { showToast, setButtonLoading } from './ui-utils.js';
import { initUserData } from './store.js';

let currentUser = null;
const authChangeCallbacks = [];

let _authFns = null;
async function getAuthFns() {
  if (!_authFns) _authFns = await import('firebase/auth');
  return _authFns;
}

let _firestoreFns = null;
async function getFirestoreFns() {
  if (!_firestoreFns) _firestoreFns = await import('firebase/firestore');
  return _firestoreFns;
}

export function getCurrentUser() {
  return currentUser;
}

export function onUserChange(callback) {
  authChangeCallbacks.push(callback);
}

function notifyUserChange(user) {
  currentUser = user;
  authChangeCallbacks.forEach((cb) => cb(user));
}

export function isDemoMode() {
  return IS_DEMO_MODE;
}

export function resetDemoSession() {
  if (!IS_DEMO_MODE) return;
  resetDemoState();
  showToast('Demo restablecida al estado inicial', 'info');
}

async function signUp(username, password) {
  const userKey = username.toLowerCase();
  if (password.length < 6) throw { code: 'WEAK_PASSWORD' };

  const { doc, getDoc, setDoc } = await getFirestoreFns();
  const { createUserWithEmailAndPassword, updateProfile } = await getAuthFns();

  const usernameRef = doc(firebaseDb, 'usernames', userKey);
  if ((await getDoc(usernameRef)).exists()) throw { code: 'USERNAME_EXISTS' };

  const email = `${userKey}@wcop-album.com`;
  const userCred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  await updateProfile(userCred.user, { displayName: username });
  await setDoc(usernameRef, { uid: userCred.user.uid, username });
  await initUserData(userCred.user.uid, username);

  const user = { uid: userCred.user.uid, username, displayName: username };
  notifyUserChange(user);
  return user;
}

async function signIn(username, password) {
  const userKey = username.toLowerCase();
  const { signInWithEmailAndPassword } = await getAuthFns();
  try {
    const cred = await signInWithEmailAndPassword(firebaseAuth, `${userKey}@wcop-album.com`, password);
    const name = cred.user.displayName || username;
    const user = { uid: cred.user.uid, username: name, displayName: name };
    notifyUserChange(user);
    return user;
  } catch (err) {
    if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(err.code)) {
      throw { code: 'INVALID_CREDENTIALS' };
    }
    throw err;
  }
}

async function logOut() {
  if (IS_DEMO_MODE) return;
  const { signOut } = await getAuthFns();
  await signOut(firebaseAuth);
  notifyUserChange(null);
}

function getFriendlyAuthError(err) {
  switch (err.code) {
    case 'USERNAME_EXISTS':
      return 'Ese nombre de usuario ya está registrado';
    case 'INVALID_CREDENTIALS':
      return 'Usuario o contraseña incorrectos';
    case 'WEAK_PASSWORD':
      return 'La contraseña debe tener al menos 6 caracteres';
    default:
      return err.message || 'Ocurrió un error al autenticar';
  }
}

export function initAuth() {
  if (IS_DEMO_MODE) {
    ensureDemoSeeded();
    const visitor = demoGetCurrentUser();
    notifyUserChange(visitor);
    demoOnAuthStateChanged(null, (user) => {
      notifyUserChange(user);
    });
    return;
  }

  const loginForm = document.getElementById('form-login');
  const registerForm = document.getElementById('form-register');
  const logoutBtn = document.getElementById('btn-logout');

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value;
      const errEl = document.getElementById('login-error');
      const btn = document.getElementById('btn-login');
      errEl?.classList.add('hidden');
      setButtonLoading(btn, true);
      try {
        await signIn(username, password);
      } catch (err) {
        if (errEl) {
          errEl.textContent = getFriendlyAuthError(err);
          errEl.classList.remove('hidden');
        }
      } finally {
        setButtonLoading(btn, false);
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('register-username').value.trim();
      const password = document.getElementById('register-password').value;
      const errEl = document.getElementById('register-error');
      const btn = document.getElementById('btn-register');
      errEl?.classList.add('hidden');
      if (username.length < 3 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
        if (errEl) {
          errEl.textContent = 'Usá entre 3 y 20 caracteres válidos (letras, números, _ . -)';
          errEl.classList.remove('hidden');
        }
        return;
      }
      setButtonLoading(btn, true);
      try {
        await signUp(username, password);
      } catch (err) {
        if (errEl) {
          errEl.textContent = getFriendlyAuthError(err);
          errEl.classList.remove('hidden');
        }
      } finally {
        setButtonLoading(btn, false);
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logOut());
  }

  import('firebase/auth').then(({ onAuthStateChanged }) => {
    onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (fbUser) {
        const name = fbUser.displayName || fbUser.email?.split('@')[0] || 'Coleccionista';
        notifyUserChange({ uid: fbUser.uid, username: name, displayName: name });
      } else {
        notifyUserChange(null);
      }
    });
  });
}
