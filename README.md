# Museum of Ordinary Things

A read-only gallery starter built with React, Vite, TypeScript, Tailwind and Convex.
See the [PRD](docs/museum-prd.md) and [build plan](docs/museum-build-plan.md).

Use Node 24 and run `npm ci`. Run `npm run frontend` for Vite alone.
Without VITE_CONVEX_URL the gallery shows an offline message.
To connect to an existing development backend, set VITE_CONVEX_URL in
.env.local and restart Vite. Run `npm run dev` only when ready to configure
Convex and sync the functions to a development deployment.

Run `npm run build` and `npm run lint` to check the starter.
Uploads, sample exhibits and partner integrations are still planned.

Adapted from the [Convex React Vite template](https://github.com/convex/templates/tree/main/template-react-vite)
under its [Apache license](docs/convex-template-license.txt).
