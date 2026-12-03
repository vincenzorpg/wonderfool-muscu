# 🏋️ Wonderfools Musculation — PWA Mobile Duo (Maëva & David)

Application web mobile (**PWA**) de suivi des séances de musculation en Duo, construite autour des **38 exercices** et records initiaux du Google Sheet *Wonderfools - Musculation*, avec **Firebase Realtime Database**, **Google Sign-In**, **Firebase Hosting** et cache local hors-ligne.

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

## 🔥 Déploiement automatique via GitHub Actions (zéro installation)

Le projet est déjà configuré pour **`wonderfool---muscu`** (`https://wonderfool---muscu-default-rtdb.europe-west1.firebasedatabase.app`).

### 1. Vérifier Google Sign-In
Dans la [Console Firebase](https://console.firebase.google.com/) > **Authentication > Sign-in method**, vérifie que **Google** est activé.

### 2. Activer le déploiement automatique GitHub Actions
1. Dans la **Console Firebase** > **Paramètres du projet** > **Comptes de service** > **Générer une nouvelle clé privée** (télécharge un fichier `.json`).
2. Sur GitHub (`https://github.com/vincenzorpg/wonderfool-muscu/settings/secrets/actions`) > **New repository secret** :
   - **Name** : `FIREBASE_SERVICE_ACCOUNT`
   - **Secret** : colle tout le contenu du fichier `.json`.
3. Dans l'onglet **Actions** de GitHub > **Deploy Wonderfools Musculation to Firebase** > **Run workflow**.

Le workflow déploie automatiquement :
- la PWA sur `https://wonderfool---muscu.web.app`
- les règles de sécurité `database.rules.json` sur ta **Realtime Database**.

### 3. Premier lancement & autorisation de Maëva
1. Ouvre `https://wonderfool---muscu.web.app` et connecte-toi avec **`vincent.david.perso@gmail.com`** (déjà pré-autorisé comme admin dans `database.rules.json`).
2. Tes **38 exercices**, **PR**, **dates** et **6 programmes** sont automatiquement migrés dans Realtime Database au premier lancement.
3. Ouvre **⚙️ Paramètres > 🔐 Accès Google autorisés** directement dans l'app et ajoute l'adresse Gmail de **Maëva** (elle pourra aussitôt se connecter depuis son téléphone !).

---

## 📱 Installer sur iPhone & Android

- **iPhone (Safari)** : ouvre `https://wonderfool---muscu.web.app`, touche **Partager** → **Sur l'écran d'accueil**.
- **Android (Chrome)** : ouvre l'URL et touche la bannière **Installer** (ou menu `⋮` → **Installer l'application**).
