import { describe, expect, it } from "vitest";
import { computeRoleBalanceHint, renderLandingHtml, renderRoomLobbyHtml } from "./lobby.js";

describe("lobby role-balance hints", () => {
  it("prompts for bots or teammates when crew is below MIN_PLAYERS", () => {
    const res = computeRoleBalanceHint([
      {
        id: "p1",
        name: "Ada",
        role: "floodlight",
        isBot: false,
        isHost: true,
        ready: true,
        connected: true,
      },
    ]);
    expect(res.balanced).toBe(false);
    expect(res.message).toMatch(/Add Bot/i);
  });

  it("warns if crew lacks a Floodlight and confirms balanced crews", () => {
    const noLight = computeRoleBalanceHint([
      {
        id: "p1",
        name: "Ada",
        role: "electrician",
        isBot: false,
        isHost: true,
        ready: true,
        connected: true,
      },
      {
        id: "p2",
        name: "Ben",
        role: "electrician",
        isBot: true,
        isHost: false,
        ready: true,
        connected: true,
      },
    ]);
    expect(noLight.balanced).toBe(false);
    expect(noLight.message).toMatch(/Floodlight/i);

    const balanced = computeRoleBalanceHint([
      {
        id: "p1",
        name: "Ada",
        role: "floodlight",
        isBot: false,
        isHost: true,
        ready: true,
        connected: true,
      },
      {
        id: "p2",
        name: "Ben",
        role: "electrician",
        isBot: true,
        isHost: false,
        ready: true,
        connected: true,
      },
    ]);
    expect(balanced.balanced).toBe(true);
  });

  it("renders 3-step 2-player onboarding on landing and invite/bot callout in a 1-player lobby", () => {
    const landing = renderLandingHtml({
      roomCode: null,
      localPlayerId: null,
      playerName: "Ada",
      joinCodeInput: "",
      players: [],
      statusMessage: "",
      errorMessage: "",
      copiedLink: false,
      busy: false,
    });
    expect(landing).toContain("how-to-join-steps");
    expect(landing).toContain("Invite Player 2");

    const soloLobby = renderRoomLobbyHtml({
      roomCode: "AB34CD",
      localPlayerId: "p1",
      playerName: "Ada",
      joinCodeInput: "",
      players: [
        {
          id: "p1",
          name: "Ada",
          role: "floodlight",
          isBot: false,
          isHost: true,
          ready: true,
          connected: true,
        },
      ],
      statusMessage: "",
      errorMessage: "",
      copiedLink: false,
      busy: false,
    });
    expect(soloLobby).toContain("Ready for Player 2?");
    expect(soloLobby).toContain("Copy Invite Link");
  });
});
