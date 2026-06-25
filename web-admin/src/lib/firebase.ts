import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

// Konfigurasi Firebase dari environment variables atau hardcode (berdasarkan arahan user)
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC3YsUn-001ySM3KiIMTHBbU9N4hLA9jaQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "feb-unsap-exam.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://feb-unsap-exam-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "feb-unsap-exam",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "feb-unsap-exam.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1058975894463",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1058975894463:web:8cdb09dc44cc5fd5816f0a",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-11EZ2N67K6"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Inisialisasi services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
