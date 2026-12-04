/**
 * Vue « Tabata » :
 * - Chrono Tabata visuel grand format (anneau SVG, Prépa / Effort / Repos, bips, vibrations, Wake Lock)
 * - Intégration Spotify synchronisée en temps réel entre Beebee 🐝 & Honey 🍯 :
 *   1) Lancer directement votre playlist Tabata sur Spotify
 *   2) Lancer ou Rejoindre un Jam Spotify Duo en 1 tap (lien partagé synchronisé via Realtime Database)
 */

import { store } from "../services/store.js";
import { escapeHtml, showToast } from "./components.js";

const DEFAULT_SPOTIFY_URL = "https://open.spotify.com/search/tabata%2020%2010%20workout";

const PRESETS = [
  { id: "classic", label: "Tabata 20/10", work: 20, rest: 10, rounds: 8, prep: 10 },
  { id: "hiit", label: "HIIT 30/15", work: 30, rest: 15, rounds: 8, prep: 10 },
  { id: "cardio", label: "Cardio 40/20", work: 40, rest: 20, rounds: 10, prep: 10 }
];

const SPOTIFY_SHORTCUTS = [
  { label: "🔥 Tabata 20/10", url: "https://open.spotify.com/search/tabata%20songs%2020%2010" },
  { label: "⚡ Électro HIIT", url: "https://open.spotify.com/search/tabata%20electro%20hiit" },
  { label: "🎧 Rap Motivation", url: "https://open.spotify.com/search/tabata%20workout%20rap" }
];

const tabata = {
  workSec: 20,
  restSec: 10,
  rounds: 8,
  prepSec: 10,
  activePreset: "classic",

  phase: "idle", // 'idle' | 'prep' | 'work' | 'rest' | 'done'
  currentRound: 1,
  remaining: 20,
  phaseTotal: 20,
  running: false,
  soundOn: true,
  intervalId: null,
  wakeLock: null,
  onTickRender: null
};

function beep(freq = 880, duration = 0.14, volume = 0.1) {
  if (!tabata.soundOn) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!tabata._audioCtx) tabata._audioCtx = new AudioCtx();
    if (tabata._audioCtx.state === "suspended") tabata._audioCtx.resume();
    const osc = tabata._audioCtx.createOscillator();
    const gain = tabata._audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(tabata._audioCtx.destination);
    osc.start();
    osc.stop(tabata._audioCtx.currentTime + duration);
  } catch {
    // Audio non disponible
  }
}

function buzz(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // ignore
  }
}

async function acquireWakeLock() {
  try {
    if ("wakeLock" in navigator && !tabata.wakeLock) {
      tabata.wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch {
    // WakeLock non supporté
  }
}

function releaseWakeLock() {
  try {
    if (tabata.wakeLock) {
      tabata.wakeLock.release();
      tabata.wakeLock = null;
    }
  } catch {
    tabata.wakeLock = null;
  }
}

function stopTimerInterval() {
  if (tabata.intervalId) {
    clearInterval(tabata.intervalId);
    tabata.intervalId = null;
  }
}

function startOrResumeTabata() {
  if (tabata.running) return;
  if (tabata.phase === "idle" || tabata.phase === "done") {
    tabata.currentRound = 1;
    if (tabata.prepSec > 0) {
      tabata.phase = "prep";
      tabata.remaining = tabata.prepSec;
      tabata.phaseTotal = tabata.prepSec;
    } else {
      tabata.phase = "work";
      tabata.remaining = tabata.workSec;
      tabata.phaseTotal = tabata.workSec;
    }
    beep(660, 0.15);
  }

  tabata.running = true;
  acquireWakeLock();
  stopTimerInterval();

  tabata.intervalId = setInterval(() => {
    tabata.remaining -= 1;

    if (tabata.remaining > 0 && tabata.remaining <= 3) {
      beep(520, 0.08, 0.08);
    }

    if (tabata.remaining <= 0) {
      advancePhase();
    }

    tabata.onTickRender?.();
  }, 1000);

  tabata.onTickRender?.();
}

function advancePhase() {
  if (tabata.phase === "prep") {
    tabata.phase = "work";
    tabata.remaining = tabata.workSec;
    tabata.phaseTotal = tabata.workSec;
    beep(1046, 0.22, 0.12);
    buzz([120, 60, 120]);
    return;
  }

  if (tabata.phase === "work") {
    if (tabata.currentRound >= tabata.rounds) {
      tabata.phase = "done";
      tabata.running = false;
      tabata.remaining = 0;
      tabata.phaseTotal = 1;
      stopTimerInterval();
      releaseWakeLock();
      beep(880, 0.15, 0.12);
      setTimeout(() => beep(1174, 0.25, 0.12), 180);
      buzz([200, 80, 200, 80, 300]);
      showToast("🔥 Tabata terminé ! Bravo Honey & Beebee !", "pr");
      return;
    }
    tabata.phase = "rest";
    tabata.remaining = tabata.restSec;
    tabata.phaseTotal = Math.max(1, tabata.restSec);
    beep(440, 0.22, 0.11);
    buzz(160);
    return;
  }

  if (tabata.phase === "rest") {
    tabata.currentRound += 1;
    tabata.phase = "work";
    tabata.remaining = tabata.workSec;
    tabata.phaseTotal = tabata.workSec;
    beep(1046, 0.22, 0.12);
    buzz([120, 60, 120]);
  }
}

function pauseTabata() {
  tabata.running = false;
  stopTimerInterval();
  releaseWakeLock();
  tabata.onTickRender?.();
}

function resetTabata() {
  tabata.running = false;
  stopTimerInterval();
  releaseWakeLock();
  tabata.phase = "idle";
  tabata.currentRound = 1;
  tabata.remaining = tabata.workSec;
  tabata.phaseTotal = tabata.workSec;
  tabata.onTickRender?.();
}

function formatTotalDuration(work, rest, rounds) {
  const total = rounds * work + Math.max(0, rounds - 1) * rest;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function renderTabataView(state) {
  const spotify = state.spotify || {};
  const playlistUrl = spotify.playlistUrl || DEFAULT_SPOTIFY_URL;
  const jamUrl = spotify.jamUrl || "";

  const phaseConfig = {
    idle: { label: "PRÊT", color: "#38bdf8", hint: `${formatTotalDuration(tabata.workSec, tabata.restSec, tabata.rounds)} • ${tabata.workSec}s / ${tabata.restSec}s` },
    prep: { label: "PRÉPARATION", color: "#f59e0b", hint: "En place…" },
    work: { label: "EFFORT MAX !", color: "#fb7185", hint: `Round ${tabata.currentRound}/${tabata.rounds}` },
    rest: { label: "REPOS", color: "#22c55e", hint: `Prochain : ${tabata.currentRound + 1}/${tabata.rounds}` },
    done: { label: "TERMINÉ 🏆", color: "#22c55e", hint: `${tabata.rounds} rounds validés !` }
  }[tabata.phase];

  const radius = 86;
  const circ = 2 * Math.PI * radius;
  const progress =
    tabata.phase === "idle"
      ? 1
      : tabata.phase === "done"
        ? 0
        : Math.max(0, Math.min(1, tabata.remaining / Math.max(1, tabata.phaseTotal)));
  const dashOffset = circ * (1 - progress);

  return `
    <!-- 1. Chrono Tabata -->
    <div class="card tabata-card" style="border-top:4px solid ${phaseConfig.color};">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <span class="tag" style="background:${phaseConfig.color}26;color:${phaseConfig.color};font-size:12px;">
          ${escapeHtml(phaseConfig.label)}
        </span>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="tag">Round ${tabata.currentRound}/${tabata.rounds}</span>
          <button type="button" class="icon-btn" style="width:34px;height:34px;font-size:15px;" id="tabata-sound-btn" title="Son">
            ${tabata.soundOn ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      <div class="tabata-ring-wrap">
        <svg viewBox="0 0 200 200" class="tabata-ring">
          <circle cx="100" cy="100" r="${radius}" fill="none" stroke="var(--bg-elevated)" stroke-width="12" />
          <circle
            cx="100"
            cy="100"
            r="${radius}"
            fill="none"
            stroke="${phaseConfig.color}"
            stroke-width="12"
            stroke-linecap="round"
            stroke-dasharray="${circ.toFixed(1)}"
            stroke-dashoffset="${dashOffset.toFixed(1)}"
            transform="rotate(-90 100 100)"
            style="transition: stroke-dashoffset 0.35s linear, stroke 0.2s ease;"
          />
        </svg>
        <div class="tabata-ring-center">
          <div class="tabata-seconds" style="color:${phaseConfig.color}">
            ${tabata.phase === "done" ? "✓" : `${tabata.remaining}s`}
          </div>
          <div class="tabata-sub">${escapeHtml(phaseConfig.hint)}</div>
        </div>
      </div>

      <div class="pill-row" style="justify-content:center;margin:10px 0 12px;">
        ${PRESETS.map(
          (p) =>
            `<button type="button" class="pill ${tabata.activePreset === p.id ? "active" : ""}" data-tabata-preset="${p.id}">${escapeHtml(p.label)}</button>`
        ).join("")}
      </div>

      <div style="display:grid;grid-template-columns:1fr auto;gap:8px;">
        ${
          tabata.running
            ? `<button type="button" class="btn btn-secondary" style="padding:14px;font-size:16px;" id="tabata-pause-btn">⏸ Pause</button>`
            : `<button type="button" class="btn btn-primary" style="padding:14px;font-size:16px;" id="tabata-start-btn">▶ ${tabata.phase === "idle" || tabata.phase === "done" ? "Démarrer" : "Reprendre"}</button>`
        }
        <button type="button" class="btn btn-danger" style="padding:14px 16px;" id="tabata-reset-btn" title="Réinitialiser">↺</button>
      </div>
    </div>

    <!-- 2. Spotify Playlist & Jam Duo synchronisé -->
    <div class="card">
      <div class="card-header" style="margin-bottom:10px;">
        <div>
          <h3 class="card-title">🎵 Spotify Tabata & Jam Duo</h3>
          <p class="card-sub">Lance la musique et écoutez le même rythme ensemble</p>
        </div>
      </div>

      <!-- Bouton Playlist -->
      <a
        href="${escapeHtml(playlistUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-spotify btn-full"
        style="margin-bottom:8px;"
      >
        ▶ ${spotify.playlistUrl ? "Ouvrir notre playlist Tabata" : "Lancer une playlist Tabata Spotify"}
      </a>

      <!-- Bloc Jam Duo temps réel -->
      ${
        jamUrl
          ? `
        <div class="jam-active-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <span class="tag success">● Jam Spotify actif${spotify.jamUpdatedBy ? ` (${escapeHtml(spotify.jamUpdatedBy)})` : ""}</span>
            <button type="button" class="del-set-btn" id="tabata-clear-jam" title="Fermer le Jam">✕</button>
          </div>
          <a href="${escapeHtml(jamUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-jam btn-full">
            🎧 Rejoindre le Jam en direct
          </a>
        </div>
      `
          : `
        <div style="display:grid;grid-template-columns:1fr;gap:8px;margin-bottom:10px;">
          <a href="${escapeHtml(playlistUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-jam btn-full">
            🎧 Ouvrir Spotify pour démarrer un Jam
          </a>
        </div>
      `
      }

      <!-- Partager un lien de Jam en direct sur le téléphone de l'autre -->
      <form id="tabata-jam-form" style="display:flex;gap:6px;margin-top:8px;">
        <input
          class="input"
          type="url"
          id="tabata-jam-input"
          value="${escapeHtml(jamUrl)}"
          placeholder="Colle le lien d'invitation Jam Spotify ici…"
          style="font-size:13px;padding:9px 11px;"
        />
        <button type="submit" class="btn btn-secondary btn-sm" style="white-space:nowrap;">Partager</button>
      </form>
      <p class="card-sub" style="font-size:11.5px;margin-top:6px;">
        Astuce Jam : dans Spotify → icône <strong>Appareils 🔊</strong> → <strong>Démarrer un Jam</strong> → <strong>Partager le lien</strong> → colle-le ici : il apparaît aussitôt sur l'autre téléphone !
      </p>

      <!-- Raccourcis & lien playlist favori repliable -->
      <details class="compact-details" style="margin-top:10px;">
        <summary>Personnaliser la playlist Spotify</summary>
        <div style="margin-top:10px;">
          <div class="pill-row" style="margin-bottom:8px;">
            ${SPOTIFY_SHORTCUTS.map(
              (sc) =>
                `<a href="${escapeHtml(sc.url)}" target="_blank" rel="noopener noreferrer" class="pill" style="text-decoration:none;">${escapeHtml(sc.label)}</a>`
            ).join("")}
          </div>
          <form id="tabata-spotify-form" style="display:flex;gap:6px;">
            <input
              class="input"
              type="url"
              id="tabata-spotify-input"
              value="${escapeHtml(spotify.playlistUrl || "")}"
              placeholder="Lien de votre playlist Tabata favorite…"
              style="font-size:13px;padding:9px 11px;"
            />
            <button type="submit" class="btn btn-secondary btn-sm">OK</button>
          </form>
        </div>
      </details>
    </div>

    <!-- 3. Réglages avancés repliables -->
    <details class="card compact-details">
      <summary>⚙️ Réglages personnalisés (${tabata.workSec}s / ${tabata.restSec}s × ${tabata.rounds})</summary>
      <div style="margin-top:12px;">
        <div class="input-row">
          <div class="field" style="margin-bottom:8px;">
            <label>Effort (sec)</label>
            <input class="input" type="number" min="5" max="180" id="tb-work" value="${tabata.workSec}" ${tabata.running ? "disabled" : ""} />
          </div>
          <div class="field" style="margin-bottom:8px;">
            <label>Repos (sec)</label>
            <input class="input" type="number" min="0" max="120" id="tb-rest" value="${tabata.restSec}" ${tabata.running ? "disabled" : ""} />
          </div>
        </div>
        <div class="input-row">
          <div class="field" style="margin-bottom:0;">
            <label>Rounds</label>
            <input class="input" type="number" min="1" max="30" id="tb-rounds" value="${tabata.rounds}" ${tabata.running ? "disabled" : ""} />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label>Prépa départ (sec)</label>
            <input class="input" type="number" min="0" max="30" id="tb-prep" value="${tabata.prepSec}" ${tabata.running ? "disabled" : ""} />
          </div>
        </div>
      </div>
    </details>
  `;
}

export function bindTabataEvents(container, state, ctx) {
  tabata.onTickRender = () => ctx.rerender();

  container.querySelector("#tabata-start-btn")?.addEventListener("click", startOrResumeTabata);
  container.querySelector("#tabata-pause-btn")?.addEventListener("click", pauseTabata);
  container.querySelector("#tabata-reset-btn")?.addEventListener("click", resetTabata);

  container.querySelector("#tabata-sound-btn")?.addEventListener("click", () => {
    tabata.soundOn = !tabata.soundOn;
    if (tabata.soundOn) beep(740, 0.1);
    ctx.rerender();
  });

  container.querySelectorAll("[data-tabata-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (tabata.running) return;
      const p = PRESETS.find((x) => x.id === btn.dataset.tabataPreset);
      if (!p) return;
      tabata.activePreset = p.id;
      tabata.workSec = p.work;
      tabata.restSec = p.rest;
      tabata.rounds = p.rounds;
      tabata.prepSec = p.prep;
      resetTabata();
    });
  });

  const bindNum = (id, key, min, max) => {
    container.querySelector(id)?.addEventListener("change", (e) => {
      const v = Math.min(max, Math.max(min, Math.round(Number(e.target.value) || min)));
      tabata[key] = v;
      tabata.activePreset = "custom";
      if (tabata.phase === "idle") {
        tabata.remaining = tabata.workSec;
        tabata.phaseTotal = tabata.workSec;
      }
      ctx.rerender();
    });
  };
  bindNum("#tb-work", "workSec", 5, 180);
  bindNum("#tb-rest", "restSec", 0, 120);
  bindNum("#tb-rounds", "rounds", 1, 30);
  bindNum("#tb-prep", "prepSec", 0, 30);

  container.querySelector("#tabata-spotify-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = (container.querySelector("#tabata-spotify-input")?.value || "").trim();
    await store.saveSpotifyConfig({ playlistUrl: val });
    showToast(val ? "🎵 Playlist Tabata synchronisée pour le Duo !" : "Lien playlist réinitialisé.");
  });

  container.querySelector("#tabata-jam-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const val = (container.querySelector("#tabata-jam-input")?.value || "").trim();
    const ath = state.athletes.find((a) => a.id === state.activeAthleteId);
    const label = ath ? `${ath.avatarInitials || ""} ${ath.name}`.trim() : "";
    await store.saveSpotifyConfig({ jamUrl: val, jamUpdatedBy: val ? label : "" });
    showToast(val ? "🎧 Lien Jam partagé en direct sur l'autre téléphone !" : "Lien Jam effacé.");
  });

  container.querySelector("#tabata-clear-jam")?.addEventListener("click", async () => {
    await store.saveSpotifyConfig({ jamUrl: "", jamUpdatedBy: "" });
    showToast("Jam terminé.");
  });
}

export function isTabataRunning() {
  return tabata.running;
}
