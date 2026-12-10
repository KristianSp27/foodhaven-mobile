// Paste the config of YOUR Firebase web app here
// (Firebase console -> Project settings -> General -> Your apps -> Web app).
// These values are identifiers, not secrets; access is protected by firestore.rules.
export const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT.appspot.com',
  messagingSenderId: 'YOUR_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('YOUR_');
