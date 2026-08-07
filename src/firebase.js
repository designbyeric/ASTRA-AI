// A.S.T.R.A — Identity & Memory Vault (Firebase)
// Handles real sign-in (Google + email) and cloud memory (Firestore).

import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";

/* ⬇️⬇️ PASTE YOUR OWN VALUES HERE ⬇️⬇️
   Get them from Firebase console → Project settings (gear icon) →
   "Your apps" → the config block you copied when registering the app.
   Replace every "PASTE_YOURS" with your value, keeping the quotes. */
const firebaseConfig = {
  apiKey: "AIzaSyBa74tKMXejQCXnJapKmUD-zxPDCGkPl6M",
  authDomain: "astra-ai-9faac.firebaseapp.com",
  projectId: "astra-ai-9faac",
  storageBucket: "astra-ai-9faac.firebasestorage.app",
  messagingSenderId: "933942066883",
  appId: "1:933942066883:web:e530428e76ab174f9b6c76"
};
/* ⬆️⬆️ PASTE YOUR OWN VALUES HERE ⬆️⬆️ */

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/* ----- Sign-in ----- */
export const watchAuth = (cb) => onAuthStateChanged(auth, cb);
export const signInWithGoogle = () => signInWithPopup(auth, new GoogleAuthProvider());
export const emailSignIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const emailSignUp = async (name, email, password) => {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(cred.user, { displayName: name });
  return cred;
};
export const doSignOut = () => signOut(auth);

/* ----- Cloud memory vault ----- */
export const loadUserState = async (uid) => {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
};

/* Firestore documents are capped at ~1MB, so before saving we strip the raw
   bytes of file/image attachments (their names stay, so chat history still
   shows what was attached) and skip oversized custom avatars. */
const slim = (state) => {
  const s = JSON.parse(JSON.stringify(state));
  if (Array.isArray(s.sessions)) {
    s.sessions = s.sessions.map((sess) => ({
      ...sess,
      messages: (sess.messages || []).map((m) =>
        m.attachments?.length
          ? { ...m, attachments: m.attachments.map(({ data, ...rest }) => rest) }
          : m
      ),
    }));
  }
  if (s.account?.avatar && s.account.avatar.length > 250000) s.account.avatar = null;
  return s;
};

export const saveUserState = (uid, state) =>
  setDoc(doc(db, "users", uid), slim(state), { merge: true });
