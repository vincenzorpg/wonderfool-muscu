/**
 * Vue « Stats & PR » :
 * - Filtre Duo / Maëva / David
 * - Courbe de progression par exercice (Charge max / 1RM estimé / Volume) + superposition Duo + projection +6 sem.
 * - Conseils automatiques de progression (plateaux, équilibre musculaire, prochains PR)
 * - Volume hebdomadaire (barres empilées Maëva/David) + Répartition musculaire + Calendrier 10 semaines
 * - Mur des Records (PR) complet et filtrable avec accès rapide « + PR »
 */

import { MUSCLE_GROUPS } from "../data/sheet-seed.js";
import {
  renderActivityHeatmapHTML,
  renderExerciseCurveSVG,
  renderMuscleBalanceHTML,
  renderWeeklyVolumeSVG
} from "../services/charts.js";
import {
  analyzeCoachingInsights,
  computeMuscleDistribution,
  computeWeeklyVolume,
  formatDateFR,
  formatWeight,
  getExerciseTimeline
} from "../services/metrics.js";
import {
  escapeHtml,
  openExerciseDetailModal,
  openQuickPRModal,
  renderDuoSwitcher
} from "./components.js";

const statsUI = {
  compareDuo: true,
  selectedExerciseId: "hip-thrust",
  metric: "weightKg", // 'weightKg' | 'estimated1RM' | 'volumeKg'
  showProjection: true,
  prSearch: ""
};

export function setStatsExercise(exerciseId) {
  if (exerciseId) statsUI.selectedExerciseId = exerciseId;
}

export function renderStatsView(state) {
  const sortedEx = [...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const selectedEx =
    state.exercises.find((e) => e.id === statsUI.selectedExerciseId) ||
    sortedEx[0];

  if (selectedEx) statsUI.selectedExerciseId = selectedEx.id;

  const activeAth = state.athletes.find((a) => a.id === state.activeAthleteId) || state.athletes[0];
  const athleteFilter = statsUI.compareDuo ? "all" : activeAth.id;
  const targetAthletes = statsUI.compareDuo ? state.athletes : [activeAth];
  const activePR = selectedEx ? state.records[`${activeAth.id}_${selectedEx.id}`] : null;

  const metricMeta = {
    weightKg: { label: "Charge max", unit: "kg" },
    estimated1RM: { label: "1RM estimé", unit: "kg" },
    volumeKg: { label: "Volume", unit: "kg" }
  }[statsUI.metric];

  // Construire les séries de la courbe par exercice
  const seriesList = selectedEx
    ? targetAthletes.map((ath) => {
        const timeline = getExerciseTimeline(ath.id, selectedEx.id, state.workouts, state.records);
        const pts = timeline
          .map((t) => ({
            date: t.date,
            value: statsUI.metric === "weightKg" ? t.weightKg : statsUI.metric === "estimated1RM" ? t.estimated1RM : t.volumeKg,
            reps: t.reps
          }))
          .filter((p) => statsUI.metric !== "volumeKg" || p.value > 0);
        return {
          id: ath.id,
          name: ath.name,
          color: ath.color,
          points: pts
        };
      })
    : [];

  // Conseils intelligents pour l'athlète actif en haut
  const insightAth = activeAth;
  const insights = analyzeCoachingInsights(insightAth.id, state.exercises, state.workouts, state.records);

  // Volume hebdo + répartition musculaire + heatmap
  const weeks = computeWeeklyVolume(state.workouts, athleteFilter);
  const distribution = computeMuscleDistribution(state.exercises, state.workouts, state.records, athleteFilter);

  // Mur des PR filtré
  const prExercises = sortedEx.filter((ex) => {
    if (statsUI.prSearch && !ex.name.toLowerCase().includes(statsUI.prSearch.toLowerCase())) return false;
    return targetAthletes.some((a) => state.records[`${a.id}_${ex.id}`]);
  });

  return `
    <!-- 1. Courbe de progression par exercice -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">📈 Courbe de progression</h3>
          <p class="card-sub">Évolution datée + projection d'objectif</p>
        </div>
        <span class="pr-corner-badge">
          🏆 PR : ${activePR && selectedEx ? escapeHtml(formatWeight(activePR.bestWeightKg, selectedEx.isAssisted)) : "—"}
        </span>
      </div>

      <div class="field" style="margin-bottom:10px;">
        <select class="select" id="stats-ex-select">
          ${sortedEx
            .map(
              (ex) =>
                `<option value="${escapeHtml(ex.id)}" ${ex.id === selectedEx?.id ? "selected" : ""}>${escapeHtml(ex.name)}</option>`
            )
            .join("")}
        </select>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <div class="pill-row">
          <button type="button" class="pill ${statsUI.metric === "weightKg" ? "active" : ""}" data-stats-metric="weightKg">Charge</button>
          <button type="button" class="pill ${statsUI.metric === "estimated1RM" ? "active" : ""}" data-stats-metric="estimated1RM">1RM</button>
          <button type="button" class="pill ${statsUI.metric === "volumeKg" ? "active" : ""}" data-stats-metric="volumeKg">Volume</button>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="stats-duo-toggle" ${statsUI.compareDuo ? "checked" : ""} />
            Duo
          </label>
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="stats-proj-toggle" ${statsUI.showProjection ? "checked" : ""} />
            Obj. +6s
          </label>
        </div>
      </div>

      ${renderExerciseCurveSVG({
        seriesList,
        isAssisted: Boolean(selectedEx?.isAssisted),
        metricLabel: metricMeta.unit,
        showProjection: statsUI.showProjection
      })}
    </div>

    <!-- 2. Conseils automatiques -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">🧠 Conseils automatiques (${escapeHtml(insightAth.name)})</h3>
          <p class="card-sub">Détection de plateaux, équilibre & prochains records</p>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${insights
          .map(
            (ins) => `
          <div class="insight-card ${ins.severity}" ${ins.exerciseId ? `data-jump-ex="${escapeHtml(ins.exerciseId)}" style="cursor:pointer;"` : ""}>
            <span style="font-size:18px;">${ins.severity === "warn" ? "⚠️" : ins.severity === "success" ? "🚀" : "⚖️"}</span>
            <div>
              <strong>${escapeHtml(ins.title)}</strong>
              <p>${escapeHtml(ins.detail)}</p>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    </div>

    <!-- 3. Volume hebdomadaire -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">📊 Volume hebdomadaire</h3>
          <p class="card-sub">Tonnage total soulevé sur les 8 dernières semaines</p>
        </div>
      </div>
      ${renderWeeklyVolumeSVG(weeks)}
    </div>

    <!-- 4. Répartition musculaire & Calendrier -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">🎯 Équilibre par groupe musculaire</h3>
          <p class="card-sub">${distribution.mode === "sets" ? "Séries effectives sur les 45 derniers jours" : "Couverture de vos records actuels (Sheet)"}</p>
        </div>
      </div>
      ${renderMuscleBalanceHTML(distribution)}
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">🔥 Assiduité & Calendrier</h3>
          <p class="card-sub">Fréquence des séances enregistrées</p>
        </div>
      </div>
      ${renderActivityHeatmapHTML(state.workouts, athleteFilter)}
    </div>

    <!-- 5. Mur des Records (PR) -->
    <div class="card">
      <div class="card-header">
        <div>
          <h3 class="card-title">🏆 Mur des Records (PR)</h3>
          <p class="card-sub">${prExercises.length} exercices avec records datés</p>
        </div>
      </div>
      <input class="input" type="search" id="pr-wall-search" value="${escapeHtml(statsUI.prSearch)}" placeholder="Filtrer un exercice…" style="margin-bottom:8px;" />
      <div>
        ${prExercises
          .map((ex) => {
            const group = MUSCLE_GROUPS[ex.muscleGroup] || { label: ex.muscleGroup, color: "#38bdf8" };
            const chips = targetAthletes
              .map((a) => {
                const rec = state.records[`${a.id}_${ex.id}`];
                return `
                  <div class="pr-chip" style="background:${a.accentSoft || "var(--bg-elevated)"};color:${a.color}">
                    ${rec ? escapeHtml(formatWeight(rec.bestWeightKg, ex.isAssisted)) : "—"}
                    <small>${rec?.bestWeightDate ? escapeHtml(formatDateFR(rec.bestWeightDate, true)) : escapeHtml(a.name)}</small>
                  </div>
                `;
              })
              .join("");

            return `
              <div class="pr-row">
                <button type="button" style="text-align:left;min-width:0;flex:1;" data-open-ex-detail="${escapeHtml(ex.id)}">
                  <strong style="font-size:13.5px;display:block;">${escapeHtml(ex.name)}</strong>
                  <span style="font-size:11px;color:var(--text-secondary);">
                    <span class="dot" style="background:${group.color};margin-right:4px;"></span>${escapeHtml(group.label)}
                  </span>
                </button>
                <div class="pr-duo-scores">${chips}</div>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
  `;
}

export function bindStatsEvents(container, state, ctx) {
  container.querySelector("#stats-duo-toggle")?.addEventListener("change", (e) => {
    statsUI.compareDuo = e.target.checked;
    ctx.rerender();
  });

  container.querySelector("#stats-ex-select")?.addEventListener("change", (e) => {
    statsUI.selectedExerciseId = e.target.value;
    ctx.rerender();
  });

  container.querySelectorAll("[data-stats-metric]").forEach((btn) => {
    btn.addEventListener("click", () => {
      statsUI.metric = btn.dataset.statsMetric;
      ctx.rerender();
    });
  });

  container.querySelector("#stats-proj-toggle")?.addEventListener("change", (e) => {
    statsUI.showProjection = e.target.checked;
    ctx.rerender();
  });

  container.querySelector("[data-quick-pr-current]")?.addEventListener("click", () => {
    openQuickPRModal(state, statsUI.selectedExerciseId);
  });

  container.querySelectorAll("[data-jump-ex]").forEach((el) => {
    el.addEventListener("click", () => {
      statsUI.selectedExerciseId = el.dataset.jumpEx;
      ctx.rerender();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  const searchInp = container.querySelector("#pr-wall-search");
  if (searchInp) {
    searchInp.addEventListener("input", (e) => {
      statsUI.prSearch = e.target.value;
      const pos = e.target.selectionStart;
      ctx.rerender();
      const refreshed = document.querySelector("#pr-wall-search");
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });
  }

  container.querySelectorAll("[data-open-ex-detail]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = state.exercises.find((e) => e.id === btn.dataset.openExDetail);
      if (ex) {
        openExerciseDetailModal(ex, state, (exId) => {
          statsUI.selectedExerciseId = exId;
          ctx.rerender();
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      }
    });
  });
}
