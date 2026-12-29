import { test } from "node:test";
import assert from "node:assert/strict";
import { free, route, obstacles } from "../src/walk/path.ts";
const blocks = obstacles([
  { kind: "door", x: -4.45, z: -5.1 },
  { kind: "desk", x: 0, z: -4.65 },
  { kind: "art", x: 0, z: -0.65 },
  { kind: "art", x: -4, z: 0.4 },
  { kind: "art", x: 4, z: 0.4 },
]);
const start = { x: 0, z: 3.55 };
test("room boundaries and plinths block movement, door stays reachable", () => {
  assert.equal(free({ x: 0, z: -0.5 }, blocks), false);
  assert.equal(free({ x: 0, z: -5 }, blocks), false);
  assert.equal(free({ x: 7, z: 1 }, blocks), false);
  assert.equal(free({ x: -4.45, z: -5.1 }, blocks), true);
  assert.deepEqual(route(start, { x: 0, z: -0.5 }, blocks), []);
});
test("tapping the curator desk detours around art and stops in front of it", () => {
  const desk = { x: 0, z: -3.22 };
  const steps = route(start, desk, blocks);
  assert.ok(steps.length > 1);
  assert.deepEqual(steps.at(-1), desk);
  let a = start;
  for (const b of steps) {
    for (let i = 0; i <= 100; i++) {
      assert.ok(
        free(
          {
            x: a.x + ((b.x - a.x) * i) / 100,
            z: a.z + ((b.z - a.z) * i) / 100,
          },
          blocks,
        ),
      );
    }
    a = b;
  }
});
