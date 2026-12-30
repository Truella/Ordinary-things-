import { reportFailure } from "./reportFailure";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { usePaginatedQuery, useQuery } from "convex/react";
import { motion, MotionConfig } from "motion/react";
import {
  Footprints,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  Menu,
  Plus,
  ScanSearch,
  X,
  ChevronDown,
} from "lucide-react";
import { api } from "../convex/_generated/api";
import { galleries, type Gallery } from "../convex/rooms";
import { inRoom, samples, number, type Exhibit } from "./collection";
import Entrance, { type VisitMode } from "./Entrance";
import { Contribution } from "./Contribution";
import { Photo, Decades, Story, Rooms, About } from "./Exhibits";

import { Arrival } from "./Pedestal";
import { usePassport } from "./visitHistory";
import Visit from "./Visit";
type Panel =
  | "rooms"
  | "about"
  | "collection"
  | "story"
  | "add"
  | "inspect"
  | "menu"
  | "arrival";
type TourProps = {
  items: Exhibit[];
  offline?: boolean;
  loadMore?: () => void;
  loading?: boolean;
  missing?: boolean;
};
function exhibitHash() {
  return location.hash.match(/^#exhibit\/([\w-]+)$/)?.[1];
}

function Exhibition({ items, offline, loadMore, loading, missing }: TourProps) {
  const passport = usePassport();
  const [entrance, welcome] = useState(() => !exhibitHash());
  const [walking, walk] = useState<VisitMode>();
  const [room, filter] = useState<Gallery>();
  const [indexRoom, setIndexRoom] = useState<Gallery>();
  const [id, select] = useState(() => exhibitHash() ?? items[0]._id);
  const [parent, respond] = useState<Exhibit>();
  const [panel, open] = useState<Panel>();
  const [pending, setPending] = useState(false);
  const [direction, setDirection] = useState(1);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const read = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const catalog = indexRoom ? inRoom(items, indexRoom) : items;
  const visible = room ? inRoom(items, room) : items;
  const index = Math.max(
    0,
    visible.findIndex((item) => item._id === id),
  );
  const item = visible[index];
  const start = Math.max(0, Math.min(index - 2, visible.length - 5));
  const excerpt = item.story.split("\n")[0];
  function show(which: Panel) {
    if (which === "story") select(item._id);
    if (!panel) trigger.current = document.activeElement as HTMLElement;
    if (which === "collection") setIndexRoom(room);
    open(which);
  }
  function dismiss() {
    if (pending) return;
    dialog.current?.close();
    respond(undefined);
    open(undefined);
    const target = trigger.current;
    requestAnimationFrame(() => {
      (target?.isConnected && target !== document.body
        ? target
        : read.current
      )?.focus({ preventScroll: true });
    });
  }
  function go(next: string, delta = 1) {
    setDirection(delta);
    select(next);
    if (location.hash)
      history.replaceState(null, "", location.pathname + location.search);
    if (panel) {
      trigger.current = read.current;
      dismiss();
    }
  }
  function step(delta: number) {
    if (room && visible.length === 1) {
      enter(
        galleries[
          (galleries.indexOf(room) + delta + galleries.length) %
            galleries.length
        ],
      );
      return;
    }
    go(visible[(index + delta + visible.length) % visible.length]._id, delta);
  }
  function enter(next?: Gallery) {
    filter(next);
    go((next ? inRoom(items, next)[0] : items[0])._id);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (entrance || walking || panel || e.altKey || e.ctrlKey || e.metaKey)
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        step(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    if (!panel) return;
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    node?.scrollTo(0, 0);
    node
      ?.querySelector<HTMLButtonElement>(".close")
      ?.focus({ preventScroll: true });
  }, [panel]);

  if (walking)
    return (
      <Visit
        contribute={(source) => {
          respond(source);
          walk(undefined);
          show("add");
        }}
        start={item}
        offline={!!offline}
        mode={walking}
        exit={() => walk(undefined)}
        items={items}
        loadMore={loadMore}
        loading={loading}
      />
    );
  if (entrance)
    return (
      <Entrance
        count={offline || loadMore || loading ? undefined : items.length}
        spotlight={(obj) => {
          welcome(false);
          filter(undefined);
          select(obj._id);
          open("story");
        }}
        offline={!!offline}
        visit={(mode) => {
          welcome(false);
          if (mode !== "gallery") walk(mode);
        }}
        contribute={() => {
          welcome(false);
          show("add");
        }}
      />
    );
  const titleWords = item.title.split(" ");
  const last = titleWords.pop();
  return (
    <div className="museum">
      <header>
        <button
          className="brand"
          onClick={() => {
            enter();
            welcome(true);
          }}
          aria-label="Museum of Ordinary Things, home"
        >
          <img src="/museum.svg" alt="" />
          <span>
            Museum of
            <br />
            Ordinary Things
          </span>
        </button>
        <div className="links">
          <button aria-current="page" onClick={() => enter()}>
            Exhibition
          </button>
          <button onClick={() => show("rooms")}>Rooms</button>
          <button onClick={() => show("about")}>About</button>
        </div>
        <div className="actions">
          <button className="pill add" onClick={() => show("add")}>
            <Plus />
            Add an object
          </button>
          <button
            className="menu"
            aria-label="Menu"
            onClick={() => show("menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <section
        className="stage"
        aria-label="Exhibition"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current =
            e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const origin = touch.current;
          touch.current = null;
          if (!origin) return;
          const dx = e.changedTouches[0].clientX - origin.x;
          if (
            Math.abs(dx) > 50 &&
            Math.abs(dx) >
              1.4 * Math.abs(e.changedTouches[0].clientY - origin.y)
          )
            step(dx < 0 ? 1 : -1);
        }}
      >
        <div
          data-room={galleries.indexOf(item.room)}
          className="architecture"
          aria-hidden="true"
        />
        <motion.div
          key={"label" + item._id}
          className="label"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <button className="kicker room-link" onClick={() => show("rooms")}>
            Room {number(galleries.indexOf(item.room) + 1)} <span /> {item.room}{" "}
            <ChevronDown />
          </button>
          <h1
            className={
              item.title.length > 32
                ? "long"
                : item.title.length > 17
                  ? "medium"
                  : ""
            }
          >
            {titleWords.join(" ")} <i>{last}</i>
          </h1>
          {excerpt && (
            <p className="excerpt">
              “
              {excerpt.length > 119
                ? excerpt.slice(0, 116).trimEnd() + "…"
                : excerpt}
              ”
            </p>
          )}
          <div className="credit">
            {item.isDemo
              ? "Fictional exhibit"
              : item.contributorName || "Anonymous"}
            {item.location && " · " + item.location}
          </div>
          <div className="tour-actions">
            <button className="pill tour-start" onClick={() => walk("gallery")}>
              <Footprints /> Walk through
            </button>
            <button
              ref={read}
              className="pill read"
              onClick={() => show("story")}
            >
              {item.audioUrl
                ? "Listen to the story"
                : item.story
                  ? "Read the story"
                  : "View details"}{" "}
              <ArrowUpRight />
            </button>
          </div>
        </motion.div>
        <div className="mount">
          <motion.button
            key={panel === "arrival" ? "preparing" : item._id}
            aria-label={"Inspect " + item.title}
            className={"artifact " + (item.isDemo ? item._id : "framed")}
            onClick={() => show("inspect")}
            initial={{ opacity: 0, x: 26 * direction }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            whileHover={{ scale: 1.035 }}
          >
            <Photo item={item} />
            <span className="zoom">
              <ScanSearch />
            </span>
          </motion.button>
        </div>
        {offline && <span className="banner">Offline · Sample collection</span>}
        {missing && id === exhibitHash() && (
          <span className="banner" role="status">
            Exhibit unavailable · Showing the collection
          </span>
        )}
      </section>
      <nav aria-label="Gallery navigation">
        <div className="steps">
          <button
            className="circle"
            aria-label={
              visible.length === 1 ? "Previous room" : "Previous exhibit"
            }
            onClick={() => step(-1)}
          >
            <ArrowLeft />
          </button>
          <span className="count" aria-live="polite">
            {visible.length === 1 ? (
              "Rooms"
            ) : (
              <>
                {number(index + 1)} <b>/</b> {number(visible.length)}
                {loadMore ? "+" : ""}
              </>
            )}
            <span className="sr-only"> {item.title}</span>
          </span>
          <button
            className="circle"
            aria-label={visible.length === 1 ? "Next room" : "Next exhibit"}
            onClick={() => step(1)}
          >
            <ArrowRight />
          </button>
        </div>
        <div className="thumbs">
          {visible.slice(start, start + 5).map((entry, i) => (
            <button
              className="thumb"
              key={entry._id}
              aria-current={entry._id === item._id}
              aria-label={"View " + entry.title}
              onClick={() => go(entry._id, start + i - index)}
            >
              <Photo item={entry} />
            </button>
          ))}
        </div>
        <button className="browse" onClick={() => show("collection")}>
          <LayoutGrid /> <span>{room ?? "All objects"}</span>
        </button>
      </nav>
      {panel && (
        <dialog
          className={panel}
          ref={dialog}
          aria-labelledby="panel-title"
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) dismiss();
          }}
        >
          <div className="sheet">
            <button
              className="close"
              aria-label={panel === "story" ? "Close exhibit" : "Close"}
              disabled={pending}
              onClick={dismiss}
            >
              <X />
            </button>
            {panel === "menu" && (
              <>
                <h2 id="panel-title">Visit</h2>
                <div className="menu-list">
                  <button onClick={() => enter()}>Exhibition</button>
                  <button onClick={() => show("rooms")}>Rooms</button>
                  <button onClick={() => show("collection")}>
                    All objects
                  </button>
                  <button onClick={() => show("about")}>About</button>
                </div>
              </>
            )}
            {panel === "rooms" && <Rooms enter={enter} />}
            {panel === "about" && <About browse={() => show("rooms")} />}
            {panel === "inspect" && (
              <>
                <Photo item={item} />
                <h2 id="panel-title">{item.title}</h2>
                <button className="text-btn" onClick={() => show("story")}>
                  {item.audioUrl
                    ? "Listen to the story"
                    : item.story
                      ? "Read the story"
                      : "View details"}{" "}
                  <ArrowUpRight />
                </button>
              </>
            )}
            {panel === "story" && id !== item._id && (
              <h2 id="panel-title">This exhibit has left the museum.</h2>
            )}
            {panel === "story" && id === item._id && (
              <Story
                item={item}
                offline={!!offline}
                reply={() => {
                  respond(item);
                  show("add");
                }}
                removed={dismiss}
              />
            )}
            {panel === "add" &&
              (offline ? (
                <>
                  <h2 id="panel-title">Sample collection</h2>
                  <p>
                    This gallery is read-only. Connect the museum to Convex to
                    publish a photo or recording.
                  </p>
                </>
              ) : (
                <Contribution
                  parent={parent}
                  pending={pending}
                  setPending={setPending}
                  done={(newId) => {
                    respond(undefined);
                    filter(undefined);
                    select(newId);
                    open("arrival");
                    trigger.current = read.current;
                    history.replaceState(
                      null,
                      "",
                      location.pathname + location.search,
                    );
                  }}
                />
              ))}
            {panel === "arrival" &&
              (item._id === id ? (
                <Arrival item={item} view={dismiss} />
              ) : (
                <h2 id="panel-title">Preparing your exhibit…</h2>
              ))}
            {panel === "collection" && (
              <>
                <span className="kicker">Museum index</span>
                <h2 id="panel-title">All objects</h2>
                <div className="filters">
                  {[undefined, ...galleries].map((r) => (
                    <button
                      key={r ?? "all"}
                      aria-pressed={r === indexRoom}
                      onClick={() => setIndexRoom(r)}
                    >
                      {r ?? "All"}
                    </button>
                  ))}
                </div>
                {indexRoom === "Vintage Wing" && (
                  <Decades
                    items={catalog}
                    jump={(it) => {
                      filter(indexRoom);
                      go(it._id);
                    }}
                  />
                )}
                <div className="tiles">
                  {catalog.map((entry) => (
                    <button
                      key={entry._id}
                      onClick={() => {
                        filter(indexRoom);
                        go(entry._id);
                      }}
                    >
                      <span>
                        <Photo item={entry} />
                      </span>
                      <strong>{entry.title}</strong>
                      <small>
                        {passport.last > 0 &&
                        (entry.createdAt ?? 0) > passport.last &&
                        !passport.stories.has(entry._id)
                          ? "New · "
                          : ""}
                        {entry.vintage && entry.vintage + " · "}
                        {entry.isDemo ? "Fictional exhibit" : entry.room}
                      </small>
                    </button>
                  ))}
                </div>
                {loadMore && (
                  <button
                    className="text-btn"
                    disabled={loading}
                    onClick={loadMore}
                  >
                    {loading ? "Loading…" : "Load earlier exhibits"}
                  </button>
                )}
              </>
            )}
          </div>
        </dialog>
      )}
    </div>
  );
}

function Live() {
  const [link] = useState(exhibitHash);
  const external = link && !samples.some((item) => item._id === link);
  const linked = useQuery(
    api.myFunctions.findExhibit,
    external ? { id: link } : "skip",
  );
  const { results, status, loadMore } = usePaginatedQuery(
    api.myFunctions.listExhibits,
    {},
    { initialNumItems: 36 },
  );
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  if (
    link &&
    (status === "LoadingFirstPage" || (external && linked === undefined))
  )
    return slow ? (
      <Retry />
    ) : (
      <p className="notice" role="status">
        Opening the gallery…
      </p>
    );
  const extra =
    linked && !results.some((item) => item._id === linked._id) ? [linked] : [];
  return (
    <Exhibition
      items={[...results, ...extra, ...samples]}
      offline={slow && status === "LoadingFirstPage"}
      missing={!!external && linked === null}
      loading={status === "LoadingMore"}
      loadMore={status === "Exhausted" ? undefined : () => loadMore(36)}
    />
  );
}
function Retry() {
  return (
    <div className="notice" role="alert">
      The gallery couldn’t connect.{" "}
      <button className="underline" onClick={() => location.reload()}>
        Try again
      </button>
    </div>
  );
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  componentDidCatch() {
    reportFailure("gallery");
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Retry /> : this.props.children;
  }
}
export default function App({ connected }: { connected: boolean }) {
  const [route, setRoute] = useState(location.hash);
  useEffect(() => {
    function sync() {
      setRoute(location.hash);
    }
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <main>
        <Boundary key={route}>
          {connected ? (
            <Live />
          ) : (
            <Exhibition
              items={samples}
              offline
              missing={
                !!exhibitHash() && !samples.some((i) => i._id === exhibitHash())
              }
            />
          )}
        </Boundary>
      </main>
    </MotionConfig>
  );
}
