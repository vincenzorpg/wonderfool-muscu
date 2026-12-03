# 🏋️ Wonderfools Musculation — PWA Mobile Duo (Maëva & David)

Application web mobile (**PWA**) de suivi des séances de musculation en Duo, construite autour des **38 exercices** et records initiaux du Google Sheet *Wonderfools - Musculation*, avec **Cloud Firestore**, **Google Sign-In**, **Firebase Hosting** et fonctionnement hors-ligne.

---

## ✨ Fonctionnalités incluses

- **Mode Duo sur un même écran** : bascule instantanée **Maëva** (Corail) ↔ **David** (Cyan) pendant la séance, chacun garde ses propres séries, charges et objectifs, synchronisés en temps réel entre vos téléphones.
- **Saisie série par série + Détection auto des PR** : pré-remplissage depuis la dernière séance, calcul du 1RM estimé (Epley), volume total, chrono de repos flottant (son + vibration) et bouton **⚡ PR Rapide**.
- **Gestion native des particularités de votre salle** :
  - Machines assistées en charge négative (*Chin assist*, *Dips assist* : `-23 kg` > `-27 kg`).
  - Rappel de poids à vide (*Leg press tête en bas — 75 kg à vide*).
  - Notes personnelles de réglage machine par profil (ex. *siège cran 4 Maëva / cran 6 David*).
- **6 Programmes spécifiques prêts à l'emploi + Créateur perso** : PPL, Upper/Lower, Full Body Duo, Spécial Jambes & Fessiers, Focus Force & Records, Hypertrophie Volume, avec **surcharge progressive guidée** (+1 rep puis +charge).
- **Graphiques & Courbes de progression** : courbe par exercice (Charge max / 1RM / Volume) avec superposition Duo et **projection d'objectif à +6 semaines**, volume hebdomadaire, équilibre par groupe musculaire, calendrier d'assiduité (10 semaines) et **Mur des PR**.
- **Fiches techniques hors-ligne & Coaching auto** : 38 fiches détaillées (réglage, exécution, erreurs, progression) + détection automatique des plateaux, déséquilibres et prochains PR à tenter.
- **Sauvegarde** : export CSV des PR (compatible Google Sheets) et backup JSON complet.

---

## 🚀 Mise en route rapide (Mode Démo Local)

L'application ne nécessite aucun build (`node_modules` inutile). Tu peux la tester immédiatement en local avec au choix :

```powershell
# Avec Node.js (recommandé, également nécessaire pour Firebase CLI)
npx -y serve public -l 8080

# Ou avec l'émulateur Firebase Hosting
npx -y firebase-tools@latest emulators:start --only hosting

# Ou avec Python (si installé)
python -m http.server 8080 -d public
```

Puis ouvre `http://localhost:8080` dans ton navigateur (ou en vue mobile via F12).
Tant que `public/js/firebase-config.js` contient les valeurs d'exemple, l'app démarre automatiquement en **Mode Démo Local** avec tes 38 exercices et records réels déjà chargés.

---

## 🔥 Brancher ton projet Firebase & Déployer la PWA

### 1. Renseigner ta configuration Firebase
1. Ouvre la [Console Firebase](https://console.firebase.google.com/) > **Paramètres du projet** > **Vos applications** > **Application Web (`</>`)**.
2. Copie l'objet `firebaseConfig` dans `public/js/firebase-config.js`.
3. Remplace `"REMPLACER_PAR_TON_PROJECT_ID_FIREBASE"` dans `.firebaserc` par ton vrai **Project ID**.

### 2. Activer Google Sign-In & autoriser Maëva et David
1. Dans **Authentication > Sign-in method**, vérifie que **Google** est activé.
2. Dans **Firestore Database**, crée une collection `members` et ajoute un document par compte Google autorisé (l'**ID du document** doit être l'adresse email en minuscules) :
   - Document ID : `email.david@gmail.com`
     ```json
     {
       "email": "email.david@gmail.com",
       "displayName": "David",
       "athleteId": "david",
       "role": "admin",
       "active": true
     }
     ```
   - Document ID : `email.maeva@gmail.com`
     ```json
     {
       "email": "email.maeva@gmail.com",
       "displayName": "Maëva",
       "athleteId": "maeva",
       "role": "admin",
       "active": true
     }
     ```
   *(Les règles `firestore.rules` bloquent automatiquement tout autre compte Google non listé dans `members`.)*

### 3. Déployer automatiquement via GitHub Actions (recommandé, zéro installation)
Le workflow `.github/workflows/firebase-deploy.yml` déploie automatiquement **Firebase Hosting**, **`firestore.rules`** et **`firestore.indexes.json`** à chaque `git push` sur `main` (ou manuellement depuis l'onglet **Actions**).

1. Dans la **Console Firebase** > **Paramètres du projet** > **Comptes de service** > **Générer une nouvelle clé privée** (télécharge un fichier `.json`).
2. Sur GitHub (`vincenzorpg/wonderfool-muscu`) > **Settings** > **Secrets and variables** > **Actions** > **New repository secret** :
   - **Name** : `FIREBASE_SERVICE_ACCOUNT`
   - **Secret** : colle tout le contenu du fichier `.json` téléchargé.
3. Va dans l'onglet **Actions** sur GitHub > **Deploy Wonderfools Musculation to Firebase** > **Run workflow**.

*(Alternative locale avec Node.js : `npx -y firebase-tools@latest login` puis `npx -y firebase-tools@latest deploy`.)*

À la première connexion sur ton URL `https://wonderfool---muscu.web.app`, l'application migre automatiquement une seule fois les **38 exercices**, **PR**, **dates** et **6 programmes** dans Firestore (`meta/migration`).

---

## 📱 Installer sur iPhone & Android

- **iPhone (Safari)** : ouvre l'URL `https://<ton-projet>.web.app`, touche **Partager** (icône flèche vers le haut) → **Sur l'écran d'accueil**.
- **Android (Chrome)** : ouvre l'URL et touche la bannière **Installer** (ou menu `⋮` → **Installer l'application**).

---

## 🌿 Dépôt Git

Le dépôt Git est déjà initialisé sur la branche `main`. Pour le pousser sur GitHub :

```powershell
git remote add origin https://github.com/<ton-compte>/wonderfools-musculation.git
git add .
git commit -m "Initial commit: Wonderfools Musculation PWA"
git push -u origin main
```
