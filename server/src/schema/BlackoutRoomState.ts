import type { GameState } from "@blackout-crew/shared";
import { ArraySchema, MapSchema, Schema, type } from "@colyseus/schema";

export class PlayerSchema extends Schema {
  @type("string") id = "";
  @type("string") name = "";
  @type("string") role = "floodlight";
  @type("boolean") isBot = false;
  @type("boolean") isHost = false;
  @type("boolean") ready = false;
  @type("boolean") connected = true;
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") aimAngle = 0;
  @type("boolean") carryingFuse = false;
  @type("number") stunTimerSec = 0;
  @type("string") interactingSubstationId = "";
}

export class BreakerPadSchema extends Schema {
  @type("string") id = "A";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") radius = 34;
  @type("string") heldByPlayerId = "";
}

export class SubstationSchema extends Schema {
  @type("string") id = "";
  @type("string") name = "";
  @type("string") kind = "standard";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") radius = 44;
  @type("string") status = "blown";
  @type("number") progress = 0;
  @type([BreakerPadSchema]) breakers = new ArraySchema<BreakerPadSchema>();
}

export class ShadowSchema extends Schema {
  @type("string") id = "";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") radius = 20;
  @type("boolean") frozen = false;
  @type("string") frozenByPlayerId = "";
}

export class PingSchema extends Schema {
  @type("string") id = "";
  @type("string") playerId = "";
  @type("string") playerName = "";
  @type("string") kind = "need_light";
  @type("number") x = 0;
  @type("number") y = 0;
  @type("number") ttlSec = 0;
}

export class StormSchema extends Schema {
  @type("number") nextSurgeInSec = 36;
  @type("number") warningSec = 0;
  @type("number") activeSec = 0;
  @type("number") surgeCount = 0;
}

export class MatchStatsSchema extends Schema {
  @type("number") elapsedSec = 0;
  @type("number") fusesInstalled = 0;
  @type("number") substationsRestored = 0;
  @type("number") dualBreakersSynced = 0;
  @type("number") shadowsFrozenSec = 0;
  @type("number") stormSurgesSurvived = 0;
}

export class BlackoutRoomState extends Schema {
  @type("string") roomCode = "";
  @type("string") phase = "lobby";
  @type("number") tick = 0;
  @type("number") elapsedSec = 0;
  @type("number") batteryPct = 100;
  @type("string") summaryJson = "";
  @type({ map: PlayerSchema }) players = new MapSchema<PlayerSchema>();
  @type([SubstationSchema]) substations = new ArraySchema<SubstationSchema>();
  @type([ShadowSchema]) shadows = new ArraySchema<ShadowSchema>();
  @type([PingSchema]) pings = new ArraySchema<PingSchema>();
  @type(StormSchema) storm = new StormSchema();
  @type(MatchStatsSchema) stats = new MatchStatsSchema();
}

export function syncGameStateToSchema(src: GameState, dst: BlackoutRoomState): void {
  dst.phase = src.phase;
  dst.tick = src.tick;
  dst.elapsedSec = Math.round(src.elapsedSec * 100) / 100;
  dst.batteryPct = Math.round(src.batteryPct * 100) / 100;

  // Sync players in-place
  for (const key of dst.players.keys()) {
    if (!src.players[key]) {
      dst.players.delete(key);
    }
  }
  for (const p of Object.values(src.players)) {
    let ps = dst.players.get(p.id);
    if (!ps) {
      ps = new PlayerSchema();
      ps.id = p.id;
      dst.players.set(p.id, ps);
    }
    ps.name = p.name;
    ps.role = p.role;
    ps.isBot = p.isBot;
    ps.isHost = p.isHost;
    ps.ready = p.ready;
    ps.connected = p.connected;
    ps.x = Math.round(p.x * 10) / 10;
    ps.y = Math.round(p.y * 10) / 10;
    ps.aimAngle = Math.round(p.aimAngle * 1000) / 1000;
    ps.carryingFuse = p.carryingFuse;
    ps.stunTimerSec = Math.round(p.stunTimerSec * 100) / 100;
    ps.interactingSubstationId = p.interactingSubstationId ?? "";
  }

  // Sync substations
  while (dst.substations.length > src.substations.length) {
    dst.substations.pop();
  }
  src.substations.forEach((sub, idx) => {
    let ss = dst.substations[idx];
    if (!ss) {
      ss = new SubstationSchema();
      dst.substations.push(ss);
    }
    ss.id = sub.id;
    ss.name = sub.name;
    ss.kind = sub.kind;
    ss.x = sub.x;
    ss.y = sub.y;
    ss.radius = sub.radius;
    ss.status = sub.status;
    ss.progress = Math.round(sub.progress * 10) / 10;

    const srcBreakers = sub.breakers ?? [];
    while (ss.breakers.length > srcBreakers.length) {
      ss.breakers.pop();
    }
    srcBreakers.forEach((pad, bIdx) => {
      let bs = ss.breakers[bIdx];
      if (!bs) {
        bs = new BreakerPadSchema();
        ss.breakers.push(bs);
      }
      bs.id = pad.id;
      bs.x = pad.x;
      bs.y = pad.y;
      bs.radius = pad.radius;
      bs.heldByPlayerId = pad.heldByPlayerId ?? "";
    });
  });

  // Sync shadows
  while (dst.shadows.length > src.shadows.length) {
    dst.shadows.pop();
  }
  src.shadows.forEach((sh, idx) => {
    let shs = dst.shadows[idx];
    if (!shs) {
      shs = new ShadowSchema();
      dst.shadows.push(shs);
    }
    shs.id = sh.id;
    shs.x = Math.round(sh.x * 10) / 10;
    shs.y = Math.round(sh.y * 10) / 10;
    shs.radius = sh.radius;
    shs.frozen = sh.frozen;
    shs.frozenByPlayerId = sh.frozenByPlayerId ?? "";
  });

  // Sync pings
  while (dst.pings.length > src.pings.length) {
    dst.pings.pop();
  }
  src.pings.forEach((pg, idx) => {
    let pgs = dst.pings[idx];
    if (!pgs) {
      pgs = new PingSchema();
      dst.pings.push(pgs);
    }
    pgs.id = pg.id;
    pgs.playerId = pg.playerId;
    pgs.playerName = pg.playerName;
    pgs.kind = pg.kind;
    pgs.x = Math.round(pg.x * 10) / 10;
    pgs.y = Math.round(pg.y * 10) / 10;
    pgs.ttlSec = Math.round(pg.ttlSec * 100) / 100;
  });

  // Sync storm & stats
  dst.storm.nextSurgeInSec = Math.round(src.storm.nextSurgeInSec * 10) / 10;
  dst.storm.warningSec = Math.round(src.storm.warningSec * 10) / 10;
  dst.storm.activeSec = Math.round(src.storm.activeSec * 10) / 10;
  dst.storm.surgeCount = src.storm.surgeCount;

  dst.stats.elapsedSec = Math.round(src.stats.elapsedSec * 10) / 10;
  dst.stats.fusesInstalled = src.stats.fusesInstalled;
  dst.stats.substationsRestored = src.stats.substationsRestored;
  dst.stats.dualBreakersSynced = src.stats.dualBreakersSynced;
  dst.stats.shadowsFrozenSec = Math.round(src.stats.shadowsFrozenSec * 10) / 10;
  dst.stats.stormSurgesSurvived = src.stats.stormSurgesSurvived;
}
