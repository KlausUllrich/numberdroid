import type { FloorDefinition, Point, Rect } from "../game/types";

export const CELL = 64;
const HEADER = 12;
const FILE_LIMIT = 32 * 1024 * 1024;
const MANIFEST_LIMIT = 32768;

export interface RoomManifest {
  name: string;
  version: number;
  fingerprint: string;
  width: number;
  height: number;
  collision: string[];
}

function invalid(): never {
  throw new Error("Die Raumdatei ist beschädigt oder hat ein unbekanntes Format. Exportiere sie erneut in SceneFoundry.");
}

function parseManifest(bytes: Uint8Array): RoomManifest {
  let value;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return invalid();
  }
  if (!value || typeof value !== "object" || Object.keys(value).length !== 6) invalid();
  const { name, version, fingerprint, width, height, collision } = value;
  if (typeof name !== "string" || !name.trim() || name.length > 256 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(name)
      || !Number.isSafeInteger(version) || version < 1
      || typeof fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(fingerprint)
      || !Number.isInteger(width) || width < 1 || width > 64
      || !Number.isInteger(height) || height < 1 || height > 64
      || !Array.isArray(collision) || collision.length !== height
      || !collision.every(row => typeof row === "string" && row.length === width && /^[.# ]+$/.test(row))) invalid();
  if (!collision.some(row => row.includes("."))) throw new Error("PICO braucht mindestens ein freies Feld zum Starten.");
  return { name, version, fingerprint, width, height, collision };
}

// Only accept static, bounded PNGs. Never interpret filenames, URLs or markup from a room.
function checkPng(data: DataView, room: RoomManifest) {
  if (data.byteLength < 45 || data.getUint32(0) !== 0x89504e47 || data.getUint32(4) !== 0x0d0a1a0a
      || data.getUint32(8) !== 13 || data.getUint32(12) !== 0x49484452
      || data.getUint32(16) !== room.width * CELL || data.getUint32(20) !== room.height * CELL) invalid();
  let image = false;
  for (let offset = 33, n = 0; offset + 12 <= data.byteLength && n < 8192; n++) {
    const size = data.getUint32(offset);
    const type = data.getUint32(offset + 4);
    if (type === 0x49484452 || type === 0x6163544c) invalid(); // duplicate IHDR or animated PNG
    offset += size + 12;
    if (type === 0x49444154) image = true;
    if (type === 0x49454e44 && image && size === 0 && offset === data.byteLength) return;
  }
  invalid();
}

export async function readRoomFile(file: Blob) {
  if (file.size > FILE_LIMIT) throw new Error("Die Raumdatei darf höchstens 32 MB groß sein.");
  if (file.size <= HEADER) invalid();
  const bytes = await file.arrayBuffer();
  const length = new DataView(bytes).getUint32(8, true);
  if (new TextDecoder().decode(new Uint8Array(bytes, 0, 8)) !== "SFRM0001"
      || length > MANIFEST_LIMIT || HEADER + length >= bytes.byteLength) invalid();
  const room = parseManifest(new Uint8Array(bytes, HEADER, length));
  checkPng(new DataView(bytes, HEADER + length), room);
  return { room, png: file.slice(HEADER + length, file.size, "image/png") };
}

// Prefer the largest connected region even if an isolated free cell comes first.
export function startingCell(room: RoomManifest): Point {
  const { width, height, collision } = room;
  const visited = new Uint8Array(width * height);
  let largest: Point[] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (visited[y * width + x] || collision[y][x] !== ".") continue;
    const queue = [{ x, y }];
    visited[y * width + x] = 1;
    for (const point of queue) {
      for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const col = point.x + dx, row = point.y + dy, index = row * width + col;
        if (collision[row]?.[col] !== "." || visited[index]) continue;
        visited[index] = 1;
        queue.push({ x: col, y: row });
      }
    }
    if (queue.length > largest.length) largest = queue;
  }
  const score = (p: Point) => Math.abs(p.x + 0.5 - width / 5) + Math.abs(p.y + 0.5 - height / 2);
  return largest.reduce((best, p) => score(p) < score(best) ? p : best);
}

export function asPlaytestFloor(room: RoomManifest, image: string, start: Point): FloorDefinition {
  if (room.collision[start.y]?.[start.x] !== ".") invalid();
  const width = room.width * CELL, height = room.height * CELL;
  const obstacles: Rect[] = [];
  room.collision.forEach((row, y) => {
    for (const run of row.matchAll(/[# ]+/g)) {
      obstacles.push({ x: run.index! * CELL, y: y * CELL, w: run[0].length * CELL, h: CELL });
    }
  });
  return {
    id: "studio-room", name: room.name, subtitle: `SCENEFOUNDRY · V${room.version}`,
    width, height, visual: { kind: "image", asset: image },
    start: { x: (start.x + .5) * CELL, y: (start.y + .5) * CELL, facing: 90, bodyId: "pico", metaEnergy: 0 },
    objectives: { default: "Erkunde den Raum mit PICO-3", afterEnergy: "" },
    walkable: [{ x: 0, y: 0, w: width, h: height }], obstacles,
    rooms: [], doors: [], pickups: [], actions: [], energyStations: [], encounters: [],
  };
}
