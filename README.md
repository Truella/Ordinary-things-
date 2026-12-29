# Museum of Ordinary Things

![The last frame on display in the Journeys room](docs/gallery/desktop.webp)

[Mobile view](docs/gallery/mobile.webp)

A community photo and story gallery built with React, Vite, TypeScript, Tailwind and Convex.
See the [PRD](docs/museum-prd.md) and [build plan](docs/museum-build-plan.md).

Use Node 24 and run `npm ci`. Run `npm run frontend` for Vite alone.
Without VITE_CONVEX_URL the gallery shows a read-only sample collection.
Use the arrow keys or navigation buttons to move between exhibits. Swipe on
touch screens. Select an exhibit to read its story and press Escape to return.
To connect to an existing development backend, set VITE_CONVEX_URL in
.env.local and restart Vite. Run `npm run dev` only when ready to configure
Convex and sync the functions to a development deployment.

Run `npm run build`, `npm run lint` and `node --test tests/*.test.mjs` to check the app.

## How the collection works

The museum displays one object at a time. Open Rooms to follow a theme, or
All objects to browse the index. The five fictional exhibits in
`src/collection.ts` use AI-generated illustrations and need no database seed.
Older seeded demo records remain in storage and are excluded from the live
feed. Contributor photographs appear intact in a frame on the plinth.

Visitors can leave room placement on Auto or choose Home & Rituals, Journeys,
Childhood or Connections. The shared rules in `convex/rooms.ts` match distinct
English keywords. A story match earns two points and a title match one.
Ties follow room order. Home & Rituals is the fallback. Convex saves the
chosen room or calculates the suggestion at creation. Older contributions
without a room get a suggestion at read time.

The index loads the newest 36 visitor exhibits first. Use Load earlier exhibits
to expand it. Room filters apply to the loaded entries. The current exhibit
stays in view as submissions arrive. Copy exhibit link opens a specific
object even outside the first page. These links work on the same deployment
while the exhibit is public. Local development links only work on your machine.

To smoke test, open the gallery in two tabs. In one, choose **Add an object**,
preview a JPEG, PNG or WebP up to 5 MB, fill in the title and story, confirm
permission and submit. The second tab should show the new object without a
reload. Open it and check the image and story. Only use content you can share
publicly. Uploads are anonymous and public. Before public launch consider
rate limits, moderation and cleanup for abandoned uploads.

Adapted from the [Convex React Vite template](https://github.com/convex/templates/tree/main/template-react-vite)
under its [Apache license](docs/convex-template-license.txt).
