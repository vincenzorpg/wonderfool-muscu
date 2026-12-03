/**
 * Moteur de calcul musculation :
 * - Formatage kg / dates FR
 * - Estimation 1RM (Epley + gestion native des machines assistées en charge négative)
 * - Surcharge progressive guidée (double progression)
 * - Détection de plateaux, équilibre musculaire & opportunités de PR
 * - Projection de courbe de progression
 * - Export sauvegarde JSON / CSV
 */

import { MUSCLE_GROUPS } from "../data/sheet-seed.js";

export function round1(val) {
  return Math.round(Number(val) * 10) / 10;
}

export function roundHalf(val) {
  return Math.round(Number(val) * 2) / 2;
}

export function formatWeight(kg, isAssisted = false) {
  if (kg === null || kg === undefined || Number.isNaN(Number(kg))) return "—";
  const num = round1(Number(kg));
  const formatted = num.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
  if (isAssisted && num < 0) return `${formatted} kg (assist.)`;
  return `${formatted} kg`;
}

export function formatVolume(kg) {
  if (!kg || kg <= 0) return "0 kg";
  if (kg >= 1000) {
    return `${(kg / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} t`;
  }
  return `${Math.round(kg).toLocaleString("fr-FR")} kg`;
}

export function formatDateFR(isoDate, short = false) {
  if (!isoDate) return "Date non renseignée";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts.map(Number);
  const dateObj = new Date(y, m - 1, d);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  if (short) {
    return dateObj.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit" });
  }
  return dateObj.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Comparaison de charge :
 * - Pour un exercice normal : 50 kg > 45 kg
 * - Pour une machine assistée (Chin/Dips assist) : -23 kg > -27 kg (moins d'assistance = plus fort !)
 */
export function isBetterWeight(candidateKg, currentBestKg) {
  if (candidateKg === null || candidateKg === undefined || Number.isNaN(Number(candidateKg))) return false;
  if (currentBestKg === null || currentBestKg === undefined || Number.isNaN(Number(currentBestKg))) return true;
  return Number(candidateKg) > Number(currentBestKg);
}

/**
 * Formule d'Epley pour le 1RM estimé.
 * Pour les machines assistées en charge négative, ajoute un bonus progressif par rep
 * afin de garder une échelle monotone cohérente sans inverser le signe.
 */
export function estimate1RM(weightKg, reps, isAssisted = false) {
  const w = Number(weightKg);
  const r = Math.max(1, Math.round(Number(reps) || 1));
  if (Number.isNaN(w)) return 0;
  if (isAssisted && w < 0) {
    return round1(w + Math.min(r - 1, 15) * 0.6);
  }
  if (r === 1) return round1(w);
  return round1(w * (1 + Math.min(r, 20) / 30));
}

export function computeSetVolume(weightKg, reps, isAssisted = false) {
  const w = Number(weightKg) || 0;
  const r = Math.max(0, Number(reps) || 0);
  if (r <= 0) return 0;
  if (isAssisted) {
    const effective = Math.max(15, 70 + w);
    return round1(effective * r);
  }
  return round1(Math.max(0, w) * r);
}

export function daysBetween(isoA, isoB) {
  if (!isoA || !isoB) return null;
  const a = new Date(isoA + "T00:00:00");
  const b = new Date(isoB + "T00:00:00");
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/**
 * Récupère les dernières performances chronologiques d'un athlète sur un exercice
 * en combinant l'historique des records et les séances enregistrées.
 */
export function getExerciseTimeline(athleteId, exerciseId, workouts, records) {
  const pointsMap = new Map();
  const rec = records[`${athleteId}_${exerciseId}`];

  if (rec && Array.isArray(rec.history)) {
    for (const h of rec.history) {
      if (!h || h.weightKg === null || h.weightKg === undefined) continue;
      const key = h.date || "0000-00-00";
      const existing = pointsMap.get(key);
      if (!existing || h.weightKg > existing.weightKg) {
        pointsMap.set(key, {
          date: h.date || null,
          weightKg: Number(h.weightKg),
          reps: Number(h.reps) || 1,
          estimated1RM: Number(h.estimated1RM ?? h.weightKg),
          volumeKg: Number(h.volumeKg) || 0,
          source: h.source || "record"
        });
      }
    }
  }

  // Enrichir avec le volume exact des séances enregistrées
  const relevantWorkouts = (workouts || [])
    .filter((w) => w.athleteId === athleteId && Array.isArray(w.entries))
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  for (const w of relevantWorkouts) {
    for (const entry of w.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      const workingSets = (entry.sets || []).filter((s) => !s.isWarmup && s.reps > 0);
      if (!workingSets.length) continue;
      const key = w.date || todayISO();
      const bestSet = workingSets.reduce((best, s) =>
        !best || Number(s.weightKg) > Number(best.weightKg) ? s : best, null);
      const prev = pointsMap.get(key);
      const candWeight = Number(entry.bestWeightKg ?? bestSet.weightKg);
      const cand1RM = Number(entry.bestEstimated1RM ?? bestSet.weightKg);
      const candVol = Number(entry.totalVolumeKg) || 0;
      if (!prev || candWeight >= prev.weightKg || candVol > prev.volumeKg) {
        pointsMap.set(key, {
          date: w.date,
          weightKg: candWeight,
          reps: Number(bestSet.reps) || 1,
          estimated1RM: cand1RM,
          volumeKg: candVol,
          source: w.type || "session"
        });
      }
    }
  }

  return Array.from(pointsMap.values())
    .filter((p) => p.date)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Calcule la recommandation de surcharge progressive pour la prochaine séance.
 */
export function computeProgressiveOverload(exercise, athleteId, workouts, records, spec = null) {
  const minReps = spec?.repRangeMin ?? 8;
  const maxReps = spec?.repRangeMax ?? 12;
  const inc = spec?.incrementKg ?? (exercise.muscleGroup === "jambes" ? 5 : 2.5);

  // Dernière séance réelle contenant cet exercice
  const lastWorkouts = (workouts || [])
    .filter((w) => w.athleteId === athleteId && w.type !== "sheet_import")
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  let lastEntry = null;
  let lastDate = null;
  for (const w of lastWorkouts) {
    const found = (w.entries || []).find((e) => e.exerciseId === exercise.id);
    if (found && (found.sets || []).some((s) => !s.isWarmup && s.reps > 0)) {
      lastEntry = found;
      lastDate = w.date;
      break;
    }
  }

  if (lastEntry) {
    const working = lastEntry.sets.filter((s) => !s.isWarmup && s.reps > 0);
    const topWeight = Math.max(...working.map((s) => Number(s.weightKg)));
    const repsAtTop = working
      .filter((s) => Number(s.weightKg) === topWeight)
      .map((s) => Number(s.reps));
    const minRepsDone = Math.min(...repsAtTop);
    const avgRepsDone = Math.round(repsAtTop.reduce((a, b) => a + b, 0) / repsAtTop.length);

    if (minRepsDone >= maxReps) {
      const nextWeight = round1(topWeight + inc);
      return {
        badgeType: "increase_weight",
        targetWeightKg: nextWeight,
        targetReps: minReps,
        label: `Objectif : ${formatWeight(nextWeight, exercise.isAssisted)} × ${minReps} reps`,
        rationale: `Tu as validé ${maxReps}+ reps sur toutes tes séries le ${formatDateFR(lastDate, true)} : passe au palier supérieur (+${inc} kg) !`
      };
    }

    const nextReps = Math.min(maxReps, avgRepsDone + 1);
    return {
      badgeType: "increase_reps",
      targetWeightKg: topWeight,
      targetReps: nextReps,
      label: `Objectif : ${formatWeight(topWeight, exercise.isAssisted)} × ${nextReps} reps`,
      rationale: `Dernière séance (${formatDateFR(lastDate, true)}) : ${avgRepsDone} reps à ${formatWeight(topWeight, exercise.isAssisted)}. Vise +1 rep par série avant de monter à ${formatWeight(topWeight + inc, exercise.isAssisted)}.`
    };
  }

  // Fallback sur le record migré du Google Sheet
  const rec = records[`${athleteId}_${exercise.id}`];
  if (rec && rec.bestWeightKg !== null && rec.bestWeightKg !== undefined) {
    const pr = Number(rec.bestWeightKg);
    const workingWeight = exercise.isAssisted
      ? round1(pr)
      : roundHalf(pr * 0.85);
    const prTarget = round1(pr + inc);
    return {
      badgeType: "from_pr",
      targetWeightKg: workingWeight,
      targetReps: Math.round((minReps + maxReps) / 2),
      label: `Travail conseillé : ${formatWeight(workingWeight, exercise.isAssisted)} × ${minReps}-${maxReps} (PR : ${formatWeight(pr, exercise.isAssisted)})`,
      rationale: `Basé sur ton record actuel (${formatWeight(pr, exercise.isAssisted)}). Prochain palier PR visé : ${formatWeight(prTarget, exercise.isAssisted)}.`
    };
  }

  return {
    badgeType: "new",
    targetWeightKg: exercise.isAssisted ? -30 : 20,
    targetReps: 10,
    label: `Première référence : teste en ${minReps}-${maxReps} reps propres`,
    rationale: "Aucune donnée enregistrée pour cet athlète. Trouve une charge maîtrisée pour créer ta courbe de progression."
  };
}

/**
 * Projection de courbe de progression sur 6 semaines (+3 étapes de 14 jours)
 */
export function computeProjectionPoints(series, isAssisted = false) {
  if (!series || series.length === 0) return [];
  const last = series[series.length - 1];
  const lastVal = Number(last.value);
  if (Number.isNaN(lastVal)) return [];

  // Calcul d'une pente réaliste plafonnée (entre +1% et +4% par quinzaine, ou +1,5 kg en assisté)
  let stepDelta;
  if (isAssisted) {
    stepDelta = 1.5;
  } else if (series.length >= 2) {
    const first = series[Math.max(0, series.length - 4)];
    const dDays = Math.max(7, daysBetween(first.date, last.date) || 14);
    const slopePer14d = ((lastVal - Number(first.value)) / dDays) * 14;
    const minStep = Math.max(1, lastVal * 0.015);
    const maxStep = Math.max(2.5, lastVal * 0.045);
    stepDelta = Math.min(maxStep, Math.max(minStep, slopePer14d));
  } else {
    stepDelta = Math.max(1.5, lastVal * 0.025);
  }

  const baseDate = new Date(last.date + "T00:00:00");
  const projected = [{ date: last.date, value: round1(lastVal), isProjection: true }];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(baseDate.getTime() + i * 14 * 86400000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    let nextVal = round1(lastVal + stepDelta * i);
    if (isAssisted && nextVal > 0 && lastVal < 0) nextVal = 0; // Palier poids de corps libre !
    projected.push({ date: iso, value: nextVal, isProjection: true });
  }
  return projected;
}

/**
 * Analyse intelligente hors-ligne :
 * 1. Détection de plateaux (3+ séances sans hausse de 1RM/charge)
 * 2. Équilibre musculaire sur les 30 derniers jours (ou couverture PR)
 * 3. Opportunités de nouveaux PR (records anciens ou paliers symboliques proches)
 */
export function analyzeCoachingInsights(athleteId, exercises, workouts, records) {
  const insights = [];
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const today = todayISO();

  // 1. Détection des plateaux
  const sessionsByEx = new Map();
  const athleteWorkouts = (workouts || [])
    .filter((w) => w.athleteId === athleteId && w.type !== "sheet_import")
    .sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  for (const w of athleteWorkouts) {
    for (const entry of w.entries || []) {
      if (!sessionsByEx.has(entry.exerciseId)) sessionsByEx.set(entry.exerciseId, []);
      sessionsByEx.get(entry.exerciseId).push({
        date: w.date,
        best1RM: Number(entry.bestEstimated1RM ?? entry.bestWeightKg ?? 0),
        bestWeight: Number(entry.bestWeightKg ?? 0)
      });
    }
  }

  for (const [exId, list] of sessionsByEx.entries()) {
    if (list.length < 3) continue;
    const recent3 = list.slice(-3);
    const gained = recent3[2].best1RM - recent3[0].best1RM;
    if (gained <= 0.2) {
      const ex = exMap.get(exId);
      if (ex) {
        insights.push({
          type: "plateau",
          severity: "warn",
          title: `Plateau détecté sur ${ex.name}`,
          detail: `3 séances consécutives autour de ${formatWeight(recent3[2].bestWeight, ex.isAssisted)}. Essaie une semaine à -10 % en travaillant le tempo (descente 3 s) ou baisse à 6-8 reps avec +2,5 kg.`,
          exerciseId: ex.id
        });
      }
    }
  }

  // 2. Équilibre musculaire (30 derniers jours)
  const setsByGroup = Object.fromEntries(Object.keys(MUSCLE_GROUPS).map((k) => [k, 0]));
  let totalRecentSets = 0;
  for (const w of athleteWorkouts) {
    const age = daysBetween(w.date, today);
    if (age !== null && age <= 30) {
      for (const entry of w.entries || []) {
        const ex = exMap.get(entry.exerciseId);
        if (!ex) continue;
        const workingCount = (entry.sets || []).filter((s) => !s.isWarmup && s.reps > 0).length;
        setsByGroup[ex.muscleGroup] = (setsByGroup[ex.muscleGroup] || 0) + workingCount;
        totalRecentSets += workingCount;
      }
    }
  }

  if (totalRecentSets >= 12) {
    const pushSets = (setsByGroup.pectoraux || 0) + (setsByGroup.epaules || 0);
    const pullSets = setsByGroup.dos || 0;
    if (pushSets > 0 && pullSets < pushSets * 0.65) {
      insights.push({
        type: "balance",
        severity: "info",
        title: "Équilibre Poussée / Tirage à surveiller",
        detail: `Tu as fait ${pushSets} séries de poussée (Pecs/Épaules) contre ${pullSets} de Dos sur 30 jours. Ajoute du Diverging seated row ou du Rear delt pour protéger tes épaules.`
      });
    }
    const zeroGroups = Object.entries(setsByGroup)
      .filter(([, count]) => count === 0)
      .map(([g]) => MUSCLE_GROUPS[g].label);
    if (zeroGroups.length > 0 && zeroGroups.length <= 3) {
      insights.push({
        type: "balance",
        severity: "info",
        title: `Zone peu travaillée ce mois-ci : ${zeroGroups.join(", ")}`,
        detail: "Lance une séance ciblée dans l'onglet Programmes pour garder un développement harmonieux."
      });
    }
  }

  // 3. Opportunités de PR (records datant de > 60 jours ou proche d'un cap rond)
  const stalePRs = [];
  for (const ex of exercises) {
    const rec = records[`${athleteId}_${ex.id}`];
    if (!rec || rec.bestWeightKg === null || rec.bestWeightKg === undefined) continue;
    const age = rec.bestWeightDate ? daysBetween(rec.bestWeightDate, today) : 180;
    if (age !== null && age >= 60) {
      stalePRs.push({ ex, rec, age });
    }
  }
  stalePRs.sort((a, b) => b.age - a.age);
  if (stalePRs.length > 0) {
    const top = stalePRs[0];
    const nextCap = top.ex.isAssisted
      ? round1(top.rec.bestWeightKg + 2.5)
      : round1(top.rec.bestWeightKg + (top.ex.muscleGroup === "jambes" ? 5 : 2.5));
    insights.push({
      type: "pr_opportunity",
      severity: "success",
      title: `PR prêt à tomber : ${top.ex.name}`,
      detail: `Ton record de ${formatWeight(top.rec.bestWeightKg, top.ex.isAssisted)} date ${top.rec.bestWeightDate ? `du ${formatDateFR(top.rec.bestWeightDate, true)}` : "du Sheet initial"}. Prochain objectif réaliste : ${formatWeight(nextCap, top.ex.isAssisted)} !`,
      exerciseId: top.ex.id
    });
  }

  // 4. Conseil général de progression si historique encore frais
  if (insights.length < 2) {
    insights.push({
      type: "tip",
      severity: "success",
      title: "Règle d'or : la double progression",
      detail: "Garde la même charge jusqu'à valider le haut de ta fourchette de reps (ex. 3×12 propres), puis monte de +2,5 kg (haut) ou +5 kg (jambes) et repars à 3×8."
    });
  }

  return insights.slice(0, 4);
}

/**
 * Calcule les stats globales hebdomadaires (8 dernières semaines)
 */
export function computeWeeklyVolume(workouts, athleteFilter = "all") {
  const today = new Date();
  // Aligner sur le lundi de la semaine courante
  const day = today.getDay() || 7;
  const monday = new Date(today);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(today.getDate() - day + 1);

  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = new Date(monday.getTime() - i * 7 * 86400000);
    const end = new Date(start.getTime() + 6 * 86400000);
    const label = `${String(start.getDate()).padStart(2, "0")}/${String(start.getMonth() + 1).padStart(2, "0")}`;
    weeks.push({
      startISO: start.toISOString().slice(0, 10),
      endISO: end.toISOString().slice(0, 10),
      label,
      maeva: 0,
      david: 0,
      other: 0,
      sessionsCount: 0
    });
  }

  for (const w of workouts || []) {
    if (w.type === "sheet_import" || !w.date) continue;
    if (athleteFilter !== "all" && w.athleteId !== athleteFilter) continue;
    const wk = weeks.find((bucket) => w.date >= bucket.startISO && w.date <= bucket.endISO);
    if (!wk) continue;
    const vol = Number(w.totalVolumeKg) || 0;
    if (w.athleteId === "maeva") wk.maeva += vol;
    else if (w.athleteId === "david") wk.david += vol;
    else wk.other += vol;
    wk.sessionsCount += 1;
  }

  return weeks;
}

/**
 * Répartition par groupe musculaire (séries des 30 derniers jours, ou nombre de PR enregistrés si aucune séance récente)
 */
export function computeMuscleDistribution(exercises, workouts, records, athleteFilter = "all") {
  const exMap = new Map(exercises.map((e) => [e.id, e]));
  const counts = Object.fromEntries(Object.keys(MUSCLE_GROUPS).map((k) => [k, 0]));
  const today = todayISO();
  let totalSets = 0;

  for (const w of workouts || []) {
    if (w.type === "sheet_import") continue;
    if (athleteFilter !== "all" && w.athleteId !== athleteFilter) continue;
    const age = daysBetween(w.date, today);
    if (age !== null && age <= 45) {
      for (const entry of w.entries || []) {
        const ex = exMap.get(entry.exerciseId);
        if (!ex) continue;
        const n = (entry.sets || []).filter((s) => !s.isWarmup && s.reps > 0).length;
        counts[ex.muscleGroup] = (counts[ex.muscleGroup] || 0) + n;
        totalSets += n;
      }
    }
  }

  if (totalSets > 0) {
    return {
      mode: "sets",
      unit: "séries (45j)",
      items: Object.values(MUSCLE_GROUPS).map((g) => ({
        ...g,
        value: counts[g.id] || 0
      }))
    };
  }

  // Fallback sur les PR connus du Sheet pour que le graphique soit parlant dès le jour 1
  for (const rec of Object.values(records || {})) {
    if (athleteFilter !== "all" && rec.athleteId !== athleteFilter) continue;
    const ex = exMap.get(rec.exerciseId);
    if (!ex || rec.bestWeightKg === null || rec.bestWeightKg === undefined) continue;
    counts[ex.muscleGroup] = (counts[ex.muscleGroup] || 0) + 1;
  }

  return {
    mode: "records",
    unit: "PR enregistrés",
    items: Object.values(MUSCLE_GROUPS).map((g) => ({
      ...g,
      value: counts[g.id] || 0
    }))
  };
}

/**
 * Export CSV des records actuels (compatible Google Sheets / Excel)
 */
export function buildRecordsCSV(state) {
  const athletes = state.athletes;
  const header = [
    "Exercice",
    "Groupe musculaire",
    ...athletes.flatMap((a) => [`PR ${a.name} (kg)`, `Date PR ${a.name}`, `1RM estimé ${a.name}`])
  ];
  const rows = [header];

  for (const ex of [...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "fr"))) {
    const row = [ex.name, MUSCLE_GROUPS[ex.muscleGroup]?.label || ex.muscleGroup];
    for (const a of athletes) {
      const rec = state.records[`${a.id}_${ex.id}`];
      row.push(
        rec?.bestWeightKg ?? "",
        rec?.bestWeightDate ?? "",
        rec?.bestEstimated1RM ?? ""
      );
    }
    rows.push(row);
  }

  return rows
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
    .join("\n");
}

export function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
