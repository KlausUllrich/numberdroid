import { canAppend, COLS, pathResult, rewardForLength, type Grid, type Pick } from "../../duel/duelEngine";
import type { FloorActionDefinition, FloorDefinition, MetaState } from "../../game/types";
import { createPrologueFloor } from "../mission";

// A practice panel, before the first competitive duel. The same numbers
// stay in place while the player learns to build and bend a chain.
export const panel: Grid = [
  [2, 3, 5, 2, 1],
  [1, 3, 4, 1, 2],
  [2, 1, 3, 1, 3],
  [4, 3, 2, 1, 1],
  [3, 1, 1, 2, 4],
  [1, 4, 2, 3, 5],
].map((row, r) => row.map((value, col) => ({ id: r * COLS + col, value })));

export const tasks = {
  lift: { count: 2, target: 5, next: "cargo" },
  cargo: { count: 3, target: 8, next: "refuse" },
  sentry: { count: 5, target: 10, next: "transfer" },
} as const;
export type Task = keyof typeof tasks;

export function checkChain(task: Task, chain: Pick[]) {
  if (chain.length !== tasks[task].count) return false;
  for (const [i, cell] of chain.entries()) {
    if (!panel[cell.row]?.[cell.col] || !canAppend(chain.slice(0, i), cell)) return false;
  }
  if (task === "sentry" && !rewardForLength(chain.length).instant) return false;
  return pathResult(chain, panel, "add-easy") === tasks[task].target;
}

export const scoutKey = { keyId: "scout-entry", label: "Tor zum Peilgerät" };
export const beacon: FloorActionDefinition = {
  id: "trace-signal", kind: "deck-console", x: 1184, y: 320,
  label: "Peilgerät", prompt: "Signal orten", completionLabel: "Signal gefunden",
};

// The scout is stationed in the hall. Its own clearance opens the existing
// PRIMUS gate, even though Kayo has disabled the family card at this post.
export function createScoutFloor(): FloorDefinition {
  const floor = createPrologueFloor();
  return {
    ...floor, id: "prologue-scout",
    doors: floor.doors.map(door => door.keyId ? { ...door, keyId: scoutKey.keyId } : door),
    pickups: [], script: undefined, actions: [beacon],
    objectives: { default: "Fahr zum Peilgerät", afterEnergy: "Fahr zum Peilgerät" },
  };
}

export function enterScout(previous: MetaState): MetaState {
  return {
    ...previous, currentBody: "sentry", currentDeckSize: "standard",
    accessKeyIds: [...previous.accessKeyIds, scoutKey.keyId],
    x: 576, y: 320, facing: 90,
  };
}

export function scoutHint({ x, y }: MetaState) {
  if (Math.hypot(x - beacon.x, y - beacon.y) < 118) return "Signal orten";
  if (x < 512 || y > 640) return "Mit „Zum Tor“ findest du zurück";
  if (y < 288) return "↓ Fahr etwas nach unten";
  if (y > 352) return "↑ Fahr etwas nach oben";
  if (x < 710) return "→ Durch das Tor rechts";
  return x < beacon.x ? "→ Zum Peilgerät" : "← Zum Peilgerät";
}
