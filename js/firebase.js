import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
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
export const APP_INTERNAL_DOMAIN = import.meta.env.VITE_APP_INTERNAL_DOMAIN || 'rpgapp.internal';
export const firebaseInitialized = isConfigValid;
