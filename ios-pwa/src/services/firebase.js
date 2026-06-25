import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getDatabase } from 'firebase/database';

// Firebase configuration using the web credentials from Android's firebase_options.dart
const firebaseConfig = {
    apiKey: 'AIzaSyC3YsUn-001ySM3KiIMTHBbU9N4hLA9jaQ',
    appId: '1:1058975894463:web:8cdb09dc44cc5fd5816f0a',
    messagingSenderId: '1058975894463',
    projectId: 'feb-unsap-exam',
    authDomain: 'feb-unsap-exam.firebaseapp.com',
    databaseURL: 'https://feb-unsap-exam-default-rtdb.asia-southeast1.firebasedatabase.app',
    storageBucket: 'feb-unsap-exam.firebasestorage.app',
    measurementId: 'G-11EZ2N67K6',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// Enable Firestore offline persistence if needed later
// import { enableIndexedDbPersistence } from 'firebase/firestore';
// enableIndexedDbPersistence(db).catch((err) => {
//     console.error("Firestore persistence failed:", err);
// });
