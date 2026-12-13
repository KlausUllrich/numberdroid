import { describe, expect, it } from "vitest";
import { FLOORS } from "../game/floors";
import { createFloorState, pointWalkable } from "../game/save";
import { advanceFloorScript } from "../game/scriptRuntime";
import { TS01_GENERATED_FLOOR } from "../levelgen/generatedTs01Preview";
import { blockedByClosedDoor, nextAutomaticDoorIds } from "../meta/doorRuntime";
import {
  activeConsole, activeLeg, advance, checkFrequency, checkMotor, createPrologueFloor,
  direction, legs, replayAssignment, startChapter, storyStep, type Mission,
} from "./mission";

describe("Transfer ship prologue", () => {
  it("can start each chapter without a profile or carrying the previous run's choices", () => {
    const floor = createPrologueFloor();
    const fresh = startChapter(floor, 1);
    const duty = startChapter(floor, 2);
    const call = startChapter(floor, 3);
    expect(storyStep(fresh)).toBe("transfer");
    expect(fresh.meta.accessKeyIds).toEqual([]);
    expect(storyStep(duty)).toBe("assignment");
    expect(advance(duty).meta.scriptState.doorStates[floor.doors.find(d => d.keyId)!.id]).toBe("locked");
    expect(storyStep(call)).toBe("kayo");
    expect(replayAssignment(call)).toEqual(duty);
    expect(startChapter(floor, 1)).toEqual(fresh);
  });

  it("isolates the peaceful scene from the generated preview", () => {
    const original = structuredClone(TS01_GENERATED_FLOOR);
    const floor = createPrologueFloor();
    expect(FLOORS[floor.id]).toBeUndefined();
    expect(floor.encounters).toEqual([]);
    expect(floor.script?.stagedActors).toEqual([]);
    expect(floor.start.bodyId).toBe("pico");
    expect(TS01_GENERATED_FLOOR).toEqual(original);
  });

  it("offers walkable routes and opens the gate for the card and quiet mode", () => {
    const floor = createPrologueFloor();
    FLOORS[floor.id] = floor;
    try {
      const start = createFloorState(floor, 1);
      expect(storyStep({ stage: "table", meta: start, lampChecked: false })).toBeNull();
      const door = floor.doors.find(d => d.keyId)!;
      const gate = { x: door.x + door.w / 2, y: door.y + door.h / 2 };
      const locked = nextAutomaticDoorIds(floor, { ...start, ...gate }, new Set());
      expect(blockedByClosedDoor(floor, locked, gate.x, gate.y)).toBe(true);
      const [card] = floor.pickups;
      const { state: withCard } = advanceFloorScript(floor, start, {
        ...start, collectedPickupIds: [card.id], accessKeyIds: [card.keyId],
      }, { interactionSourceId: card.id });
      const onDuty = advance({ stage: "assignment", meta: withCard, lampChecked: false });
      const blocked = nextAutomaticDoorIds(floor, { ...onDuty.meta, ...gate }, new Set());
      expect(blockedByClosedDoor(floor, blocked, gate.x, gate.y)).toBe(true);
      const quiet = advance({
        ...onDuty, stage: "panel", meta: { ...onDuty.meta, completedActionIds: [legs.panel.target.id] },
      });
      expect(quiet.stage).toBe("receiver");
      for (const [leg, state] of [
        [legs.table, start], [legs.radio, withCard], [legs.lamp, onDuty.meta],
        [legs.panel, onDuty.meta], [legs.receiver, quiet.meta],
      ] as const) {
        const { route } = leg;
        let doors = new Set<string>();
        for (let i = 1; i < route.length; i++) {
          const a = route[i - 1];
          const b = route[i];
          const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
          for (let j = 0; j <= count; j++) {
            const x = a.x + (b.x - a.x) * j / count;
            const y = a.y + (b.y - a.y) * j / count;
            doors = nextAutomaticDoorIds(floor, { ...state, x, y }, doors);
            expect(pointWalkable(x, y, floor.id), `blocked at ${x},${y}`).toBe(true);
            expect(blockedByClosedDoor(floor, doors, x, y)).toBe(false);
          }
        }
      }
    } finally {
      delete FLOORS[floor.id];
    }
  });

  it.each([true, false])("keeps the light decision (%s) until Kayo and resets it for replay", checked => {
    const floor = createPrologueFloor();
    let mission: Mission = { stage: "transfer", meta: createFloorState(floor, 1), lampChecked: false };
    mission = advance(mission);
    expect(mission.stage).toBe("table");
    mission.meta.collectedPickupIds = [legs.table.target.id];
    mission = advance(mission);
    for (const step of ["tune", "choice", "quiet", "recording"]) {
      expect(storyStep(mission)).toBeNull();
      expect(advance(mission)).toBe(mission);
      const console = activeConsole(activeLeg(mission.stage));
      const completedActionIds = [...mission.meta.completedActionIds, console.id];
      mission = { ...mission, meta: { ...mission.meta, completedActionIds } };
      expect(storyStep(mission)).toBe(step);
      mission = advance(mission, checked);
      if (step === "tune") {
        expect(storyStep(mission)).toBe("message");
        mission = advance(mission);
        expect(storyStep(mission)).toBe("assignment");
        mission = advance(mission);
      }
    }
    expect(storyStep(mission)).toBe("kayo");
    expect(mission.lampChecked).toBe(checked);
    expect(mission.meta.currentBody).toBe("pico");
    const replay = replayAssignment(mission);
    expect(storyStep(replay)).toBe("assignment");
    expect(replay.lampChecked).toBe(false);
    expect(replay.meta.completedActionIds).toEqual([legs.radio.target.id]);
    expect(advance(replay).stage).toBe("lamp");
  });

  it("guides detours back from the bathroom, behind the table and past the radio", () => {
    expect(direction({ x: 475, y: 599 }, legs.table)).toMatch(/^←/);
    expect(direction({ x: 416, y: 599 }, legs.radio)).toMatch(/^↑/);
    expect(direction({ x: 87, y: 500 }, legs.table)).toMatch(/^→/);
    expect(direction({ x: 1200, y: 320 }, legs.radio)).toMatch(/^←/);
    expect(direction({ x: 1216, y: 160 }, legs.panel)).toMatch(/^↓/);
    expect(direction({ x: 830, y: 320 }, legs.receiver)).toMatch(/^←/);
    expect(direction({ x: 600, y: 320 }, legs.receiver)).toMatch(/^↓/);
  });

  it("accepts either order of the correct pair and rejects other signals", () => {
    expect(checkFrequency([3, 4])).toBe(true);
    expect(checkFrequency([4, 3])).toBe(true);
    for (const input of [[], [3], [3, 2], [6, 1], [4, 3, 2]]) {
      expect(checkFrequency(input)).toBe(false);
    }
  });

  it("requires the motor to match the gate, including rejecting a quieter setting", () => {
    expect(checkMotor(6)).toBe(true);
    for (const setting of [0, 4, 5, 7, 9]) expect(checkMotor(setting)).toBe(false);
  });
});
