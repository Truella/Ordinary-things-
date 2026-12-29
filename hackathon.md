# Hackathon log

- **Project:** Museum of Ordinary Things
- **Event:** Build Break
- **What it does:** A gallery pairs everyday objects with the stories behind them.
- **Live app:** not deployed
- **Repo:** https://github.com/Truella/Ordinary-things-
- **Frontend:** not deployed
- **Convex deployment:** not deployed
- **Components:** none
- **Partner stack:** convex
- **Convex features:** schema, tables, indexes, realtime queries, paginated queries, mutations, file storage, scheduled functions
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-28T07:18:57Z
- **Last updated:** 2026-12-29T13:16:40Z

## Partner evidence

- **Convex:** Validates contributions, stores images and shares live visitor positions (`convex/schema.ts`, `convex/myFunctions.ts`, `convex/visitors.ts`, `src/App.tsx`).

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
