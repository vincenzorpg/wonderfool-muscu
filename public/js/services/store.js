/**
 * Store réactif unifié — Wonderfools Musculation (Firebase Realtime Database)
 *
 * Supporte nativement deux modes transparents :
 * 1. Mode Firebase Live : Google Sign-In + Firebase Realtime Database (RTDB)
 *    avec synchronisation temps réel multi-téléphones (`onValue`) + cache local hors-ligne.
 * 2. Mode Démo Local (`localStorage`) : activable depuis l'écran de connexion pour tester
 *    sans compte, pré-rempli avec les 38 exercices et records réels de Maëva & David.
 */

import { FIREBASE_CONFIG, FIREBASE_SDK_VERSION, isFirebaseConfigured } from "../firebase-config.js";
import { INITIAL_ATHLETES, SHEET_EXERCISES_SEED } from "../data/sheet-seed.js";
import { PRESET_PROGRAMS } from "../data/programs-seed.js";
import { computeSetVolume, estimate1RM, isBetterWeight, round1, todayISO } from "./metrics.js";

const LOCAL_STORAGE_KEY = "wonderfools_muscu_state_v1";
const RTDB_CACHE_KEY = "wonderfools_rtdb_offline_cache_v1";
const THEME_STORAGE_KEY = "wonderfools_theme_v1";
const ATHLETE_STORAGE_KEY = "wonderfools_active_athlete_v1";
const ADMIN_EMAIL = "vincent.david.perso@gmail.com";

function buildInitialSeedData() {
  const nowISO = new Date().toISOString();
  const athletes = INITIAL_ATHLETES.map((a) => ({ ...a }));

  const exercises = SHEET_EXERCISES_SEED.map((ex) => ({
    id: ex.id,
    name: ex.name,
    muscleGroup: ex.muscleGroup,
    secondaryMuscles: [...ex.secondaryMuscles],
    equipment: ex.equipment,
    isAssisted: Boolean(ex.isAssisted),
    emptyWeightKg: Number(ex.emptyWeightKg || 0),
    tips: { ...ex.tips },
    machineSettings: {},
    isCustom: false,
    updatedAt: nowISO
  }));

  const records = {};
  for (const ex of SHEET_EXERCISES_SEED) {
    for (const athleteId of ["maeva", "david"]) {
      const pr = ex.initialPR?.[athleteId];
      if (!pr || pr.weightKg === null || pr.weightKg === undefined) continue;
      const recId = `${athleteId}_${ex.id}`;
      const w = Number(pr.weightKg);
      records[recId] = {
        id: recId,
        athleteId,
        exerciseId: ex.id,
        bestWeightKg: w,
        bestWeightReps: 1,
        bestWeightDate: pr.date || null,
        bestEstimated1RM: w,
        best1RMDate: pr.date || null,
        history: [
          {
            date: pr.date || null,
            weightKg: w,
            reps: 1,
            estimated1RM: w,
            source: "sheet_import"
          }
        ],
        updatedAt: nowISO
      };
    }
  }

  const programs = PRESET_PROGRAMS.map((p) => JSON.parse(JSON.stringify(p)));

  return {
    athletes,
    exercises,
    programs,
    workouts: [],
    records,
    migration: {
      sheetImported: true,
      importedAt: nowISO,
      version: 1
    }
  };
}

function mapToList(obj) {
  if (!obj || typeof obj !== "object") return [];
  return Object.values(obj).filter(Boolean);
}

function parseAllowedEmails(pipeString) {
  if (!pipeString || typeof pipeString !== "string") return [ADMIN_EMAIL];
  const emails = pipeString
    .split("|")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.includes("@"));
  if (!emails.includes(ADMIN_EMAIL)) emails.unshift(ADMIN_EMAIL);
  return Array.from(new Set(emails));
}

function formatAllowedEmails(list) {
  const unique = Array.from(
    new Set([ADMIN_EMAIL, ...list.map((s) => s.trim().toLowerCase()).filter((s) => s.includes("@"))])
  );
  return `|${unique.join("|")}|`;
}

class WonderfoolsStore {
  constructor() {
    this.listeners = new Set();
    this.unsubscribers = [];
    this.fb = null;

    this.state = {
      mode: isFirebaseConfigured() ? "firebase" : "demo", // 'firebase' | 'demo'
      authStatus: "loading", // 'loading' | 'signed_out' | 'unauthorized' | 'ready'
      user: null, // { uid, email, displayName, photoURL, role }
      authError: null,
      syncing: false,
      online: typeof navigator !== "undefined" ? navigator.onLine : true,
      theme: localStorage.getItem(THEME_STORAGE_KEY) || "dark",

      activeAthleteId: localStorage.getItem(ATHLETE_STORAGE_KEY) || "maeva",
      athletes: [],
      exercises: [],
      programs: [],
      workouts: [],
      records: {},
      allowedEmails: [ADMIN_EMAIL],
      spotify: {
        playlistUrl: localStorage.getItem("wonderfools_tabata_spotify_url_v1") || "",
        jamUrl: localStorage.getItem("wonderfools_tabata_jam_url_v1") || "",
        jamUpdatedBy: "",
        updatedAt: ""
      },
      migration: null,

      // Séance en cours (sauvegardée en brouillon local pour résister au refresh)
      activeSession: null
    };

    if (typeof window !== "undefined") {
      window.addEventListener("online", () => this._patch({ online: true }));
      window.addEventListener("offline", () => this._patch({ online: false }));
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (err) {
        console.error("[Store listener error]", err);
      }
    }
  }

  _patch(partial) {
    this.state = { ...this.state, ...partial };
    if (this.state.mode === "firebase" && this.state.authStatus === "ready") {
      this._saveOfflineCache();
    }
    this._emit();
  }

  _saveOfflineCache() {
    try {
      localStorage.setItem(
        RTDB_CACHE_KEY,
        JSON.stringify({
          athletes: this.state.athletes,
          exercises: this.state.exercises,
          programs: this.state.programs,
          workouts: this.state.workouts,
          records: this.state.records
        })
      );
    } catch {
      // ignore quota errors
    }
  }

  _restoreOfflineCache() {
    try {
      const raw = localStorage.getItem(RTDB_CACHE_KEY);
      if (!raw) return;
      const c = JSON.parse(raw);
      this.state = {
        ...this.state,
        athletes: c.athletes?.length ? c.athletes : INITIAL_ATHLETES,
        exercises: c.exercises || [],
        programs: c.programs || [],
        workouts: c.workouts || [],
        records: c.records || {}
      };
    } catch {
      // ignore
    }
  }

  setTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    localStorage.setItem(THEME_STORAGE_KEY, next);
    document.documentElement.setAttribute("data-theme", next);
    this._patch({ theme: next });
  }

  toggleTheme() {
    this.setTheme(this.state.theme === "dark" ? "light" : "dark");
  }

  setActiveAthlete(athleteId) {
    if (this.state.athletes.some((a) => a.id === athleteId)) {
      try {
        localStorage.setItem(ATHLETE_STORAGE_KEY, athleteId);
      } catch {
        // ignore
      }
      this._patch({ activeAthleteId: athleteId });
    }
  }

  async init() {
    document.documentElement.setAttribute("data-theme", this.state.theme);
    this._restoreDraftSession();

    if (!isFirebaseConfigured()) {
      this._startDemoMode();
      return;
    }

    try {
      await this._initFirebase();
    } catch (err) {
      console.error("[Firebase init error]", err);
      this._patch({
        authStatus: "signed_out",
        authError: `Impossible d'initialiser Firebase (${err.message}). Tu peux tester en Mode Démo Local.`
      });
    }
  }

  _startDemoMode() {
    this._clearUnsubscribers();
    let data = null;
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) data = JSON.parse(raw);
    } catch {
      data = null;
    }

    if (!data || !Array.isArray(data.exercises) || data.exercises.length === 0) {
      data = buildInitialSeedData();
      this._saveLocal(data);
    } else if (Array.isArray(data.athletes)) {
      let changed = false;
      for (const a of data.athletes) {
        if (a.id === "david" && (a.name === "David" || a.avatarInitials === "DA")) {
          a.name = "Honey";
          a.avatarInitials = "🍯";
          changed = true;
        } else if (a.id === "maeva" && (a.name === "Maëva" || a.avatarInitials === "MA")) {
          a.name = "Beebee";
          a.avatarInitials = "🐝";
          changed = true;
        }
      }
      if (changed) this._saveLocal(data);
    }

    this._patch({
      mode: "demo",
      authStatus: "ready",
      authError: null,
      user: {
        uid: "demo-local",
        email: "demo@wonderfools.local",
        displayName: "Mode Démo Local",
        photoURL: null,
        role: "admin"
      },
      athletes: data.athletes,
      exercises: data.exercises,
      programs: data.programs,
      workouts: data.workouts || [],
      records: data.records || {},
      migration: data.migration || { sheetImported: true, version: 1 }
    });
  }

  enterDemoMode() {
    this._startDemoMode();
  }

  _saveLocal(overrideData = null) {
    if (this.state.mode !== "demo" && !overrideData) return;
    const payload = overrideData || {
      athletes: this.state.athletes,
      exercises: this.state.exercises,
      programs: this.state.programs,
      workouts: this.state.workouts,
      records: this.state.records,
      migration: this.state.migration
    };
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn("[LocalStorage save warning]", err);
    }
  }

  async _initFirebase() {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [appMod, authMod, dbMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-database.js`)
    ]);

    const app = appMod.initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    const db = dbMod.getDatabase(app, FIREBASE_CONFIG.databaseURL);

    this.fb = { app, auth, db, authMod, dbMod };

    try {
      await authMod.getRedirectResult(auth);
    } catch (err) {
      console.warn("[Redirect auth result]", err);
    }

    authMod.onAuthStateChanged(auth, async (fbUser) => {
      this._clearUnsubscribers();
      if (!fbUser) {
        this._patch({
          mode: "firebase",
          authStatus: "signed_out",
          user: null,
          authError: null
        });
        return;
      }

      const email = (fbUser.email || "").toLowerCase();
      const isAdmin = email === ADMIN_EMAIL;

      try {
        // Test d'accès réel sur RTDB (validé côté serveur par database.rules.json)
        const migSnap = await dbMod.get(dbMod.ref(db, "meta/migration"));

        const savedAth = localStorage.getItem(ATHLETE_STORAGE_KEY);
        this._restoreOfflineCache();
        this._patch({
          mode: "firebase",
          authStatus: "ready",
          authError: null,
          activeAthleteId: savedAth || (isAdmin ? "david" : "maeva"),
          user: {
            uid: fbUser.uid,
            email,
            displayName: fbUser.displayName || email,
            photoURL: fbUser.photoURL,
            role: isAdmin ? "admin" : "member"
          }
        });

        await this._attachRealtimeListeners(migSnap.exists() && migSnap.val()?.sheetImported === true, isAdmin);
      } catch (err) {
        console.error("[RTDB access check error]", err);
        this._patch({
          mode: "firebase",
          authStatus: "unauthorized",
          user: { uid: fbUser.uid, email, displayName: fbUser.displayName || email, role: "none" },
          authError: `Le compte ${email} n'est pas encore autorisé. Demande à Honey 🍯 d'ajouter ton email dans Paramètres > Accès Wonderfools.`
        });
      }
    });
  }

  async signInWithGoogle() {
    if (!this.fb) {
      this._startDemoMode();
      return;
    }
    const { auth, authMod } = this.fb;
    const provider = new authMod.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    try {
      await authMod.signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === "auth/popup-blocked" || err.code === "auth/operation-not-supported-in-this-environment") {
        await authMod.signInWithRedirect(auth, provider);
      } else {
        this._patch({ authError: `Erreur de connexion Google : ${err.message}` });
      }
    }
  }

  async signOut() {
    this._clearUnsubscribers();
    if (this.fb && this.state.mode === "firebase") {
      await this.fb.authMod.signOut(this.fb.auth);
    } else {
      this._patch({ authStatus: "signed_out", user: null });
    }
  }

  _clearUnsubscribers() {
    for (const unsub of this.unsubscribers) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
    this.unsubscribers = [];
  }

  async _attachRealtimeListeners(alreadyMigrated, isAdmin) {
    const { db, dbMod } = this.fb;
    this._patch({ syncing: true });

    if (!alreadyMigrated) {
      await this.migrateSheetToFirebase();
    }

    const bindPath = (path, handler) => {
      const unsub = dbMod.onValue(
        dbMod.ref(db, path),
        (snap) => handler(snap.val()),
        (err) => console.error(`[RTDB listener ${path}]`, err)
      );
      this.unsubscribers.push(unsub);
    };

    bindPath("athletes", (val) => {
      const list = mapToList(val).sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
      // Migration automatique douce des anciens noms (David -> Honey 🍯, Maëva -> Beebee 🐝)
      const renameUpdates = {};
      for (const a of list) {
        if (a.id === "david" && (a.name === "David" || a.avatarInitials === "DA")) {
          a.name = "Honey";
          a.avatarInitials = "🍯";
          a.updatedAt = new Date().toISOString();
          renameUpdates["athletes/david"] = a;
        } else if (a.id === "maeva" && (a.name === "Maëva" || a.avatarInitials === "MA")) {
          a.name = "Beebee";
          a.avatarInitials = "🐝";
          a.updatedAt = new Date().toISOString();
          renameUpdates["athletes/maeva"] = a;
        }
      }
      if (Object.keys(renameUpdates).length > 0) {
        dbMod.update(dbMod.ref(db), renameUpdates).catch(() => {});
      }
      this._patch({ athletes: list.length ? list : INITIAL_ATHLETES, syncing: false });
    });

    bindPath("exercises", (val) => {
      const list = mapToList(val)
        .map((ex) => ({
          ...ex,
          secondaryMuscles: Array.isArray(ex.secondaryMuscles) ? ex.secondaryMuscles : [],
          machineSettings: ex.machineSettings && typeof ex.machineSettings === "object" ? ex.machineSettings : {},
          tips: ex.tips || {}
        }))
        .sort((a, b) => a.name.localeCompare(b.name, "fr"));
      this._patch({ exercises: list });
    });

    bindPath("programs", (val) => {
      const list = mapToList(val).map((p) => ({
        ...p,
        sessions: Array.isArray(p.sessions)
          ? p.sessions.map((s) => ({ ...s, exercises: Array.isArray(s.exercises) ? s.exercises : [] }))
          : []
      }));
      this._patch({ programs: list });
    });

    bindPath("workouts", (val) => {
      const list = mapToList(val)
        .map((w) => ({
          ...w,
          entries: Array.isArray(w.entries) ? w.entries : [],
          prsHit: Array.isArray(w.prsHit) ? w.prsHit : []
        }))
        .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.endedAt || "").localeCompare(a.endedAt || ""));
      this._patch({ workouts: list });
    });

    bindPath("records", (val) => {
      const map = {};
      for (const [k, rec] of Object.entries(val || {})) {
        if (!rec) continue;
        map[k] = {
          ...rec,
          history: Array.isArray(rec.history) ? rec.history : []
        };
      }
      this._patch({ records: map });
    });

    if (isAdmin) {
      bindPath("config/allowedEmails", (val) => {
        this._patch({ allowedEmails: parseAllowedEmails(val) });
      });
    }

    bindPath("config/spotify", (val) => {
      if (!val || typeof val !== "object") return;
      this._patch({
        spotify: {
          playlistUrl: val.playlistUrl || "",
          jamUrl: val.jamUrl || "",
          jamUpdatedBy: val.jamUpdatedBy || "",
          updatedAt: val.updatedAt || ""
        }
      });
    });
  }

  /**
   * Migration unique propre des 38 exercices, 2 profils, 6 programmes et PR du Sheet vers RTDB
   */
  async migrateSheetToFirebase() {
    const seed = buildInitialSeedData();
    if (this.state.mode === "demo") {
      this._saveLocal(seed);
      this._patch({
        athletes: seed.athletes,
        exercises: seed.exercises,
        programs: seed.programs,
        workouts: seed.workouts,
        records: seed.records,
        migration: seed.migration
      });
      return;
    }

    const { db, dbMod } = this.fb;
    const updates = {};
    for (const a of seed.athletes) updates[`athletes/${a.id}`] = a;
    for (const ex of seed.exercises) updates[`exercises/${ex.id}`] = ex;
    for (const prog of seed.programs) updates[`programs/${prog.id}`] = prog;
    for (const [recId, rec] of Object.entries(seed.records)) updates[`records/${recId}`] = rec;
    updates["meta/migration"] = {
      sheetImported: true,
      importedAt: new Date().toISOString(),
      version: 1,
      importedByUid: this.state.user?.uid || "unknown"
    };

    await dbMod.update(dbMod.ref(db), updates);
  }

  // ---------- Gestion Spotify Playlist & Jam Duo (synchro temps réel) ----------

  async saveSpotifyConfig({ playlistUrl, jamUrl, jamUpdatedBy }) {
    const next = {
      playlistUrl: playlistUrl !== undefined ? String(playlistUrl || "").trim() : (this.state.spotify?.playlistUrl || ""),
      jamUrl: jamUrl !== undefined ? String(jamUrl || "").trim() : (this.state.spotify?.jamUrl || ""),
      jamUpdatedBy: jamUpdatedBy !== undefined ? String(jamUpdatedBy || "") : (this.state.spotify?.jamUpdatedBy || ""),
      updatedAt: new Date().toISOString()
    };

    try {
      if (next.playlistUrl) localStorage.setItem("wonderfools_tabata_spotify_url_v1", next.playlistUrl);
      else localStorage.removeItem("wonderfools_tabata_spotify_url_v1");
      if (next.jamUrl) localStorage.setItem("wonderfools_tabata_jam_url_v1", next.jamUrl);
      else localStorage.removeItem("wonderfools_tabata_jam_url_v1");
    } catch {
      // ignore
    }

    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, "config/spotify"), next);
    } else {
      this._patch({ spotify: next });
    }
  }

  // ---------- Gestion des emails autorisés (Admin) ----------

  async addAllowedEmail(rawEmail) {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email || !email.includes("@")) return false;
    const next = Array.from(new Set([...this.state.allowedEmails, email]));
    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, "config/allowedEmails"), formatAllowedEmails(next));
    } else {
      this._patch({ allowedEmails: next });
    }
    return true;
  }

  async removeAllowedEmail(rawEmail) {
    const email = String(rawEmail || "").trim().toLowerCase();
    if (email === ADMIN_EMAIL) return false;
    const next = this.state.allowedEmails.filter((e) => e !== email);
    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, "config/allowedEmails"), formatAllowedEmails(next));
    } else {
      this._patch({ allowedEmails: next });
    }
    return true;
  }

  // ---------- Brouillon de séance active ----------

  _restoreDraftSession() {
    try {
      const raw = localStorage.getItem("wonderfools_active_session_draft");
      if (raw) {
        this.state.activeSession = JSON.parse(raw);
      }
    } catch {
      this.state.activeSession = null;
    }
  }

  setActiveSession(session) {
    try {
      if (session) {
        localStorage.setItem("wonderfools_active_session_draft", JSON.stringify(session));
      } else {
        localStorage.removeItem("wonderfools_active_session_draft");
      }
    } catch {
      // ignore
    }
    this._patch({ activeSession: session });
  }

  // ---------- Enregistrement séance & PR ----------

  async saveWorkout({ athleteId, date, startedAt, programId = null, sessionName, type = "session", notes = "", entries }) {
    const nowISO = new Date().toISOString();
    const exMap = new Map(this.state.exercises.map((e) => [e.id, e]));
    const cleanEntries = [];
    let totalVolumeKg = 0;
    const prsHit = [];
    const updatedRecords = { ...this.state.records };
    const recordWrites = [];

    for (const rawEntry of entries || []) {
      const ex = exMap.get(rawEntry.exerciseId);
      if (!ex) continue;
      const sets = (rawEntry.sets || [])
        .filter((s) => s.weightKg !== "" && s.weightKg !== null && s.weightKg !== undefined && Number(s.reps) > 0)
        .map((s) => ({
          weightKg: round1(Number(s.weightKg)),
          reps: Math.max(1, Math.round(Number(s.reps))),
          isWarmup: Boolean(s.isWarmup),
          completedAt: s.completedAt || nowISO
        }));

      if (!sets.length) continue;

      const working = sets.filter((s) => !s.isWarmup);
      const evalSets = working.length ? working : sets;
      let bestWeightKg = null;
      let bestWeightReps = 1;
      let bestEstimated1RM = null;
      let entryVolume = 0;

      for (const s of evalSets) {
        entryVolume += computeSetVolume(s.weightKg, s.reps, ex.isAssisted);
        if (isBetterWeight(s.weightKg, bestWeightKg)) {
          bestWeightKg = s.weightKg;
          bestWeightReps = s.reps;
        }
        const e1rm = estimate1RM(s.weightKg, s.reps, ex.isAssisted);
        if (isBetterWeight(e1rm, bestEstimated1RM)) {
          bestEstimated1RM = e1rm;
        }
      }

      entryVolume = round1(entryVolume);
      totalVolumeKg += entryVolume;

      cleanEntries.push({
        exerciseId: ex.id,
        sets,
        bestWeightKg,
        bestEstimated1RM,
        totalVolumeKg: entryVolume
      });

      const recId = `${athleteId}_${ex.id}`;
      const prevRec = updatedRecords[recId] || null;
      const hitWeightPR = isBetterWeight(bestWeightKg, prevRec?.bestWeightKg);
      const hit1RMPR = isBetterWeight(bestEstimated1RM, prevRec?.bestEstimated1RM);

      if (hitWeightPR) {
        prsHit.push({
          exerciseId: ex.id,
          exerciseName: ex.name,
          metric: "weight",
          value: bestWeightKg,
          previousValue: prevRec?.bestWeightKg ?? null
        });
      } else if (hit1RMPR && type !== "quick_pr") {
        prsHit.push({
          exerciseId: ex.id,
          exerciseName: ex.name,
          metric: "1rm",
          value: bestEstimated1RM,
          previousValue: prevRec?.bestEstimated1RM ?? null
        });
      }

      const nextHistory = [
        ...(prevRec?.history || []),
        {
          date: date || todayISO(),
          weightKg: bestWeightKg,
          reps: bestWeightReps,
          estimated1RM: bestEstimated1RM,
          volumeKg: entryVolume,
          source: type
        }
      ].slice(-450);

      const nextRec = {
        id: recId,
        athleteId,
        exerciseId: ex.id,
        bestWeightKg: hitWeightPR ? bestWeightKg : (prevRec?.bestWeightKg ?? bestWeightKg),
        bestWeightReps: hitWeightPR ? bestWeightReps : (prevRec?.bestWeightReps ?? bestWeightReps),
        bestWeightDate: hitWeightPR ? (date || todayISO()) : (prevRec?.bestWeightDate ?? (date || todayISO())),
        bestEstimated1RM: hit1RMPR ? bestEstimated1RM : (prevRec?.bestEstimated1RM ?? bestEstimated1RM),
        best1RMDate: hit1RMPR ? (date || todayISO()) : (prevRec?.best1RMDate ?? (date || todayISO())),
        history: nextHistory,
        updatedAt: nowISO
      };

      updatedRecords[recId] = nextRec;
      recordWrites.push(nextRec);
    }

    if (!cleanEntries.length) {
      return { workout: null, prsHit: [] };
    }

    const startMs = startedAt ? Date.parse(startedAt) : Date.now();
    const durationMin = Math.max(1, Math.min(300, Math.round((Date.now() - startMs) / 60000)));
    const workoutId = `wk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const workout = {
      id: workoutId,
      athleteId,
      date: date || todayISO(),
      startedAt: startedAt || nowISO,
      endedAt: nowISO,
      durationMin: type === "quick_pr" ? 1 : durationMin,
      programId: programId || null,
      sessionName: sessionName || "Séance libre",
      type,
      notes: (notes || "").trim(),
      entries: cleanEntries,
      totalVolumeKg: round1(totalVolumeKg),
      prsHit,
      createdByUid: this.state.user?.uid || "demo-local",
      updatedAt: nowISO
    };

    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      const updates = { [`workouts/${workout.id}`]: workout };
      for (const rec of recordWrites) {
        updates[`records/${rec.id}`] = rec;
      }
      await dbMod.update(dbMod.ref(db), updates);
    } else {
      const nextWorkouts = [workout, ...this.state.workouts];
      this._patch({ workouts: nextWorkouts, records: updatedRecords });
      this._saveLocal();
    }

    return { workout, prsHit };
  }

  async logQuickPR({ athleteId, exerciseId, weightKg, reps = 1, date = todayISO(), notes = "" }) {
    const ex = this.state.exercises.find((e) => e.id === exerciseId);
    if (!ex) throw new Error("Exercice introuvable");
    return this.saveWorkout({
      athleteId,
      date,
      startedAt: new Date().toISOString(),
      programId: null,
      sessionName: `PR Rapide — ${ex.name}`,
      type: "quick_pr",
      notes,
      entries: [
        {
          exerciseId,
          sets: [{ weightKg: Number(weightKg), reps: Math.max(1, Number(reps) || 1), isWarmup: false }]
        }
      ]
    });
  }

  async deleteWorkout(workoutId) {
    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.remove(dbMod.ref(db, `workouts/${workoutId}`));
    } else {
      const next = this.state.workouts.filter((w) => w.id !== workoutId);
      this._patch({ workouts: next });
      this._saveLocal();
    }
  }

  async updateMachineSetting(exerciseId, athleteId, note) {
    const ex = this.state.exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    const updated = {
      ...ex,
      machineSettings: {
        ...(ex.machineSettings || {}),
        [athleteId]: (note || "").trim()
      },
      updatedAt: new Date().toISOString()
    };

    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, `exercises/${updated.id}`), updated);
    } else {
      const next = this.state.exercises.map((e) => (e.id === exerciseId ? updated : e));
      this._patch({ exercises: next });
      this._saveLocal();
    }
  }

  async saveCustomExercise(payload) {
    const nowISO = new Date().toISOString();
    const id = payload.id || `custom_${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}_${Date.now().toString(36).slice(-4)}`;
    const ex = {
      id,
      name: payload.name.trim(),
      muscleGroup: payload.muscleGroup || "dos",
      secondaryMuscles: Array.isArray(payload.secondaryMuscles) ? payload.secondaryMuscles : [],
      equipment: payload.equipment || "machine",
      isAssisted: Boolean(payload.isAssisted),
      emptyWeightKg: Number(payload.emptyWeightKg || 0),
      tips: {
        setup: payload.setup || "Ajuste le siège et les poignées à ta morphologie avant de démarrer.",
        execution: payload.execution || "Contrôle la descente sur 2-3 secondes et garde une amplitude complète.",
        mistakes: payload.mistakes || "Évite d'utiliser l'élan du buste sur les dernières répétitions.",
        progression: payload.progression || "Vise 3×10-12 propres avant d'augmenter la charge."
      },
      machineSettings: payload.machineSettings || {},
      isCustom: true,
      updatedAt: nowISO
    };

    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, `exercises/${ex.id}`), ex);
    } else {
      const exists = this.state.exercises.some((e) => e.id === ex.id);
      const next = exists
        ? this.state.exercises.map((e) => (e.id === ex.id ? ex : e))
        : [...this.state.exercises, ex].sort((a, b) => a.name.localeCompare(b.name, "fr"));
      this._patch({ exercises: next });
      this._saveLocal();
    }
    return ex;
  }

  async saveProgram(payload) {
    const nowISO = new Date().toISOString();
    const id = payload.id || `prog_custom_${Date.now().toString(36)}`;
    const program = {
      id,
      name: payload.name.trim(),
      category: payload.category || "custom",
      description: (payload.description || "").trim(),
      daysPerWeek: Math.min(7, Math.max(1, Math.round(Number(payload.daysPerWeek || payload.sessions?.length || 3)))),
      goal: (payload.goal || "Programme personnalisé Wonderfools").trim(),
      isPreset: Boolean(payload.isPreset),
      sessions: payload.sessions || [],
      updatedAt: nowISO
    };

    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, `programs/${program.id}`), program);
    } else {
      const exists = this.state.programs.some((p) => p.id === program.id);
      const next = exists
        ? this.state.programs.map((p) => (p.id === program.id ? program : p))
        : [...this.state.programs, program];
      this._patch({ programs: next });
      this._saveLocal();
    }
    return program;
  }

  async deleteProgram(programId) {
    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.remove(dbMod.ref(db, `programs/${programId}`));
    } else {
      const next = this.state.programs.filter((p) => p.id !== programId);
      this._patch({ programs: next });
      this._saveLocal();
    }
  }

  async addAthlete(name, color = "#a855f7") {
    const clean = name.trim();
    if (!clean) return null;
    const nowISO = new Date().toISOString();
    const id = clean.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
    const athlete = {
      id,
      name: clean,
      color,
      accentSoft: `${color}28`,
      avatarInitials: clean.slice(0, 2).toUpperCase(),
      createdAt: nowISO,
      updatedAt: nowISO
    };
    if (this.state.mode === "firebase" && this.fb) {
      const { db, dbMod } = this.fb;
      await dbMod.set(dbMod.ref(db, `athletes/${athlete.id}`), athlete);
    } else {
      if (!this.state.athletes.some((a) => a.id === athlete.id)) {
        this._patch({ athletes: [...this.state.athletes, athlete] });
        this._saveLocal();
      }
    }
    return athlete;
  }

  resetDemoData() {
    if (this.state.mode !== "demo") return;
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem("wonderfools_active_session_draft");
    this._patch({ activeSession: null });
    this._startDemoMode();
  }
}

export const store = new WonderfoolsStore();
