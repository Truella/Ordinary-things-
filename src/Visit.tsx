import { reportFailure } from "./reportFailure";
import { Component, lazy, Suspense, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { galleries, type Gallery } from "../convex/rooms";
import { inRoom, route, type Exhibit } from "./collection";
import { RoomSound } from "./RoomSound";
import { useDaily } from "./visitHistory";
import { Story, Decades } from "./Exhibits";
import type { VisitMode } from "./Entrance";

export type VisitProps = {
  mode: VisitMode;
  items: Exhibit[];
  start: Exhibit;
  offline: boolean;
  exit: () => void;
  contribute: (parent?: Exhibit) => void;
  loadMore?: () => void;
  loading?: boolean;
};

// Check once, before downloading Three. Release the temporary context on mobile.
const Walk = lazy(async () => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return await import("./walk/Tour");
    }
  } catch (error) {
    console.warn("3D tour unavailable", error);
  }
  return { default: LightTour };
});
export default class Visit extends Component<VisitProps> {
  state = { failed: false };
  componentDidCatch() {
    reportFailure("walk");
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <LightTour {...this.props} />
    ) : (
      <Suspense fallback={<p className="notice">Opening the museum…</p>}>
        <Walk {...this.props} />
      </Suspense>
    );
  }
}

export function LightTour({
  mode,
  start,
  items,
  offline,
  exit,
  contribute,
  loadMore,
  loading,
}: VisitProps) {
  const daily = useDaily();
  const [room, setRoom] = useState<Gallery | "Guided tour">(
    mode === "guided"
      ? "Guided tour"
      : mode === "hall"
        ? daily.room
        : start.room,
  );
  const [id, select] = useState(
    mode === "gallery" ? start._id : mode === "hall" ? daily._id : route[0]._id,
  );
  const guided = room === "Guided tour";
  const group = guided ? route : inRoom(items, room);
  const index = Math.max(
    0,
    group.findIndex((item) => item._id === id),
  );
  const current = group[index];
  function jump(item: Exhibit) {
    select(item._id);
    window.scrollTo(0, 0);
  }
  return (
    <section className="light-tour">
      <div className="light-nav">
        <button onClick={exit}>
          <ArrowLeft /> Gallery
        </button>
        <RoomSound room={guided ? current.room : room} />
        <select
          aria-label="Choose tour or room"
          value={room}
          onChange={(e) => {
            const next = e.target.value as typeof room;
            setRoom(next);
            jump(next === "Guided tour" ? route[0] : inRoom(items, next)[0]);
          }}
        >
          {["Guided tour", ...galleries].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="light-page">
        <div className="light-nav">
          <button
            aria-label="Previous exhibit"
            disabled={index === 0}
            onClick={() => jump(group[index - 1])}
          >
            <ArrowLeft />
          </button>
          <span aria-live="polite">
            {index + 1} of {group.length}
          </span>
          {guided && index === group.length - 1 ? (
            <button onClick={exit}>
              Finish tour <ArrowRight />
            </button>
          ) : (
            <button onClick={() => jump(group[(index + 1) % group.length])}>
              Next exhibit <ArrowRight />
            </button>
          )}
        </div>
        {room === "Vintage Wing" && (
          <Decades items={group} jump={jump} current={current} />
        )}
        <Story
          reply={() => contribute(current)}
          removed={exit}
          key={current._id}
          guided={guided}
          item={current}
          offline={offline}
        />
      </div>
      <div className="light-nav">
        {!offline && (
          <button onClick={() => contribute()}>+ Add an object</button>
        )}
        {!guided && loadMore && (
          <button disabled={loading} onClick={loadMore}>
            Load earlier exhibits
          </button>
        )}
      </div>
      <small>2D tour · 3D is unavailable in this browser.</small>
    </section>
  );
}
