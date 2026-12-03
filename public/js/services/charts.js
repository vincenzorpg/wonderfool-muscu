/**
 * Graphiques SVG responsives & nets (zéro dépendance externe, compatible hors-ligne PWA)
 * - Courbe de progression par exercice (superposition Duo Maëva / David + projection d'objectif)
 * - Barres de volume hebdomadaire
 * - Répartition par groupe musculaire
 * - Calendrier / Heatmap de régularité sur 12 semaines
 */

import { computeProjectionPoints, formatDateFR, formatVolume, formatWeight, round1 } from "./metrics.js";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Courbe d'évolution d'un exercice avec comparaison Duo + projection pointillée
 */
export function renderExerciseCurveSVG({
  seriesList, // [{ id, name, color, points: [{ date, value, reps }] }]
  isAssisted = false,
  metricLabel = "kg",
  showProjection = true
}) {
  const width = 360;
  const height = 215;
  const pad = { top: 20, right: 20, bottom: 34, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const activeSeries = seriesList.filter((s) => s.points && s.points.length > 0);
  if (activeSeries.length === 0) {
    return `
      <div class="chart-empty">
        <p>Aucune donnée datée sur cet exercice pour le moment.</p>
        <span>Enregistre une séance ou un PR rapide pour tracer ta courbe !</span>
      </div>
    `;
  }

  // Enrichir avec les points de projection
  const enriched = activeSeries.map((s) => ({
    ...s,
    projection: showProjection ? computeProjectionPoints(s.points, isAssisted) : []
  }));

  const allPoints = enriched.flatMap((s) => [...s.points, ...s.projection]);
  const timestamps = allPoints.map((p) => new Date(p.date + "T00:00:00").getTime());
  const values = allPoints.map((p) => Number(p.value));

  let minT = Math.min(...timestamps);
  let maxT = Math.max(...timestamps);
  if (minT === maxT) {
    minT -= 7 * 86400000;
    maxT += 7 * 86400000;
  }

  let minV = Math.min(...values);
  let maxV = Math.max(...values);
  if (minV === maxV) {
    const padV = Math.max(5, Math.abs(minV) * 0.15);
    minV -= padV;
    maxV += padV;
  } else {
    const span = maxV - minV;
    minV -= span * 0.14;
    maxV += span * 0.14;
  }

  const xOf = (dateStr) => {
    const t = new Date(dateStr + "T00:00:00").getTime();
    return pad.left + ((t - minT) / (maxT - minT)) * plotW;
  };
  const yOf = (val) => pad.top + (1 - (Number(val) - minV) / (maxV - minV)) * plotH;

  // Grille horizontale (4 lignes)
  let gridLines = "";
  for (let i = 0; i <= 3; i++) {
    const ratio = i / 3;
    const val = minV + (maxV - minV) * (1 - ratio);
    const y = pad.top + ratio * plotH;
    gridLines += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="chart-grid" />
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-axis-label">${round1(val)}</text>
    `;
  }

  // Labels de dates sur l'axe X (début, milieu, fin)
  const tickTs = [minT, Math.round((minT + maxT) / 2), maxT];
  let xLabels = "";
  tickTs.forEach((ts, idx) => {
    const d = new Date(ts);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const x = pad.left + (idx / 2) * plotW;
    const anchor = idx === 0 ? "start" : idx === 2 ? "end" : "middle";
    xLabels += `<text x="${x.toFixed(1)}" y="${height - 10}" text-anchor="${anchor}" class="chart-axis-label">${formatDateFR(iso, true)}</text>`;
  });

  // Courbes & projections
  let defs = "";
  let paths = "";
  let dots = "";

  enriched.forEach((s, sIdx) => {
    const gradId = `grad-${s.id}-${sIdx}`;
    defs += `
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${s.color}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="${s.color}" stop-opacity="0.01" />
      </linearGradient>
    `;

    // Courbe réelle
    if (s.points.length >= 2) {
      const coords = s.points.map((p) => `${xOf(p.date).toFixed(1)},${yOf(p.value).toFixed(1)}`);
      const dLine = `M ${coords.join(" L ")}`;
      const firstX = xOf(s.points[0].date).toFixed(1);
      const lastX = xOf(s.points[s.points.length - 1].date).toFixed(1);
      const baseY = (pad.top + plotH).toFixed(1);
      const dArea = `${dLine} L ${lastX},${baseY} L ${firstX},${baseY} Z`;
      paths += `<path d="${dArea}" fill="url(#${gradId})" />`;
      paths += `<path d="${dLine}" fill="none" stroke="${s.color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`;
    }

    // Courbe de projection pointillée
    if (s.projection.length >= 2) {
      const pCoords = s.projection.map((p) => `${xOf(p.date).toFixed(1)},${yOf(p.value).toFixed(1)}`);
      paths += `<path d="M ${pCoords.join(" L ")}" fill="none" stroke="${s.color}" stroke-width="2" stroke-dasharray="5 5" opacity="0.72" />`;
      const targetPt = s.projection[s.projection.length - 1];
      const tx = xOf(targetPt.date);
      const ty = yOf(targetPt.value);
      dots += `
        <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.5" fill="var(--bg-card)" stroke="${s.color}" stroke-width="2" />
        <text x="${(tx - 4).toFixed(1)}" y="${Math.max(14, ty - 8).toFixed(1)}" text-anchor="end" fill="${s.color}" font-size="10" font-weight="700">Obj. ${round1(targetPt.value)}</text>
      `;
    }

    // Points réels (dernier point mis en valeur)
    s.points.forEach((p, idx) => {
      const cx = xOf(p.date);
      const cy = yOf(p.value);
      const isLast = idx === s.points.length - 1;
      dots += `
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isLast ? 5 : 3.5}"
          fill="${s.color}" stroke="var(--bg-card)" stroke-width="2">
          <title>${escapeHtml(s.name)} — ${formatDateFR(p.date, true)} : ${formatWeight(p.value, isAssisted)} (${p.reps || 1} rep)</title>
        </circle>
      `;
      if (isLast) {
        dots += `
          <text x="${cx.toFixed(1)}" y="${Math.max(14, cy - 10).toFixed(1)}" text-anchor="middle" fill="${s.color}" font-size="11" font-weight="800">${round1(p.value)}</text>
        `;
      }
    });
  });

  const legend = enriched
    .map((s) => {
      const latest = s.points[s.points.length - 1];
      const proj = s.projection[s.projection.length - 1];
      return `
        <div class="chart-legend-pill">
          <span class="dot" style="background:${s.color}"></span>
          <strong>${escapeHtml(s.name)}</strong>
          <span>${round1(latest.value)} ${escapeHtml(metricLabel)}</span>
          ${proj ? `<span class="muted">→ Obj. ${round1(proj.value)}</span>` : ""}
        </div>
      `;
    })
    .join("");

  return `
    <div class="chart-legend">${legend}</div>
    <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="Courbe de progression">
      <defs>${defs}</defs>
      ${gridLines}
      ${xLabels}
      ${paths}
      ${dots}
    </svg>
  `;
}

/**
 * Graphique en barres du volume hebdomadaire (8 dernières semaines)
 */
export function renderWeeklyVolumeSVG(weeks) {
  const width = 360;
  const height = 175;
  const pad = { top: 18, right: 12, bottom: 30, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const totals = weeks.map((w) => w.maeva + w.david + w.other);
  const maxVal = Math.max(1000, ...totals);

  if (totals.every((v) => v === 0)) {
    return `
      <div class="chart-empty">
        <p>Ton volume hebdomadaire apparaîtra ici dès ta première séance enregistrée.</p>
        <span>Chaque série (charge × reps) alimente automatiquement ce graphique.</span>
      </div>
    `;
  }

  let grid = "";
  for (let i = 0; i <= 2; i++) {
    const val = (maxVal * (2 - i)) / 2;
    const y = pad.top + (i / 2) * plotH;
    grid += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" class="chart-grid" />
      <text x="${pad.left - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="chart-axis-label">${formatVolume(val)}</text>
    `;
  }

  const slotW = plotW / weeks.length;
  const barW = Math.min(24, slotW * 0.62);
  let bars = "";

  weeks.forEach((w, idx) => {
    const x = pad.left + idx * slotW + (slotW - barW) / 2;
    const total = w.maeva + w.david + w.other;
    const hMaeva = (w.maeva / maxVal) * plotH;
    const hDavid = (w.david / maxVal) * plotH;
    const hOther = (w.other / maxVal) * plotH;
    let cursorY = pad.top + plotH;

    if (hMaeva > 0) {
      cursorY -= hMaeva;
      bars += `<rect x="${x.toFixed(1)}" y="${cursorY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hMaeva.toFixed(1)}" rx="4" fill="#fb7185"><title>Beebee 🐝 : ${formatVolume(w.maeva)}</title></rect>`;
    }
    if (hDavid > 0) {
      cursorY -= hDavid;
      bars += `<rect x="${x.toFixed(1)}" y="${cursorY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hDavid.toFixed(1)}" rx="4" fill="#38bdf8"><title>Honey 🍯 : ${formatVolume(w.david)}</title></rect>`;
    }
    if (hOther > 0) {
      cursorY -= hOther;
      bars += `<rect x="${x.toFixed(1)}" y="${cursorY.toFixed(1)}" width="${barW.toFixed(1)}" height="${hOther.toFixed(1)}" rx="4" fill="#a855f7"><title>Autre : ${formatVolume(w.other)}</title></rect>`;
    }
    if (total === 0) {
      bars += `<rect x="${x.toFixed(1)}" y="${(pad.top + plotH - 3).toFixed(1)}" width="${barW.toFixed(1)}" height="3" rx="1.5" fill="var(--border-subtle)" />`;
    }

    bars += `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 10}" text-anchor="middle" class="chart-axis-label">${w.label}</text>`;
  });

  return `
    <svg viewBox="0 0 ${width} ${height}" class="svg-chart" role="img" aria-label="Volume hebdomadaire">
      ${grid}
      ${bars}
    </svg>
  `;
}

/**
 * Barres horizontales de répartition musculaire
 */
export function renderMuscleBalanceHTML(distribution) {
  const maxVal = Math.max(1, ...distribution.items.map((i) => i.value));
  const sorted = [...distribution.items].sort((a, b) => b.value - a.value);
  return `
    <div class="muscle-bars">
      ${sorted
        .map((item) => {
          const pct = Math.round((item.value / maxVal) * 100);
          return `
            <div class="muscle-bar-row">
              <div class="muscle-bar-head">
                <span class="muscle-name"><span class="dot" style="background:${item.color}"></span>${escapeHtml(item.label)}</span>
                <span class="muscle-val">${item.value} <small>${escapeHtml(distribution.unit)}</small></span>
              </div>
              <div class="muscle-track">
                <div class="muscle-fill" style="width:${pct}%; background:${item.color}"></div>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

/**
 * Calendrier / Heatmap des 10 dernières semaines (70 jours)
 */
export function renderActivityHeatmapHTML(workouts, athleteFilter = "all") {
  const countsByDate = new Map();
  for (const w of workouts || []) {
    if (w.type === "sheet_import" || !w.date) continue;
    if (athleteFilter !== "all" && w.athleteId !== athleteFilter) continue;
    countsByDate.set(w.date, (countsByDate.get(w.date) || 0) + 1);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cells = [];
  for (let i = 69; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const c = countsByDate.get(iso) || 0;
    const level = c === 0 ? 0 : c === 1 ? 1 : 2;
    cells.push(`<div class="heat-cell lvl-${level}" title="${formatDateFR(iso)} : ${c} séance(s)"></div>`);
  }

  const totalSessions = Array.from(countsByDate.values()).reduce((a, b) => a + b, 0);
  return `
    <div class="heatmap-wrap">
      <div class="heatmap-meta">
        <span>10 dernières semaines</span>
        <strong>${totalSessions} séance${totalSessions > 1 ? "s" : ""}</strong>
      </div>
      <div class="heatmap-grid">${cells.join("")}</div>
    </div>
  `;
}
