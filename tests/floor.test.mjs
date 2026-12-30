import { test } from "node:test";
import assert from "node:assert/strict";
import { rooms, galleries, eraOf } from "../convex/rooms.ts";
import { layout, displayOffset } from "../src/walk/navigation.ts";
import { Controls } from "../src/walk/controls.ts";
import { obstacles, free } from "../src/walk/path.ts";

const exhibits = [{ _id: "one" }, { _id: "two" }, { _id: "three" }];
test("the hall connects to every room and each has a return route", () => {
  const doors = layout("Grand Hall", exhibits).filter((s) => s.kind === "door");
  assert.deepEqual(
    doors.map((s) => s.room),
    galleries,
  );
  for (const room of galleries)
    assert.ok(layout(room, exhibits).some((s) => s.room === "Grand Hall"));
});
for (const room of ["Grand Hall", ...galleries]) {
  test(
    room + " has a clear centre aisle and reachable map destinations",
    () => {
      const stops = layout(room, exhibits);
      const blocks = obstacles(stops);
      for (let z = -5; z < 4; z += 0.2) assert.ok(free({ x: 0, z }, blocks));
      stops.forEach((stop, i) => {
        const ctrl = new Controls();
        let updates = 0;
        ctrl.listeners.add(() => updates++);
        ctrl.walkTo(stop, stops);
        let arrived;
        const refreshed = layout(room, exhibits);
        for (let n = 0; !arrived && n < 360; n++)
          ctrl.advance(
            1 / 60,
            refreshed,
            blocks,
            () => {},
            (s) => (arrived = s),
          );
        assert.equal(arrived, refreshed[i]);
        assert.ok(updates > 0);
      });
    },
  );
}

test("auto-walk follows the same exhibit after a live insertion", () => {
  const ctrl = new Controls();
  const initial = layout(rooms[0], exhibits.slice(0, 2));
  ctrl.walkTo(
    initial.find((s) => s.kind === "art"),
    initial,
  );
  const updated = layout(rooms[0], [
    { _id: "inserted" },
    ...exhibits.slice(0, 2),
  ]);
  const blocks = obstacles(updated);
  let arrived;
  for (let n = 0; !arrived && n < 360; n++)
    ctrl.advance(
      1 / 60,
      updated,
      blocks,
      () => {},
      (s) => (arrived = s),
    );
  assert.equal(arrived.item._id, "one");
});

test("vintage dates group early decades and exclude unknown and out-of-range values", () => {
  assert.equal(eraOf("1950s"), "1950s–60s");
  assert.equal(eraOf("1969"), "1950s–60s");
  assert.equal(eraOf("1970"), "1970s");
  assert.equal(eraOf("2019"), "2010s");
  for (const date of [undefined, "", "1949", "2020s", "200", "200x"])
    assert.equal(eraOf(date), undefined);
});

test("a newly published exhibit stays in the reveal when later arrivals fill its section", () => {
  const shifted = [...exhibits, { _id: "new" }];
  assert.equal(displayOffset(shifted, 0, "new"), 3);
  assert.equal(displayOffset(shifted, 0, "three"), 0);
  assert.equal(displayOffset(shifted, 3), 3);
});

test("auto-walk reaches every other space through one or two arches", async () => {
  const { nextArch } = await import("../src/walk/navigation.ts");
  const spaces = ["Grand Hall", ...galleries];
  for (const start of spaces)
    for (const goal of spaces) {
      let room = start;
      for (let i = 0; i < 2 && room !== goal; i++)
        room = nextArch(layout(room, exhibits), goal).room;
      assert.equal(room, goal);
    }
});

test("empty final sections fall back to the last occupied plinths after removal", () => {
  assert.equal(displayOffset(exhibits, 3), 0);
  assert.equal(displayOffset([], 3, "gone"), 0);
  assert.equal(displayOffset([...exhibits, ...exhibits], 6, "gone"), 3);
});
