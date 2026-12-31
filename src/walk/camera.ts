import type { Point } from "./navigation.ts";

export type Perspective = "Follow" | "First person" | "Overhead";
const clamp = (n: number, low: number, high: number) =>
  Math.max(low, Math.min(n, high));
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export function relative(x: number, z: number, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { x: c * x - s * z, z: s * x + c * z };
}

// Stop along the orbit ray so the visitor stays centred even beside a wall.
export function orbitDistance(p: Point, yaw: number, desired: number) {
  const dx = -Math.sin(yaw),
    dz = Math.cos(yaw);
  const x = dx > 0 ? (6.5 - p.x) / dx : dx < 0 ? (-6.5 - p.x) / dx : Infinity;
  const z =
    dz > 0 ? (11.45 - p.z) / dz : dz < 0 ? (-5.22 - p.z) / dz : Infinity;
  return Math.max(0, Math.min(x, z, desired));
}

export class View {
  // Defer a floor destination until we know it was a single tap.
  private floorTimer?: ReturnType<typeof setTimeout>;
  cancelTap() {
    clearTimeout(this.floorTimer);
  }
  floorTap(fn: () => void) {
    this.cancelTap();
    this.floorTimer = setTimeout(fn, 300);
  }
  mode: Perspective = "Follow";
  yaw = 0;
  private target = 0;
  private pitch = 0;
  private tilt = 0;
  private scale = 1;
  private zoom = 1;
  private focused = false;
  private focus = 0;
  private listeners = new Set<() => void>();
  subscribe(draw: () => void) {
    this.listeners.add(draw);
    return () => {
      this.listeners.delete(draw);
    };
  }
  private wake() {
    this.listeners.forEach((draw) => draw());
  }
  select(mode: Perspective) {
    this.cancelTap();
    this.mode = mode;
    this.pitch = 0;
    this.scale = 1;
    this.focus = 0;
    this.tilt = 0;
    this.zoom = 1;
    this.focused = false;
    this.wake();
  }
  reset(facing: number) {
    this.target = turn(Math.PI - facing);
    this.select("Follow");
  }
  frame() {
    if (this.mode === "Overhead") return;
    this.target = 0;
    this.tilt = this.mode === "First person" ? -0.18 : 0.035;
    this.zoom = 1;
    this.focused = true;
    this.wake();
  }
  leaveDisplay() {
    if (this.focused) {
      this.focused = false;
      this.tilt = 0;
      this.wake();
    }
  }
  rotate(dx: number, dy: number) {
    this.target = turn(this.target - dx);
    const [min, max] =
      this.mode === "First person"
        ? [-1.1, 1.1]
        : this.mode === "Overhead"
          ? [-0.31, 0.21]
          : [-0.55, 0.86];
    this.tilt = clamp(this.tilt - dy, min, max);
    this.wake();
  }
  magnify(factor: number) {
    this.zoom = clamp(this.zoom * factor, 0.65, 2.6);
    this.wake();
  }
  step(pos: Point, portrait: boolean, dt: number, reduced: boolean) {
    const blend = reduced ? 1 : 1 - Math.exp(-15 * dt);
    this.yaw = turn(this.yaw + turn(this.target - this.yaw) * blend);
    this.pitch += (this.tilt - this.pitch) * blend;
    this.scale += (this.zoom - this.scale) * blend;
    this.focus += (Number(this.focused) - this.focus) * blend;
    const moving =
      Math.abs(Number(this.focused) - this.focus) +
        Math.abs(turn(this.target - this.yaw)) +
        Math.abs(this.tilt - this.pitch) +
        Math.abs(this.zoom - this.scale) >
      0.0005;
    const first = this.mode === "First person",
      overhead = this.mode === "Overhead";
    const wide = portrait
      ? (1 - this.focus) *
        clamp((pos.z + 0.5) / 3.7, 0, 1) *
        clamp(1 - Math.abs(pos.x) / 3, 0, 1)
      : 0;
    const pitch = first
      ? this.pitch
      : overhead
        ? 1.35 + this.pitch
        : 0.39 + this.pitch;
    const base = portrait ? 6.55 + wide * 1.9 : 5.7;
    const distance = (base + (4.6 - base) * this.focus) / this.scale;
    const eye = 1.25 + 0.39 * this.focus;
    // The cutaway centres the room at wide angles and tracks the visitor when zoomed in.
    const follow = overhead ? clamp(0.32 + (this.scale - 1) * 0.8, 0.15, 1) : 1;
    const centre = { x: pos.x * follow, z: pos.z * follow };

    const radius = first
      ? 0
      : orbitDistance(
          centre,
          this.yaw,
          overhead ? 10 / Math.tan(pitch) : distance * Math.cos(pitch),
        );
    const height = first
      ? 1.63
      : overhead
        ? 11.2
        : clamp(eye + radius * Math.tan(pitch), 0.48, 5.63);
    const offset = relative(0, radius, this.yaw);
    // Trade distance for a wider lens when zooming out against a wall.
    const limited = radius + 0.01 < distance * Math.cos(pitch);
    const lens = limited ? clamp((1 - this.scale) * 33, -15, 14) : 0;
    const fov = first
      ? clamp((portrait ? 82 + 17 * this.focus : 70) / this.scale, 35, 102)
      : overhead
        ? clamp((portrait ? 101 : 71) / this.scale, 36, 112)
        : 53 + 25 * wide + lens;
    return {
      x: centre.x + offset.x,
      y: height,
      z: centre.z + offset.z,
      yaw: this.yaw,
      pitch:
        first || overhead
          ? pitch
          : Math.atan2(height - eye, Math.max(0.01, radius)),
      radius,
      fov,
      moving,
      first,
      overhead,
    };
  }
}
