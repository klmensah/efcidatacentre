import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

export const firebaseConfig = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "studio-8397840145-ca459",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:592148075017:web:df4bdf56bb2a3879949ed8",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "studio-8397840145-ca459.appspot.com",
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyDl3Jf5L209LYaPwH_CyLedWzFlrnHr_bg",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "studio-8397840145-ca459.firebaseapp.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "592148075017",
  measurementId: process.env.NEXT_PUBLIC_MEASUREMENT_ID || "G-J251FREKE7"
};

// Prevent duplicate app initialization during hot reloads
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
export default app;
