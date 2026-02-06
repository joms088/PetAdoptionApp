import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import { initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// ── IMPORTANT: Suppress TS error – function exists at runtime ──
/* @ts-ignore */
import { getReactNativePersistence } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyDUSoewlIskNPB2bcYudeV8GbHApHmNC2s",
  authDomain: "petadoptionapp-b81e2.firebaseapp.com",
  projectId: "petadoptionapp-b81e2",
  messagingSenderId: "569061889885",
  appId: "1:569061889885:web:03f160b5871901784f3ab4"
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

export const db = getFirestore(app);