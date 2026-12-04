/**
 * Vue « Coach » :
 * - Mode 1 (« Que travailler ? ») : sélecteur visuel par zone musculaire qui recommande
 *   immédiatement les meilleurs exercices de votre salle (polyarticulaires puis isolations),
 *   avec conseil clé, PR actuel, fiche complète & bouton « ▶ Lancer une séance <Zone> ».
 * - Mode 2 (« Programmes ») : vos 6 programmes complets + créateur perso.
 * - Mode 3 (« Toutes les fiches ») : recherche dans vos 38+ machines + ajout d'exercice.
 */

import { MUSCLE_GROUPS } from "../data/sheet-seed.js";
import { formatWeight } from "../services/metrics.js";
import {
  escapeHtml,
  openExerciseDetailModal,
  openQuickPRModal,
  showToast
} from "./components.js";
import { bindExercisesEvents, renderExercisesView } from "./view-exercises.js";
import { bindProgramsEvents, renderProgramsView } from "./view-programs.js";
import { startNewDuoSession } from "./view-workout.js";

const ZONE_META = [
  {
    id: "jambes",
    icon: "🍑",
    short: "Jambes & Fessiers",
    advice: "Commence par 1-2 mouvements lourds (Hack squat, Hip thrust ou Presse en 4×8-10, repos 2 min), puis finis par les isolations (Leg curl, Leg extension, Abduction en 3×12-15).",
    priorityIds: ["hack-squat", "hip-thrust", "leg-press-tete-en-bas", "perfect-squat", "seated-leg-curl", "leg-extension", "hip-abduction", "hip-adduction", "deadlift"]
  },
  {
    id: "dos",
    icon: "🦅",
    short: "Dos & Posture",
    advice: "Alterne toujours 1 tirage vertical (Lat pulldown / Chin assist pour la largeur) et 1 tirage horizontal (Diverging seated row / Seated row pour l'épaisseur). Pense à abaisser les épaules avant de tirer.",
    priorityIds: ["lat-pulldown", "diverging-seated-row", "chin-assist", "diverging-lat-pulldown", "seated-row", "lat-pulldown-barre", "vertical-traction"]
  },
  {
    id: "pectoraux",
    icon: "🔥",
    short: "Pectoraux",
    advice: "Démarre par une poussée lourde (Converging Chest press ou Supine press en 4×8-10), garde les omoplates serrées contre le dossier, puis termine par du Pec fly (3×12-15) pour bien étirer.",
    priorityIds: ["converging-chest-press", "supine-press", "pec-fly", "dips-assist"]
  },
  {
    id: "epaules",
    icon: "💪",
    short: "Épaules",
    advice: "Combine une poussée verticale (Développé militaire ou Converging shoulder press en 3-4×8-10) et le Rear delt (3×14-18) pour des épaules rondes et protégées.",
    priorityIds: ["developpe-militaire", "converging-shoulder-press", "shoulder-press", "rear-delt"]
  },
  {
    id: "bras",
    icon: "⚡",
    short: "Bras",
    advice: "Équilibre biceps (Curl poulie / Hammer curl / Arm curl) et triceps (Triceps poulie / Seated dip / Skull crusher) en 3×10-14 avec une descente bien contrôlée sur 2-3 s.",
    priorityIds: ["curl-poulie", "triceps-poulie", "hammer-curl", "seated-triceps-press", "arm-curl", "seated-dip", "skull-crusher", "triceps-bench"]
  },
  {
    id: "abdos",
    icon: "🧱",
    short: "Abdos & Lombaires",
    advice: "Travaille en contrôle et expiration forcée (Abdominal Crunch + Rotary Torso + Banc lombaire en 3×12-18). Parfait en fin de séance ou couplé à un Tabata !",
    priorityIds: ["abdominal-crunch", "banc-lombaire", "rotary-torso"]
  }
];

const coachUI = {
  subTab: "zone", // 'zone' | 'programs' | 'library'
  selectedZone: "jambes"
};

export function renderCoachView(state, ctx) {
  const segmented = `
    <div class="segmented-bar">
      <button type="button" class="seg-btn ${coachUI.subTab === "zone" ? "active" : ""}" data-coach-tab="zone">🎯 Que travailler ?</button>
      <button type="button" class="seg-btn ${coachUI.subTab === "programs" ? "active" : ""}" data-coach-tab="programs">📋 Programmes</button>
      <button type="button" class="seg-btn ${coachUI.subTab === "library" ? "active" : ""}" data-coach-tab="library">📚 Fiches (${state.exercises.length})</button>
    </div>
  `;

  if (coachUI.subTab === "programs") {
    return `${segmented}${renderProgramsView(state, ctx)}`;
  }

  if (coachUI.subTab === "library") {
    return `${segmented}${renderExercisesView(state, ctx)}`;
  }

  return `${segmented}${renderZoneRecommenderHTML(state)}`;
}

function renderZoneRecommenderHTML(state) {
  const activeAth = state.athletes.find((a) => a.id === state.activeAthleteId) || state.athletes[0];
  const zone = ZONE_META.find((z) => z.id === coachUI.selectedZone) || ZONE_META[0];
  const groupInfo = MUSCLE_GROUPS[zone.id];

  // Exercices de cette zone triés par priorité coaching
  const zoneExercises = state.exercises
    .filter((ex) => ex.muscleGroup === zone.id)
    .sort((a, b) => {
      const ia = zone.priorityIds.indexOf(a.id);
      const ib = zone.priorityIds.indexOf(b.id);
      const ra = ia === -1 ? 99 : ia;
      const rb = ib === -1 ? 99 : ib;
      return ra - rb || a.name.localeCompare(b.name, "fr");
    });

  const topCount = Math.min(5, zoneExercises.length);

  return `
    <div>
      <h2 class="card-title" style="font-size:18px;margin-bottom:8px;">Que veux-tu travailler aujourd'hui ?</h2>
      <div class="zone-grid">
        ${ZONE_META.map((z) => {
          const g = MUSCLE_GROUPS[z.id];
          const isAct = z.id === zone.id;
          return `
            <button
              type="button"
              class="zone-tile ${isAct ? "active" : ""}"
              style="${isAct ? `border-color:${g.color};background:${g.color}22;` : ""}"
              data-select-zone="${z.id}"
            >
              <span class="zone-ico">${z.icon}</span>
              <span class="zone-lbl">${escapeHtml(z.short)}</span>
            </button>
          `;
        }).join("")}
      </div>
    </div>

    <!-- Conseil du Coach pour la zone choisie -->
    <div class="card" style="border-left:4px solid ${groupInfo.color};">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
        <strong style="font-size:15px;">${zone.icon} Conseil Coach — ${escapeHtml(zone.short)}</strong>
        <span class="tag">${zoneExercises.length} machines</span>
      </div>
      <p style="margin:0 0 12px;font-size:13.5px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(zone.advice)}</p>
      <button type="button" class="btn btn-primary btn-full" data-launch-zone-session>
        ▶ Lancer une séance ${escapeHtml(zone.short)} (${topCount} exos)
      </button>
    </div>

    <!-- Exercices recommandés avec conseil clé + PR + Record direct -->
    <div class="section-title">Exercices recommandés (${escapeHtml(activeAth.name)})</div>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${zoneExercises
        .map((ex, idx) => {
          const rec = state.records[`${activeAth.id}_${ex.id}`];
          const isTop = idx < 3;
          const setting = ex.machineSettings?.[activeAth.id];
          return `
            <div class="card" style="padding:12px 13px;">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                    <span class="tag ${isTop ? "success" : ""}">${isTop ? "⭐ Prioritaire" : "🎯 Complément"}</span>
                    ${ex.isAssisted ? `<span class="tag assisted">Assisté</span>` : ""}
                  </div>
                  <strong style="font-size:15px;display:block;">${escapeHtml(ex.name)}</strong>
                </div>
                <span class="pr-corner-badge" style="font-size:11.5px;padding:3px 8px;">
                  🏆 ${rec ? escapeHtml(formatWeight(rec.bestWeightKg, ex.isAssisted)) : "—"}
                </span>
              </div>

              <p style="margin:0 0 8px;font-size:12.5px;color:var(--text-secondary);line-height:1.45;">
                💡 ${escapeHtml(ex.tips?.execution || ex.tips?.setup || "")}
              </p>

              ${setting ? `<div style="font-size:11.5px;color:var(--text-muted);margin-bottom:8px;">⚙️ Réglage ${escapeHtml(activeAth.name)} : <strong>${escapeHtml(setting)}</strong></div>` : ""}

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm" data-coach-fiche="${escapeHtml(ex.id)}">📐 Fiche & Réglage</button>
                <button type="button" class="btn btn-primary btn-sm" data-coach-record="${escapeHtml(ex.id)}">⚡ Record</button>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

export function bindCoachEvents(container, state, ctx) {
  container.querySelectorAll("[data-coach-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      coachUI.subTab = btn.dataset.coachTab;
      ctx.rerender();
    });
  });

  if (coachUI.subTab === "programs") {
    bindProgramsEvents(container, state, ctx);
    return;
  }

  if (coachUI.subTab === "library") {
    bindExercisesEvents(container, state, ctx);
    return;
  }

  container.querySelectorAll("[data-select-zone]").forEach((btn) => {
    btn.addEventListener("click", () => {
      coachUI.selectedZone = btn.dataset.selectZone;
      ctx.rerender();
    });
  });

  container.querySelector("[data-launch-zone-session]")?.addEventListener("click", () => {
    const zone = ZONE_META.find((z) => z.id === coachUI.selectedZone) || ZONE_META[0];
    const zoneExercises = state.exercises
      .filter((ex) => ex.muscleGroup === zone.id)
      .sort((a, b) => {
        const ia = zone.priorityIds.indexOf(a.id);
        const ib = zone.priorityIds.indexOf(b.id);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
      .slice(0, 5);

    const specs = zoneExercises.map((ex, i) => ({
      exerciseId: ex.id,
      targetSets: i < 2 ? 4 : 3,
      repRangeMin: i < 2 ? 8 : 10,
      repRangeMax: i < 2 ? 12 : 15,
      restSec: i < 2 ? 120 : 90,
      incrementKg: zone.id === "jambes" ? 5 : 2.5
    }));

    startNewDuoSession({ sessionName: `Séance ${zone.short}`, exerciseSpecs: specs }, state);
    ctx.navigate("workout");
    showToast(`${zone.icon} Séance ${zone.short} lancée !`);
  });

  container.querySelectorAll("[data-coach-fiche]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = state.exercises.find((e) => e.id === btn.dataset.coachFiche);
      if (ex) {
        openExerciseDetailModal(ex, state, (exId) => ctx.navigate("stats", { exerciseId: exId }));
      }
    });
  });

  container.querySelectorAll("[data-coach-record]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openQuickPRModal(state, btn.dataset.coachRecord);
    });
  });
}
