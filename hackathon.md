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
- **Convex features:** schema, tables, indexes, realtime queries, file storage URLs
- **Auth:** none
- **AI models:** none
- **Started:** 2026-12-28T07:18:57Z
- **Last updated:** 2026-12-28T07:33:20Z

## Partner evidence

- **Convex:** Stores exhibit metadata and resolves image URLs for a reactive gallery (`convex/schema.ts`, `convex/myFunctions.ts`, `src/App.tsx`).

## Log

### 2026-12-28 - working tree
Built a read-only gallery in React and TypeScript. The Convex query requests
up to 50 community exhibits and 5 illustrative exhibits.
Verified the offline screen in Chromium. The live query is still untested.
