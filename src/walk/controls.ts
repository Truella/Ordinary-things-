import { relative, View } from "./camera.ts";
import { approach, distance, type Stop, type Point } from "./navigation.ts";
import { free, obstacles, route } from "./path.ts";

export class Controls {
  readonly view = new View();
  listeners = new Set<() => void>();
  pose = { x: 0, z: 3.55, yaw: Math.PI };
  keys = new Set<string>();
  stick = { x: 0, z: 0 };
  path: Point[] = [];
  goal?: Stop;
  previous?: Stop;
  moving = false;
  spawn() {
    this.pose.x = Math.random() * 2 - 1;
    this.listeners.forEach((draw) => draw());
  }
  reset() {
    this.previous = undefined;
    this.view.leaveDisplay();
    Object.assign(this.pose, { x: 0, z: 3.55, yaw: Math.PI });
    this.stop();
  }
  stop() {
    this.view.cancelTap();
    this.keys.clear();
    this.path = [];
    this.goal = undefined;
    this.joystick(0, 0);
    this.moving = false;
    this.listeners.forEach((draw) => draw());
  }
  joystick(x: number, z: number) {
    this.stick = { x, z };
  }
  tap(to: Point, blocks: ReturnType<typeof obstacles>) {
    this.view.cancelTap();
    this.goal = undefined;
    this.path = route(this.pose, to, blocks);
    this.listeners.forEach((draw) => draw());
  }
  walkTo(s: Stop, all: Stop[], interact = true) {
    this.tap(approach(s), obstacles(all));
    if (interact) this.goal = s;
  }
  advance(
    dt: number,
    stops: Stop[],
    blocks: ReturnType<typeof obstacles>,
    near: (s?: Stop) => void,
    visit: (s: Stop) => void,
  ) {
    // A new contribution can move the selected exhibit to a different plinth.
    const current = this.goal;
    if (current?.kind === "art" && !stops.includes(current)) {
      const moved = stops.find(
        (s) => s.kind === "art" && s.item._id === current.item._id,
      );
      if (moved) this.walkTo(moved, stops);
      else this.stop();
    }
    const pos = this.pose;
    const held = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b));
    let x = held("d", "arrowright") - held("a", "arrowleft") + this.stick.x;
    let z = held("s", "arrowdown") - held("w", "arrowup") + this.stick.z;
    if (Math.hypot(x, z) > 0.09) {
      this.view.cancelTap();
      ({ x, z } = relative(x, z, this.view.yaw));
      this.path = [];
      this.goal = undefined;
    } else if (this.path.length) {
      const waypoint = this.path[0];
      x = waypoint.x - pos.x;
      z = waypoint.z - pos.z;
      if (Math.hypot(x, z) < 0.04) this.path.shift();
    }
    const wasMoving = this.moving;
    const length = Math.hypot(x, z);
    this.moving = length > 0.01;
    if (this.moving) {
      const step = Math.min(dt * 3.45, length);
      const next = {
        x: pos.x + (x * step) / length,
        z: pos.z + (z * step) / length,
      };
      if (free(next, blocks)) Object.assign(pos, next);
      else if (free({ x: next.x, z: pos.z }, blocks)) pos.x = next.x;
      else if (free({ x: pos.x, z: next.z }, blocks)) pos.z = next.z;
      pos.yaw = Math.atan2(x, z);
      this.listeners.forEach((draw) => draw());
    }
    const closest = stops.find(
      (s) => distance(s, pos) < (s.kind === "door" ? 1.25 : 1.95),
    );
    if (closest !== this.previous) {
      if (closest?.kind !== "art") this.view.leaveDisplay();
      this.previous = closest;
      near(closest);
    }
    // Live queries may replace the stop objects during a walk.
    const goal = this.goal;
    const arrived =
      goal &&
      !this.path.length &&
      closest &&
      (goal.kind === "art"
        ? closest.kind === "art" && closest.item._id === goal.item._id
        : goal.kind === "door"
          ? closest.kind === "door" && closest.room === goal.room
          : closest.kind === "desk");
    if (
      closest?.kind === "art" &&
      (arrived ||
        (wasMoving &&
          !this.moving &&
          Math.abs(closest.x - pos.x) < 0.55 &&
          pos.z > closest.z))
    ) {
      pos.yaw = Math.PI;
      this.view.frame();
    }
    if (closest && (arrived || (closest.kind === "door" && pos.z < -4.86))) {
      this.goal = undefined;
      this.path = [];
      visit(closest);
    }
  }
}
