/**
 * Configuration Firebase — Wonderfools Musculation
 *
 * Étape 1 : Copie ton objet `firebaseConfig` depuis la Console Firebase :
 *   Paramètres du projet > Vos applications > Application Web (</>)
 * Étape 2 : Remplace les valeurs ci-dessous.
 *
 * Tant que `apiKey` commence par "REMPLACER_", l'application démarre
 * automatiquement en « Mode Démo Local » (stockage navigateur + 38 exercices
 * pré-importés du Google Sheet) afin que tu puisses tout tester immédiatement.
 */
export const FIREBASE_CONFIG = {
  apiKey: "REMPLACER_PAR_TON_API_KEY",
  authDomain: "REMPLACER_PAR_TON_PROJET.firebaseapp.com",
  projectId: "REMPLACER_PAR_TON_PROJET",
  storageBucket: "REMPLACER_PAR_TON_PROJET.firebasestorage.app",
  messagingSenderId: "REMPLACER_PAR_TON_SENDER_ID",
  appId: "REMPLACER_PAR_TON_APP_ID"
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
