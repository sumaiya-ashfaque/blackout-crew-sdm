import { ROLE_SPECS, type MissionSummary } from "@blackout-crew/shared";
import { formatMissionTime } from "./hud.js";

function esc(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderEndgameHtml(
  summary: MissionSummary | null,
  phase: "victory" | "defeat",
): string {
  const won = phase === "victory";
  return `
    <div class="modal-backdrop">
      <section class="endgame-card ${won ? "victory" : "defeat"}">
        <span class="endgame-badge">${won ? "MISSION ACCOMPLISHED" : "GRID COLLAPSE"}</span>
        <h1>${won ? "⚡ CITY POWER RESTORED!" : "🌑 TOTAL BLACKOUT"}</h1>
        <p class="endgame-sub">
          ${
            won
              ? "Your crew stabilized all five substations before the backup reserve failed."
              : "The city backup battery drained before all five substations came online."
          }
        </p>

        ${
          summary
            ? `
          <div class="debrief-stats">
            <div class="stat-tile"><span>Grade</span><strong class="grade-${summary.grade}">${summary.grade}</strong></div>
            <div class="stat-tile"><span>Substations</span><strong>${summary.substationsRestored}/${summary.totalSubstations}</strong></div>
            <div class="stat-tile"><span>Battery Left</span><strong>${Math.round(summary.batteryPct)}%</strong></div>
            <div class="stat-tile"><span>Time</span><strong>${formatMissionTime(summary.elapsedSec)}</strong></div>
            <div class="stat-tile"><span>Fuses Installed</span><strong>${summary.fusesInstalled}</strong></div>
            <div class="stat-tile"><span>Dual Breakers</span><strong>${summary.dualBreakersSynced}</strong></div>
            <div class="stat-tile"><span>Shadows Frozen</span><strong>${summary.shadowsFrozenSec.toFixed(1)}s</strong></div>
            <div class="stat-tile"><span>Surges Survived</span><strong>${summary.stormSurgesSurvived}</strong></div>
          </div>

          <div class="crew-debrief">
            <h3>Crew Contributions</h3>
            <ul>
              ${summary.crew
                .map(
                  (c) => `
                <li>
                  <span><strong>${esc(c.name)}</strong> ${c.isBot ? '<span class="tag tag-bot">BOT</span>' : ""} · ${esc(ROLE_SPECS[c.role].label)}</span>
                  <span class="crew-metrics">Fuses: ${c.fusesDelivered} · Wire: ${c.wiringContribSec.toFixed(0)}s · Froze: ${c.shadowsFrozenSec.toFixed(0)}s · Breakers: ${c.breakersSynced}</span>
                </li>`,
                )
                .join("")}
            </ul>
          </div>
        `
            : ""
        }

        <div class="endgame-actions">
          <button id="btn-play-again" class="btn btn-primary">⚡ Play Again</button>
          <button id="btn-return-lobby" class="btn btn-secondary">Change Roles / Bots</button>
          <button id="btn-endgame-leave" class="btn btn-ghost">Leave Room</button>
        </div>
      </section>
    </div>
  `;
}
