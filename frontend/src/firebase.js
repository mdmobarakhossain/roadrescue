import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyCSvB8ZrLWSVzTj8mdVQ92YW-1XiF8QeLA",
  authDomain: "roadrescue-6ef13.firebaseapp.com",
  projectId: "roadrescue-6ef13",
  storageBucket: "roadrescue-6ef13.firebasestorage.app",
  messagingSenderId: "54976990254",
  appId: "1:54976990254:web:a05731c0077c89ff3b63bf",
  measurementId: "G-C0BHTYCZ25",
  databaseURL: "https://roadrescue-6ef13-default-rtdb.asia-southeast1.firebasedatabase.app"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export const realtimeDb = getDatabase(app);
export default app;