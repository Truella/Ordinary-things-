# Museum of Ordinary Things

> Historical MVP brief. See the [current redesign roadmap](redesign.md) for the walkable museum and subsequent phases.

## Phase-by-phase build and submission plan

**Source of truth:** museum-prd.md. This plan assumes a new project, a coding agent, existing access to deployment accounts, and a deadline close enough that shipping matters more than extra features.

**Timebox:** 40 minutes total, using the actual remaining countdown if shorter. Protect the final 8 minutes for deployment verification and submission. If behind, cut P2 first, then P1, never the real Convex flow.

## Phase 0 — Bootstrap and verify credentials (0–4 min)
- [ ] Scaffold Vite React TypeScript project. Install Tailwind, Convex, Motion and Sentry dependencies using current official setup instructions.
- [ ] Initialize Convex deployment, schema and generated client API; set the Vite Convex URL.
- [ ] Prepare a public Git repo, deployment target and separate environment configuration.
- [ ] Verify Sentry DSN availability and AssemblyAI key availability. If AssemblyAI is missing, disable recording UI and retain typed stories.
- [ ] Start README and hackathon.md. Use official Build Break skill/setup instructions if available; don't falsely claim to have installed or followed them if not.

**Gate:** app boots, frontend can connect to Convex, provider credentials are available or marked unavailable.

## Phase 1 — Real backend and contribution flow (4–13 min)
- [ ] Create the schema and bounded reactive gallery query.
- [ ] Implement Convex Storage upload URL and validated creation mutation. On client, validate file and inputs before upload; verify stored metadata on server.
- [ ] Seed 3–5 clearly identified fictional exhibits with original or authorized static object images and accompanying sample stories.
- [ ] Create object contribution dialog/screen with preview, title, story, name, optional location, permission checkbox and disclosure.
- [ ] Implement submit pending/failed/succeeded states; prevent duplicate clicks and preserve entered data on failure.
- [ ] Wire the actual gallery subscription; no fake success or local-only fallback masquerading as a production backend.

**Gate:** a real image + story submitted from one tab appears in a second tab. Clicking an initial simple exhibit displays the stored details.

## Phase 2 — Museum experience (13–23 min)
- [ ] Build warm, editorial gallery shell with museum name, succinct intro and Add an object action.
- [ ] Create 2.5D scene with floor/wall treatment, pedestal styling, depth and shadows; use CSS + Motion rather than Three.js.
- [ ] Build horizontal exhibit traversal: desktop buttons and keyboard, swipe/native scrolling on mobile.
- [ ] Add selected exhibit detail with photo, title, exact story, optional contributor/location, accessible close and focus restoration.
- [ ] Add loading/empty/error states and subtle reduced-motion-aware transitions.
- [ ] Ensure layout works at narrow viewport; avoid clipping real photos or requiring horizontal scrolling outside the intended gallery.

**Gate:** complete visitor-to-contributor flow feels like an exhibition, not a dashboard; all core controls are functional.

## Phase 3 — Partner integration and early deploy (23–29 min)
- [ ] Initialize Sentry early in frontend; capture handled submission failure or controlled test error with no story, name or audio.
- [ ] Confirm Sentry receives an event if account and DSN available.
- [ ] Run typecheck and production build. Fix blockers.
- [ ] Deploy Convex production functions and frontend; set production URL/DSN and any server-only secrets in correct environments.
- [ ] Open live URL in a clean browser/session and test gallery and creation. Ensure no dependence on local dev server.

**Gate:** deployed P0 app works end-to-end using Convex and has a verified second partner integration. If Sentry cannot be verified, do not claim it; resolve the partner requirement before submission.

## Phase 4 — Voice enhancement (29–32 min; only if P0 is live)
- [ ] If AssemblyAI credentials and a compatible server-side integration are ready, use short browser recording or audio upload, explicit transcription disclosure and progress/error UI.
- [ ] Call the server action, use a real transcript, and let the contributor edit the story before publishing.
- [ ] Do not retain public audio or show playback unless the consent and storage flow is implemented. Clean up temporary audio where supported.
- [ ] Verify at least one actual recording or audio file transcribes in production.
- [ ] If any of these steps fail, remove/disable the incomplete voice feature, redeploy P0, and document the actual result.

**Gate:** typed stories still work; voice is either end-to-end tested or not exposed.

**Mastra:** not part of the time-critical path. Only add it if more time remains than the protected submission buffer. It may suggest a title, never invent or alter a person's memory without approval.

## Phase 5 — Final QA and submission (32–40 min)
- [ ] Verify live frontend + production Convex, real upload, cross-tab reactive update and story detail.
- [ ] Test phone-sized screen, no-auth flow, empty/error UI, missing name/location, basic validation, and keyboard navigation.
- [ ] Check Git diff for secrets, commit/push completed working code to public repo.
- [ ] Update README: product description, local setup, env var names (values omitted), partner usage, demo data disclaimer, known limitations.
- [ ] Complete hackathon.md based on actual repo evidence and Build Break log requirements. Disclose AI-assisted development accurately.
- [ ] Record a 30–60 second demo if time permits; prioritize completing submission over polishing the video.
- [ ] Submit the public repository and live URL before the official countdown reaches zero. Include verified partner stack and truthful demo link if available.
- [ ] Verify confirmation / listing status.

## Suggested implementation structure

```
src/
  app.tsx
  main.tsx
  components/
    museum-gallery.tsx
    exhibit-pedestal.tsx
    exhibit-detail.tsx
    contribution-dialog.tsx
    voice-recorder.tsx           # only if P1 ships
  lib/
    validation.ts
  styles/
    index.css
convex/
  schema.ts
  exhibits.ts                   # queries, mutations, upload URL
  transcription.ts              # only if P1 ships
public/
  demo-exhibits/                 # original/authorized demo assets
README.md
hackathon.md
.env.example
```

Use installed Convex generated API types and real module naming; avoid duplicating server state into a client store. Use local React state for dialog, gallery position and drafts. Keep agent instructions direct: implement phases in order, run checks after meaningful changes, do not add scopes from outside the PRD.

## Demo sequence (45 seconds)

1. 0–8s: Open the gallery and show dimensional object displays.
2. 8–16s: Select an exhibit and reveal its personal story and attribution.
3. 16–30s: Submit a new object using the contribution form. Show voice-to-text only if it is verified and shipped; cut waiting time.
4. 30–40s: Show a second browser tab receiving the new exhibit without refresh.
5. 40–45s: Show the newly published story and the product name.

**Submission description:**
The Museum of Ordinary Things is a shared virtual museum of everyday objects and their personal stories. Explore exhibits, contribute a photograph and a memory, and watch the collection grow in real time through Convex.

If the live app genuinely includes voice transcription, append: "Contributors can also tell their stories aloud and edit an AssemblyAI transcript before publication."

## Hard cutoff rules
- Fewer than 20 minutes remaining: stop visual experimentation, omit Mastra, ship working Convex + Sentry and a basic polished gallery.
- Fewer than 10 minutes remaining: freeze features; production build, deploy, verify, push, complete the build log and submit.
- Never substitute simulated data for actual backend functionality or report an unverified partner as complete.
- Do not wait for a beautiful demo if it risks missing the submission deadline.
