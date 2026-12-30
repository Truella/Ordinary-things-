import { test } from "node:test";
import assert from "node:assert/strict";
import { View } from "../src/walk/camera.ts";
import { Controls } from "../src/walk/controls.ts";
import { setTimeout as wait } from "node:timers/promises";

const pos = { x: 0, z: 0 };
const step = (view) => view.step(pos, true, 0.016, true);
const noop = () => {};
test("turns wrap, reset tracks facing and both walking inputs follow the view", () => {
  for (const input of ["keyboard", "joystick"]) {
    const ctrl = new Controls();
    ctrl.view.rotate(-Math.PI * 2.5, 0);
    step(ctrl.view);
    if (input === "keyboard") ctrl.keys.add("w");
    else ctrl.joystick(0, -1);
    ctrl.advance(0.08, [], [], noop, noop);
    assert.ok(ctrl.pose.x > 0.2);
    assert.equal(ctrl.pose.z, 3.55);
    ctrl.view.reset(ctrl.pose.yaw);
    assert.ok(Math.abs(step(ctrl.view).yaw - Math.PI / 2) < 0.001);
  }
});
test("floor walking remains in world coordinates after turning", () => {
  const ctrl = new Controls();
  ctrl.view.rotate(-Math.PI / 2, 0);
  step(ctrl.view);
  ctrl.tap(pos, []);
  ctrl.advance(0.08, [], [], noop, noop);
  assert.equal(ctrl.pose.x, 0);
  assert.ok(ctrl.pose.z < 3.55);
});
test("every angle and zoom stays inside the architecture", () => {
  const view = new View();
  for (const mode of ["First person", "Overhead", "Follow"]) {
    view.select(mode);
    for (const x of [-6.45, 0, 6.45])
      for (const z of [-5.1, 0, 5.1]) {
        for (let i = 0; i < 72; i++) {
          view.rotate(Math.PI / 36, i % 2 ? 2 : -2);
          view.magnify(i % 3 ? 10 : 0.01);
          const p = view.step({ x, z }, true, 0.016, true);
          assert.ok(
            p.y > 0.4 &&
              (p.overhead ? p.y === 11.2 : p.y < 5.8) &&
              p.z >= -5.23 &&
              p.z < 11.6 &&
              Math.abs(p.x) < 6.6,
          );
          assert.ok(p.fov >= 35 && p.fov <= 116);
          if (mode === "First person") assert.deepEqual([p.x, p.z], [x, z]);
        }
      }
  }
});
test("zoom, tilt and damping settle, with immediate reduced motion", () => {
  const view = new View();
  const initial = step(view);
  view.rotate(1, -0.25);
  view.magnify(2);
  const middle = view.step(pos, true, 0.016, false);
  assert.ok(middle.moving && middle.yaw < 0 && middle.yaw > -1);
  const end = step(view);
  assert.ok(end.pitch > initial.pitch && end.radius < initial.radius * 0.55);
  assert.equal(end.yaw, -1);
  assert.equal(end.moving, false);
});
test("reset cancels a pending floor tap", async () => {
  const view = new View();
  let taps = 0;
  view.floorTap(() => taps++);
  view.reset(Math.PI);
  const other = new View();
  other.floorTap(() => taps++);
  await wait(340);
  assert.equal(taps, 1);
});
test("zoom out remains useful at the rear wall", () => {
  const view = new View();
  const atDoor = { x: 0, z: 5 };
  const initial = view.step(atDoor, true, 0.016, true);
  view.magnify(0.7);
  const wide = view.step(atDoor, true, 0.016, true);
  assert.equal(wide.radius, initial.radius);
  assert.ok(wide.fov > initial.fov);
});
test("arriving frames the exhibit and still allows manual adjustment", () => {
  const ctrl = new Controls();
  const exhibit = { kind: "art", x: 0, z: 0, item: { _id: "cup" } };
  ctrl.view.rotate(1, 0.4);
  ctrl.walkTo(exhibit, [exhibit]);
  let opened = false;
  for (let n = 0; n < 100 && !opened; n++) {
    ctrl.advance(0.02, [exhibit], [], noop, () => {
      opened = true;
    });
  }
  assert.ok(opened);
  assert.equal(step(ctrl.view).yaw, 0);
  ctrl.view.rotate(-0.55, 0);
  assert.ok(step(ctrl.view).yaw > 0.5);
});
