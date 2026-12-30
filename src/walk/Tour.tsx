import { CameraMenu, CameraSurface } from "./CameraControls";
import { useState, useMemo, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Map as MapIcon,
  Shirt,
  Users,
  X,
} from "lucide-react";
import { galleries, type Space } from "../../convex/rooms";
import { coats, skin, hair, extras, type Look } from "../../convex/appearance";
import { Contribution } from "../Contribution";
import { Story, Decades, Photo } from "../Exhibits";
import { RoomSound } from "../RoomSound";
import { useDaily, usePassport, rememberVisit } from "../visitHistory";
import { FloorPlan, MiniMap } from "./FloorPlan";

import { route, inRoom, number, type Exhibit } from "../collection";
import { Avatar } from "./Avatar";
import { Controls } from "./controls";
import { Scene, type Peer } from "./Scene";
import { Arrival } from "../Pedestal";
import {
  displayOffset,
  nextArch,
  approach as destination,
  layout,
  type Stop,
} from "./navigation";
import Presence from "./Presence";
import "./walk.css";

import { LightTour, type VisitProps } from "../Visit";
type Panel =
  | "story"
  | "add"
  | "guide"
  | "look"
  | "inspect"
  | "welcome"
  | "pause"
  | "arrival";
const defaults: Look = { coat: 0, skin: 1, hair: 0, extra: 1, name: "" };
function Dressing({
  initial,
  online,
  shared,
  enter,
  back,
}: {
  initial: Look;
  online: boolean;
  shared: boolean;
  enter: (look: Look, live: boolean) => void;
  back: () => void;
}) {
  const [look, set] = useState(initial);
  const [live, toggle] = useState(shared);
  const choices = { skin, coat: coats, hair, extra: extras };
  return (
    <div className="dressing">
      <button className="back" onClick={back}>
        <ArrowLeft /> Back
      </button>
      <div className="portrait">
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.05, 4], fov: 35 }}
          onCreated={({ camera }) => camera.lookAt(0, 1, 0)}
        >
          <hemisphereLight args={["white", "#e0ab8c", 2]} />
          <directionalLight position={[3, 4, 3]} intensity={2} />
          <directionalLight position={[-2, 2, -2]} intensity={2} />
          <Avatar look={look} preview pose={{ x: 0, z: 0, yaw: 0 }} />
        </Canvas>
      </div>
      <div className="wardrobe">
        <span className="kicker">Museum of Ordinary Things</span>
        <h2>Choose your visitor</h2>
        {(Object.keys(choices) as (keyof typeof choices)[]).map((key) => (
          <div className="options" key={key}>
            <span>
              {
                {
                  skin: "Skin tone",
                  coat: "Jacket",
                  hair: "Hair",
                  extra: "Accessory",
                }[key]
              }
            </span>
            <div>
              {choices[key].map((value, i) => (
                <button
                  key={value}
                  aria-label={
                    value.startsWith("#") ? key + " " + (i + 1) : value
                  }
                  style={
                    value.startsWith("#") ? { background: value } : undefined
                  }
                  aria-pressed={look[key] === i}
                  onClick={() => set({ ...look, [key]: i })}
                >
                  {!value.startsWith("#") && value}
                </button>
              ))}
            </div>
          </div>
        ))}
        {online ? (
          <>
            <label className="shared">
              <input
                type="checkbox"
                checked={live}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Walk with other visitors
            </label>
            {live && (
              <>
                <input
                  aria-label="Display name"
                  placeholder="Display name (optional)"
                  value={look.name}
                  maxLength={22}
                  onChange={(e) => set({ ...look, name: e.target.value })}
                />
                <small>
                  Visitors in your room can see your name, avatar and movement.
                </small>
              </>
            )}
          </>
        ) : (
          <p>Offline · Solo visit</p>
        )}
        <button
          className="pill dark"
          onClick={() => enter({ ...look, name: look.name.trim() }, live)}
        >
          Enter museum <ArrowRight />
        </button>
      </div>
    </div>
  );
}
function label(s: Stop) {
  return s.kind === "door"
    ? "Enter " + s.room
    : s.kind === "desk"
      ? "Curator’s desk"
      : s.item.title;
}
export default function Tour(props: VisitProps) {
  const {
    items,
    mode,
    start: current,
    exit,
    offline,
    loadMore,
    loading,
  } = props;
  const [step, setStep] = useState(mode === "guided" ? 0 : -1);
  const start = mode === "guided" ? route[0] : current;
  const [look, setLook] = useState(defaults);
  const [shared, share] = useState(false);
  const [panel, show] = useState<Panel | undefined>(
    mode === "guided" ? undefined : "welcome",
  );
  const [ctrl] = useState(() => new Controls());
  const [room, setRoom] = useState<Space>(
    mode === "hall" ? "Grand Hall" : start.room,
  );
  const daily = useDaily();
  const previous = usePassport();
  const [destinationRoom, travel] = useState<Space>();
  const [choice, pick] = useState<Space>("Vintage Wing");
  const [visited, markVisited] = useState(() => new Set<Space>([room]));
  const [seen, markSeen] = useState(() => new Set<string>());
  const [target, choose] = useState(mode === "hall" ? "" : start._id);
  const [near, approach] = useState<Stop>();
  const [parent, respond] = useState<Exhibit>();
  const [story, setStory] = useState(start);
  const [pending, setPending] = useState(false);
  const openOnArrival = useRef(false);
  const [reveal, spotlight] = useState("");
  const [arrival, setArrival] = useState("");
  const [heart, react] = useState(false);
  const [occupancy, count] = useState("…");
  const [peers, update] = useState<Peer[]>([]);
  const [failed, fail] = useState(false);
  const [section, page] = useState(() =>
    mode === "hall"
      ? 0
      : Math.floor(
          items
            .filter((it) => it.room === start.room)
            .findIndex((it) => it._id === start._id) / 3,
        ) * 3,
  );
  const [intro, hint] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const exhibits = useMemo(
    () => (room === "Grand Hall" ? [daily] : inRoom(items, room)),
    [items, room, daily],
  );
  const offset = displayOffset(exhibits, section, reveal || route[step]?._id);
  const stops = useMemo(() => {
    const group = exhibits.slice(offset, offset + 3);
    return layout(room, group);
  }, [room, offset, exhibits]);
  const notice = panel === "welcome" || panel === "look";
  useEffect(() => {
    if (notice || !intro) return;
    const timer = setTimeout(() => hint(false), 6500);
    return () => clearTimeout(timer);
  }, [notice, intro]);
  useEffect(() => {
    if (!notice) rememberVisit(room);
  }, [room, notice]);
  useEffect(() => {
    if (!destinationRoom || panel) return;
    const door = nextArch(stops, destinationRoom);
    if (door) ctrl.walkTo(door, stops);
  }, [ctrl, destinationRoom, stops, panel]);
  function cancelJourney() {
    if (destinationRoom) {
      ctrl.stop();
      travel(undefined);
    }
  }
  function guide() {
    cancelJourney();
    show("guide");
  }
  function go(next: Space, item?: Exhibit, tourStep = -1, viaArch = false) {
    if (!viaArch || next === destinationRoom) travel(undefined);
    spotlight("");
    setStep(tourStep);
    ctrl.reset();
    approach(undefined);
    setRoom(next);
    markVisited((prev) => new Set(prev).add(next));
    show(undefined);
    const idx = item
      ? inRoom(items, next).findIndex((it) => it._id === item._id)
      : 0;
    page(Math.max(0, Math.floor(idx / 3) * 3));
    choose(item ? item._id : "");
  }
  function visit(stop: Stop) {
    if (stop.kind === "door") go(stop.room, undefined, -1, true);
    else if (stop.kind === "desk") {
      setStep(-1);
      respond(undefined);
      show("add");
    } else {
      if (route[step]?._id !== stop.item._id) setStep(-1);
      markSeen((prev) => new Set(prev).add(stop.item._id));
      setStory(stop.item);
      show(stop.item._id === reveal ? "arrival" : "story");
    }
  }
  function advanceTour() {
    const next = route[step + 1];
    if (next) go(next.room, next, step + 1);
    else go("Grand Hall");
  }
  function close() {
    if (panel === "pause") {
      choose(route[step]._id);
    }

    if (panel === "arrival") {
      page(offset);
      spotlight("");
    }
    if (!pending) show(undefined);
  }
  useEffect(() => {
    if (panel && !notice) {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
      dialog.current
        ?.querySelector<HTMLButtonElement>(".close")
        ?.focus({ preventScroll: true });
    }
  }, [panel, notice]);
  useEffect(() => {
    if (!arrival) return;
    const obj = items.find((it) => it._id === arrival);
    if (obj) {
      const t = requestAnimationFrame(() => {
        ctrl.reset();
        approach(undefined);
        setRoom(obj.room);
        markVisited((prev) => new Set(prev).add(obj.room));
        const idx = items
          .filter((item) => item.room === obj.room)
          .findIndex((item) => item._id === arrival);
        page(Math.floor(idx / 3) * 3);
        spotlight(arrival);
        choose(arrival);
        setArrival("");
      });
      return () => cancelAnimationFrame(t);
    }
  }, [arrival, items, ctrl]);
  useEffect(() => {
    const focus = target || (!panel && reveal);
    if (!focus || notice) return;
    const spot = stops.find((s) => s.kind === "art" && s.item._id === focus);
    if (spot) {
      const jump =
        focus === reveal &&
        matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (jump) Object.assign(ctrl.pose, destination(spot));
      ctrl.walkTo(
        spot,
        stops,
        step >= 0 || openOnArrival.current || focus === reveal,
      );
      const t = requestAnimationFrame(() => {
        openOnArrival.current = false;
        choose("");
      });
      return () => cancelAnimationFrame(t);
    }
  }, [ctrl, stops, target, notice, step, reveal, panel]);
  useEffect(() => {
    if (!heart) return;
    const t = setTimeout(() => react(false), 2300);
    return () => clearTimeout(t);
  }, [heart]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (panel || event.ctrlKey || event.altKey || event.metaKey) return;
      const key = event.key.toLowerCase();
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowleft",
          "arrowup",
          "arrowright",
          "arrowdown",
        ].includes(key)
      ) {
        event.preventDefault();
        cancelJourney();
        ctrl.keys.add(key);
        hint(false);
      } else if (key === "e" && near && !event.repeat) visit(near);
      else if (key === "escape") exit();
    };
    const up = (e: KeyboardEvent) => ctrl.keys.delete(e.key.toLowerCase());
    const reset = () => {
      ctrl.keys.clear();
      ctrl.joystick(0, 0);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
    };
  });
  const withdrawn =
    (panel === "inspect" || panel === "arrival" || panel === "story") &&
    !items.some((it) => it._id === story._id);
  if (failed) return <LightTour {...props} />;
  return (
    <>
      {shared && (
        <Presence
          room={room}
          look={look}
          ctrl={ctrl}
          section={offset}
          update={update}
          count={count}
          heart={heart}
        />
      )}
      {notice ? (
        <Dressing
          initial={look}
          shared={shared}
          online={!offline}
          back={panel === "welcome" ? exit : close}
          enter={(next, live) => {
            if (live && panel === "welcome") ctrl.spawn();
            setLook(next);
            share(live);
            if (!live) update([]);
            close();
          }}
        />
      ) : (
        <div className="tour" onPointerDown={() => hint(false)}>
          <CameraSurface ctrl={ctrl}>
            <Canvas
              frameloop="demand"
              dpr={[1, 1.35]}
              camera={{ position: [0, 4, 9], fov: 53, near: 0.08, far: 45 }}
              onCreated={({ gl }) =>
                gl.domElement.addEventListener("webglcontextlost", () => {
                  // Opening the wardrobe disposes the previous canvas.
                  if (gl.domElement.isConnected) fail(true);
                })
              }
            >
              <color attach="background" args={["#162426"]} />
              <fog attach="fog" args={["#27302e", 10, 25]} />
              <Scene
                key={room + offset}
                cancelJourney={cancelJourney}
                guide={guide}
                reveal={reveal}
                room={room}
                stops={stops}
                ctrl={ctrl}
                look={look}
                peers={peers}
                near={approach}
                paused={!!panel}
                visit={visit}
                heart={heart}
              />
            </Canvas>
          </CameraSurface>
          <CameraMenu ctrl={ctrl} />
          <MiniMap ctrl={ctrl} stops={stops} peers={peers} open={guide} />
          <div className="tour-bar">
            <button onClick={exit} aria-label="Back to gallery">
              <ArrowLeft />
              <span>Gallery</span>
            </button>
            <button
              className="location"
              aria-label="Room guide"
              onClick={guide}
            >
              <MapIcon /> <span>{room}</span>
            </button>
            <div>
              <span
                className="visitors"
                title={
                  shared
                    ? "Visitors across all sections of this room"
                    : "Solo visit"
                }
              >
                <Users />
                {shared ? occupancy : "Solo"}
              </span>
              <button onClick={() => show("look")} aria-label="Change avatar">
                <Shirt />
              </button>
            </div>
          </div>
          {step >= 0 && !panel && (
            <div className="hint tour-step">
              {step + 1} / 3<button onClick={() => show("pause")}>Pause</button>
              <button onClick={advanceTour}>
                {step === 2 ? "Finish" : "Skip"}
              </button>
            </div>
          )}
          {destinationRoom && (
            <button className="hint tour-step" onClick={cancelJourney}>
              Walking to {destinationRoom} · Stop
            </button>
          )}
          {step < 0 && intro && !near && !destinationRoom && (
            <div className="hint">
              Drag to look around · Pinch to zoom · Tap to walk
              <span> · WASD or arrows to move</span>
            </div>
          )}
          <div onPointerDown={cancelJourney}>
            <Joystick ctrl={ctrl} />
          </div>
          <RoomSound room={room} quiet={!!panel} />
          <div className="prompt" aria-live="polite">
            {near && (
              <button className="pill" onClick={() => visit(near)}>
                <kbd>E</kbd>
                <span>{label(near)}</span>
                <ArrowRight />
              </button>
            )}
          </div>
          <button
            className="wave"
            aria-label={shared ? "Send a heart" : "Show a heart"}
            aria-pressed={heart}
            onClick={() => react(true)}
          >
            <Heart fill={heart ? "currentColor" : "none"} />
          </button>
          {panel && (
            <dialog
              ref={dialog}
              className={panel === "guide" ? "collection" : panel}
              aria-labelledby="panel-title"
              onCancel={(e) => {
                e.preventDefault();
                close();
              }}
            >
              <div className="sheet">
                <button
                  className="close"
                  disabled={pending}
                  aria-label="Close"
                  onClick={close}
                >
                  <X />
                </button>
                {panel === "pause" && (
                  <>
                    <span className="kicker">
                      Guided tour · {step + 1} of 3
                    </span>
                    <h2 id="panel-title">Tour paused</h2>
                    <p>On our way to {route[step].title}.</p>
                    <button className="pill dark" onClick={close}>
                      Resume tour
                    </button>
                    <button
                      className="text-btn"
                      onClick={() => {
                        page(offset);
                        setStep(-1);
                        show(undefined);
                      }}
                    >
                      End tour
                    </button>
                  </>
                )}
                {panel === "guide" && (
                  <>
                    <span className="kicker">You are here · {room}</span>
                    <h2 id="panel-title">Where to next?</h2>
                    <p>
                      Walk through the arches or pick a room. Tap an object to
                      approach it. At the desk, add a memory of your own.
                    </p>
                    <div className="map-directory">
                      <div>
                        <FloorPlan
                          interactive
                          ctrl={ctrl}
                          stops={stops}
                          peers={peers}
                        />
                      </div>
                      <div>
                        {stops.map((stop, i) => (
                          <button
                            key={i}
                            onClick={() => {
                              close();
                              setStep(-1);
                              requestAnimationFrame(() =>
                                ctrl.walkTo(stop, stops),
                              );
                            }}
                          >
                            <b>{i + 1}</b>
                            {label(stop)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <small>
                      Gold arrow · You{" "}
                      {shared && " / Teal dots · Visitors in this section"}
                    </small>
                    <div className="walk-across">
                      <select
                        aria-label="Walking destination"
                        value={choice === room ? "" : choice}
                        onChange={(e) => pick(e.target.value as Space)}
                      >
                        <option value="" disabled>
                          Choose a room
                        </option>
                        {(["Grand Hall", ...galleries] as Space[])
                          .filter((r) => r !== room)
                          .map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                      </select>
                      <button
                        className="pill dark"
                        disabled={choice === room}
                        onClick={() => {
                          if (
                            matchMedia("(prefers-reduced-motion: reduce)")
                              .matches
                          ) {
                            go(choice);
                            return;
                          }
                          setStep(-1);
                          travel(choice);
                          close();
                        }}
                      >
                        Walk there
                      </button>
                    </div>
                    <p className="journey-count">
                      This visit · {visited.size} of {galleries.length + 1}{" "}
                      spaces explored · {seen.size}{" "}
                      {seen.size === 1 ? "story" : "stories"} opened
                    </p>
                    {previous.last > 0 && (
                      <small>
                        Earlier visits · {previous.rooms.size} spaces ·{" "}
                        {previous.stories.size} stories
                      </small>
                    )}
                    <div className="filters">
                      <button
                        aria-pressed={room === "Grand Hall"}
                        onClick={() => go("Grand Hall")}
                      >
                        Grand Hall{" "}
                        {visited.has("Grand Hall") ||
                        previous.rooms.has("Grand Hall")
                          ? "✓"
                          : ""}
                      </button>
                      {galleries.map((r, i) => (
                        <button
                          key={r}
                          aria-pressed={r === room}
                          onClick={() => go(r)}
                        >
                          {number(i + 1)} · {r}{" "}
                          {visited.has(r) || previous.rooms.has(r) ? "✓" : ""}
                        </button>
                      ))}
                    </div>
                    {room === "Vintage Wing" && (
                      <Decades items={exhibits} jump={(obj) => go(room, obj)} />
                    )}
                    {exhibits.length > 3 && (
                      <nav
                        aria-label="Exhibit sections"
                        className="section-nav"
                      >
                        <button
                          disabled={!offset}
                          onClick={() => go(room, exhibits[offset - 3])}
                          aria-label="Previous section"
                        >
                          <ArrowLeft />
                        </button>
                        <span>
                          Section {offset / 3 + 1} of{" "}
                          {Math.ceil(exhibits.length / 3)}
                          {loadMore ? "+" : ""}
                        </span>
                        <button
                          disabled={offset + 3 >= exhibits.length}
                          onClick={() => go(room, exhibits[offset + 3])}
                          aria-label="Next section"
                        >
                          <ArrowRight />
                        </button>
                      </nav>
                    )}
                    <div className="tiles">
                      {exhibits.map((obj, i) => (
                        <button
                          key={obj._id}
                          onClick={() =>
                            go(room === "Vintage Wing" ? room : obj.room, obj)
                          }
                        >
                          <span>
                            <Photo item={obj} />
                          </span>
                          <strong>
                            {exhibits.length > 3 &&
                              "§" + (Math.floor(i / 3) + 1) + " · "}
                            {room === "Vintage Wing" && obj.vintage + " · "}
                            {room === "Grand Hall" && "Today’s spotlight · "}
                            {obj.title}{" "}
                            {seen.has(obj._id) || previous.stories.has(obj._id)
                              ? "✓"
                              : previous.last > 0 &&
                                  (obj.createdAt ?? 0) > previous.last
                                ? "· New"
                                : ""}
                          </strong>
                        </button>
                      ))}
                    </div>
                    {loadMore && (
                      <button disabled={loading} onClick={loadMore}>
                        Load earlier exhibits
                      </button>
                    )}
                    <button
                      className="pill dark"
                      onClick={() => {
                        close();
                        requestAnimationFrame(() =>
                          ctrl.walkTo(
                            stops.find((s) => s.kind === "desk")!,
                            stops,
                          ),
                        );
                      }}
                    >
                      Walk to curator’s desk
                    </button>
                  </>
                )}
                {withdrawn && (
                  <h2 id="panel-title">This exhibit has left the museum.</h2>
                )}
                {!withdrawn && panel === "arrival" && (
                  <Arrival item={story} view={close} inRoom />
                )}
                {!withdrawn && panel === "story" && (
                  <>
                    {step >= 0 && (
                      <div className="route-bar">
                        <span>Guided tour · {step + 1} of 3</span>
                        <button onClick={advanceTour}>
                          {step < 2 ? "Next exhibit" : "Finish in Grand Hall"}{" "}
                          <ArrowRight />
                        </button>
                      </div>
                    )}
                    <Story
                      reply={() => {
                        respond(story);
                        setStep(-1);
                        show("add");
                      }}
                      removed={close}
                      item={story}
                      offline={offline}
                      guided={step >= 0}
                    />
                    <div className="story-tools">
                      {step < 0 && exhibits.length > 1 && (
                        <button
                          onClick={() => {
                            const next =
                              exhibits[
                                (exhibits.findIndex(
                                  (x) => x._id === story._id,
                                ) +
                                  1) %
                                  exhibits.length
                              ];
                            go(
                              room === "Vintage Wing" ? room : next.room,
                              next,
                            );
                            openOnArrival.current = true;
                          }}
                        >
                          Next exhibit
                        </button>
                      )}
                      <button onClick={() => show("inspect")}>
                        Inspect object
                      </button>
                      <button onClick={guide}>Explore this room</button>
                    </div>
                  </>
                )}
                {!withdrawn && panel === "inspect" && (
                  <>
                    <h2 id="panel-title">{story.title}</h2>
                    <Photo item={story} />
                    <button className="text-btn" onClick={() => show("story")}>
                      {story.audioUrl
                        ? "Listen to the story"
                        : story.story
                          ? "Read the story"
                          : "View details"}
                    </button>
                  </>
                )}
                {panel === "add" &&
                  (offline ? (
                    <>
                      <h2 id="panel-title">Curator’s desk</h2>
                      <p>
                        This visit is offline. Contributions require a connected
                        museum.
                      </p>
                    </>
                  ) : (
                    <Contribution
                      parent={parent}
                      pending={pending}
                      setPending={setPending}
                      done={(id) => {
                        show(undefined);
                        setArrival(id);
                      }}
                    />
                  ))}
              </div>
            </dialog>
          )}
        </div>
      )}
    </>
  );
}
function Joystick({ ctrl }: { ctrl: Controls }) {
  const handle = useRef<HTMLSpanElement>(null);
  function move(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.x - rect.width / 2,
      dz = e.clientY - rect.y - rect.height / 2;
    const n = Math.max(34, Math.hypot(dx, dz));
    ctrl.joystick(dx / n, dz / n);
    if (handle.current)
      handle.current.style.transform =
        "translate(" + (34 * dx) / n + "px," + (34 * dz) / n + "px)";
  }
  return (
    <div
      className="joystick"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
      }}
      onLostPointerCapture={() => {
        ctrl.joystick(0, 0);
        if (handle.current) handle.current.style.transform = "";
      }}
    >
      <span ref={handle} />
    </div>
  );
}
