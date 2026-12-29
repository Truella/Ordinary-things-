import { approach, distance, type Stop, type Point } from "./navigation";
import { free, obstacles, route } from "./path";

export class Controls {
  pose = { x: 0, z: 3.55, yaw: Math.PI };
  keys = new Set<string>();
  stick = { x: 0, z: 0 };
  path: Point[] = [];
  goal?: Stop;
  previous?: Stop;
  moving = false;
  spawn() {
    this.pose.x = Math.random() * 2 - 1;
  }
  reset() {
    this.previous = undefined;
    Object.assign(this.pose, { x: 0, z: 3.55, yaw: Math.PI });
    this.stop();
  }
  stop() {
    this.keys.clear();
    this.path = [];
    this.goal = undefined;
    this.joystick(0, 0);
    this.moving = false;
  }
  joystick(x: number, z: number) {
    this.stick = { x, z };
  }
  tap(to: Point, blocks: ReturnType<typeof obstacles>) {
    this.goal = undefined;
    this.path = route(this.pose, to, blocks);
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
    const pos = this.pose;
    const held = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b));
    let x = held("d", "arrowright") - held("a", "arrowleft") + this.stick.x;
    let z = held("s", "arrowdown") - held("w", "arrowup") + this.stick.z;
    if (Math.hypot(x, z) > 0.09) {
      this.path = [];
      this.goal = undefined;
    } else if (this.path.length) {
      const waypoint = this.path[0];
      x = waypoint.x - pos.x;
      z = waypoint.z - pos.z;
      if (Math.hypot(x, z) < 0.04) this.path.shift();
    }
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
    }
    const closest = stops.find(
      (s) => distance(s, pos) < (s.kind === "door" ? 1.25 : 1.95),
    );
    if (closest !== this.previous) {
      this.previous = closest;
      near(closest);
    }
    const arrived = this.goal && !this.path.length && closest === this.goal;
    if (closest && (arrived || (closest.kind === "door" && pos.z < -4.86))) {
      this.goal = undefined;
      this.path = [];
      visit(closest);
    }
  }
}
