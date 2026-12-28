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
- **Convex features:** schema, tables, indexes, realtime queries, mutations, file storage
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-28T07:18:57Z
- **Last updated:** 2026-12-28T07:54:10Z

## Partner evidence

- **Convex:** Validates contributions, stores images and updates the gallery in real time (`convex/schema.ts`, `convex/myFunctions.ts`, `src/App.tsx`).

## Log

### 2026-12-28 - 8c432bc
Built a read-only gallery in React and TypeScript. The Convex query requests
up to 50 community exhibits and 5 illustrative exhibits.
Verified the offline screen in Chromium. The live query is still untested.

### 2026-12-28 - working tree
Visitors can preview a photo, publish a story and open an exhibit to read it.
Added three fictional exhibits and validated uploads in Convex
(`src/Contribution.tsx`, `convex/myFunctions.ts`, `convex/validation.ts`).
Verified retry after an interrupted upload and live updates in a second tab
against a local Convex backend.
