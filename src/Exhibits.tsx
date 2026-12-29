import { useState } from "react";
import { ArrowUpRight, Check, Link2, ArrowRight } from "lucide-react";
import { rooms, type Room } from "../convex/rooms";
import { samples, number, type Exhibit } from "./collection";

export function Photo({ item }: { item: Exhibit }) {
  const [failed, setFailed] = useState(false);
  return item.imageUrl && !failed ? (
    <img src={item.imageUrl} alt={item.title} onError={() => setFailed(true)} />
  ) : (
    <small>Photo unavailable</small>
  );
}
export function Share({ item }: { item: Exhibit }) {
  const [status, setStatus] = useState("");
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

export function Story({ item }: { item: Exhibit }) {
  return (
    <div className="story-layout">
      <div className="detail-img">
        <Photo item={item} />
      </div>
      <article>
        <span className="kicker">{item.room}</span>
        <h2 id="panel-title">{item.title}</h2>
        {item.audioUrl && (
          <audio
            className="memory"
            aria-label="Voice memory"
            controls
            preload="none"
            src={item.audioUrl}
          />
        )}
        {item.story && <p>{item.story}</p>}
        <div className="byline">
          {item.isDemo ? (
            "Fictional exhibit · Museum collection"
          ) : (
            <>
              Contributed by {item.contributorName || "Anonymous"}
              {item.location && " · " + item.location}
            </>
          )}
        </div>
        <Share item={item} />
      </article>
    </div>
  );
}

const descriptions = [
  "Things we reach for every day.",
  "What we carry between places.",
  "Small things from our early years.",
  "Objects that tie us to each other.",
];
export function Rooms({ enter }: { enter: (room?: Room) => void }) {
  return (
    <>
      <span className="kicker">Museum guide</span>
      <h2 id="panel-title">Explore the rooms</h2>
      <div className="room-list">
        {rooms.map((room, i) => {
          const example = samples.find((item) => item.room === room)!;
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
        The five opening exhibits are fictional, with AI-generated
        illustrations. Visitor exhibits use the photos and words people submit.
      </p>
      <button className="pill dark" onClick={browse}>
        Explore the rooms <ArrowRight />
      </button>
    </>
  );
}
