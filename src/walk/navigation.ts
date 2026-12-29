import type { Exhibit } from "../collection";
import { rooms, type Room } from "../../convex/rooms";
export type Point = { x: number; z: number };
export type Stop = Point &
  (
    | { kind: "door"; room: Room }
    | { kind: "desk" }
    | { kind: "art"; item: Exhibit }
  );
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export function layout(room: Room, items: Exhibit[]): Stop[] {
  const i = rooms.indexOf(room);
  return [
    { kind: "door", x: -4.45, z: -5.1, room: rooms[(i + 3) % 4] },
    { kind: "door", x: 4.45, z: -5.1, room: rooms[(i + 1) % 4] },
    { kind: "desk", x: 0, z: -4.65 },
    ...items.map((item, k) => ({
      kind: "art" as const,
      item,
      x: [0, -4, 4][k],
      z: k === 0 ? -0.65 : 0.4,
    })),
  ];
}
export const approach = (s: Stop) => ({
  x: s.x,
  z: s.z + (s.kind === "door" ? 0.15 : 1.43),
});
