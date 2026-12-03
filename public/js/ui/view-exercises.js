/**
 * Vue « Exercices & Conseils » :
 * - Catalogue complet des 38 machines migrées du Sheet + exercices personnalisés
 * - Recherche, filtres par groupe musculaire, aperçu des PR Maëva & David et réglages machine
 * - Fiche technique complète hors-ligne (posture, exécution, erreurs, progression)
 * - Création de nouveaux exercices personnalisés
 */

import { EQUIPMENT_LABELS, MUSCLE_GROUPS } from "../data/sheet-seed.js";
import { formatWeight } from "../services/metrics.js";
import { store } from "../services/store.js";
import {
  escapeHtml,
  openExerciseDetailModal,
  openModal,
  showToast
} from "./components.js";

const exUI = {
  search: "",
  group: "all"
};

export function renderExercisesView(state) {
  const filtered = state.exercises
    .filter((ex) => {
      const okGroup = exUI.group === "all" || ex.muscleGroup === exUI.group;
      const okSearch = !exUI.search || ex.name.toLowerCase().includes(exUI.search.toLowerCase());
      return okGroup && okSearch;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <div>
        <h2 class="card-title" style="font-size:20px;">Exercices & Conseils</h2>
        <p class="card-sub">${state.exercises.length} fiches techniques hors-ligne + vos réglages</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-add-custom-ex>+ Exercice</button>
    </div>

    <input class="input" type="search" id="ex-search-input" value="${escapeHtml(exUI.search)}" placeholder="Rechercher une machine (ex: Hack squat, Poulie…)" />

    <div class="pill-row">
      <button type="button" class="pill ${exUI.group === "all" ? "active" : ""}" data-ex-group="all">Tous (${state.exercises.length})</button>
      ${Object.values(MUSCLE_GROUPS)
        .map(
          (g) =>
            `<button type="button" class="pill ${exUI.group === g.id ? "active" : ""}" data-ex-group="${g.id}">${escapeHtml(g.label.split(" ")[0])}</button>`
        )
        .join("")}
    </div>

    <div style="display:flex;flex-direction:column;gap:10px;">
      ${filtered
        .map((ex) => {
          const g = MUSCLE_GROUPS[ex.muscleGroup] || { label: ex.muscleGroup, color: "#38bdf8" };
          const settingSnippets = state.athletes
            .map((a) => (ex.machineSettings?.[a.id] ? `${a.name}: ${ex.machineSettings[a.id]}` : null))
            .filter(Boolean)
            .join(" • ");

          const prBadges = state.athletes
            .map((a) => {
              const rec = state.records[`${a.id}_${ex.id}`];
              if (!rec) return "";
              return `<span class="tag" style="color:${a.color};background:${a.accentSoft || "var(--bg-elevated)"}">${escapeHtml(a.name)}: ${escapeHtml(formatWeight(rec.bestWeightKg, ex.isAssisted))}</span>`;
            })
            .filter(Boolean)
            .join("");

          return `
            <button type="button" class="card" style="text-align:left;width:100%;" data-open-ex="${escapeHtml(ex.id)}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px;">
                <div>
                  <strong style="font-size:15px;display:block;">${escapeHtml(ex.name)}</strong>
                  <span style="font-size:12px;color:var(--text-secondary);">
                    <span class="dot" style="background:${g.color};margin-right:4px;"></span>${escapeHtml(g.label)} • ${escapeHtml(EQUIPMENT_LABELS[ex.equipment] || ex.equipment)}
                  </span>
                </div>
                <span class="tag">💡 Fiche</span>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${prBadges || `<span class="tag">Aucun PR enregistré</span>`}
                ${ex.isAssisted ? `<span class="tag assisted">Assisté</span>` : ""}
              </div>
              ${settingSnippets ? `<div style="font-size:11.5px;color:var(--text-secondary);margin-top:7px;">⚙️ ${escapeHtml(settingSnippets)}</div>` : ""}
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

export function bindExercisesEvents(container, state, ctx) {
  const search = container.querySelector("#ex-search-input");
  if (search) {
    search.addEventListener("input", (e) => {
      exUI.search = e.target.value;
      const pos = e.target.selectionStart;
      ctx.rerender();
      const el = document.querySelector("#ex-search-input");
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  }

  container.querySelectorAll("[data-ex-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      exUI.group = btn.dataset.exGroup;
      ctx.rerender();
    });
  });

  container.querySelectorAll("[data-open-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = state.exercises.find((e) => e.id === btn.dataset.openEx);
      if (ex) {
        openExerciseDetailModal(ex, state, (exId) => ctx.navigate("stats", { exerciseId: exId }));
      }
    });
  });

  container.querySelector("[data-add-custom-ex]")?.addEventListener("click", () => openCustomExerciseModal());
}

function openCustomExerciseModal() {
  const bodyHTML = `
    <form id="custom-ex-form">
      <div class="field">
        <label>Nom de l'exercice / machine</label>
        <input class="input" type="text" name="name" required placeholder="Ex: Bulgarian Split Squat" />
      </div>
      <div class="input-row">
        <div class="field">
          <label>Groupe musculaire</label>
          <select class="select" name="muscleGroup">
            ${Object.values(MUSCLE_GROUPS)
              .map((g) => `<option value="${g.id}">${escapeHtml(g.label)}</option>`)
              .join("")}
          </select>
        </div>
        <div class="field">
          <label>Équipement</label>
          <select class="select" name="equipment">
            ${Object.entries(EQUIPMENT_LABELS)
              .map(([k, lbl]) => `<option value="${k}">${escapeHtml(lbl)}</option>`)
              .join("")}
          </select>
        </div>
      </div>
      <div class="input-row">
        <div class="field">
          <label>Poids à vide (kg)</label>
          <input class="input" type="number" min="0" max="200" step="0.5" name="emptyWeightKg" value="0" />
        </div>
        <div class="field" style="justify-content:center;">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:16px;">
            <input type="checkbox" name="isAssisted" />
            Machine assistée (poids négatif)
          </label>
        </div>
      </div>
      <div class="field">
        <label>Conseil d'installation / exécution (optionnel)</label>
        <textarea class="textarea" name="execution" placeholder="Ex: Descends en contrôlant sur 3 secondes…"></textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-full">+ Ajouter au catalogue</button>
    </form>
  `;

  openModal({
    title: "Nouvel exercice Wonderfools",
    bodyHTML,
    onMount: (el, close) => {
      el.querySelector("#custom-ex-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const created = await store.saveCustomExercise({
          name: fd.get("name"),
          muscleGroup: fd.get("muscleGroup"),
          equipment: fd.get("equipment"),
          emptyWeightKg: Number(fd.get("emptyWeightKg")) || 0,
          isAssisted: fd.get("isAssisted") === "on",
          execution: fd.get("execution") || ""
        });
        close();
        showToast(`✅ « ${created.name} » ajouté au catalogue !`);
      });
    }
  });
}
