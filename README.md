# Museum of Ordinary Things

A community photo and story gallery built with React, Vite, TypeScript, Tailwind and Convex.
See the [PRD](docs/museum-prd.md) and [build plan](docs/museum-build-plan.md).

Use Node 24 and run `npm ci`. Run `npm run frontend` for Vite alone.
Without VITE_CONVEX_URL the gallery shows a read-only sample collection.
Use the arrow keys or navigation buttons to move between exhibits. Swipe on
touch screens. Select an exhibit to read its story and press Escape to return.
To connect to an existing development backend, set VITE_CONVEX_URL in
.env.local and restart Vite. Run `npm run dev` only when ready to configure
Convex and sync the functions to a development deployment.

Run `npm run build` and `npm run lint` to check the starter.

With the development backend running, use `npx convex run myFunctions:seed`
in another terminal to load three fictional exhibits. Running it again skips
seeding when demo records exist.

To smoke test, open the gallery in two tabs. In one, choose **Add an object**,
preview a JPEG, PNG or WebP up to 5 MB, fill in the title and story, confirm
permission and submit. The second tab should show the new object without a
reload. Open it and check the image and story. Only use content you can share
publicly. Uploads are anonymous and public. Before public launch consider
rate limits, moderation and cleanup for abandoned uploads.

Adapted from the [Convex React Vite template](https://github.com/convex/templates/tree/main/template-react-vite)
under its [Apache license](docs/convex-template-license.txt).
