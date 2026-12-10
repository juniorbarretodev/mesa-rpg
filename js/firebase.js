import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
import { getDatabase, connectDatabaseEmulator } from "firebase/database";

// "npm run dev:local" liga o site aos emuladores do Firebase no próprio
// computador (npm run emuladores): dá para testar sem mexer no banco real.
const useEmulators = import.meta.env.VITE_USE_EMULATORS === 'true';
const EMU_PROJECT = 'demo-mesa-rpg';

const firebaseConfig = useEmulators ? {
  apiKey: 'demo-chave-local-emulador',
  authDomain: `${EMU_PROJECT}.firebaseapp.com`,
  // O emulador aplica database.rules.json só no banco padrão "<projeto>-default-rtdb";
  // outro nome teria regras abertas e o teste local não pegaria erro de permissão.
  databaseURL: `http://127.0.0.1:9000?ns=${EMU_PROJECT}-default-rtdb`,
  projectId: EMU_PROJECT,
  appId: 'demo-app'
} : {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Validação básica de configuração
const isConfigValid = firebaseConfig.apiKey && firebaseConfig.apiKey.length > 10;

let app;
try {
  if (isConfigValid) {
    app = initializeApp(firebaseConfig);
  } else {
    console.warn("Firebase: API Key ausente ou inválida no .env. Algumas funcionalidades não estarão disponíveis.");
  }
} catch (error) {
  console.error("Firebase Initialization Error:", error);
}

export const auth = isConfigValid ? getAuth(app) : null;
export const db = isConfigValid ? getFirestore(app) : null;
export const rtdb = isConfigValid ? getDatabase(app) : null;

if (useEmulators && app) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectDatabaseEmulator(rtdb, '127.0.0.1', 9000);
  console.info('Firebase: usando os emuladores locais (projeto de teste, nada vai para o banco real).');
}
export const APP_INTERNAL_DOMAIN = import.meta.env.VITE_APP_INTERNAL_DOMAIN || 'rpgapp.internal';
export const firebaseInitialized = isConfigValid;
