import type { Exhibit } from "../collection";
import { rooms, galleries, type Space } from "../../convex/rooms.ts";
export type Point = { x: number; z: number };
export type Stop = Point &
  (
    | { kind: "door"; room: Space }
    | { kind: "desk" }
    | { kind: "art"; item: Exhibit }
  );
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export function layout(room: Space, items: Exhibit[]): Stop[] {
  if (room === "Grand Hall")
    return [
      ...galleries.map((room, i) => ({
        kind: "door" as const,
        room,
        x: (i - 2) * 2.58,
        z: -5.1,
      })),
      { kind: "desk", x: -3.5, z: 0 },
      ...items
        .slice(0, 1)
        .map((item) => ({ kind: "art" as const, item, x: 3.25, z: 0 })),
    ];
  const i = room === "Vintage Wing" ? 4 : rooms.indexOf(room);
  return [
    { kind: "door", x: -4.45, z: -5.1, room: rooms[(i + 3) % 4] },
    { kind: "door", x: 4.45, z: -5.1, room: rooms[(i + 1) % 4] },
    { kind: "door", x: 0, z: -5.1, room: "Grand Hall" },
    { kind: "desk", x: -4, z: 1.5 },
    ...items.map((item, k) => ({
      kind: "art" as const,
      item,
      x: [2.5, -2.5, 4][k],
      z: k === 2 ? 1.55 : -1.55,
    })),
  ];
}
export const approach = (s: Stop) => ({
  x: s.x,
  z: s.z + (s.kind === "door" ? 0.15 : 1.43),
});

// A publication can shift an in-progress tour across a three-plinth boundary.
export function displayOffset(
  items: Exhibit[],
  fallback: number,
  focus?: string,
) {
  // A removal may leave the last section empty.
  fallback = Math.min(
    Math.max(0, fallback),
    Math.floor(Math.max(0, items.length - 1) / 3) * 3,
  );
  if (!focus) return fallback;
  const index = items.findIndex((item) => item._id === focus);
  return index < 0 ? fallback : Math.floor(index / 3) * 3;
}

// Prefer a direct arch. Every gallery also connects to the central hall.
export function nextArch(stops: Stop[], destination: Space) {
  return (
    stops.find((s) => s.kind === "door" && s.room === destination) ??
    stops.find((s) => s.kind === "door" && s.room === "Grand Hall")
  );
}
