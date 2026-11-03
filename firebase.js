
import { initializeApp } from
    "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";

import { getAuth } from
    "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";

import { getFirestore } from
    "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "YOUR_ACTUAL_FIREBASE_API_KEYI_KEY",
    authDomain: "jumbo-math-adventure.firebaseapp.com",
    projectId: "jumbo-math-adventure",
    storageBucket: "jumbo-math-adventure.firebasestorage.app",
    messagingSenderId: "504807519923",
    appId: "1:504807519923:web:cd93e6c796dd656b77a2c6"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);
