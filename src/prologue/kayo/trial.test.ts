import { describe, expect, it } from "vitest";
import { COLS, findCombinations, MODE_INFO, ROWS } from "../../duel/duelEngine";
import { FLOORS } from "../../game/floors";
import { createFloorState, pointWalkable } from "../../game/save";
import { blockedByClosedDoor, nextAutomaticDoorIds } from "../../meta/doorRuntime";
import { createPrologueFloor } from "../mission";
import { beacon, checkChain, createScoutFloor, enterScout, panel, scoutHint, scoutKey, tasks } from "./trial";

describe("Kayo's test", () => {
  it.each(["lift", "cargo", "sentry"] as const)("accepts every matching %s chain in both directions", task => {
    const { count, target } = tasks[task];
    expect(panel).toHaveLength(ROWS);
    for (const row of panel) expect(row).toHaveLength(COLS);
    const solutions = findCombinations(panel, { ...MODE_INFO["add-easy"], target });
    expect(solutions.filter(path => path.length === count).length).toBeGreaterThan(1);
    for (const path of solutions) {
      expect(checkChain(task, path)).toBe(path.length === count);
      expect(checkChain(task, [...path].reverse())).toBe(path.length === count);
    }
  });

  it("rejects wrong sums, diagonal hops, repeated cells and out-of-bounds picks", () => {
    const a = { row: 0, col: 0 };
    const b = { row: 0, col: 1 };
    expect(checkChain("lift", [a, { row: 1, col: 0 }])).toBe(false);
    expect(checkChain("lift", [a, { row: 1, col: 1 }])).toBe(false);
    expect(checkChain("cargo", [b, a, b])).toBe(false);
    expect(checkChain("lift", [a, { row: -1, col: 0 }])).toBe(false);
  });

  it("grants the scout passage through the gate and a clear route to the signal", () => {
    const floor = createScoutFloor();
    expect(FLOORS[floor.id]).toBeUndefined();
    FLOORS[floor.id] = floor;
    try {
      const pico = createFloorState(floor, 1);
      const scout = enterScout(pico);
      expect(pico.currentBody).toBe("pico");
      expect(scout.currentBody).toBe("sentry");
      expect(scout.accessKeyIds).toContain(scoutKey.keyId);
      const door = floor.doors.find(d => d.keyId === scoutKey.keyId)!;
      const gate = { x: door.x + door.w / 2, y: door.y + door.h / 2 };
      const closed = nextAutomaticDoorIds(floor, { ...pico, ...gate }, new Set());
      expect(blockedByClosedDoor(floor, closed, gate.x, gate.y)).toBe(true);
      expect(createPrologueFloor().doors.find(d => d.id === door.id)?.keyId).not.toBe(scoutKey.keyId);
      expect(scoutHint(scout)).toMatch(/^→/);
      expect(scout.y).toBe(beacon.y);
      let doors = new Set<string>();
      for (let x = scout.x; x <= beacon.x; x += 4) {
        doors = nextAutomaticDoorIds(floor, { ...scout, x }, doors);
        expect(pointWalkable(x, scout.y, floor.id), `blocked at ${x}`).toBe(true);
        expect(blockedByClosedDoor(floor, doors, x, scout.y)).toBe(false);
      }
      expect(scoutHint({ ...scout, x: beacon.x })).toBe(beacon.prompt);
    } finally {
      delete FLOORS[floor.id];
    }
  });
});
