import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { Contribution } from "./Contribution";

function Gallery() {
  const exhibits = useQuery(api.myFunctions.listExhibits);
  const [adding, setAdding] = useState(false);
  const [selected, select] = useState<Id<"exhibits">>();
  const [added, setAdded] = useState<Id<"exhibits">>();
  const current = exhibits?.find((item) => item._id === selected);
  useEffect(() => {
    if (added && exhibits?.[0]?._id === added)
      document.getElementById(added)?.focus();
  }, [added, exhibits]);
  return (
    <>
      <div className="my-8 flex flex-wrap items-center justify-between gap-4">
        <p>A museum of the things we keep, and the stories behind them.</p>
        <button
          className="primary"
          onClick={() => {
            setAdded(undefined);
            setAdding(true);
          }}
        >
          Add an object
        </button>
      </div>
      {added && (
        <p role="status" className="mb-4">
          Your object is now part of the museum.
        </p>
      )}
      {!exhibits ? (
        <p>Opening the gallery…</p>
      ) : !exhibits.length ? (
        <p>The museum is waiting for its first object.</p>
      ) : (
        <section
          aria-label="Exhibits"
          className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3"
        >
          {exhibits.map((item) => (
            <button
              className="group text-left"
              key={item._id}
              id={item._id}
              onClick={() => select(item._id)}
            >
              <div className="display">
                {item.imageUrl && <img src={item.imageUrl} alt={item.title} />}
              </div>
              <small>
                {item.isDemo
                  ? "Illustrative exhibit · Fiction"
                  : "Community exhibit"}
              </small>
              <h2>{item.title}</h2>
              <span className="underline underline-offset-4">
                Read the story
              </span>
            </button>
          ))}
        </section>
      )}
      {adding && (
        <Contribution
          close={() => setAdding(false)}
          done={(id) => {
            setAdding(false);
            setAdded(id);
          }}
        />
      )}
      {current && (
        <dialog
          aria-labelledby="story-title"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => select(undefined)}
        >
          <button
            className="mb-4 underline"
            onClick={(event) => event.currentTarget.closest("dialog")?.close()}
          >
            Close exhibit
          </button>
          {current.imageUrl && (
            <img
              className="mx-auto max-h-[40vh]"
              src={current.imageUrl}
              alt={current.title}
            />
          )}
          {current.isDemo && <small>Illustrative exhibit · Fiction</small>}
          <h2 id="story-title">{current.title}</h2>
          <p className="whitespace-pre-wrap text-xl">{current.story}</p>
          <footer className="mt-5 italic">
            Contributed by {current.contributorName || "Anonymous"}
            {current.location && " · " + current.location}
          </footer>
        </dialog>
      )}
    </>
  );
}

export default function App({ connected }: { connected: boolean }) {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="border-b pb-9">
        <p className="mb-8 font-sans text-xs uppercase tracking-[.22em] text-[#974423]">
          Museum of Ordinary Things
        </p>
        <h1 className="text-5xl tracking-tight sm:text-8xl">
          Ordinary objects.
          <br />
          <em>Extraordinary stories.</em>
        </h1>
      </header>
      {connected ? (
        <Gallery />
      ) : (
        <p>
          Gallery offline. Set VITE_CONVEX_URL and restart Vite to connect the
          collection.
        </p>
      )}
    </main>
  );
}
