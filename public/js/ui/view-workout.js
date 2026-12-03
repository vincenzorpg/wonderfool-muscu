/**
 * Vue « Séance » (Mode Duo sur un même écran) :
 * - Switch instantané Maëva ↔ David sur la même séance : les deux profils gardent
 *   leurs propres charges/séries pré-remplies indépendamment !
 * - Surcharge progressive auto-suggérée exercice par exercice
 * - Chrono de repos automatique à chaque série cochée ✓
 * - Bouton « Log rapide / Nouveau PR » et historique des dernières séances
 */

import { MUSCLE_GROUPS } from "../data/sheet-seed.js";
import {
  computeProgressiveOverload,
  formatDateFR,
  formatVolume,
  formatWeight,
  todayISO
} from "../services/metrics.js";
import { store } from "../services/store.js";
import {
  escapeHtml,
  openExerciseDetailModal,
  openModal,
  openQuickPRModal,
  renderDuoSwitcher,
  restTimer,
  showToast
} from "./components.js";

/**
 * Construit un objet séance active Duo prêt à l'emploi (libre ou issu d'un programme)
 */
export function startNewDuoSession({ programId = null, sessionName = "Séance libre", exerciseSpecs = [] }, state) {
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  const items = [];

  for (const spec of exerciseSpecs) {
    const ex = exMap.get(spec.exerciseId);
    if (!ex) continue;
    const setsByAthlete = {};
    for (const ath of state.athletes) {
      setsByAthlete[ath.id] = buildPrefilledSets(ex, ath.id, state, spec);
    }
    items.push({
      exerciseId: ex.id,
      restSec: spec.restSec || 90,
      spec,
      setsByAthlete
    });
  }

  store.setActiveSession({
    startedAt: new Date().toISOString(),
    date: todayISO(),
    programId,
    sessionName,
    notes: "",
    items
  });
}

function buildPrefilledSets(exercise, athleteId, state, spec = null) {
  const count = spec?.targetSets || 3;
  const overload = computeProgressiveOverload(exercise, athleteId, state.workouts, state.records, spec);
  const sets = [];
  for (let i = 0; i < count; i++) {
    sets.push({
      weightKg: overload.targetWeightKg ?? "",
      reps: overload.targetReps ?? 10,
      done: false,
      isWarmup: false
    });
  }
  return sets;
}

export function renderWorkoutView(state, ctx) {
  const activeAth = state.athletes.find((a) => a.id === state.activeAthleteId) || state.athletes[0];

  if (state.activeSession) {
    return renderActiveSessionHTML(state, activeAth);
  }

  return renderWorkoutHomeHTML(state, activeAth);
}

const homeFilter = {
  search: "",
  group: "all"
};

function renderWorkoutHomeHTML(state, activeAth) {
  const recentAll = state.workouts.filter((w) => w.type !== "sheet_import").slice(0, 4);
  const athMap = new Map(state.athletes.map((a) => [a.id, a]));

  const filteredEx = [...state.exercises]
    .filter((ex) => {
      const okGroup = homeFilter.group === "all" || ex.muscleGroup === homeFilter.group;
      const okSearch = !homeFilter.search || ex.name.toLowerCase().includes(homeFilter.search.toLowerCase());
      return okGroup && okSearch;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return `
    ${renderDuoSwitcher(state.athletes, state.activeAthleteId, false)}

    <!-- Bouton principal ultra-simple -->
    <div style="display:grid;grid-template-columns:1fr auto;gap:8px;">
      <button type="button" class="btn btn-primary" style="padding:15px 16px;font-size:16px;" data-open-quick-pr>
        ＋ Ajouter un score
      </button>
      <button type="button" class="btn btn-secondary" style="padding:15px 13px;" data-start-free title="Lancer une séance série par série">
        🏋️ Séance
      </button>
    </div>

    <!-- Recherche rapide & liste directe des machines avec bouton + Score -->
    <input
      class="input"
      type="search"
      id="home-machine-search"
      value="${escapeHtml(homeFilter.search)}"
      placeholder="🔍 Chercher une machine (Hack squat, Leg press…)"
    />

    <div class="pill-row">
      <button type="button" class="pill ${homeFilter.group === "all" ? "active" : ""}" data-home-group="all">Toutes (${state.exercises.length})</button>
      ${Object.values(MUSCLE_GROUPS)
        .map(
          (g) =>
            `<button type="button" class="pill ${homeFilter.group === g.id ? "active" : ""}" data-home-group="${g.id}">${escapeHtml(g.label.split(" ")[0])}</button>`
        )
        .join("")}
    </div>

    <div class="card" style="padding:6px 12px;">
      ${
        filteredEx.length === 0
          ? `<p class="card-sub" style="text-align:center;padding:16px 0;">Aucune machine trouvée.</p>`
          : filteredEx
              .map((ex) => {
                const rec = state.records[`${activeAth.id}_${ex.id}`];
                const g = MUSCLE_GROUPS[ex.muscleGroup] || { label: ex.muscleGroup, color: "#38bdf8" };
                return `
                  <div class="pr-row">
                    <button type="button" style="text-align:left;min-width:0;flex:1;" data-home-ex-info="${escapeHtml(ex.id)}">
                      <strong style="font-size:14.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(ex.name)}</strong>
                      <span style="font-size:11.5px;color:var(--text-secondary);">
                        <span class="dot" style="background:${g.color};margin-right:4px;"></span>${
                          rec
                            ? `<strong style="color:${activeAth.color}">${escapeHtml(formatWeight(rec.bestWeightKg, ex.isAssisted))}</strong>${rec.bestWeightDate ? ` • ${escapeHtml(formatDateFR(rec.bestWeightDate, true))}` : ""}`
                            : "Aucun score"
                        }
                      </span>
                    </button>
                    <button type="button" class="btn btn-primary btn-sm" style="flex-shrink:0;" data-score-ex="${escapeHtml(ex.id)}">
                      + Score
                    </button>
                  </div>
                `;
              })
              .join("")
      }
    </div>

    ${
      recentAll.length > 0
        ? `
      <div class="section-title">Derniers scores enregistrés</div>
      ${recentAll
        .map((w) => {
          const ath = athMap.get(w.athleteId) || { name: w.athleteId, color: "#38bdf8" };
          const prCount = (w.prsHit || []).length;
          return `
            <div class="card" style="padding:11px 13px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="dot" style="background:${ath.color}"></span>
                    <strong style="font-size:12.5px;color:${ath.color}">${escapeHtml(ath.name)}</strong>
                    <span class="card-sub" style="margin:0;">• ${escapeHtml(formatDateFR(w.date, true))}</span>
                    ${prCount > 0 ? `<span class="tag pr">🏆 PR</span>` : ""}
                  </div>
                  <div style="font-size:14px;font-weight:700;margin-top:2px;">${escapeHtml(w.sessionName)}</div>
                </div>
                <button type="button" class="del-set-btn" data-delete-workout="${escapeHtml(w.id)}" title="Supprimer">🗑</button>
              </div>
            </div>
          `;
        })
        .join("")}
    `
        : ""
    }
  `;
}

function renderActiveSessionHTML(state, activeAth) {
  const session = state.activeSession;
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  const elapsedMin = Math.max(0, Math.round((Date.now() - Date.parse(session.startedAt)) / 60000));

  // Comptage des séries validées par athlète (feedback Duo instantané)
  const doneCounts = state.athletes.map((a) => {
    let n = 0;
    for (const item of session.items) {
      n += (item.setsByAthlete?.[a.id] || []).filter((s) => s.done).length;
    }
    return { athlete: a, done: n };
  });

  const exerciseCards = session.items
    .map((item, itemIdx) => {
      const ex = exMap.get(item.exerciseId);
      if (!ex) return "";
      const sets = item.setsByAthlete?.[activeAth.id] || [];
      const overload = computeProgressiveOverload(ex, activeAth.id, state.workouts, state.records, item.spec);
      const rec = state.records[`${activeAth.id}_${ex.id}`];
      const machineNote = ex.machineSettings?.[activeAth.id];
      const group = MUSCLE_GROUPS[ex.muscleGroup] || { label: ex.muscleGroup, color: "#38bdf8" };

      return `
        <div class="card" style="border-top:3px solid ${activeAth.color};">
          <div class="card-header">
            <div style="min-width:0;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:4px;">
                <span class="tag"><span class="dot" style="background:${group.color}"></span>${escapeHtml(group.label)}</span>
                ${rec ? `<span class="tag pr">PR ${escapeHtml(formatWeight(rec.bestWeightKg, ex.isAssisted))}</span>` : ""}
                ${ex.emptyWeightKg > 0 ? `<span class="tag">${ex.emptyWeightKg} kg à vide</span>` : ""}
                ${ex.isAssisted ? `<span class="tag assisted">Assisté</span>` : ""}
              </div>
              <h3 class="card-title">${escapeHtml(ex.name)}</h3>
              ${machineNote ? `<p class="card-sub">⚙️ Réglage ${escapeHtml(activeAth.name)} : <strong>${escapeHtml(machineNote)}</strong></p>` : ""}
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="icon-btn" style="width:34px;height:34px;font-size:15px;" data-ex-info="${escapeHtml(ex.id)}" title="Conseils & Réglage">💡</button>
              <button type="button" class="icon-btn" style="width:34px;height:34px;font-size:14px;" data-remove-ex="${itemIdx}" title="Retirer">✕</button>
            </div>
          </div>

          <div class="overload-pill">
            <span>🎯</span>
            <div>
              <strong>${escapeHtml(overload.label)}</strong>
              <span>${escapeHtml(overload.rationale)}</span>
            </div>
          </div>

          <div class="sets-table">
            <div class="sets-head">
              <span>#</span>
              <span style="text-align:center;">Charge (kg)</span>
              <span style="text-align:center;">Reps</span>
              <span style="text-align:center;">Fait</span>
              <span></span>
            </div>
            ${sets
              .map(
                (s, sIdx) => `
              <div class="set-row ${s.done ? "done" : ""}">
                <div class="set-num">${sIdx + 1}</div>
                <input
                  class="set-input"
                  type="number"
                  step="0.5"
                  inputmode="decimal"
                  value="${escapeHtml(s.weightKg)}"
                  data-set-field="weightKg"
                  data-item-idx="${itemIdx}"
                  data-set-idx="${sIdx}"
                  placeholder="kg"
                />
                <input
                  class="set-input"
                  type="number"
                  min="1"
                  max="100"
                  inputmode="numeric"
                  value="${escapeHtml(s.reps)}"
                  data-set-field="reps"
                  data-item-idx="${itemIdx}"
                  data-set-idx="${sIdx}"
                  placeholder="reps"
                />
                <button
                  type="button"
                  class="check-btn ${s.done ? "done" : ""}"
                  data-toggle-set="${itemIdx}:${sIdx}"
                  data-rest-sec="${item.restSec || 90}"
                  aria-label="Valider la série"
                >${s.done ? "✓" : "○"}</button>
                <button
                  type="button"
                  class="del-set-btn"
                  data-del-set="${itemIdx}:${sIdx}"
                  aria-label="Supprimer la série"
                >×</button>
              </div>
            `
              )
              .join("")}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
            <button type="button" class="btn btn-secondary btn-sm" data-add-set="${itemIdx}">+ Ajouter une série</button>
            <button type="button" class="btn btn-ghost btn-sm" data-start-timer="${item.restSec || 90}">⏱ Repos ${item.restSec || 90}s</button>
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div class="workout-banner">
      <div class="workout-banner-top">
        <div>
          <span class="tag success">● Séance Duo en cours • ${elapsedMin} min</span>
          <h2 class="card-title" style="margin-top:5px;">${escapeHtml(session.sessionName)}</h2>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-cancel-session>Annuler</button>
      </div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        ${doneCounts
          .map(
            (c) =>
              `<span class="tag" style="color:${c.athlete.color};background:${c.athlete.accentSoft || "var(--bg-card)"}">${escapeHtml(c.athlete.name)} : ${c.done} série${c.done > 1 ? "s" : ""} ✓</span>`
          )
          .join("")}
      </div>

      ${renderDuoSwitcher(state.athletes, state.activeAthleteId, false)}
    </div>

    ${
      session.items.length === 0
        ? `
      <div class="card" style="text-align:center;padding:24px 14px;">
        <p style="margin:0 0 8px;font-weight:700;">Ajoute ton premier exercice pour démarrer !</p>
        <button type="button" class="btn btn-primary" data-open-add-ex>+ Choisir un exercice</button>
      </div>
    `
        : exerciseCards
    }

    <button type="button" class="btn btn-secondary btn-full" data-open-add-ex>+ Ajouter un exercice à la séance</button>

    <div class="card">
      <div class="field" style="margin-bottom:10px;">
        <label>Notes de séance (optionnel)</label>
        <input class="input" type="text" id="session-notes-input" value="${escapeHtml(session.notes || "")}" placeholder="Ex: Bonne énergie, augmenté le Hack Squat !" />
      </div>
      <button type="button" class="btn btn-primary btn-full" data-finish-session>✅ Terminer & Enregistrer la séance Duo</button>
    </div>
  `;
}

export function bindWorkoutEvents(container, state, ctx) {
  // Switch Duo
  container.querySelectorAll("[data-switch-athlete]").forEach((btn) => {
    btn.addEventListener("click", () => store.setActiveAthlete(btn.dataset.switchAthlete));
  });

  // Home actions
  container.querySelector("[data-start-free]")?.addEventListener("click", () => {
    startNewDuoSession({ sessionName: "Séance libre Duo", exerciseSpecs: [] }, state);
  });

  container.querySelector("[data-open-quick-pr]")?.addEventListener("click", () => {
    openQuickPRModal(state);
  });

  const homeSearch = container.querySelector("#home-machine-search");
  if (homeSearch) {
    homeSearch.addEventListener("input", (e) => {
      homeFilter.search = e.target.value;
      const pos = e.target.selectionStart;
      ctx.rerender();
      const refreshed = document.querySelector("#home-machine-search");
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });
  }

  container.querySelectorAll("[data-home-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      homeFilter.group = btn.dataset.homeGroup;
      ctx.rerender();
    });
  });

  container.querySelectorAll("[data-score-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openQuickPRModal(state, btn.dataset.scoreEx);
    });
  });

  container.querySelectorAll("[data-home-ex-info]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = state.exercises.find((e) => e.id === btn.dataset.homeExInfo);
      if (ex) {
        openExerciseDetailModal(ex, store.state, (exId) => ctx.navigate("stats", { exerciseId: exId }));
      }
    });
  });

  container.querySelector("[data-goto-programs]")?.addEventListener("click", () => {
    ctx.navigate("programs");
  });

  container.querySelectorAll("[data-launch-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [progId, sessId] = btn.dataset.launchPreset.split("::");
      const prog = state.programs.find((p) => p.id === progId);
      const sess = prog?.sessions?.find((s) => s.id === sessId);
      if (!sess) return;
      startNewDuoSession({ programId: prog.id, sessionName: sess.name, exerciseSpecs: sess.exercises }, state);
      showToast(`🏋️ Séance « ${sess.name} » lancée !`);
    });
  });

  container.querySelectorAll("[data-delete-workout]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Supprimer cette séance de l'historique ?")) {
        await store.deleteWorkout(btn.dataset.deleteWorkout);
        showToast("🗑 Séance supprimée.");
      }
    });
  });

  // Active session interactions
  const session = state.activeSession;
  if (!session) return;
  const activeId = state.activeAthleteId;

  const updateDraft = (mutator, rerender = true) => {
    const clone = JSON.parse(JSON.stringify(store.state.activeSession));
    mutator(clone);
    if (rerender) {
      store.setActiveSession(clone);
    } else {
      store.state.activeSession = clone;
      try {
        localStorage.setItem("wonderfools_active_session_draft", JSON.stringify(clone));
      } catch {
        // ignore
      }
    }
  };

  container.querySelectorAll("[data-set-field]").forEach((input) => {
    input.addEventListener("input", () => {
      const itemIdx = Number(input.dataset.itemIdx);
      const setIdx = Number(input.dataset.setIdx);
      const field = input.dataset.setField;
      updateDraft((draft) => {
        const list = draft.items[itemIdx]?.setsByAthlete?.[activeId];
        if (list && list[setIdx]) {
          list[setIdx][field] = input.value;
        }
      }, false);
    });
  });

  container.querySelector("#session-notes-input")?.addEventListener("input", (e) => {
    updateDraft((draft) => {
      draft.notes = e.target.value;
    }, false);
  });

  container.querySelectorAll("[data-toggle-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [i, s] = btn.dataset.toggleSet.split(":").map(Number);
      const restSec = Number(btn.dataset.restSec) || 90;
      let becameDone = false;
      updateDraft((draft) => {
        const setObj = draft.items[i]?.setsByAthlete?.[activeId]?.[s];
        if (!setObj) return;
        setObj.done = !setObj.done;
        becameDone = setObj.done;
      }, true);
      if (becameDone) {
        restTimer.start(restSec);
      }
    });
  });

  container.querySelectorAll("[data-add-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.addSet);
      updateDraft((draft) => {
        const list = draft.items[idx].setsByAthlete[activeId] || [];
        const prev = list[list.length - 1] || { weightKg: 20, reps: 10 };
        list.push({ weightKg: prev.weightKg, reps: prev.reps, done: false, isWarmup: false });
        draft.items[idx].setsByAthlete[activeId] = list;
      }, true);
    });
  });

  container.querySelectorAll("[data-del-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [i, s] = btn.dataset.delSet.split(":").map(Number);
      updateDraft((draft) => {
        const list = draft.items[i]?.setsByAthlete?.[activeId];
        if (list && list.length > 1) list.splice(s, 1);
      }, true);
    });
  });

  container.querySelectorAll("[data-remove-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.removeEx);
      updateDraft((draft) => {
        draft.items.splice(idx, 1);
      }, true);
    });
  });

  container.querySelectorAll("[data-start-timer]").forEach((btn) => {
    btn.addEventListener("click", () => restTimer.start(Number(btn.dataset.startTimer) || 90));
  });

  container.querySelectorAll("[data-ex-info]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = state.exercises.find((e) => e.id === btn.dataset.exInfo);
      if (ex) {
        openExerciseDetailModal(ex, store.state, (exId) => ctx.navigate("stats", { exerciseId: exId }));
      }
    });
  });

  container.querySelectorAll("[data-open-add-ex]").forEach((btn) => {
    btn.addEventListener("click", () => openExercisePickerModal(state, updateDraft));
  });

  container.querySelector("[data-cancel-session]")?.addEventListener("click", () => {
    if (confirm("Annuler la séance en cours sans enregistrer ?")) {
      restTimer.stop();
      store.setActiveSession(null);
    }
  });

  container.querySelector("[data-finish-session]")?.addEventListener("click", async () => {
    const current = store.state.activeSession;
    if (!current) return;

    const allPrMessages = [];
    let savedCount = 0;

    for (const ath of state.athletes) {
      const entries = [];
      for (const item of current.items) {
        const doneSets = (item.setsByAthlete?.[ath.id] || []).filter(
          (s) => s.done && s.weightKg !== "" && Number(s.reps) > 0
        );
        if (doneSets.length > 0) {
          entries.push({ exerciseId: item.exerciseId, sets: doneSets });
        }
      }
      if (entries.length > 0) {
        const { prsHit } = await store.saveWorkout({
          athleteId: ath.id,
          date: current.date || todayISO(),
          startedAt: current.startedAt,
          programId: current.programId,
          sessionName: current.sessionName,
          type: "session",
          notes: current.notes || "",
          entries
        });
        savedCount += 1;
        for (const pr of prsHit) {
          allPrMessages.push(`🏆 ${ath.name} — ${pr.exerciseName} : ${pr.value} kg !`);
        }
      }
    }

    if (savedCount === 0) {
      showToast("Coche au moins une série (✓) avant de terminer la séance !");
      return;
    }

    restTimer.stop();
    store.setActiveSession(null);

    if (allPrMessages.length > 0) {
      showToast(allPrMessages[0], "pr");
      if (allPrMessages.length > 1) {
        setTimeout(() => showToast(`🔥 + ${allPrMessages.length - 1} autre(s) record(s) battu(s) !`, "pr"), 900);
      }
    } else {
      showToast(`✅ Séance enregistrée pour ${savedCount} profil${savedCount > 1 ? "s" : ""} !`);
    }
  });
}

function openExercisePickerModal(state, updateDraft) {
  let query = "";
  let groupFilter = "all";

  const renderList = (listEl) => {
    const filtered = state.exercises.filter((ex) => {
      const matchGroup = groupFilter === "all" || ex.muscleGroup === groupFilter;
      const matchQ = !query || ex.name.toLowerCase().includes(query.toLowerCase());
      return matchGroup && matchQ;
    });

    listEl.innerHTML = filtered
      .map((ex) => {
        const g = MUSCLE_GROUPS[ex.muscleGroup] || { label: ex.muscleGroup, color: "#38bdf8" };
        return `
          <button type="button" class="pr-row" style="width:100%;text-align:left;" data-pick-ex="${escapeHtml(ex.id)}">
            <div>
              <strong style="font-size:14px;">${escapeHtml(ex.name)}</strong>
              <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(g.label)}</div>
            </div>
            <span class="btn btn-secondary btn-sm">+ Ajouter</span>
          </button>
        `;
      })
      .join("");
  };

  const bodyHTML = `
    <input class="input" type="search" id="picker-search" placeholder="Rechercher parmi vos ${state.exercises.length} machines…" style="margin-bottom:10px;" />
    <div class="pill-row" style="margin-bottom:10px;">
      <button type="button" class="pill active" data-pick-group="all">Tous</button>
      ${Object.values(MUSCLE_GROUPS)
        .map((g) => `<button type="button" class="pill" data-pick-group="${g.id}">${escapeHtml(g.label.split(" ")[0])}</button>`)
        .join("")}
    </div>
    <div id="picker-list" style="max-height:52dvh;overflow-y:auto;"></div>
  `;

  openModal({
    title: "Ajouter un exercice",
    bodyHTML,
    onMount: (el, close) => {
      const listEl = el.querySelector("#picker-list");
      renderList(listEl);

      el.querySelector("#picker-search").addEventListener("input", (e) => {
        query = e.target.value;
        renderList(listEl);
      });

      el.querySelectorAll("[data-pick-group]").forEach((pill) => {
        pill.addEventListener("click", () => {
          el.querySelectorAll("[data-pick-group]").forEach((p) => p.classList.remove("active"));
          pill.classList.add("active");
          groupFilter = pill.dataset.pickGroup;
          renderList(listEl);
        });
      });

      listEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pick-ex]");
        if (!btn) return;
        const ex = state.exercises.find((x) => x.id === btn.dataset.pickEx);
        if (!ex) return;
        updateDraft((draft) => {
          const setsByAthlete = {};
          for (const ath of state.athletes) {
            setsByAthlete[ath.id] = buildPrefilledSets(ex, ath.id, state, null);
          }
          draft.items.push({
            exerciseId: ex.id,
            restSec: 90,
            spec: { targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 90, incrementKg: ex.muscleGroup === "jambes" ? 5 : 2.5 },
            setsByAthlete
          });
        }, true);
        close();
        showToast(`+ ${ex.name} ajouté à la séance`);
      });
    }
  });
}
