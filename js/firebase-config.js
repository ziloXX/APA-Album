// Configuración modular de Firebase v12 (argentina-album-ar) con overrides opcionales via Vite (.env)
const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyC3sK1gdf3ERZ5fm-XvHEP1yK8J-LnfiBA',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'argentina-album-ar.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'argentina-album-ar',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || 'argentina-album-ar.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '653306867961',
  appId: env.VITE_FIREBASE_APP_ID || '1:653306867961:web:6cc829623c31cc9ee97228',
};

let app = null;
let auth = null;
let db = null;

if (typeof window !== 'undefined') {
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

export { app, auth, db, firebaseConfig };
