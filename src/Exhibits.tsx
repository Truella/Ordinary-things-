import { rememberVisit } from "./visitHistory";
import { Guestbook } from "./Guestbook";
import { useRef, useEffect, useState } from "react";
import { ArrowUpRight, Check, Link2, ArrowRight } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import {
  galleries,
  eras,
  eraOf,
  memories,
  type Gallery,
} from "../convex/rooms";
import { samples, number, type Exhibit } from "./collection";

export function Photo({ item }: { item: Exhibit }) {
  const [failed, setFailed] = useState(false);
  return item.imageUrl && !failed ? (
    <img
      src={item.imageUrl}
      alt={item.photoCredit?.alt ?? item.title}
      onError={() => setFailed(true)}
    />
  ) : (
    <small>Photo unavailable</small>
  );
}
export function Share({ item }: { item: Exhibit }) {
  const [status, setStatus] = useState("");
  const [card, setCard] = useState<"ready" | "busy" | "failed">("ready");
  async function save() {
    setCard("busy");
    try {
      const { downloadCard } = await import("./card");
      await downloadCard(item, link.href);
      setCard("ready");
    } catch {
      setCard("failed");
    }
  }
  const link = new URL(location.href);
  link.hash = "exhibit/" + item._id;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link.href);
      setStatus("Link copied");
    } catch {
      setStatus("manual");
    }
  }
  return (
    <div className="share">
      <button className="text-btn" onClick={() => void copy()}>
        {status === "Link copied" ? <Check /> : <Link2 />}
        <span role="status">
          {status === "Link copied" ? status : "Copy exhibit link"}
        </span>
      </button>
      <button
        className="text-btn"
        disabled={card === "busy"}
        onClick={() => void save()}
      >
        {card === "busy"
          ? "Preparing card…"
          : card === "failed"
            ? "Retry card download"
            : "Download museum card"}
      </button>
      {status === "manual" && (
        <input
          readOnly
          aria-label="Exhibit link"
          value={link.href}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}

function Narration({ story }: { story: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [voice, setVoice] = useState<SpeechSynthesisVoice>();
  useEffect(() => {
    if (!window.speechSynthesis) return;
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
      className="read-story"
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

const transitions: Record<string, string> = {
  cup: "Our first stop is a kitchen. Look closely at this enamel cup.",
  train:
    "Next, we’re in Childhood. Imagine the stripes on a carpet becoming a railway.",
  camera:
    "Our last stop is Journeys. Here’s what one family saved for the ride home.",
};
export function Story({
  item,
  offline,
  guided,
  reply,
  removed,
}: {
  item: Exhibit;
  offline: boolean;
  guided?: boolean;
  reply: () => void;
  removed: () => void;
}) {
  useEffect(() => rememberVisit(item.room, item._id), [item.room, item._id]);
  return (
    <div className="story-layout">
      <div className="detail-img">
        <Photo item={item} />
      </div>
      <article>
        <span className="kicker">
          {item.room}
          {item.vintage && " · " + item.vintage}
        </span>
        <h2 id="panel-title">{item.title}</h2>
        {item.story && !item.audioUrl && (
          <Narration
            story={
              guided ? transitions[item._id] + " " + item.story : item.story
            }
          />
        )}
        {item.audioUrl && (
          <VoicePlayer
            key={"voice-" + item._id}
            src={item.audioUrl}
            vintage={item.vintage}
          />
        )}
        {item.story && <p>{item.story}</p>}
        <div className="byline">
          {item.isDemo ? (
            <>
              Fictional story · Museum collection
              {item.photoCredit && (
                <small className="photo-credit">
                  Photo ·{" "}
                  <a
                    href={item.photoCredit.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.photoCredit.artist}
                  </a>{" "}
                  ·{" "}
                  <a
                    href={item.photoCredit.terms}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.photoCredit.license}
                  </a>
                </small>
              )}
            </>
          ) : (
            <>
              Contributed by {item.contributorName || "Anonymous"}
              {item.location && " · " + item.location}
            </>
          )}
        </div>
        {item.vintage && !offline && <Recollections exhibit={item._id} />}
        <Share item={item} />
        {!offline && (
          <Guestbook
            key={item._id}
            item={item}
            reply={reply}
            removed={removed}
          />
        )}
      </article>
    </div>
  );
}

const descriptions = [
  "Things we reach for every day.",
  "What we carry between places.",
  "Small things from our early years.",
  "Objects that tie us to each other.",
  "Things we used to know · 1950s–2010s",
];
export function Rooms({ enter }: { enter: (room?: Gallery) => void }) {
  return (
    <>
      <span className="kicker">Museum guide</span>
      <h2 id="panel-title">Explore the rooms</h2>
      <div className="room-list">
        {galleries.map((room, i) => {
          const example = samples.find((item) =>
            room === "Vintage Wing" ? item._id === "tape" : item.room === room,
          )!;
          return (
            <button key={room} onClick={() => enter(room)}>
              <span className="kicker">{number(i + 1)}</span>
              <Photo item={example} />
              <span>
                <strong>{room}</strong>
                <small>{descriptions[i]}</small>
              </span>
              <ArrowRight />
            </button>
          );
        })}
      </div>
      <button className="text-btn" onClick={() => enter()}>
        Browse all rooms <ArrowUpRight />
      </button>
    </>
  );
}
export function About({ browse }: { browse: () => void }) {
  return (
    <>
      <span className="kicker">About the museum</span>
      <h2 id="panel-title">
        Ordinary objects.
        <br />
        <i>Extraordinary stories.</i>
      </h2>
      <p>
        This is a museum of the things we keep, and the stories behind them. A
        chipped mug might belong in a kitchen. If it reminds you of your first
        friend, it belongs in Connections.
      </p>
      <p>
        Share a photograph and a memory. We suggest a room using words in your
        title and story. You get the final say. New exhibits appear first in
        their room and in the full exhibition.
      </p>
      <p>
        The eight opening stories are fictional. Each one pairs a real
        photograph with an imagined memory. Open the story for photo credits.
        Visitors share their own photographs and memories.
      </p>
      <button className="pill dark" onClick={browse}>
        Explore the rooms <ArrowRight />
      </button>
    </>
  );
}

export function Decades({
  items,
  jump,
  current,
}: {
  items: Exhibit[];
  jump: (item: Exhibit) => void;
  current?: Exhibit;
}) {
  return (
    <div className="filters" aria-label="Jump to a decade">
      {eras.map((era) => {
        const first = items.find((item) => eraOf(item.vintage) === era);
        return (
          first && (
            <button
              key={era}
              aria-pressed={eraOf(current?.vintage) === era}
              onClick={() => jump(first)}
            >
              {era}
            </button>
          )
        );
      })}
    </div>
  );
}

function visitorToken() {
  const id = crypto.randomUUID();
  try {
    const key = "museum-reactions";
    const saved = localStorage.getItem(key);
    if (saved && /^[a-f0-9-]{36}$/.test(saved)) return saved;
    localStorage.setItem(key, id);
  } catch {
    /* Storage may be disabled. */
  }
  return id;
}
function Recollections({ exhibit }: { exhibit: string }) {
  const [token] = useState(visitorToken);
  const args = { exhibit, token };
  const result = useQuery(api.myFunctions.reactions, args);
  const remember = useMutation(api.myFunctions.remember);
  const [pending, setPending] = useState(false);
  const [failed, fail] = useState(false);
  return (
    <div className="recollections">
      <strong>Do you remember this?</strong>
      <div className="filters">
        {memories.map((text, i) => (
          <button
            key={text}
            disabled={pending || !result}
            aria-pressed={result?.choice === i}
            onClick={() => {
              void (async () => {
                setPending(true);
                fail(false);
                try {
                  await remember({
                    ...args,
                    choice: result?.choice === i ? null : i,
                  });
                } catch {
                  fail(true);
                } finally {
                  setPending(false);
                }
              })();
            }}
          >
            {text} · {result?.counts[i] ?? "…"}
          </button>
        ))}
      </div>
      {failed && (
        <small role="alert">Couldn’t save your reaction. Try again.</small>
      )}
    </div>
  );
}

function VoicePlayer({ src, vintage }: { src: string; vintage?: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, play] = useState(false);
  const [error, fail] = useState(false);
  return (
    <>
      {vintage && (
        <button
          type="button"
          className="cassette"
          aria-label={playing ? "Pause cassette" : "Play cassette"}
          aria-pressed={playing}
          onClick={() => {
            const audio = player.current;
            if (!audio) return;
            if (audio.paused) void audio.play().catch(() => fail(true));
            else audio.pause();
          }}
        >
          <span>Side A · {vintage}</span>
          <span className="reels">
            <i />
            {playing ? "Pause" : "Play memory"}
            <i />
          </span>
        </button>
      )}
      <audio
        ref={player}
        className="memory"
        aria-label="Voice memory"
        controls
        preload="none"
        src={src}
        onPlay={() => {
          play(true);
          fail(false);
        }}
        onPause={() => play(false)}
        onEnded={() => play(false)}
        onError={() => fail(true)}
      />
      {error && (
        <small role="alert">
          Playback unavailable. Try the audio controls again.
        </small>
      )}
    </>
  );
}
