import { describe, expect, it } from "vitest";
import { renderEndgameHtml } from "./endgame.js";

describe("endgame debrief modal", () => {
  it("renders victory grade, mission telemetry, crew list, and action buttons", () => {
    const html = renderEndgameHtml(
      {
        won: true,
        grade: "S",
        elapsedSec: 112,
        batteryPct: 74,
        substationsRestored: 5,
        totalSubstations: 5,
        fusesInstalled: 3,
        dualBreakersSynced: 2,
        shadowsFrozenSec: 14.5,
        stormSurgesSurvived: 2,
        crew: [
          {
            playerId: "p1",
            name: "Ada",
            role: "floodlight",
            isBot: false,
            fusesDelivered: 0,
            wiringContribSec: 2,
            shadowsFrozenSec: 14.5,
            breakersSynced: 1,
          },
          {
            playerId: "bot-1",
            name: "Spark-Bot",
            role: "electrician",
            isBot: true,
            fusesDelivered: 3,
            wiringContribSec: 18,
            shadowsFrozenSec: 0,
            breakersSynced: 1,
          },
        ],
      },
      "victory",
    );

    expect(html).toContain("CITY POWER RESTORED!");
    expect(html).toContain("grade-S");
    expect(html).toContain("5/5");
    expect(html).toContain("01:52");
    expect(html).toContain("Spark-Bot");
    expect(html).toContain("BOT");
    expect(html).toContain("btn-play-again");
    expect(html).toContain("btn-return-lobby");
  });

  it("renders defeat messaging cleanly when summary is unavailable", () => {
    const html = renderEndgameHtml(null, "defeat");
    expect(html).toContain("TOTAL BLACKOUT");
    expect(html).toContain("GRID COLLAPSE");
    expect(html).toContain("btn-play-again");
  });
});
