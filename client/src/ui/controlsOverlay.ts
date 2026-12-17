import { ROLE_SPECS, ROLES } from "@blackout-crew/shared";

export function renderControlsOverlayHtml(visible: boolean): string {
  if (!visible) return "";
  return `
    <div class="modal-backdrop" id="controls-backdrop">
      <section class="help-card">
        <header class="help-header">
          <h2>Controls & Cooperative Guide</h2>
          <button id="btn-close-help" class="btn btn-small btn-ghost">✕ Close</button>
        </header>

        <div class="help-grid">
          <div>
            <h3>Controls</h3>
            <ul class="help-list">
              <li><kbd>WASD</kbd> or <kbd>Arrow Keys</kbd> — Move through streets</li>
              <li><kbd>Mouse</kbd> — Aim flashlight / floodlight cone</li>
              <li><kbd>E</kbd> or <kbd>Space</kbd> — Pick up fuse, wire substation, or hold dual-breaker switch</li>
              <li><kbd>Q</kbd> or <kbd>Right-Click</kbd> — Contextual team ping (bots also respond!)</li>
              <li><kbd>H</kbd> — Toggle this help card</li>
            </ul>
          </div>

          <div>
            <h3>How to Win Together</h3>
            <ul class="help-list">
              <li><strong>Standard Substations (3):</strong> Grab a yellow Fuse at a Fuse Depot, install it, then hold <kbd>E</kbd> to wire to 100%.</li>
              <li><strong>Dual-Breaker Substations (2):</strong> Require <strong>two players</strong> holding Switch <strong>A</strong> and Switch <strong>B</strong> simultaneously!</li>
              <li><strong>Shadow Cover:</strong> Shadows interrupt wiring in the dark — <strong>Floodlight</strong> beams freeze shadows solid!</li>
            </ul>
          </div>
        </div>

        <div class="help-roles">
          ${ROLES.map(
            (r) => `
            <div class="mini-role role-${r}">
              <strong>${ROLE_SPECS[r].label}</strong>
              <span>${ROLE_SPECS[r].tagline}</span>
            </div>`,
          ).join("")}
        </div>
      </section>
    </div>
  `;
}
