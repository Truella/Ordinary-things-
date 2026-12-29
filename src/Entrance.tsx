import { ArrowRight, Footprints, Plus, LayoutGrid } from "lucide-react";
import "./entrance.css";

export type VisitMode = "hall" | "guided" | "gallery";

export default function Entrance({
  visit,
  contribute,
  offline,
}: {
  visit: (mode: VisitMode) => void;
  contribute: () => void;
  offline: boolean;
}) {
  return (
    <section className="entrance" aria-labelledby="museum-title">
      <div className="entrance-art" aria-hidden="true" />
      <div className="entry-nav">
        <img src="/museum.svg" alt="" width="44" height="44" />
        <button onClick={() => visit("gallery")}>
          <LayoutGrid /> Browse collection
        </button>
      </div>
      <div className="invitation">
        <div className="entry-rule">A living collection</div>
        <h1 id="museum-title">
          The Museum of <i>Ordinary Things</i>
        </h1>
        <p>
          Some things are too ordinary for a museum.
          <br /> Until you hear their story.
        </p>
        <div className="entry-actions">
          <button onClick={() => visit("hall")}>
            Enter the museum <ArrowRight />
          </button>
          <button onClick={() => visit("guided")}>
            <Footprints /> Take a guided tour
          </button>
        </div>
        {offline ? (
          <small>Offline · Sample collection</small>
        ) : (
          <button className="donate" onClick={contribute}>
            <Plus /> Add an object
          </button>
        )}
      </div>
    </section>
  );
}
