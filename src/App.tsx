import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery } from "convex/react";
import { motion, MotionConfig } from "motion/react";
import { api } from "../convex/_generated/api";
import { collection } from "../convex/collection";
import { Contribution } from "./Contribution";

type Exhibit = {
  _id: string;
  title: string;
  story: string;
  imageUrl?: string | null;
  isDemo: boolean;
  contributorName?: string;
  location?: string;
};
const samples = collection.map(([slug, title, story]) => ({
  _id: slug,
  title,
  story,
  imageUrl: "/" + slug + ".svg",
  isDemo: true,
}));
const number = (index: number) => String(index).padStart(2, "0");

function Photo({ item }: { item: Exhibit }) {
  const [failed, setFailed] = useState(false);
  return item.imageUrl && !failed ? (
    <img src={item.imageUrl} alt={item.title} onError={() => setFailed(true)} />
  ) : (
    <span>Photo unavailable</span>
  );
}

function Story({ item, close }: { item: Exhibit; close: () => void }) {
  return (
    <dialog
      className="story"
      aria-labelledby="story-title"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onClose={close}
    >
      <button
        className="close"
        onClick={(e) => e.currentTarget.closest("dialog")?.close()}
      >
        Close exhibit ×
      </button>
      <Photo item={item} />
      {item.isDemo && <small>Illustrative exhibit · Fiction</small>}
      <h2 id="story-title">{item.title}</h2>
      <p className="whitespace-pre-wrap text-xl">{item.story}</p>
      <footer className="mt-5 italic">
        Contributed by {item.contributorName || "Anonymous"}
        {item.location && " · " + item.location}
      </footer>
    </dialog>
  );
}

function Exhibition({
  items,
  offline = false,
}: {
  items: Exhibit[];
  offline?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<string>();
  const [story, setStory] = useState<Exhibit>();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState<string>();
  const index = Math.max(
    0,
    items.findIndex((item) => item._id === active),
  );
  function go(i: number) {
    const item = items[i];
    if (!item) return;
    setActive(item._id);
    const button = document.getElementById(item._id);
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ inline: "center", block: "nearest" });
  }
  useEffect(() => {
    if (!added) return;
    const node = document.getElementById(added);
    if (node) {
      node.focus({ preventScroll: true });
      node.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, [added]);
  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (story || adding || event.altKey || event.metaKey || event.ctrlKey)
        return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        go(index + (event.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  });
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    function sync() {
      if (!node || !node.clientWidth) return;
      const step = node.children[0]?.clientWidth;
      if (!step) return;
      const first = Math.round(node.scrollLeft / step);
      const visible = Math.round(node.clientWidth / step);
      if (index >= first && index < first + visible) return;
      const item = items[first + Math.floor(visible / 2)];
      if (item) setActive(item._id);
    }
    node.addEventListener("scrollend", sync);
    return () => node.removeEventListener("scrollend", sync);
  }, [items, index]);
  return (
    <>
      <header>
        <div className="brand">
          <svg
            aria-hidden="true"
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M4 35V19a16 16 0 0 1 32 0v16H4Zm5 0V19a11 11 0 0 1 22 0v16m-17 0V19a6 6 0 0 1 12 0v16M1 38h38" />
          </svg>
          Museum of
          <br />
          Ordinary Things
        </div>
        {offline ? (
          <small>Offline · sample collection</small>
        ) : (
          <button
            className="primary"
            ref={add}
            onClick={() => {
              setAdded(undefined);
              setAdding(true);
            }}
          >
            <span aria-hidden="true">＋</span> Add an object
          </button>
        )}
      </header>
      <div className="intro">
        <h1>
          Ordinary objects. <em>Extraordinary stories.</em>
        </h1>
        <p>A museum of the things we keep, and the stories behind them.</p>
      </div>
      {added && (
        <p role="status" className="text-center">
          Your object is now part of the museum.
        </p>
      )}
      {items.length === 0 ? (
        <p className="notice">The museum is waiting for its first object.</p>
      ) : (
        <>
          <div className="room">
            <div
              ref={rail}
              className="rail"
              role="region"
              aria-label="Exhibits"
            >
              {items.map((item, i) => (
                <button
                  key={item._id}
                  id={item._id}
                  className="exhibit"
                  aria-current={index === i}
                  onFocus={() => setActive(item._id)}
                  onClick={() => {
                    setActive(item._id);
                    setStory(item);
                  }}
                >
                  <motion.span
                    className="object"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.35 }}
                  >
                    <Photo item={item} />
                  </motion.span>
                  <span className="stone">
                    <span className="plate">
                      <small>
                        {number(i + 1)} ·{" "}
                        {item.isDemo
                          ? "Illustrative exhibit"
                          : "Community exhibit"}
                      </small>
                      <strong>{item.title}</strong>
                      <span className="read">Read the story ↗</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <nav aria-label="Gallery navigation">
            <button
              aria-label="Previous exhibit"
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              ←
            </button>
            <span aria-live="polite">
              {number(index + 1)} <span className="rule" />{" "}
              {number(items.length)}
              <span className="sr-only"> {items[index].title}</span>
            </span>
            <button
              aria-label="Next exhibit"
              disabled={index === items.length - 1}
              onClick={() => go(index + 1)}
            >
              →
            </button>
          </nav>
        </>
      )}
      {story && (
        <Story
          item={story}
          close={() => {
            setStory(undefined);
            document.getElementById(story._id)?.focus({ preventScroll: true });
          }}
        />
      )}
      {adding && (
        <Contribution
          close={() => {
            setAdding(false);
            requestAnimationFrame(() => add.current?.focus());
          }}
          done={(id) => {
            setAdding(false);
            setAdded(id);
            setActive(id);
          }}
        />
      )}
    </>
  );
}

function Live() {
  const items = useQuery(api.myFunctions.listExhibits);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(timer);
  }, []);
  if (!items)
    return slow ? (
      <Retry />
    ) : (
      <p className="notice" role="status">
        Opening the gallery…
      </p>
    );
  return <Exhibition items={items} />;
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
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Retry /> : this.props.children;
  }
}
export default function App({ connected }: { connected: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      <main>
        <Boundary>
          {connected ? <Live /> : <Exhibition items={samples} offline />}
        </Boundary>
      </main>
    </MotionConfig>
  );
}
