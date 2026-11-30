// Autenticación Firebase: Google OAuth + cuentas APA (usuario y contraseña)
import { auth as firebaseAuth, db as firebaseDb } from './firebase-config.js';
import { setButtonLoading } from './ui-utils.js';
import { getUserData, initUserData } from './store.js';

let currentUser = null;
let authSequence = 0;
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

function deriveOAuthUsername(fbUser) {
  const base = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Coleccionista').trim();
  return base.slice(0, 24) || 'Coleccionista';
}

export async function ensureUserProfile(fbUser) {
  let userData = await getUserData(fbUser.uid);
  if (!userData) {
    const username = deriveOAuthUsername(fbUser);
    await initUserData(fbUser.uid, username);
    userData = { username };
  }
  const username = userData.username || deriveOAuthUsername(fbUser);
  return {
    uid: fbUser.uid,
    username,
    displayName: username,
    photoURL: fbUser.photoURL || null,
  };
}

async function signInWithGoogle() {
  const { GoogleAuthProvider, signInWithPopup, signInWithRedirect } = await getAuthFns();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(firebaseAuth, provider);
    const user = await ensureUserProfile(cred.user);
    notifyUserChange(user);
    return user;
  } catch (err) {
    if (err.code === 'auth/popup-blocked') {
      await signInWithRedirect(firebaseAuth, provider);
      return null;
    }
    throw err;
  }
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
  await setDoc(usernameRef, { uid: userCred.user.uid, username, clientVersion: 2 });
  await initUserData(userCred.user.uid, username);

  const user = { uid: userCred.user.uid, username, displayName: username, photoURL: null };
  notifyUserChange(user);
  return user;
}

async function signIn(username, password) {
  const userKey = username.toLowerCase();
  const { signInWithEmailAndPassword } = await getAuthFns();
  try {
    const cred = await signInWithEmailAndPassword(firebaseAuth, `${userKey}@wcop-album.com`, password);
    const user = await ensureUserProfile(cred.user);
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
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Se cerró la ventana de Google antes de completar el ingreso';
    case 'auth/operation-not-allowed':
      return 'El acceso con Google todavía no está habilitado en Firebase Authentication.';
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado en Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Error de red al conectar con Firebase. Revisá tu conexión.';
    default:
      return err.message || 'Ocurrió un error al autenticar';
  }
}

export function initAuth() {
  const googleBtn = document.getElementById('btn-google-login');
  const oauthErrEl = document.getElementById('oauth-error');
  const loginForm = document.getElementById('form-login');
  const registerForm = document.getElementById('form-register');
  const logoutBtn = document.getElementById('btn-logout');

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      oauthErrEl?.classList.add('hidden');
      setButtonLoading(googleBtn, true);
      try {
        await signInWithGoogle();
      } catch (err) {
        if (oauthErrEl) {
          oauthErrEl.textContent = getFriendlyAuthError(err);
          oauthErrEl.classList.remove('hidden');
        }
      } finally {
        setButtonLoading(googleBtn, false);
      }
    });
  }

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

  getAuthFns().then(({ getRedirectResult, onAuthStateChanged }) => {
    getRedirectResult(firebaseAuth).catch((err) => {
      if (oauthErrEl && err?.code) {
        oauthErrEl.textContent = getFriendlyAuthError(err);
        oauthErrEl.classList.remove('hidden');
      }
    });

    onAuthStateChanged(firebaseAuth, async (fbUser) => {
      const ownSeq = ++authSequence;
      if (!fbUser) {
        notifyUserChange(null);
        return;
      }
      try {
        const user = await ensureUserProfile(fbUser);
        if (ownSeq === authSequence) notifyUserChange(user);
      } catch (err) {
        console.error('Error al inicializar perfil:', err);
        const fallbackName = deriveOAuthUsername(fbUser);
        if (ownSeq === authSequence) {
          notifyUserChange({
            uid: fbUser.uid,
            username: fallbackName,
            displayName: fallbackName,
            photoURL: fbUser.photoURL || null,
          });
        }
      }
    });
  });
}
