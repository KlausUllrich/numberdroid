import type { Point } from "../game/types";
import { CELL, type RoomManifest } from "./roomFile";

export interface Delivery {
  start: Point;
  pickup: Point;
  charge: number;
  room: RoomManifest;
}

// Numberdroid decides where the mission starts and ends. The editor supplies
// grid geometry only. Distances count walkable steps, not diagonal shortcuts.
export function route(room: RoomManifest, start: Point, end?: Point): Point[] {
  const { width, height, collision } = room;
  if (collision[start.y]?.[start.x] !== ".") return [];
  const first = start.y * width + start.x;
  const queue = [first];
  const parent = new Int32Array(width * height).fill(-1);
  parent[first] = first;
  for (const cell of queue) {
    const x = cell % width, y = Math.floor(cell / width);
    if (end && end.x === x && end.y === y) break;
    for (const [col, row] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
      const next = row * width + col;
      if (collision[row]?.[col] !== "." || parent[next] !== -1) continue;
      parent[next] = cell;
      queue.push(next);
    }
  }
  if (end && collision[end.y]?.[end.x] !== ".") return [];
  let at = end ? end.y * width + end.x : queue[queue.length - 1];
  if (parent[at] === -1) return [];
  const path = [];
  while (at !== first) {
    path.push({ x: at % width, y: Math.floor(at / width) });
    at = parent[at];
  }
  return [...path, start].reverse();
}

export function planDelivery(room: RoomManifest, start: Point): Delivery | null {
  const path = route(room, start);
  if (path.length < 2) return null;
  return { start, pickup: path[path.length - 1], room, charge: 2 + (path.length * 3 + room.version % 7) % 7 };
}

export function playerCell({ x, y }: Point): Point {
  return { x: Math.floor(x / CELL), y: Math.floor(y / CELL) };
}

export function atTarget(player: Point, target: Point) {
  const here = playerCell(player);
  return here.x === target.x && here.y === target.y;
}

export function charged(charge: number, addition: number) {
  return Number.isInteger(addition) && addition >= 1 && addition <= 9 && charge + addition === 10;
}
