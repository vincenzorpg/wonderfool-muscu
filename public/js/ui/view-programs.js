/**
 * Vue « Programmes » :
 * - 6 programmes spécifiques pré-construits autour de vos 38 machines
 * - Lancement en 1 clic d'une séance Duo pré-remplie avec objectifs de surcharge progressive
 * - Créateur & éditeur libre de programmes personnalisés
 */

import { store } from "../services/store.js";
import { escapeHtml, openModal, showToast } from "./components.js";
import { startNewDuoSession } from "./view-workout.js";

const CATEGORY_LABELS = {
  all: "Tous",
  ppl: "PPL",
  upper_lower: "Upper / Lower",
  full_body: "Full Body",
  jambes: "Jambes",
  force: "Force",
  hypertrophie: "Hypertrophie",
  custom: "Perso"
};

let activeCategory = "all";

export function renderProgramsView(state) {
  const exMap = new Map(state.exercises.map((e) => [e.id, e]));
  const filtered = state.programs.filter((p) => activeCategory === "all" || p.category === activeCategory);

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <div>
        <h2 class="card-title" style="font-size:20px;">Programmes spécifiques</h2>
        <p class="card-sub">Construits autour de vos ${state.exercises.length} machines avec surcharge progressive</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-create-program>+ Créer</button>
    </div>

    <div class="pill-row">
      ${Object.entries(CATEGORY_LABELS)
        .map(
          ([key, lbl]) =>
            `<button type="button" class="pill ${activeCategory === key ? "active" : ""}" data-prog-cat="${key}">${escapeHtml(lbl)}</button>`
        )
        .join("")}
    </div>

    ${
      filtered.length === 0
        ? `
      <div class="card" style="text-align:center;padding:24px 14px;">
        <p style="margin:0 0 8px;font-weight:700;">Aucun programme dans cette catégorie.</p>
        <button type="button" class="btn btn-primary btn-sm" data-create-program>+ Créer mon programme perso</button>
      </div>
    `
        : filtered
            .map((prog) => {
              const sessionsHTML = (prog.sessions || [])
                .map((sess) => {
                  const previewEx = (sess.exercises || [])
                    .slice(0, 4)
                    .map((e) => exMap.get(e.exerciseId)?.name || e.exerciseId)
                    .join(" • ");
                  return `
                    <div style="padding:10px;border-radius:12px;background:var(--bg-elevated);margin-top:8px;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <div style="min-width:0;">
                          <strong style="font-size:13.5px;display:block;">${escapeHtml(sess.name)}</strong>
                          <span style="font-size:11.5px;color:var(--text-secondary);">${sess.exercises?.length || 0} exercices • ${escapeHtml(sess.focus || "")}</span>
                        </div>
                        <button type="button" class="btn btn-accent btn-sm" data-launch-session="${escapeHtml(prog.id)}::${escapeHtml(sess.id)}">▶ Lancer</button>
                      </div>
                      ${previewEx ? `<div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">${escapeHtml(previewEx)}${sess.exercises.length > 4 ? "…" : ""}</div>` : ""}
                    </div>
                  `;
                })
                .join("");

              return `
                <div class="card">
                  <div class="card-header" style="margin-bottom:6px;">
                    <div>
                      <div style="display:flex;gap:6px;margin-bottom:5px;flex-wrap:wrap;">
                        <span class="tag">${escapeHtml(CATEGORY_LABELS[prog.category] || prog.category)}</span>
                        <span class="tag success">${prog.daysPerWeek || prog.sessions?.length || 3} j/sem.</span>
                        ${!prog.isPreset ? `<span class="tag pr">Perso</span>` : ""}
                      </div>
                      <h3 class="card-title">${escapeHtml(prog.name)}</h3>
                      <p class="card-sub">${escapeHtml(prog.description || prog.goal || "")}</p>
                    </div>
                    <div style="display:flex;gap:4px;">
                      <button type="button" class="icon-btn" style="width:34px;height:34px;font-size:14px;" data-edit-program="${escapeHtml(prog.id)}" title="Modifier">✏️</button>
                      ${
                        !prog.isPreset
                          ? `<button type="button" class="icon-btn" style="width:34px;height:34px;font-size:14px;" data-delete-program="${escapeHtml(prog.id)}" title="Supprimer">🗑</button>`
                          : ""
                      }
                    </div>
                  </div>
                  ${sessionsHTML}
                </div>
              `;
            })
            .join("")
    }
  `;
}

export function bindProgramsEvents(container, state, ctx) {
  container.querySelectorAll("[data-prog-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.progCat;
      ctx.rerender();
    });
  });

  container.querySelectorAll("[data-launch-session]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [progId, sessId] = btn.dataset.launchSession.split("::");
      const prog = state.programs.find((p) => p.id === progId);
      const sess = prog?.sessions?.find((s) => s.id === sessId);
      if (!sess) return;
      startNewDuoSession({ programId: prog.id, sessionName: sess.name, exerciseSpecs: sess.exercises }, state);
      ctx.navigate("workout");
      showToast(`🏋️ Séance « ${sess.name} » prête en mode Duo !`);
    });
  });

  container.querySelectorAll("[data-create-program]").forEach((btn) => {
    btn.addEventListener("click", () => openProgramEditorModal(null, state));
  });

  container.querySelectorAll("[data-edit-program]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prog = state.programs.find((p) => p.id === btn.dataset.editProgram);
      if (prog) openProgramEditorModal(prog, state);
    });
  });

  container.querySelectorAll("[data-delete-program]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (confirm("Supprimer ce programme personnalisé ?")) {
        await store.deleteProgram(btn.dataset.deleteProgram);
        showToast("🗑 Programme supprimé.");
      }
    });
  });
}

function openProgramEditorModal(existingProgram, state) {
  const draft = existingProgram
    ? JSON.parse(JSON.stringify(existingProgram))
    : {
        id: null,
        name: "",
        category: "custom",
        description: "",
        daysPerWeek: 3,
        goal: "Programme sur mesure",
        isPreset: false,
        sessions: [
          {
            id: `sess_${Date.now()}`,
            name: "Séance 1",
            focus: "Corps complet",
            exercises: [
              { exerciseId: state.exercises[0]?.id || "hack-squat", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 90, incrementKg: 2.5 }
            ]
          }
        ]
      };

  const sortedEx = [...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "fr"));

  const renderFormContent = (el, close) => {
    el.innerHTML = `
      <form id="prog-editor-form">
        <div class="field">
          <label>Nom du programme</label>
          <input class="input" type="text" id="pe-name" value="${escapeHtml(draft.name)}" required placeholder="Ex: Programme Vacances Duo" />
        </div>
        <div class="input-row">
          <div class="field">
            <label>Catégorie</label>
            <select class="select" id="pe-cat">
              ${Object.entries(CATEGORY_LABELS)
                .filter(([k]) => k !== "all")
                .map(([k, lbl]) => `<option value="${k}" ${draft.category === k ? "selected" : ""}>${escapeHtml(lbl)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field">
            <label>Jours / semaine</label>
            <input class="input" type="number" min="1" max="7" id="pe-days" value="${draft.daysPerWeek || 3}" />
          </div>
        </div>
        <div class="field">
          <label>Description / Objectif</label>
          <input class="input" type="text" id="pe-desc" value="${escapeHtml(draft.description || "")}" placeholder="Ex: Focus fessiers et dos en 45 min" />
        </div>

        <div class="section-title" style="margin-bottom:8px;">Séances du programme</div>
        ${draft.sessions
          .map(
            (sess, sIdx) => `
          <div class="card" style="margin-bottom:10px;background:var(--bg-elevated);">
            <div style="display:flex;gap:6px;margin-bottom:8px;">
              <input class="input" type="text" data-sess-name="${sIdx}" value="${escapeHtml(sess.name)}" placeholder="Nom séance" />
              ${
                draft.sessions.length > 1
                  ? `<button type="button" class="btn btn-danger btn-sm" data-del-sess="${sIdx}">✕</button>`
                  : ""
              }
            </div>
            ${sess.exercises
              .map(
                (exSpec, eIdx) => `
              <div style="display:grid;grid-template-columns:1fr 56px 68px 28px;gap:5px;align-items:center;margin-bottom:6px;">
                <select class="select" style="padding:7px 8px;font-size:12.5px;" data-ex-sel="${sIdx}:${eIdx}">
                  ${sortedEx
                    .map(
                      (ex) =>
                        `<option value="${escapeHtml(ex.id)}" ${ex.id === exSpec.exerciseId ? "selected" : ""}>${escapeHtml(ex.name)}</option>`
                    )
                    .join("")}
                </select>
                <input class="input" style="padding:7px 4px;text-align:center;font-size:12.5px;" type="number" min="1" max="10" data-ex-sets="${sIdx}:${eIdx}" value="${exSpec.targetSets || 3}" title="Séries" />
                <input class="input" style="padding:7px 4px;text-align:center;font-size:12.5px;" type="text" data-ex-reps="${sIdx}:${eIdx}" value="${exSpec.repRangeMin || 8}-${exSpec.repRangeMax || 12}" title="Reps min-max" />
                <button type="button" class="del-set-btn" data-del-ex="${sIdx}:${eIdx}">×</button>
              </div>
            `
              )
              .join("")}
            <button type="button" class="btn btn-secondary btn-sm" data-add-ex="${sIdx}">+ Exercice</button>
          </div>
        `
          )
          .join("")}

        <button type="button" class="btn btn-secondary btn-full" id="pe-add-sess" style="margin-bottom:10px;">+ Ajouter une séance</button>
        <button type="submit" class="btn btn-primary btn-full">💾 Enregistrer le programme</button>
      </form>
    `;

    const syncInputs = () => {
      draft.name = el.querySelector("#pe-name").value;
      draft.category = el.querySelector("#pe-cat").value;
      draft.daysPerWeek = Number(el.querySelector("#pe-days").value) || 3;
      draft.description = el.querySelector("#pe-desc").value;
      el.querySelectorAll("[data-sess-name]").forEach((inp) => {
        draft.sessions[Number(inp.dataset.sessName)].name = inp.value;
      });
      el.querySelectorAll("[data-ex-sel]").forEach((sel) => {
        const [s, e] = sel.dataset.exSel.split(":").map(Number);
        draft.sessions[s].exercises[e].exerciseId = sel.value;
      });
      el.querySelectorAll("[data-ex-sets]").forEach((inp) => {
        const [s, e] = inp.dataset.exSets.split(":").map(Number);
        draft.sessions[s].exercises[e].targetSets = Math.max(1, Number(inp.value) || 3);
      });
      el.querySelectorAll("[data-ex-reps]").forEach((inp) => {
        const [s, e] = inp.dataset.exReps.split(":").map(Number);
        const parts = inp.value.split("-").map((x) => Number(x.trim()));
        draft.sessions[s].exercises[e].repRangeMin = parts[0] || 8;
        draft.sessions[s].exercises[e].repRangeMax = parts[1] || parts[0] || 12;
      });
    };

    el.querySelector("#pe-add-sess").addEventListener("click", () => {
      syncInputs();
      draft.sessions.push({
        id: `sess_${Date.now()}_${draft.sessions.length}`,
        name: `Séance ${draft.sessions.length + 1}`,
        focus: "Personnalisée",
        exercises: [{ exerciseId: sortedEx[0]?.id || "hack-squat", targetSets: 3, repRangeMin: 8, repRangeMax: 12, restSec: 90, incrementKg: 2.5 }]
      });
      renderFormContent(el, close);
    });

    el.querySelectorAll("[data-del-sess]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncInputs();
        draft.sessions.splice(Number(btn.dataset.delSess), 1);
        renderFormContent(el, close);
      });
    });

    el.querySelectorAll("[data-add-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncInputs();
        draft.sessions[Number(btn.dataset.addEx)].exercises.push({
          exerciseId: sortedEx[0]?.id || "hack-squat",
          targetSets: 3,
          repRangeMin: 8,
          repRangeMax: 12,
          restSec: 90,
          incrementKg: 2.5
        });
        renderFormContent(el, close);
      });
    });

    el.querySelectorAll("[data-del-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncInputs();
        const [s, e] = btn.dataset.delEx.split(":").map(Number);
        if (draft.sessions[s].exercises.length > 1) {
          draft.sessions[s].exercises.splice(e, 1);
          renderFormContent(el, close);
        }
      });
    });

    el.querySelector("#prog-editor-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      syncInputs();
      if (!draft.name.trim()) return;
      await store.saveProgram(draft);
      close();
      showToast(`💾 Programme « ${draft.name} » sauvegardé !`);
    });
  };

  openModal({
    title: existingProgram ? "Modifier le programme" : "Créer un programme perso",
    bodyHTML: "",
    onMount: renderFormContent
  });
}
