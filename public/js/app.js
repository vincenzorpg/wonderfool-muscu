/**
 * Point d'entrée principal — Wonderfools Musculation PWA
 */

import { isFirebaseConfigured } from "./firebase-config.js";
import { store } from "./services/store.js";
import {
  escapeHtml,
  openQuickPRModal,
  openSettingsModal,
  renderDuoSwitcher,
  restTimer,
  showToast
} from "./ui/components.js";
import { bindExercisesEvents, renderExercisesView } from "./ui/view-exercises.js";
import { bindProgramsEvents, renderProgramsView } from "./ui/view-programs.js";
import { bindStatsEvents, renderStatsView, setStatsExercise } from "./ui/view-stats.js";
import { bindTabataEvents, isTabataRunning, renderTabataView } from "./ui/view-tabata.js";
import { bindWorkoutEvents, renderWorkoutView } from "./ui/view-workout.js";

let currentTab = "workout"; // 'workout' | 'programs' | 'stats' | 'exercises'
let deferredInstallPrompt = null;

const ctx = {
  navigate(tab, params = {}) {
    currentTab = tab;
    if (tab === "stats" && params.exerciseId) {
      setStatsExercise(params.exerciseId);
    }
    renderApp(store.state);
    window.scrollTo({ top: 0, behavior: "instant" });
  },
  rerender() {
    renderApp(store.state);
  }
};

function renderAuthScreen(state) {
  const isUnauth = state.authStatus === "unauthorized";
  return `
    <div class="auth-screen">
      <div class="splash-logo">WF</div>
      <div>
        <h1 style="margin:0 0 6px;font-size:24px;font-weight:900;">Wonderfools Musculation</h1>
        <p style="margin:0;color:var(--text-secondary);font-size:14px;">Suivi Duo 🍯 Honey & 🐝 Beebee • Records, Courbes & Tabata</p>
      </div>

      <div class="auth-card">
        ${state.authError ? `<div class="alert-box">${escapeHtml(state.authError)}</div>` : ""}

        ${
          isUnauth
            ? `
          <p style="margin:0;font-size:13px;color:var(--text-secondary);text-align:left;">
            Ton compte Google <code>${escapeHtml(state.user?.email || "")}</code> n'est pas encore dans la liste des membres autorisés.
            Demande à Honey 🍯 de se connecter et d'ajouter ton email dans <strong>⚙️ Paramètres > Accès Google autorisés</strong>.
          </p>
          <button type="button" class="btn btn-secondary btn-full" id="auth-signout-btn">Changer de compte Google</button>
        `
            : `
          <button type="button" class="btn btn-primary btn-full" id="auth-google-btn">
            🔐 Continuer avec Google
          </button>
        `
        }

        <button type="button" class="btn btn-ghost btn-full" id="auth-demo-btn">
          Tester en Mode Démo Local (hors-ligne)
        </button>
      </div>
    </div>
  `;
}

function renderApp(state) {
  const root = document.getElementById("app");
  if (!root) return;

  if (state.authStatus === "loading") {
    root.innerHTML = `
      <div class="splash-screen">
        <div class="splash-logo">WF</div>
        <h1 style="margin:0;font-size:22px;">Wonderfools Musculation</h1>
        <p style="margin:0;color:var(--text-secondary);">Connexion à votre espace Duo…</p>
      </div>
    `;
    return;
  }

  if (state.authStatus === "signed_out" || state.authStatus === "unauthorized") {
    root.innerHTML = renderAuthScreen(state);
    root.querySelector("#auth-google-btn")?.addEventListener("click", () => store.signInWithGoogle());
    root.querySelector("#auth-signout-btn")?.addEventListener("click", () => store.signOut());
    root.querySelector("#auth-demo-btn")?.addEventListener("click", () => store.enterDemoMode());
    return;
  }

  // Vue active
  let viewHTML = "";
  if (currentTab === "workout") viewHTML = renderWorkoutView(state, ctx);
  else if (currentTab === "programs") viewHTML = renderProgramsView(state, ctx);
  else if (currentTab === "tabata") viewHTML = renderTabataView(state, ctx);
  else if (currentTab === "stats") viewHTML = renderStatsView(state, ctx);
  else if (currentTab === "exercises") viewHTML = renderExercisesView(state, ctx);

  const statusClass = !state.online ? "offline" : state.mode === "demo" ? "demo" : "";
  const statusLabel = !state.online
    ? "Hors-ligne (cache actif)"
    : state.mode === "demo"
      ? "Mode Démo Local • 38 exos Sheet"
      : "Firebase Live • Synchro Duo";

  root.innerHTML = `
    <div class="sticky-header-wrap">
      <header class="topbar">
        <div class="brand">
          <div class="brand-badge">WF</div>
          <div class="brand-text">
            <span class="brand-title">Wonderfools Muscu</span>
            <span class="brand-sub"><span class="status-dot ${statusClass}"></span>${escapeHtml(statusLabel)}</span>
          </div>
        </div>
        <div class="topbar-actions">
          <button type="button" class="icon-btn" id="hdr-quick-pr" title="Enregistrer un exercice">⚡</button>
          <button type="button" class="icon-btn" id="hdr-theme" title="Changer de thème">${state.theme === "dark" ? "☀️" : "🌙"}</button>
          <button type="button" class="icon-btn" id="hdr-settings" title="Paramètres">⚙️</button>
        </div>
      </header>
      <div class="topbar-duo" id="global-duo-switcher">
        ${renderDuoSwitcher(state.athletes, state.activeAthleteId, false)}
      </div>
    </div>

    <main class="main-content" id="view-container">
      ${
        deferredInstallPrompt
          ? `
        <div class="info-banner">
          <span>📲 Installer Wonderfools sur ton écran d'accueil ?</span>
          <button type="button" class="btn btn-primary btn-sm" id="pwa-install-btn">Installer</button>
        </div>
      `
          : ""
      }
      ${
        state.mode === "demo" && !isFirebaseConfigured()
          ? `
        <div class="info-banner" style="background:rgba(56,189,248,0.12);border-color:rgba(56,189,248,0.3);">
          <span><strong>Mode Démo actif</strong> — Tes 38 exercices du Sheet sont chargés. Colle ton <code>firebaseConfig</code> pour la synchro Live.</span>
        </div>
      `
          : ""
      }
      ${viewHTML}
    </main>

    <div id="timer-host">${restTimer.renderHTML()}</div>

    <nav class="bottom-nav" aria-label="Navigation principale">
      <button type="button" class="nav-item ${currentTab === "workout" ? "active" : ""}" data-nav="workout">
        ${state.activeSession ? `<span class="nav-badge"></span>` : ""}
        <span class="nav-ico">⚡</span>
        <span>Scores</span>
      </button>
      <button type="button" class="nav-item ${currentTab === "programs" ? "active" : ""}" data-nav="programs">
        <span class="nav-ico">📋</span>
        <span>Plans</span>
      </button>
      <button type="button" class="nav-item ${currentTab === "tabata" ? "active" : ""}" data-nav="tabata">
        ${isTabataRunning() ? `<span class="nav-badge"></span>` : ""}
        <span class="nav-ico">⏱️</span>
        <span>Tabata</span>
      </button>
      <button type="button" class="nav-item ${currentTab === "stats" ? "active" : ""}" data-nav="stats">
        <span class="nav-ico">📈</span>
        <span>Stats</span>
      </button>
      <button type="button" class="nav-item ${currentTab === "exercises" ? "active" : ""}" data-nav="exercises">
        <span class="nav-ico">💡</span>
        <span>Exercices</span>
      </button>
    </nav>
  `;

  // Header, persistent Duo switcher & Nav bindings
  root.querySelector("#hdr-quick-pr")?.addEventListener("click", () => openQuickPRModal(store.state));
  root.querySelector("#hdr-theme")?.addEventListener("click", () => store.toggleTheme());
  root.querySelector("#hdr-settings")?.addEventListener("click", () => openSettingsModal(store.state));

  root.querySelectorAll("#global-duo-switcher [data-switch-athlete]").forEach((btn) => {
    btn.addEventListener("click", () => store.setActiveAthlete(btn.dataset.switchAthlete));
  });

  root.querySelector("#pwa-install-btn")?.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    renderApp(store.state);
  });

  root.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => ctx.navigate(btn.dataset.nav));
  });

  bindTimerControls();

  // View bindings
  const viewContainer = root.querySelector("#view-container");
  if (currentTab === "workout") bindWorkoutEvents(viewContainer, state, ctx);
  else if (currentTab === "programs") bindProgramsEvents(viewContainer, state, ctx);
  else if (currentTab === "tabata") bindTabataEvents(viewContainer, ctx);
  else if (currentTab === "stats") bindStatsEvents(viewContainer, state, ctx);
  else if (currentTab === "exercises") bindExercisesEvents(viewContainer, state, ctx);
}

function bindTimerControls() {
  const host = document.getElementById("timer-host");
  if (!host) return;
  host.querySelectorAll("[data-timer-adj]").forEach((btn) => {
    btn.addEventListener("click", () => restTimer.adjust(Number(btn.dataset.timerAdj)));
  });
  host.querySelector("[data-timer-stop]")?.addEventListener("click", () => restTimer.stop());
}

restTimer.onChange = () => {
  const host = document.getElementById("timer-host");
  if (host) {
    host.innerHTML = restTimer.renderHTML();
    bindTimerControls();
  }
};

// PWA install event
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (store.state.authStatus === "ready") renderApp(store.state);
});

// Service Worker registration + auto-reload dès qu'une nouvelle version est déployée
if ("serviceWorker" in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch((err) => {
        console.warn("[SW registration skipped]", err);
      });
  });
}

store.subscribe(renderApp);
store.init();
