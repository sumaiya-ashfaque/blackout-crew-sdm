import { GAME_TITLE } from "@blackout-crew/shared";
import "./styles/main.css";

const root = document.querySelector<HTMLDivElement>("#app");
if (root) {
  root.innerHTML = `
    <main class="boot-shell">
      <section class="boot-card">
        <h1>${GAME_TITLE}</h1>
        <p>Cooperative Power-Grid Survival — client workspace initialized.</p>
      </section>
    </main>
  `;
}
