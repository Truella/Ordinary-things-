import { useEffect, useRef, useState } from "react";
import { Map as MapIcon, Minus } from "lucide-react";
import type { Controls } from "./controls";
import type { Peer } from "./Scene";
import type { Stop } from "./navigation";

type PlanProps = { ctrl: Controls; stops: Stop[]; peers: Peer[] };
export function FloorPlan({
  ctrl,
  stops,
  peers,
  interactive = false,
}: PlanProps & { interactive?: boolean }) {
  const [view, update] = useState({ zoom: 1, x: 0, y: 0 });
  const touches = useRef(new Map<number, { x: number; y: number }>());
  function frame(zoom: number, x: number, y: number) {
    const z = Math.min(4, Math.max(1, zoom));
    const bound = (v: number, r: number) =>
      Math.max(-r + r / z, Math.min(r - r / z, v));
    update({ zoom: z, x: bound(x, 7.7), y: bound(y, 6.7) });
  }
  function measure() {
    const [a, b] = touches.current.values();
    return b
      ? {
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          d: Math.hypot(a.x - b.x, a.y - b.y),
        }
      : { ...a, d: 0 };
  }
  const gestures = interactive
    ? {
        onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        },
        onPointerMove: (e: React.PointerEvent<SVGSVGElement>) => {
          if (!touches.current.has(e.pointerId)) return;
          const before = measure();
          touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const after = measure();
          const scale =
            15.4 / e.currentTarget.getBoundingClientRect().width / view.zoom;
          frame(
            before.d ? (view.zoom * after.d) / before.d : view.zoom,
            view.x + (before.x - after.x) * scale,
            view.y + (before.y - after.y) * scale,
          );
        },
        onLostPointerCapture: (e: React.PointerEvent<SVGSVGElement>) => {
          touches.current.delete(e.pointerId);
        },
      }
    : {};
  const trail = useRef<SVGPolylineElement>(null);
  const arrow = useRef<SVGGElement>(null);
  useEffect(() => {
    function place() {
      const { x, z, yaw } = ctrl.pose;
      trail.current?.setAttribute(
        "points",
        [ctrl.pose, ...ctrl.path].map((p) => p.x + "," + p.z).join(" "),
      );
      arrow.current?.setAttribute(
        "transform",
        `translate(${x} ${z}) rotate(${180 - (yaw * 180) / Math.PI})`,
      );
    }
    place();
    ctrl.listeners.add(place);
    return () => {
      ctrl.listeners.delete(place);
    };
  }, [ctrl]);
  return (
    <>
      {" "}
      <svg
        {...gestures}
        style={{ touchAction: interactive ? "none" : undefined }}
        className="plan"
        viewBox={[
          view.x - 7.7 / view.zoom,
          view.y - 6.7 / view.zoom,
          15.4 / view.zoom,
          13.4 / view.zoom,
        ].join(" ")}
        aria-label="Current floor plan"
        role="img"
      >
        <rect
          x="-7"
          y="-6"
          width="14"
          height="12"
          fill="#1d3932"
          stroke="#dabb81"
          strokeWidth=".14"
        />
        <path
          d="M-6 -5H6V5H-6Z M0 -5V5M-6 0H6"
          stroke="#f8e6c029"
          fill="none"
          strokeWidth=".08"
        />
        <polyline
          ref={trail}
          stroke="#ffcf72"
          strokeWidth=".16"
          strokeDasharray=".34 .18"
          fill="none"
        />
        {stops.map((s, i) => (
          <g transform={`translate(${s.x} ${s.z})`} key={i}>
            {s.kind === "door" ? (
              <path
                d="M-1.2 -.2V-1.25H1.2V-.2"
                stroke="#f1d798"
                strokeWidth=".18"
                fill="#0a1b17"
              />
            ) : s.kind === "desk" ? (
              <rect width="3.4" height="1.3" x="-1.7" y="-.65" fill="#dbc294" />
            ) : (
              <circle r=".8" fill="#fff3dc" />
            )}
            <text
              y=".34"
              textAnchor="middle"
              fontSize="1"
              fontWeight="bold"
              fill={s.kind === "door" ? "white" : "#112822"}
            >
              {i + 1}
            </text>
          </g>
        ))}
        {peers.map((p) => (
          <circle
            key={p._id}
            cx={p.pose.x}
            cy={p.pose.z}
            r=".37"
            fill="#6ce6db"
          />
        ))}
        <g ref={arrow}>
          <circle r=".94" fill="#ffcb553d" />
          <path
            d="M0 -.86L.59 .59L0 .34L-.59 .59Z"
            fill="#ffc84f"
            stroke="#36250f"
            strokeWidth=".11"
          />
        </g>
      </svg>
      {interactive && (
        <div className="plan-tools">
          <button
            aria-label="Zoom out"
            disabled={view.zoom <= 1}
            onClick={() => frame(view.zoom / 1.5, view.x, view.y)}
          >
            −
          </button>
          <button onClick={() => frame(1, 0, 0)}>Recenter</button>
          <button
            aria-label="Zoom in"
            disabled={view.zoom >= 4}
            onClick={() => frame(view.zoom * 1.5, ctrl.pose.x, ctrl.pose.z)}
          >
            +
          </button>
        </div>
      )}
    </>
  );
}
export function MiniMap({ open, ...props }: PlanProps & { open: () => void }) {
  const [expanded, toggle] = useState(true);
  return (
    <div className="mini-map">
      {expanded && (
        <button onClick={open} aria-label="Expand floor plan">
          <FloorPlan {...props} />
        </button>
      )}
      <button
        className="fold"
        onClick={() => toggle(!expanded)}
        aria-label={expanded ? "Hide map" : "Show map"}
      >
        {expanded ? <Minus /> : <MapIcon />}
      </button>
    </div>
  );
}
