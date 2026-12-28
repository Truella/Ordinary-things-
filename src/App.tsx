import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

function Gallery() {
  const exhibits = useQuery(api.myFunctions.listExhibits);
  if (!exhibits) return <p role="status">Opening the gallery…</p>;
  if (!exhibits.length) return <p>The collection awaits its first object.</p>;
  return (
    <section className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
      {exhibits.map((item) => (
        <article key={item._id}>
          {item.imageUrl && (
            <img
              className="aspect-square w-full object-contain"
              src={item.imageUrl}
              alt={item.title}
            />
          )}
          <small>
            {item.isDemo ? "Illustrative exhibit" : "Community exhibit"}
          </small>
          <h2 className="my-3 text-3xl">{item.title}</h2>
          <p className="whitespace-pre-wrap">{item.story}</p>
          <footer className="mt-4 italic">
            {[item.contributorName, item.location].filter(Boolean).join(" · ")}
          </footer>
        </article>
      ))}
    </section>
  );
}

export default function App({ connected }: { connected: boolean }) {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <header className="mb-10 border-y py-12">
        <p className="mb-6 font-sans text-xs uppercase tracking-widest text-[#974423]">
          Ordinary objects. Extraordinary stories.
        </p>
        <h1 className="text-5xl tracking-tight sm:text-8xl">
          Museum of
          <br />
          Ordinary Things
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
