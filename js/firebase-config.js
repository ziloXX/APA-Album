// Configuración modular de Firebase v12 mediante variables de entorno (Vite).
// Cuando no hay credenciales configuradas o se compila en modo demo, la app corre 100% en local.

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

/**
 * Indica si las credenciales públicas mínimas de Firebase están definidas.
 * @returns {boolean}
 */
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.apiKey !== 'YOUR_API_KEY' &&
      firebaseConfig.projectId !== 'YOUR_PROJECT_ID',
  );
}

/**
 * Modo Demo activo por defecto cuando no hay Firebase configurado o en build demo.
 */
export const IS_DEMO_MODE = env.MODE === 'demo' || !isFirebaseConfigured();

let app = null;
let auth = null;
let db = null;

if (!IS_DEMO_MODE) {
  try {
    const { initializeApp } = await import('firebase/app');
    const { getAuth } = await import('firebase/auth');
    const { getFirestore } = await import('firebase/firestore');

    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.warn('[firebase-config] No se pudo inicializar Firebase:', err);
  }
}

export { app, auth, db };
