/**
 * Configuration Firebase — Wonderfools Musculation
 * Projet : wonderfool---muscu
 */
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDXHPjAKvcew-wW9MOskAbqQ7F8WBZBwv8",
  authDomain: "wonderfool---muscu.firebaseapp.com",
  databaseURL: "https://wonderfool---muscu-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "wonderfool---muscu",
  storageBucket: "wonderfool---muscu.firebasestorage.app",
  messagingSenderId: "828701344001",
  appId: "1:828701344001:web:9bfa0c0cb6cce124c81b00",
  measurementId: "G-23FMBXZW7N"
};

/**
 * Version du SDK Firebase Web modulaire chargée depuis le CDN officiel Google.
 */
export const FIREBASE_SDK_VERSION = "11.6.1";

/**
 * Indique si une vraie configuration Firebase a été renseignée.
 */
export function isFirebaseConfigured() {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
    !FIREBASE_CONFIG.apiKey.startsWith("REMPLACER_") &&
    FIREBASE_CONFIG.projectId &&
    !FIREBASE_CONFIG.projectId.startsWith("REMPLACER_")
  );
}
