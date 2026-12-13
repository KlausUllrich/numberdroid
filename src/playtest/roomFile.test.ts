import { describe, expect, it } from "vitest";
import { FLOORS } from "../game/floors";
import { createFloorState, pointWalkable } from "../game/save";
import { asPlaytestFloor, readRoomFile, startingCell } from "./roomFile";

const manifest = {
  name: "Küche", version: 7, fingerprint: "e".repeat(64), width: 5, height: 3,
  collision: [". ...", " #.#.", "  ..."],
};

// Chunk structure for the file reader. Actual image decoding is checked in the browser walkthrough.
function sample(data: unknown, pixels = 320, animated = false) {
  const json = new TextEncoder().encode(JSON.stringify(data));
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, json.length, true);
  const png = new DataView(new ArrayBuffer(57));
  [0x89504e47, 0x0d0a1a0a, 13, 0x49484452, pixels, 192].forEach((value, i) => png.setUint32(i * 4, value));
  png.setUint32(37, animated ? 0x6163544c : 0x49444154);
  png.setUint32(49, 0x49454e44);
  return new Blob(["SFRM0001", size, json, png]);
}

describe("SceneFoundry local playtest", () => {
  it("uses the largest walkable area, preserving holes, blocked cells and the outer boundary", async () => {
    const { room, png } = await readRoomFile(sample(manifest));
    expect(png.type).toBe("image/png");
    expect(room.name).toBe("Küche");
    const start = startingCell(room);
    expect(start).toEqual({ x: 2, y: 1 });
    const floor = asPlaytestFloor(room, "blob:test", start);
    const run = createFloorState(floor, 1);
    FLOORS[floor.id] = floor;
    try {
      expect(pointWalkable(run.x, run.y, floor.id)).toBe(true);
      expect(pointWalkable(130, 96, floor.id)).toBe(false);
      expect(pointWalkable(96, 32, floor.id)).toBe(false);
      expect(pointWalkable(224, 96, floor.id)).toBe(false);
      expect(pointWalkable(310, 160, floor.id)).toBe(false);
      expect(pointWalkable(224, 160, floor.id)).toBe(true);
    } finally { delete FLOORS[floor.id]; }
  });
  it("does not accept URLs, malformed collision grids, oversize rooms or nonstatic PNGs", async () => {
    for (const file of [
      sample({ ...manifest, url: "https://example.invalid" }),
      sample({ ...manifest, width: 65 }),
      sample({ ...manifest, collision: ["..", "..", ".."] }),
      sample({ ...manifest, collision: ["..X..", ".....", "....."] }),
      sample({ ...manifest, collision: ["#####", "#####", "#####"] }),
      sample(manifest, 300), sample(manifest, 320, true),
      new Blob([sample(manifest), "trailing bytes"]),
      new Blob(["SFRM0001"]),
    ]) await expect(readRoomFile(file)).rejects.toThrow();
  });
});
