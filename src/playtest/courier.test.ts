import { describe, expect, it } from "vitest";
import { atTarget, charged, planDelivery, route } from "./courier";
import { startingCell } from "./roomFile";

function layout(...collision: string[]) {
  return { collision, name: "Test", version: 1, fingerprint: "a".repeat(64), width: collision[0].length, height: collision.length };
}

describe("Courier mission in a saved room", () => {
  it("finds the farthest reachable cell after a detour, ignoring outside cells and islands", () => {
    const room = layout(".#.. .", ".#.##.", "... ..");
    const start = { x: 0, y: 0 };
    const plan = planDelivery(room, start)!;
    expect(plan.pickup).toEqual({ x: 3, y: 0 });
    const path = route(room, start, plan.pickup);
    expect(path).toHaveLength(8);
    expect(route(room, plan.pickup, start)).toEqual([...path].reverse());
    expect(route(room, start, { x: 5, y: 0 })).toEqual([]);
    expect(route(room, start, { x: 4, y: 0 })).toEqual([]);
    expect(route(room, start, { x: room.width, y: 0 })).toEqual([]);
  });
  it("offers free driving only for isolated cells, even across a diagonal", () => {
    expect(planDelivery(layout(".#", "#."), { x: 0, y: 0 })).toBeNull();
    expect(planDelivery(layout("..#."), { x: 3, y: 0 })).toBeNull();
  });
  it("respects the selected starting cell, including narrow and maximum rooms", () => {
    const hall = layout("....");
    expect(planDelivery(hall, { x: 3, y: 0 })!.pickup).toEqual({ x: 0, y: 0 });
    const room = layout(...Array(64).fill(".".repeat(64)));
    const trip = planDelivery(room, startingCell(room))!;
    expect(route(room, trip.pickup, trip.start).length).toBeGreaterThan(64);
    expect(atTarget({ x: 63.99, y: 32 }, { x: 1, y: 0 })).toBe(false);
    expect(atTarget({ x: 64, y: 32 }, { x: 1, y: 0 })).toBe(true);
  });
  it("always has one solution among the available numbers", () => {
    for (let size = 2; size <= 64; size++) {
      const plan = planDelivery(layout(".".repeat(size)), { x: 0, y: 0 })!;
      const answers = [1,2,3,4,5,6,7,8,9].filter(n => charged(plan.charge, n));
      expect(answers).toEqual([10 - plan.charge]);
    }
  });
});
