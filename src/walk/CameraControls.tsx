import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Camera, Check, RotateCcw } from "lucide-react";
import type { Controls } from "./controls";

type Pixel = { x: number; y: number };
const gap = (a: Pixel, b: Pixel) => Math.hypot(a.x - b.x, a.y - b.y);

export function CameraSurface({
  ctrl,
  children,
}: {
  ctrl: Controls;
  children: ReactNode;
}) {
  const world = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = world.current!;
    const fingers = new Map<number, Pixel>();
    let drag = false;
    let previous: { point: Pixel; time: number } | undefined;
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      drag = fingers.size > 0;
      if (drag) {
        previous = undefined;
        ctrl.view.cancelTap();
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.target instanceof Element) e.target.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      const start = fingers.get(e.pointerId);
      if (!start) return;
      const point = { x: e.clientX, y: e.clientY };
      if (!drag && gap(start, point) < 6) return;
      ctrl.view.cancelTap();
      drag = true;
      previous = undefined;
      const other = [...fingers.entries()].find(
        ([id]) => id !== e.pointerId,
      )?.[1];
      if (other) {
        const before = gap(start, other),
          after = gap(point, other);
        if (before > 4 && after > 4) ctrl.view.magnify(after / before);
      } else {
        const unit =
          Math.PI / Math.max(300, Math.min(el.clientWidth, el.clientHeight));
        ctrl.view.rotate(
          (point.x - start.x) * unit,
          (point.y - start.y) * unit,
        );
      }
      fingers.set(e.pointerId, point);
    }
    function up(e: PointerEvent) {
      fingers.delete(e.pointerId);
    }
    function clear() {
      fingers.clear();
      previous = undefined;
      drag = true;
    }
    function click(e: MouseEvent) {
      if (drag) {
        e.stopPropagation();
        return;
      }
      const point = { x: e.clientX, y: e.clientY };
      if (
        e.detail === 2 ||
        (previous &&
          e.timeStamp - previous.time < 300 &&
          gap(point, previous.point) < 26)
      ) {
        ctrl.view.reset(ctrl.pose.yaw);
        previous = undefined;
        e.stopPropagation();
      } else previous = { point, time: e.timeStamp };
    }
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      ctrl.view.magnify(
        Math.exp(-e.deltaY * (e.deltaMode === 0 ? 0.0015 : 0.04)),
      );
    }
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("pointermove", move, true);
    el.addEventListener("pointerup", up, true);
    el.addEventListener("lostpointercapture", up, true);
    el.addEventListener("pointercancel", clear, true);
    el.addEventListener("click", click, true);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("blur", clear);
    return () => {
      ctrl.view.cancelTap();
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("pointermove", move, true);
      el.removeEventListener("pointerup", up, true);
      el.removeEventListener("lostpointercapture", up, true);
      el.removeEventListener("pointercancel", clear, true);
      el.removeEventListener("click", click, true);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("blur", clear);
    };
  }, [ctrl]);
  return (
    <div className="world" ref={world}>
      {children}
    </div>
  );
}
export function CameraMenu({ ctrl }: { ctrl: Controls }) {
  const [open, toggle] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const view = ctrl.view;
  const active = useSyncExternalStore(
    (draw) => view.subscribe(draw),
    () => view.mode,
  );
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) toggle(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        toggle(false);
        root.current?.querySelector("button")?.focus();
      }
    }
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("keydown", escape, true);
    return () => {
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("keydown", escape, true);
    };
  }, [open]);
  return (
    <div className="camera-tools" ref={root}>
      <button
        aria-label="Camera views"
        title={active + " · Camera views"}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Camera size={21} />
      </button>
      {open && (
        <div role="group" aria-label="Perspective">
          {(["Follow", "First person", "Overhead"] as const).map((mode) => (
            <button
              key={mode}
              aria-pressed={mode === active}
              onClick={() => {
                view.select(mode);
                toggle(false);
              }}
            >
              {mode}
              {mode === active && <Check size={16} />}
            </button>
          ))}
          <button
            onClick={() => {
              view.reset(ctrl.pose.yaw);
              toggle(false);
            }}
          >
            Reset behind me <RotateCcw size={15} />
          </button>
          <small>
            Drag to turn and tilt. Pinch or scroll to zoom. Double-tap the floor
            to reset.
          </small>
        </div>
      )}
    </div>
  );
}
