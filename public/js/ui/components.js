/**
 * Composants UI partagés :
 * - Modales bottom-sheet, Toasts, Chrono de repos (son + vibration)
 * - Sélecteur Duo (Maëva ↔ David + futurs membres)
 * - Modale « PR Rapide »
 * - Modale « Fiche technique & Réglages machine »
 * - Modale « Paramètres, Sauvegarde CSV/JSON & Membres »
 */

import { EQUIPMENT_LABELS, MUSCLE_GROUPS } from "../data/sheet-seed.js";
import {
  buildRecordsCSV,
  formatDateFR,
  formatWeight,
  todayISO,
  triggerDownload
} from "../services/metrics.js";
import { store } from "../services/store.js";

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function showToast(message, type = "info") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.25s ease";
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

/**
 * Petite animation de félicitations (confettis + pop-up trophée + son + vibration)
 * déclenchée uniquement quand un nouveau PR est battu !
 */
export function triggerPRCelebration({ athleteName, athleteIcon = "🏆", exerciseName, valueKg, previousValueKg = null, isAssisted = false }) {
  const colors = ["#fb7185", "#38bdf8", "#fbbf24", "#22c55e", "#a855f7", "#ffffff"];
  const confettiHTML = Array.from({ length: 42 })
    .map((_, i) => {
      const left = Math.round(Math.random() * 100);
      const dur = (1.8 + Math.random() * 1.4).toFixed(2);
      const delay = (Math.random() * 0.35).toFixed(2);
      const drift = Math.round((Math.random() - 0.5) * 140);
      const rot = Math.round(360 + Math.random() * 540);
      const color = colors[i % colors.length];
      return `<span class="confetti-piece" style="left:${left}%;background:${color};--dur:${dur}s;--delay:${delay}s;--drift:${drift}px;--rot:${rot}deg;"></span>`;
    })
    .join("");

  const delta =
    previousValueKg !== null && previousValueKg !== undefined
      ? Math.round((Number(valueKg) - Number(previousValueKg)) * 10) / 10
      : null;
  const deltaText =
    delta !== null && delta > 0
      ? `+${delta.toLocaleString("fr-FR")} kg vs ancien record !`
      : "Premier record établi !";

  const overlay = document.createElement("div");
  overlay.className = "pr-celebration-overlay";
  overlay.innerHTML = `
    ${confettiHTML}
    <div class="pr-celebration-card">
      <div class="pr-trophy">🏆</div>
      <h2>NOUVEAU PR !</h2>
      <div style="font-size:13px;color:var(--text-secondary);font-weight:700;">Bravo ${escapeHtml(athleteIcon)} ${escapeHtml(athleteName)} !</div>
      <div class="pr-detail">${escapeHtml(exerciseName)} — ${escapeHtml(formatWeight(valueKg, isAssisted))}</div>
      <div class="pr-delta">${escapeHtml(deltaText)}</div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Petite fanfare sonore + vibration joyeuse
  try {
    if (navigator.vibrate) navigator.vibrate([100, 50, 100, 50, 220]);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + idx * 0.09;
      osc.start(start);
      osc.stop(start + 0.16);
    });
  } catch {
    // ignore audio restrictions
  }

  const dismiss = () => {
    overlay.style.opacity = "0";
    overlay.style.transition = "opacity 0.25s ease";
    setTimeout(() => overlay.remove(), 260);
  };
  overlay.addEventListener("click", dismiss);
  setTimeout(dismiss, 3400);
}

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) root.innerHTML = "";
}

export function openModal({ title, bodyHTML, onMount }) {
  const root = document.getElementById("modal-root");
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-modal="true">
        <div class="modal-handle"></div>
        <div class="modal-head">
          <h2>${escapeHtml(title)}</h2>
          <button class="icon-btn" id="modal-close-btn" aria-label="Fermer">✕</button>
        </div>
        <div id="modal-body">${bodyHTML}</div>
      </div>
    </div>
  `;

  root.querySelector("#modal-close-btn")?.addEventListener("click", closeModal);
  root.querySelector("#modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target.id === "modal-backdrop") closeModal();
  });

  if (typeof onMount === "function") {
    onMount(root.querySelector("#modal-body"), closeModal);
  }
}

export function renderDuoSwitcher(athletes, activeId, includeAll = false) {
  const items = includeAll
    ? [{ id: "all", name: "Duo", color: "linear-gradient(135deg,#fb7185,#38bdf8)", avatarInitials: "⚡", isGradient: true }, ...athletes]
    : athletes;

  return `
    <div class="duo-switcher" data-duo-switcher>
      ${items
        .map((a) => {
          const isActive = a.id === activeId;
          const activeStyle = isActive
            ? `background:${a.color};`
            : "";
          const dotBg = a.isGradient ? a.color : a.color;
          return `
            <button type="button" class="duo-btn ${isActive ? "active" : ""}" data-switch-athlete="${escapeHtml(a.id)}" style="${activeStyle}">
              <span class="avatar-chip" style="background:${isActive ? "rgba(0,0,0,0.22)" : dotBg}">${escapeHtml(a.avatarInitials || a.name.slice(0, 2).toUpperCase())}</span>
              <span>${escapeHtml(a.name)}</span>
            </button>
          `;
        })
        .join("")}
    </div>
  `;
}

// ---------- Chrono de repos flottant ----------
class RestTimer {
  constructor() {
    this.remaining = 0;
    this.total = 90;
    this.interval = null;
    this.onChange = null;
  }

  start(seconds = 90) {
    this.total = Math.max(15, Number(seconds) || 90);
    this.remaining = this.total;
    this.stopInterval();
    this.interval = setInterval(() => {
      this.remaining -= 1;
      if (this.remaining <= 0) {
        this.remaining = 0;
        this.stopInterval();
        this._notifyFinished();
      }
      this.onChange?.();
    }, 1000);
    this.onChange?.();
  }

  adjust(deltaSec) {
    this.remaining = Math.max(5, this.remaining + deltaSec);
    this.onChange?.();
  }

  stop() {
    this.remaining = 0;
    this.stopInterval();
    this.onChange?.();
  }

  stopInterval() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  _notifyFinished() {
    showToast("⏱️ Repos terminé — C'est parti pour la série suivante !", "pr");
    try {
      if (navigator.vibrate) navigator.vibrate([180, 90, 180]);
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } catch {
      // Audio non autorisé ou indisponible
    }
  }

  renderHTML() {
    if (this.remaining <= 0) return "";
    const mm = String(Math.floor(this.remaining / 60)).padStart(2, "0");
    const ss = String(this.remaining % 60).padStart(2, "0");
    return `
      <div class="rest-timer-bar" id="rest-timer-bar">
        <div>
          <div style="font-size:11px;color:var(--text-secondary);font-weight:700;">CHRONO DE REPOS</div>
          <div class="rest-time">${mm}:${ss}</div>
        </div>
        <div class="rest-controls">
          <button type="button" class="btn btn-secondary btn-sm" data-timer-adj="-15">-15s</button>
          <button type="button" class="btn btn-secondary btn-sm" data-timer-adj="15">+15s</button>
          <button type="button" class="btn btn-danger btn-sm" data-timer-stop>Stop</button>
        </div>
      </div>
    `;
  }
}

export const restTimer = new RestTimer();

// ---------- Modale Simple « + Ajouter un score » ----------
export function openQuickPRModal(state, preselectedExerciseId = null) {
  const sortedEx = [...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const defaultExId = preselectedExerciseId || sortedEx[0]?.id || "";
  let selectedAthleteId = state.activeAthleteId || state.athletes[0]?.id || "maeva";
  let selectedReps = 10;

  const bodyHTML = `
    <form id="quick-pr-form">
      <div class="field">
        <label>Qui fait le score ?</label>
        <div class="duo-switcher" id="qpr-duo">
          ${state.athletes
            .map((a) => {
              const active = a.id === selectedAthleteId;
              return `
                <button type="button" class="duo-btn ${active ? "active" : ""}" data-qpr-ath="${escapeHtml(a.id)}" style="${active ? `background:${a.color};` : ""}">
                  <span class="avatar-chip" style="background:${active ? "rgba(0,0,0,0.22)" : a.color}">${escapeHtml(a.avatarInitials || a.name.slice(0, 2).toUpperCase())}</span>
                  <span>${escapeHtml(a.name)}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      </div>

      <div class="field">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;">
          <label style="margin:0;">Machine / Exercice</label>
          <span class="pr-corner-badge" id="qpr-pr-badge">🏆 PR : —</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <input class="input" type="search" id="qpr-ex-filter" placeholder="🔍 Filtrer ou taper un nouvel exo…" style="padding:9px 11px;font-size:13.5px;" />
          <button type="button" class="btn btn-secondary btn-sm" id="qpr-toggle-new-ex" style="white-space:nowrap;">+ Nouveau</button>
        </div>
        <select class="select" name="exerciseId" id="qpr-exercise">
          ${sortedEx
            .map(
              (ex) =>
                `<option value="${escapeHtml(ex.id)}" ${ex.id === defaultExId ? "selected" : ""}>${escapeHtml(ex.name)}</option>`
            )
            .join("")}
        </select>
        <div id="qpr-no-match" style="display:none;margin-top:6px;">
          <button type="button" class="btn btn-secondary btn-sm btn-full" id="qpr-quick-create-trigger">＋ Créer cet exercice</button>
        </div>

        <!-- Mini-formulaire inline de création rapide d'un exercice -->
        <div id="qpr-new-ex-box" class="card" style="display:none;margin-top:8px;padding:11px;background:var(--bg-elevated);">
          <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">✨ Nouvel exercice</div>
          <div class="field" style="margin-bottom:8px;">
            <label>Nom</label>
            <input class="input" type="text" id="qpr-new-name" placeholder="Ex: Fentes bulgares" style="padding:8px 10px;font-size:13.5px;" />
          </div>
          <div class="input-row" style="margin-bottom:8px;">
            <div class="field" style="margin-bottom:0;">
              <label>Muscle</label>
              <select class="select" id="qpr-new-muscle" style="padding:8px 10px;font-size:13px;">
                ${Object.values(MUSCLE_GROUPS)
                  .map((g) => `<option value="${g.id}">${escapeHtml(g.label)}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="field" style="margin-bottom:0;justify-content:center;">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer;margin-top:16px;font-size:12px;">
                <input type="checkbox" id="qpr-new-assisted" />
                Assisté (-)
              </label>
            </div>
          </div>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-primary btn-sm" id="qpr-confirm-new-ex" style="flex:1;">Ajouter & Sélectionner</button>
            <button type="button" class="btn btn-ghost btn-sm" id="qpr-cancel-new-ex">Annuler</button>
          </div>
        </div>

        <div id="qpr-hint" style="font-size:12px;color:var(--text-secondary);margin-top:5px;"></div>
      </div>

      <div class="field">
        <label>Nouveau score (kg)</label>
        <input
          class="input"
          type="number"
          step="0.1"
          inputmode="decimal"
          name="weightKg"
          id="qpr-weight"
          required
          style="font-size:26px;font-weight:900;text-align:center;padding:14px;"
          placeholder="0"
        />
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px;">
          <button type="button" class="btn btn-secondary btn-sm" data-step-kg="-5">-5 kg</button>
          <button type="button" class="btn btn-secondary btn-sm" data-step-kg="-2.5">-2,5</button>
          <button type="button" class="btn btn-secondary btn-sm" data-step-kg="2.5">+2,5</button>
          <button type="button" class="btn btn-secondary btn-sm" data-step-kg="5">+5 kg</button>
        </div>
      </div>

      <div class="field">
        <label>Répétitions (optionnel)</label>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;" id="qpr-rep-pills">
          ${[1, 6, 8, 10, 12]
            .map(
              (r) =>
                `<button type="button" class="pill ${r === selectedReps ? "active" : ""}" style="text-align:center;" data-qpr-rep="${r}">${r === 1 ? "1 (Max)" : `${r} reps`}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="field">
        <label>Date</label>
        <input class="input" type="date" name="date" value="${todayISO()}" required />
      </div>

      <button type="submit" class="btn btn-primary btn-full" style="padding:14px;font-size:16px;">✅ Enregistrer le score</button>
    </form>
  `;

  openModal({
    title: "⚡ Enregistrer un exercice",
    bodyHTML,
    onMount: (el, close) => {
      const exSel = el.querySelector("#qpr-exercise");
      const exFilter = el.querySelector("#qpr-ex-filter");
      const weightInput = el.querySelector("#qpr-weight");
      const hint = el.querySelector("#qpr-hint");
      const prBadge = el.querySelector("#qpr-pr-badge");
      const noMatchBox = el.querySelector("#qpr-no-match");
      const quickCreateBtn = el.querySelector("#qpr-quick-create-trigger");
      const newExBox = el.querySelector("#qpr-new-ex-box");
      const newNameInput = el.querySelector("#qpr-new-name");
      const newMuscleSel = el.querySelector("#qpr-new-muscle");
      const newAssistedChk = el.querySelector("#qpr-new-assisted");

      const getExercises = () =>
        [...store.state.exercises].sort((a, b) => a.name.localeCompare(b.name, "fr"));

      const openNewExBox = (prefillName = "") => {
        if (newExBox) newExBox.style.display = "block";
        if (noMatchBox) noMatchBox.style.display = "none";
        if (newNameInput) {
          if (prefillName) newNameInput.value = prefillName;
          newNameInput.focus();
        }
      };

      el.querySelector("#qpr-toggle-new-ex")?.addEventListener("click", () => {
        if (newExBox.style.display === "block") {
          newExBox.style.display = "none";
        } else {
          openNewExBox(exFilter?.value?.trim() || "");
        }
      });

      quickCreateBtn?.addEventListener("click", () => {
        openNewExBox(exFilter?.value?.trim() || "");
      });

      el.querySelector("#qpr-cancel-new-ex")?.addEventListener("click", () => {
        if (newExBox) newExBox.style.display = "none";
      });

      el.querySelector("#qpr-confirm-new-ex")?.addEventListener("click", async () => {
        const name = (newNameInput?.value || "").trim();
        if (!name) {
          showToast("Indique un nom d'exercice !");
          return;
        }
        const created = await store.saveCustomExercise({
          name,
          muscleGroup: newMuscleSel?.value || "dos",
          equipment: "machine",
          isAssisted: Boolean(newAssistedChk?.checked),
          emptyWeightKg: 0
        });
        // Met à jour la liste déroulante et sélectionne le nouvel exercice
        const list = getExercises();
        if (!list.some((x) => x.id === created.id)) list.push(created);
        list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
        exSel.innerHTML = list
          .map((ex) => `<option value="${escapeHtml(ex.id)}">${escapeHtml(ex.name)}</option>`)
          .join("");
        exSel.value = created.id;
        if (exFilter) exFilter.value = "";
        if (newExBox) newExBox.style.display = "none";
        if (noMatchBox) noMatchBox.style.display = "none";
        showToast(`✨ « ${created.name} » ajouté !`);
        refreshForSelection(true);
        weightInput?.focus();
      });

      exFilter?.addEventListener("input", () => {
        const raw = exFilter.value.trim();
        const q = raw.toLowerCase();
        const allEx = getExercises();
        const matches = allEx.filter((ex) => !q || ex.name.toLowerCase().includes(q));
        if (matches.length === 0) {
          if (noMatchBox) noMatchBox.style.display = "block";
          if (quickCreateBtn) quickCreateBtn.textContent = `＋ Créer « ${raw} »`;
          return;
        }
        if (noMatchBox) noMatchBox.style.display = "none";
        const currentVal = exSel.value;
        exSel.innerHTML = matches
          .map((ex) => `<option value="${escapeHtml(ex.id)}">${escapeHtml(ex.name)}</option>`)
          .join("");
        if (matches.some((m) => m.id === currentVal)) exSel.value = currentVal;
        refreshForSelection(true);
      });

      const refreshForSelection = (prefillWeight = true) => {
        const ex = store.state.exercises.find((e) => e.id === exSel.value);
        const rec = store.state.records[`${selectedAthleteId}_${exSel.value}`];
        if (!ex) return;
        const parts = [];
        if (rec) {
          if (prBadge) {
            prBadge.textContent = `🏆 PR : ${formatWeight(rec.bestWeightKg, ex.isAssisted)}`;
          }
          if (rec.bestWeightDate) parts.push(`Record du ${formatDateFR(rec.bestWeightDate, true)}`);
          if (prefillWeight) weightInput.value = String(rec.bestWeightKg);
        } else {
          if (prBadge) prBadge.textContent = "🏆 PR : Aucun";
          parts.push("Aucun score enregistré pour ce profil.");
          if (prefillWeight) weightInput.value = ex.isAssisted ? "-25" : "";
        }
        if (ex.isAssisted) parts.push("Assisté (négatif : -20 est mieux que -25).");
        if (ex.emptyWeightKg > 0) parts.push(`${ex.emptyWeightKg} kg à vide inclus.`);
        hint.textContent = parts.join(" • ");
      };

      el.querySelectorAll("[data-qpr-ath]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedAthleteId = btn.dataset.qprAth;
          el.querySelectorAll("[data-qpr-ath]").forEach((b) => {
            const ath = state.athletes.find((a) => a.id === b.dataset.qprAth);
            const isAct = b.dataset.qprAth === selectedAthleteId;
            b.classList.toggle("active", isAct);
            b.style.background = isAct ? ath.color : "";
          });
          refreshForSelection(true);
        });
      });

      exSel.addEventListener("change", () => refreshForSelection(true));

      el.querySelectorAll("[data-step-kg]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.stepKg);
          const current = Number(String(weightInput.value || "0").replace(",", ".")) || 0;
          const next = Math.round((current + delta) * 10) / 10;
          weightInput.value = String(next);
        });
      });

      el.querySelectorAll("[data-qpr-rep]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedReps = Number(btn.dataset.qprRep) || 1;
          el.querySelectorAll("[data-qpr-rep]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
        });
      });

      refreshForSelection(true);

      el.querySelector("#quick-pr-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const weightVal = Number(String(fd.get("weightKg")).replace(",", "."));
        if (Number.isNaN(weightVal)) {
          showToast("Merci de saisir un poids valide.");
          return;
        }
        const exObj = store.state.exercises.find((e) => e.id === fd.get("exerciseId"));
        const athObj = store.state.athletes.find((a) => a.id === selectedAthleteId);
        const { prsHit } = await store.logQuickPR({
          athleteId: selectedAthleteId,
          exerciseId: fd.get("exerciseId"),
          weightKg: weightVal,
          reps: selectedReps,
          date: fd.get("date") || todayISO(),
          notes: ""
        });
        close();
        if (prsHit.length > 0) {
          triggerPRCelebration({
            athleteName: athObj?.name || selectedAthleteId,
            athleteIcon: athObj?.avatarInitials || "🏆",
            exerciseName: prsHit[0].exerciseName,
            valueKg: prsHit[0].value,
            previousValueKg: prsHit[0].previousValue,
            isAssisted: Boolean(exObj?.isAssisted)
          });
        } else {
          showToast(`✅ ${exObj?.name || "Exercice"} (${formatWeight(weightVal, exObj?.isAssisted)}) enregistré !`);
        }
      });
    }
  });
}

// ---------- Modale Fiche Technique & Réglages Machine ----------
export function openExerciseDetailModal(exercise, state, onNavigateToChart = null) {
  const group = MUSCLE_GROUPS[exercise.muscleGroup] || { label: exercise.muscleGroup, color: "#38bdf8" };
  const prCards = state.athletes
    .map((a) => {
      const rec = state.records[`${a.id}_${exercise.id}`];
      return `
        <div class="kpi-box" style="border-color:${a.color}55">
          <div style="font-size:11px;font-weight:800;color:${a.color}">${escapeHtml(a.name)}</div>
          <div class="kpi-val" style="font-size:16px;margin-top:3px;">${rec ? escapeHtml(formatWeight(rec.bestWeightKg, exercise.isAssisted)) : "—"}</div>
          <div class="kpi-lbl">${rec?.bestWeightDate ? escapeHtml(formatDateFR(rec.bestWeightDate, true)) : "Aucun PR"}</div>
        </div>
      `;
    })
    .join("");

  const settingsFields = state.athletes
    .map((a) => {
      const currentNote = exercise.machineSettings?.[a.id] || "";
      return `
        <div class="field" style="margin-bottom:8px;">
          <label style="color:${a.color}">Réglage machine — ${escapeHtml(a.name)}</label>
          <div style="display:flex;gap:6px;">
            <input class="input" type="text" data-setting-athlete="${escapeHtml(a.id)}" value="${escapeHtml(currentNote)}" placeholder="Ex: Siège cran 4, dossier cran 2…" />
            <button type="button" class="btn btn-secondary btn-sm" data-save-setting="${escapeHtml(a.id)}">OK</button>
          </div>
        </div>
      `;
    })
    .join("");

  const bodyHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
      <span class="tag"><span class="dot" style="background:${group.color}"></span>${escapeHtml(group.label)}</span>
      <span class="tag">${escapeHtml(EQUIPMENT_LABELS[exercise.equipment] || exercise.equipment)}</span>
      ${exercise.isAssisted ? `<span class="tag assisted">Charge assistée (négative)</span>` : ""}
      ${exercise.emptyWeightKg > 0 ? `<span class="tag pr">${exercise.emptyWeightKg} kg à vide</span>` : ""}
    </div>

    ${exercise.secondaryMuscles?.length ? `<p class="card-sub" style="margin-bottom:12px;">Muscles secondaires : ${escapeHtml(exercise.secondaryMuscles.join(", "))}</p>` : ""}

    <div class="kpi-strip" style="grid-template-columns:repeat(${Math.min(3, state.athletes.length)},1fr);margin-bottom:14px;">
      ${prCards}
    </div>

    <div class="card" style="margin-bottom:12px;background:var(--bg-elevated);">
      <div class="card-title" style="font-size:14px;margin-bottom:8px;">⚙️ Réglages machine personnels</div>
      ${settingsFields}
    </div>

    <div class="tip-block">
      <h4>📐 Installation & Réglage</h4>
      <p>${escapeHtml(exercise.tips?.setup || "Règle la machine à ta morphologie avant de charger.")}</p>
    </div>
    <div class="tip-block">
      <h4>🎯 Exécution optimale</h4>
      <p>${escapeHtml(exercise.tips?.execution || "Contrôle la phase excentrique sur 2-3 secondes.")}</p>
    </div>
    <div class="tip-block">
      <h4>⚠️ Erreurs fréquentes à éviter</h4>
      <p>${escapeHtml(exercise.tips?.mistakes || "Évite de sacrifier la technique pour la charge.")}</p>
    </div>
    <div class="tip-block">
      <h4>📈 Conseil de progression</h4>
      <p>${escapeHtml(exercise.tips?.progression || "Applique la double progression (+1 rep jusqu'au plafond, puis +charge).")}</p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;">
      <button type="button" class="btn btn-secondary" id="ex-detail-chart">📈 Voir courbe</button>
      <button type="button" class="btn btn-primary" id="ex-detail-pr">⚡ Log PR</button>
    </div>
  `;

  openModal({
    title: exercise.name,
    bodyHTML,
    onMount: (el, close) => {
      el.querySelectorAll("[data-save-setting]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const athId = btn.dataset.saveSetting;
          const inp = el.querySelector(`[data-setting-athlete="${athId}"]`);
          await store.updateMachineSetting(exercise.id, athId, inp?.value || "");
          showToast("✅ Réglage machine sauvegardé !");
        });
      });

      el.querySelector("#ex-detail-pr")?.addEventListener("click", () => {
        close();
        openQuickPRModal(store.state, exercise.id);
      });

      el.querySelector("#ex-detail-chart")?.addEventListener("click", () => {
        close();
        onNavigateToChart?.(exercise.id);
      });
    }
  });
}

// ---------- Modale Paramètres, Backup & Membres ----------
export function openSettingsModal(state) {
  const isDemo = state.mode === "demo";
  const isAdmin = state.user?.role === "admin";
  const bodyHTML = `
    <div class="card" style="margin-bottom:12px;">
      <div class="card-title" style="font-size:14px;">☁️ État de la connexion</div>
      <p class="card-sub" style="margin-top:4px;">
        ${
          isDemo
            ? "Mode Démo Local actif (navigateur)."
            : `Connecté en direct à Firebase Realtime Database en tant que <strong>${escapeHtml(state.user?.email || "")}</strong> (${escapeHtml(state.user?.role || "member")}).`
        }
      </p>
    </div>

    ${
      isAdmin && !isDemo
        ? `
      <div class="card" style="margin-bottom:12px;">
        <div class="card-title" style="font-size:14px;margin-bottom:6px;">🔐 Accès Google autorisés</div>
        <p class="card-sub" style="margin-bottom:8px;">Ajoute l'adresse Gmail de Beebee 🐝 (ou d'autres membres Wonderfools) pour leur donner accès à l'app.</p>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
          ${(state.allowedEmails || [])
            .map(
              (email) => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:var(--bg-elevated);font-size:13px;">
              <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(email)}</span>
              ${
                email === "vincent.david.perso@gmail.com"
                  ? `<span class="tag success">Admin</span>`
                  : `<button type="button" class="del-set-btn" data-remove-email="${escapeHtml(email)}" title="Retirer l'accès">✕</button>`
              }
            </div>
          `
            )
            .join("")}
        </div>
        <form id="add-email-form" style="display:flex;gap:6px;">
          <input class="input" type="email" name="email" placeholder="email.beebee@gmail.com" required />
          <button type="submit" class="btn btn-primary btn-sm">Autoriser</button>
        </form>
      </div>
    `
        : ""
    }

    <div class="card" style="margin-bottom:12px;">
      <div class="card-title" style="font-size:14px;margin-bottom:8px;">🎨 Apparence</div>
      <button type="button" class="btn btn-secondary btn-full" id="settings-toggle-theme">
        ${state.theme === "dark" ? "☀️ Passer en mode Clair" : "🌙 Passer en mode Sombre"}
      </button>
    </div>

    <div class="card" style="margin-bottom:12px;">
      <div class="card-title" style="font-size:14px;margin-bottom:8px;">👥 Profils Wonderfools</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        ${state.athletes
          .map(
            (a) =>
              `<span class="tag" style="background:${a.accentSoft || "var(--bg-elevated)"};color:${a.color}">${escapeHtml(a.name)}</span>`
          )
          .join("")}
      </div>
      <form id="add-athlete-form" style="display:flex;gap:6px;">
        <input class="input" type="text" name="name" placeholder="Ajouter un ami (ex: Alex)…" required />
        <input type="color" name="color" value="#a855f7" style="width:44px;height:42px;border-radius:10px;border:none;background:none;" />
        <button type="submit" class="btn btn-secondary btn-sm">+</button>
      </form>
    </div>

    <div class="card" style="margin-bottom:12px;">
      <div class="card-title" style="font-size:14px;margin-bottom:8px;">💾 Sauvegarde & Export</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        <button type="button" class="btn btn-secondary btn-sm" id="export-csv-btn">📊 Export PR (CSV)</button>
        <button type="button" class="btn btn-secondary btn-sm" id="export-json-btn">📦 Backup complet</button>
      </div>
    </div>

    ${
      isDemo
        ? `<button type="button" class="btn btn-danger btn-full" id="reset-demo-btn">↺ Réinitialiser le mode Démo (données Sheet)</button>`
        : `<button type="button" class="btn btn-danger btn-full" id="signout-btn">Se déconnecter de Google</button>`
    }
  `;

  openModal({
    title: "⚙️ Paramètres Wonderfools",
    bodyHTML,
    onMount: (el, close) => {
      el.querySelector("#add-email-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const ok = await store.addAllowedEmail(fd.get("email"));
        if (ok) {
          showToast("✅ Email autorisé en temps réel !");
          close();
          openSettingsModal(store.state);
        }
      });

      el.querySelectorAll("[data-remove-email]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          await store.removeAllowedEmail(btn.dataset.removeEmail);
          showToast("Accès retiré.");
          close();
          openSettingsModal(store.state);
        });
      });

      el.querySelector("#settings-toggle-theme")?.addEventListener("click", () => {
        store.toggleTheme();
        close();
      });

      el.querySelector("#add-athlete-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const created = await store.addAthlete(fd.get("name"), fd.get("color"));
        if (created) {
          showToast(`👥 Profil ${created.name} ajouté !`);
          close();
        }
      });

      el.querySelector("#export-csv-btn")?.addEventListener("click", () => {
        const csv = "\uFEFF" + buildRecordsCSV(store.state);
        triggerDownload(`wonderfools-records-${todayISO()}.csv`, csv, "text/csv;charset=utf-8");
        showToast("📊 Export CSV téléchargé !");
      });

      el.querySelector("#export-json-btn")?.addEventListener("click", () => {
        const snapshot = {
          exportedAt: new Date().toISOString(),
          athletes: store.state.athletes,
          exercises: store.state.exercises,
          programs: store.state.programs,
          records: store.state.records,
          workouts: store.state.workouts
        };
        triggerDownload(`wonderfools-backup-${todayISO()}.json`, JSON.stringify(snapshot, null, 2), "application/json");
        showToast("📦 Sauvegarde JSON téléchargée !");
      });

      el.querySelector("#reset-demo-btn")?.addEventListener("click", () => {
        store.resetDemoData();
        showToast("↺ Mode démo réinitialisé avec les 38 exercices du Sheet.");
        close();
      });

      el.querySelector("#signout-btn")?.addEventListener("click", async () => {
        close();
        await store.signOut();
      });
    }
  });
}
