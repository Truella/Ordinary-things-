import {
  Component,
  useState,
  useMemo,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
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
import { rooms, type Space } from "../../convex/rooms";
import { coats, skin, hair, extras, type Look } from "../../convex/appearance";
import { Contribution } from "../Contribution";
import { Story, Photo } from "../Exhibits";
import { FloorPlan, MiniMap } from "./FloorPlan";
import type { VisitMode } from "../Entrance";
import { samples, number, type Exhibit } from "../collection";
import { Avatar } from "./Avatar";
import { Controls } from "./controls";
import { Scene, type Peer } from "./Scene";
import { layout, type Stop } from "./navigation";
import Presence from "./Presence";
import "./walk.css";

const route = ["cup", "train", "camera"].map((id) =>
  samples.find((item) => item._id === id)!,
);
type Props = {
  mode: VisitMode;
  items: Exhibit[];
  start: Exhibit;
  offline: boolean;
  exit: () => void;
  loadMore?: () => void;
  loading?: boolean;
};
type Panel = "story" | "add" | "guide" | "look" | "inspect" | "welcome";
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
function Narration({ story }: { story: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const speech = window.speechSynthesis;
    const refresh = () =>
      setVoice(
        speech
          .getVoices()
          .find((v) => v.localService && v.lang.startsWith("en")),
      );
    const timer = setTimeout(refresh, 0);
    speech.addEventListener("voiceschanged", refresh);
    return () => {
      clearTimeout(timer);
      speech.removeEventListener("voiceschanged", refresh);
      speech.cancel();
    };
  }, []);
  if (!voice) return null;
  return (
    <button
      onClick={() => {
        if (speaking) {
          speechSynthesis.cancel();
          setSpeaking(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(story);
        utterance.voice = voice;
        utterance.onend = utterance.onerror = () => setSpeaking(false);
        setSpeaking(true);
        speechSynthesis.speak(utterance);
      }}
    >
      {speaking ? "Stop reading" : "Read aloud"}
    </button>
  );
}
function label(s: Stop) {
  return s.kind === "door"
    ? "Enter " + s.room
    : s.kind === "desk"
      ? "Curator’s desk"
      : s.item.title;
}
function Tour({
  items,
  mode,
  start: current,
  exit,
  offline,
  loadMore,
  loading,
}: Props) {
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
  const [visited, markVisited] = useState(() => new Set<Space>([room]));
  const [seen, markSeen] = useState(() => new Set<string>());
  const [target, choose] = useState(mode === "hall" ? "" : start._id);
  const [near, approach] = useState<Stop>();
  const [story, setStory] = useState(start);
  const [pending, setPending] = useState(false);
  const openOnArrival = useRef(false);
  const [arrival, setArrival] = useState("");
  const [heart, react] = useState(false);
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
    () =>
      room === "Grand Hall"
        ? [route[0]]
        : items.filter((item) => item.room === room),
    [items, room],
  );
  const guidedIndex =
    step < 0 ? -1 : exhibits.findIndex((item) => item._id === route[step]._id);
  const offset = guidedIndex < 0 ? section : Math.floor(guidedIndex / 3) * 3;
  const stops = useMemo(() => {
    const group = exhibits.slice(offset, offset + 3);
    return layout(room, group);
  }, [room, offset, exhibits]);
  const [supported] = useState(
    () => !!document.createElement("canvas").getContext("webgl2"),
  );
  const notice = panel === "welcome" || panel === "look";
  useEffect(() => {
    if (notice || !intro) return;
    const timer = setTimeout(() => hint(false), 6500);
    return () => clearTimeout(timer);
  }, [notice, intro]);
  function go(next: Space, item?: Exhibit, tourStep = -1) {
    setStep(tourStep);
    ctrl.reset();
    approach(undefined);
    setRoom(next);
    markVisited((prev) => new Set(prev).add(next));
    show(undefined);
    const idx = item
      ? items
          .filter((it) => it.room === next)
          .findIndex((it) => it._id === item._id)
      : 0;
    page(Math.max(0, Math.floor(idx / 3) * 3));
    choose(item ? item._id : "");
  }
  function visit(stop: Stop) {
    if (stop.kind === "door") go(stop.room);
    else if (stop.kind === "desk") {
      setStep(-1);
      show("add");
    } else {
      if (route[step]?._id !== stop.item._id) setStep(-1);
      markSeen((prev) => new Set(prev).add(stop.item._id));
      setStory(stop.item);
      show("story");
    }
  }
  function close() {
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
        choose(arrival);
        setArrival("");
      });
      return () => cancelAnimationFrame(t);
    }
  }, [arrival, items, ctrl]);
  useEffect(() => {
    if (!target || notice) return;
    const spot = stops.find((s) => s.kind === "art" && s.item._id === target);
    if (spot) {
      ctrl.walkTo(spot, stops, step >= 0 || openOnArrival.current);
      const t = requestAnimationFrame(() => {
        openOnArrival.current = false;
        choose("");
      });
      return () => cancelAnimationFrame(t);
    }
  }, [ctrl, stops, target, notice, step]);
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
  if (!supported || failed) return <Fallback exit={exit} />;
  if (notice)
    return (
      <Dressing
        initial={look}
        shared={shared}
        online={!offline}
        back={panel === "welcome" ? exit : close}
        enter={(next, live) => {
          if (live && panel === "welcome") ctrl.spawn();
          setLook(next);
          share(live);
          update([]);
          close();
        }}
      />
    );
  return (
    <div className="tour" onPointerDown={() => hint(false)}>
      <div className="world">
        <Canvas
          frameloop="demand"
          dpr={[1, 1.35]}
          camera={{ position: [0, 4, 9], fov: 53, near: 0.08, far: 45 }}
          onCreated={({ gl }) =>
            gl.domElement.addEventListener("webglcontextlost", () => fail(true))
          }
        >
          <color attach="background" args={["#162426"]} />
          <fog attach="fog" args={["#27302e", 10, 25]} />
          <Scene
            key={room + offset}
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
      </div>
      {shared && (
        <Presence
          room={room}
          look={look}
          ctrl={ctrl}
          section={offset}
          update={update}
          heart={heart}
        />
      )}
      <MiniMap
        ctrl={ctrl}
        stops={stops}
        peers={peers}
        open={() => show("guide")}
      />
      <div className="tour-bar">
        <button onClick={exit} aria-label="Back to gallery">
          <ArrowLeft />
          <span>Gallery</span>
        </button>
        <button
          className="location"
          aria-label="Room guide"
          onClick={() => show("guide")}
        >
          <MapIcon /> <span>{room}</span>
        </button>
        <div>
          <span className="visitors">
            <Users />
            {shared ? peers.length + 1 : "Solo"}
          </span>
          <button onClick={() => show("look")} aria-label="Change avatar">
            <Shirt />
          </button>
        </div>
      </div>
      {step >= 0 && !panel && !near && (
        <button
          className="hint tour-step"
          onClick={() => {
            ctrl.stop();
            page(offset);
            setStep(-1);
          }}
        >
          Tour · {step + 1} of 3 · End tour
        </button>
      )}
      {step < 0 && intro && !near && (
        <div className="hint">
          Tap the floor to walk · Select an exhibit or doorway
          <span> · WASD or arrows to move</span>
        </div>
      )}
      <Joystick ctrl={ctrl} />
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
            {panel === "guide" && (
              <>
                <span className="kicker">You are here · {room}</span>
                <h2 id="panel-title">Where to next?</h2>
                <p>
                  Walk through the arches or pick a room. Tap an object to
                  approach it. At the desk, add a memory of your own.
                </p>
                <div className="map-directory">
                  <FloorPlan ctrl={ctrl} stops={stops} peers={peers} />
                  <div>
                    {stops.map((stop, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          close();
                          setStep(-1);
                          requestAnimationFrame(() => ctrl.walkTo(stop, stops));
                        }}
                      >
                        <b>{i + 1}</b>
                        {label(stop)}
                      </button>
                    ))}
                  </div>
                </div>
                <small>
                  Gold arrow · You {shared && " / Teal dots · Nearby visitors"}
                </small>
                <p className="journey-count">
                  This visit · {visited.size} of {rooms.length + 1} spaces
                  explored · {seen.size} {seen.size === 1 ? "story" : "stories"}{" "}
                  opened
                </p>
                <div className="filters">
                  <button
                    aria-pressed={room === "Grand Hall"}
                    onClick={() => go("Grand Hall")}
                  >
                    Grand Hall {visited.has("Grand Hall") ? "✓" : ""}
                  </button>
                  {rooms.map((r, i) => (
                    <button
                      key={r}
                      aria-pressed={r === room}
                      onClick={() => go(r)}
                    >
                      {number(i + 1)} · {r} {visited.has(r) ? "✓" : ""}
                    </button>
                  ))}
                </div>
                <div className="tiles">
                  {exhibits.map((obj) => (
                    <button key={obj._id} onClick={() => go(obj.room, obj)}>
                      <span>
                        <Photo item={obj} />
                      </span>
                      <strong>
                        {obj.title} {seen.has(obj._id) ? "✓" : ""}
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
            {panel === "story" && (
              <>
                {step >= 0 && (
                  <div className="route-bar">
                    <span>Guided tour · {step + 1} of 3</span>
                    <button
                      onClick={() => {
                        const next = route[step + 1];
                        if (next) go(next.room, next, step + 1);
                        else go("Grand Hall");
                      }}
                    >
                      {step < 2 ? "Next exhibit" : "Finish in Grand Hall"}{" "}
                      <ArrowRight />
                    </button>
                  </div>
                )}
                <Story item={story} />
                <div className="story-tools">
                  {story.story && !story.audioUrl && (
                    <Narration story={story.story} />
                  )}
                  {step < 0 && exhibits.length > 1 && (
                    <button
                      onClick={() => {
                        const next =
                          exhibits[
                            (exhibits.findIndex((x) => x._id === story._id) +
                              1) %
                              exhibits.length
                          ];
                        go(next.room, next);
                        openOnArrival.current = true;
                      }}
                    >
                      Next exhibit
                    </button>
                  )}
                  <button onClick={() => show("inspect")}>
                    Inspect object
                  </button>
                  <button onClick={() => show("guide")}>
                    Explore this room
                  </button>
                </div>
              </>
            )}
            {panel === "inspect" && (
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
function Fallback({ exit }: { exit: () => void }) {
  return (
    <div className="notice">
      The 3D museum needs WebGL 2. You can still browse every exhibit.
      <button className="pill" onClick={exit}>
        Back to gallery
      </button>
    </div>
  );
}
export default class Walk extends Component<Props> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render(): ReactNode {
    return this.state.failed ? (
      <Fallback exit={this.props.exit} />
    ) : (
      <Tour {...this.props} />
    );
  }
}
