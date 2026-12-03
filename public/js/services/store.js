/**
 * Store réactif unifié — Wonderfools Musculation
 *
 * Supporte nativement deux modes transparents :
 * 1. Mode Firebase Live : Google Sign-In + Cloud Firestore avec persistance hors-ligne
 *    (`persistentLocalCache`) et synchronisation temps réel multi-téléphones (`onSnapshot`).
 * 2. Mode Démo Local (`localStorage`) : activé automatiquement si `firebase-config.js`
 *    contient encore les placeholders ou sur choix utilisateur, pré-rempli avec les 38
 *    exercices et records réels de Maëva & David importés du Google Sheet.
 */

import { FIREBASE_CONFIG, FIREBASE_SDK_VERSION, isFirebaseConfigured } from "../firebase-config.js";
import { INITIAL_ATHLETES, SHEET_EXERCISES_SEED } from "../data/sheet-seed.js";
import { PRESET_PROGRAMS } from "../data/programs-seed.js";
import { computeSetVolume, estimate1RM, isBetterWeight, round1, todayISO } from "./metrics.js";

const LOCAL_STORAGE_KEY = "wonderfools_muscu_state_v1";
const THEME_STORAGE_KEY = "wonderfools_theme_v1";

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

      activeAthleteId: "maeva",
      athletes: [],
      exercises: [],
      programs: [],
      workouts: [],
      records: {},
      migration: null,

      // Séance en cours (partagée en mémoire + sauvegardée en brouillon local pour résister au refresh!)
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
    this._emit();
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
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);

    const app = appMod.initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    const db = fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache({
        tabManager: fsMod.persistentMultipleTabManager()
      })
    });

    this.fb = { app, auth, db, authMod, fsMod };

    // Gère un éventuel retour de signInWithRedirect sur mobile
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
      try {
        const memberRef = fsMod.doc(db, "members", email);
        const memberSnap = await fsMod.getDoc(memberRef);
        if (!memberSnap.exists() || memberSnap.data()?.active !== true) {
          this._patch({
            mode: "firebase",
            authStatus: "unauthorized",
            user: {
              uid: fbUser.uid,
              email,
              displayName: fbUser.displayName || email,
              photoURL: fbUser.photoURL,
              role: "none"
            },
            authError: `Le compte ${email} n'est pas encore autorisé dans la collection Firestore "members".`
          });
          return;
        }

        const memberData = memberSnap.data();
        this._patch({
          mode: "firebase",
          authStatus: "ready",
          authError: null,
          activeAthleteId: memberData.athleteId || "maeva",
          user: {
            uid: fbUser.uid,
            email,
            displayName: memberData.displayName || fbUser.displayName || email,
            photoURL: fbUser.photoURL,
            role: memberData.role || "member"
          }
        });

        await this._attachFirestoreListeners();
      } catch (err) {
        console.error("[Membership check error]", err);
        this._patch({
          mode: "firebase",
          authStatus: "unauthorized",
          user: { uid: fbUser.uid, email, displayName: fbUser.displayName || email },
          authError: `Accès refusé ou collection "members/${email}" manquante (${err.code || err.message}).`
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

  async _attachFirestoreListeners() {
    const { db, fsMod } = this.fb;
    this._patch({ syncing: true });

    // Vérifier si la migration initiale du Sheet a déjà eu lieu
    const migRef = fsMod.doc(db, "meta", "migration");
    const migSnap = await fsMod.getDoc(migRef);
    if (!migSnap.exists() || !migSnap.data()?.sheetImported) {
      await this.migrateSheetToFirestore();
    }

    const bindCol = (colName, transform) => {
      const unsub = fsMod.onSnapshot(
        fsMod.collection(db, colName),
        (snap) => {
          const items = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
          transform(items);
        },
        (err) => console.error(`[Firestore snapshot ${colName}]`, err)
      );
      this.unsubscribers.push(unsub);
    };

    bindCol("athletes", (items) => {
      const sorted = items.sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
      this._patch({ athletes: sorted.length ? sorted : INITIAL_ATHLETES, syncing: false });
    });
    bindCol("exercises", (items) => {
      this._patch({ exercises: items.sort((a, b) => a.name.localeCompare(b.name, "fr")) });
    });
    bindCol("programs", (items) => {
      this._patch({ programs: items });
    });
    bindCol("workouts", (items) => {
      this._patch({ workouts: items.sort((a, b) => (b.date || "").localeCompare(a.date || "")) });
    });
    bindCol("records", (items) => {
      const map = {};
      for (const r of items) map[r.id] = r;
      this._patch({ records: map });
    });
  }

  /**
   * Migration unique propre des 38 exercices, 2 profils, 6 programmes et PR du Sheet vers Firestore
   */
  async migrateSheetToFirestore() {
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

    const { db, fsMod } = this.fb;
    const batch = fsMod.writeBatch(db);
    for (const a of seed.athletes) {
      batch.set(fsMod.doc(db, "athletes", a.id), a, { merge: true });
    }
    for (const ex of seed.exercises) {
      batch.set(fsMod.doc(db, "exercises", ex.id), ex, { merge: true });
    }
    for (const prog of seed.programs) {
      batch.set(fsMod.doc(db, "programs", prog.id), prog, { merge: true });
    }
    for (const rec of Object.values(seed.records)) {
      batch.set(fsMod.doc(db, "records", rec.id), rec, { merge: true });
    }
    batch.set(fsMod.doc(db, "meta", "migration"), {
      sheetImported: true,
      importedAt: new Date().toISOString(),
      version: 1,
      importedByUid: this.state.user?.uid || "unknown"
    });
    await batch.commit();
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

  async _persistDoc(colName, id, data) {
    if (this.state.mode === "firebase" && this.fb) {
      const { db, fsMod } = this.fb;
      await fsMod.setDoc(fsMod.doc(db, colName, id), data);
    }
  }

  async _deleteDoc(colName, id) {
    if (this.state.mode === "firebase" && this.fb) {
      const { db, fsMod } = this.fb;
      await fsMod.deleteDoc(fsMod.doc(db, colName, id));
    }
  }

  /**
   * Sauvegarde une séance complète (pour un athlète) et met à jour les records automatiquement.
   * Retourne la liste des PR battus (`prsHit`).
   */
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

      // Mise à jour du record (PR)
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
      const { db, fsMod } = this.fb;
      const batch = fsMod.writeBatch(db);
      batch.set(fsMod.doc(db, "workouts", workout.id), workout);
      for (const rec of recordWrites) {
        batch.set(fsMod.doc(db, "records", rec.id), rec);
      }
      await batch.commit();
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
    if (this.state.mode === "firebase") {
      await this._deleteDoc("workouts", workoutId);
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

    if (this.state.mode === "firebase") {
      await this._persistDoc("exercises", updated.id, updated);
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

    if (this.state.mode === "firebase") {
      await this._persistDoc("exercises", ex.id, ex);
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

    if (this.state.mode === "firebase") {
      await this._persistDoc("programs", program.id, program);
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
    if (this.state.mode === "firebase") {
      await this._deleteDoc("programs", programId);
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
    if (this.state.mode === "firebase") {
      await this._persistDoc("athletes", athlete.id, athlete);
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
