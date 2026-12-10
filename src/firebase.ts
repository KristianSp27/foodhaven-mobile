import { getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
// firebase/auth does not expose the React Native build in its type exports, so import from the package it re-exports.
import { getReactNativePersistence } from '@firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { firebaseConfig } from './firebaseConfig';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Persistence in AsyncStorage is what makes auto-login survive an app restart.
let auth: Auth;
try {
  auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
} catch {
  // Fast Refresh re-runs this module; auth is already initialised then.
  auth = getAuth(app);
}

export { auth };
export const db = getFirestore(app);
