# Hackathon log

- **Project:** Museum of Ordinary Things
- **Event:** Build Break
- **What it does:** Visitors walk through a shared museum of everyday objects, photographs and voice memories.
- **Live app:** https://fantastic-grasshopper-159.eu-west-1.convex.site
- **Repo:** https://github.com/Truella/Ordinary-things-
- **Frontend:** Convex static hosting
- **Convex deployment:** https://fantastic-grasshopper-159.eu-west-1.convex.cloud
- **Components:** @convex-dev/static-hosting
- **Partner stack:** convex, assemblyai, sentry
- **Convex features:** schema, tables, indexes, realtime queries, paginated queries, mutations, actions, file storage, scheduled functions, static hosting
- **Auth:** none
- **AI models:** AssemblyAI universal-2 (optional, disabled on Development)
- **Started:** 2026-12-28T07:18:57Z
- **Last updated:** 2026-12-30T18:29:47Z

## Partner evidence

- **Convex:** Validates contributions, stores photos and voice recordings, shares live visitor positions and counts exhibit reactions. Static hosting serves the gallery and 3D tour on the development deployment (`convex/schema.ts`, `convex/myFunctions.ts`, `convex/visitors.ts`, `src/App.tsx`, `convex/convex.config.ts`).

- **AssemblyAI:** Optional transcription is wired to the EU API in `convex/assembly.ts` and `convex/transcription.ts`. The consent and editing controls in `src/Transcript.tsx` require server configuration. Development reports it disabled. Provider responses were simulated, so live transcription remains unverified.

- **Sentry:** Optional forwarding in `convex/monitoring.ts` and `convex/sentry.ts` accepts fixed error categories from `src/reportFailure.ts`. It stays off without a server DSN. A mock receiver verified the envelope in `tests/sentry.test.mjs`. Live delivery remains unverified.

## Log

### 2026-12-28 - 49240dd
Built a read-only gallery in React and TypeScript. The Convex query requests
up to 50 community exhibits and 5 illustrative exhibits.
Verified the offline screen in Chromium. The live query is still untested.

### 2026-12-28 - 3d9f2b7
Visitors can preview a photo, publish a story and open an exhibit to read it.
Added three fictional exhibits and validated uploads in Convex
(`src/Contribution.tsx`, `convex/myFunctions.ts`, `convex/validation.ts`).
Verified retry after an interrupted upload and live updates in a second tab
against a local Convex backend.

### 2026-12-28 - fac6a67
Visitors can browse the museum with arrow keys, buttons or swipes, open a
story and return to the same exhibit. Added a read-only sample gallery for
unconfigured installations (`src/App.tsx`, `src/index.css`, `convex/collection.ts`).
Tested mobile swiping, reduced motion, keyboard focus and two-tab updates.

### 2026-12-29 - 23c9a00
Visitors can explore four rooms, inspect an object and copy its exhibit link.
Contributors can accept a keyword-based room suggestion or choose a room.
Convex saves the placement and paginates the collection
(`convex/rooms.ts`, `convex/myFunctions.ts`, `src/App.tsx`, `src/Contribution.tsx`).
Tested room changes, swiping, upload retry, live updates and direct links locally.

### 2026-12-29 - 1f2cf53
Visitors can customize an avatar, walk between rooms and exhibit an object at
the curator’s desk. Shared visits use Convex to sync movement and hearts,
then remove inactive visitors (`src/walk/Tour.tsx`, `convex/visitors.ts`).
Tested two browsers together, the mobile joystick, doors, the contribution
flow and automatic cleanup against local Convex.

### 2026-12-29 - working tree
Configured Convex to serve the gallery and 3D tour with separate development
and production commands (`convex/convex.config.ts`, `package.json`).
Verified all 22 build files and direct links on a local Convex server.
Published the museum to Convex Development and verified all 22 hosted files
against the build. Two browsers joined the same room on the live site.
Tested the joystick in a mobile viewport. Production remains unpublished.

### 2026-12-29 - working tree
Visitors can share a photo, a voice memory or both from the gallery or curator’s
desk. Recordings play in the story panel (`src/capture.ts`, `src/Contribution.tsx`,
`src/Exhibits.tsx`, `convex/myFunctions.ts`). Tested all three upload paths and
retry locally. Verified 23 files on Convex Development and checked previews,
playback and microphone denial with simulated media in a mobile viewport.

### 2026-12-29 - working tree
Added an illustrated entrance, a walkable Grand Hall, four return routes and a
three-story tour with half-height story panels (`src/Entrance.tsx`, `src/walk/Tour.tsx`).
The floor plan tracks heading, route, nearby shared visitors and visit progress
(`src/walk/FloorPlan.tsx`, `src/walk/controls.ts`). Tested two sessions locally.
Verified all 24 hosted files, the tour and a direct exhibit link on Convex Development.

### 2026-12-29 - 853b68f
Opened the Vintage Wing from the Grand Hall added in 2f37ed1. Contributors
can choose a year or decade to display one exhibit in both its themed room
and the wing. Convex counts changeable reactions by browser
(`convex/myFunctions.ts`, `src/Exhibits.tsx`). Added three fictional stories,
tour controls and a 2D route for browsers without WebGL 2 (`src/Visit.tsx`).
Verified both views in mobile Chromium emulation and checked an upload in
both collections locally. All 17 tests passed with local Convex.

### 2026-12-30 - f6ef0db
Split contribution into capture, story and placement. Visitors can edit the
draft, preview the plaque and confirm public sharing (`src/Contribution.tsx`).
The 3D camera follows the new exhibit across live room changes, with a jump
for reduced motion (`src/walk/Tour.tsx`, `src/walk/Scene.tsx`). The gallery
offers a framed reveal. Visitors can download a PNG card with a QR link
(`src/card.ts`). Verified all three media paths, retry, a second browser,
three concurrent insertions and QR decoding locally. All 19 tests passed.

### 2026-12-30 - 7185367
Added real-time guestbooks and linked memories (`src/Guestbook.tsx`).
Convex checks media signatures and posting limits, cleans up staged files
and handles reports and browser-key removal (`convex/uploads.ts`,
`convex/community.ts`). Tested notes, publishing and removal across two
local browser sessions. All 25 tests passed, including simulated AssemblyAI
responses. Verified 28 files, guestbook loading and linked previews on Development.

### 2026-12-30 - 4de1dcd

- Added cross-room walks, gold floor markers, a zoomable map, saved visit progress and new arrivals. Updated the Grand Hall screenshots.
- Rotated a daily sample story through the entrance and Hall. Added optional room ambience, a Vintage cassette player and saved voice file selection.
- Added one-time recovery codes for moving an exhibit’s removal rights between browsers. Verified transfer, playback and removal with local browser sessions and a simulated microphone.
- Added rate-limited optional Sentry reports. Live Sentry delivery and AssemblyAI transcription still need provider verification.
- Passed lint, type checking, the build and 28 automated tests. Deployed to Convex Development and matched all 28 hosted files against the build. Checked the daily story, sound controls, guestbook, linked preview and 2D tour on the live site with WebGL disabled.

### 2026-12-30 - 895055a

- Replaced the entrance illustration and the fictional camera exhibit image with a film camera photograph from Unsplash. Linked the source and license in README.md.
- Counted shared sessions across room sections, kept nearby avatars local to a section and added a 90-second grace period for tabs reporting that they are hidden. Preserved visits while changing avatars.
- Added section controls to the room guide and handled removal of the last object in a section. Each section displays at most three objects.
- Verified two local Chromium sessions through avatar editing, a simulated 30-second tab switch, separate Vintage sections and exit. Local Convex tests covered expiry. Lint, type checking, the build and floor tests passed.
- Published to Convex Development and checked all 29 files against the build. Checked the photographic entrance at desktop and phone widths and the WebGL-free route.

### 2026-12-30 - df330f1

- Replaced seven starter illustrations with photographs from Wikimedia Commons. All eight fictional starter stories now use photographs. Documented the individual credits and licenses in [Collection photographs](docs/photographs.md).
- Framed the photographs in the gallery and 3D rooms. Added descriptive alternative text, source and license links on stories, and photo credits on downloadable cards.
- Passed lint, type checking, the build, 30 existing tests with local Convex and a new photo-credit test. Checked the 3D pedestal locally and opened all eight stories on Convex Development. Downloaded the train card and matched all 27 hosted files against the build.

### 2026-12-30 - 708376b and 8b6bdd5

- Added Follow, First person and Overhead perspectives, drag and swipe rotation, pinch and wheel zoom, and camera-relative joystick and keyboard movement. The map keeps its own controls.
- Added a furnished rear wall, a cutaway roof for Overhead, automatic exhibit framing and avatar fading. Kept the room visible while stories are open.
- Passed lint, type checking and build. The 36-test local Convex suite passed and the expanded seven-test camera suite passed separately.
- Checked touch and mouse controls in Chromium. Published to Convex Development, matched all 27 files to the build and verified the live mug exhibit with the story open, closed and in first person. Physical phone checks remain.
