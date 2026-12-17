
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBoh_F-QXWMA7coS3QTBKELYGZX5iE34UU",
  authDomain: "studia-a5c97.firebaseapp.com",
  projectId: "studia-a5c97",
  storageBucket: "studia-a5c97.firebasestorage.app",
  messagingSenderId: "848413286821",
  appId: "1:848413286821:web:f8b4eb401dda624cb1484c",
  measurementId: "G-91JTPDB1F6"
};1F6"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

await setPersistence(auth, browserLocalPersistence);

const googleProvider = new GoogleAuthProvider();

export const watchAuth = (callback) =>
  onAuthStateChanged(auth, callback);

export const loginUser = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const createUser = (email, password) =>
  createUserWithEmailAndPassword(auth, email, password);

export const googleLogin = () =>
  signInWithPopup(auth, googleProvider);

export const logoutUser = () =>
  signOut(auth);
