# Museum of Ordinary Things

> Historical MVP brief. See the [current redesign roadmap](redesign.md) for the walkable museum and subsequent phases.

## Product requirements document (MVP)
**Build Break, Week 2 | Scope locked for a rapid submission**

## 1. Product overview

The Museum of Ordinary Things is a shared digital museum where people exhibit everyday objects and tell the personal stories that make those objects meaningful. Visitors walk through a curated, immersive gallery, select an exhibit, and discover the person and memory behind it.

**Tagline:** Ordinary objects. Extraordinary stories.

**Core promise:** Turn an object that might mean nothing to a stranger into something worth remembering.

**Audience:** Anyone with a meaningful everyday object and anyone who enjoys discovering other people's stories. No account is required to explore or contribute.

## 2. Success criteria

- A first-time visitor understands the concept immediately and can explore an exhibit without signing in.
- A visitor can submit a real image and story, optionally using voice transcription.
- A successful submission appears in the gallery for all connected visitors without a refresh.
- Selecting an exhibit reveals its photo, title, story and contributor.
- Mobile visitors receive a complete, usable experience.
- A public repository, live deployment and truthful build log are ready before the deadline.

## 3. Locked scope

### P0: must ship
- Public museum with a populated starter exhibition (clearly labeled illustrative/demo exhibits).
- Immersive 2.5D horizontal gallery on desktop, with swipe/scroll on mobile and keyboard-accessible navigation.
- Exhibit selection and story detail.
- Submit an object: image, title, story, optional display name and optional location.
- Convex persistence, image storage and reactive gallery updates.
- Sentry integration for frontend error reporting, with an actual verification event.
- Loading, empty, upload and error states; retry without losing typed text.
- Responsive layout and accessible controls.

### P1: planned partner feature
- Record a short story with the microphone or choose an audio file.
- AssemblyAI transcribes the audio. Show a progress state, then place editable text into the story field. Typed input always remains available.
- Audio playback is optional only if recording storage and explicit consent are implemented. Otherwise retain only the story text and do not display a Listen control.

### P2: optional, only after deploying P0 and testing P1
- Mastra curator generates a suggested title from the contributor's actual story. The contributor reviews and edits it before publishing. Never generate fictional memories, embellish the submitted story, or imply AI suggestions were written by the contributor.
- No additional partner integrations in the timed build.

### Explicitly out of scope
Full 3D / WebGL navigation, authentication, personal accounts, editing/deleting public exhibits, comments, likes, ratings, visitor counts, maps, search, collections, AI-generated object images, notifications, payments, analytics dashboard and Supermemory integration.

## 4. User flows

### Explore
1. Open the museum directly. Show exhibit objects on pedestals with their title and contributor.
2. Browse horizontally using arrows, keyboard, or swipes.
3. Select any exhibit.
4. Focus the selected object and reveal its story panel.
5. Close the panel and return to the same exhibition position.

### Contribute
1. Select **Add an object**.
2. Upload a photo of an object the visitor owns or is authorized to share; preview it.
3. Enter its title and story. Optionally record the story if voice transcription is available.
4. Enter optional display name and location (city/country only).
5. Review and publish. Clearly explain that the image, title, story and provided attribution will be public.
6. Return to the museum with the new exhibit focused. Other open sessions update immediately.

## 5. Screens and exact core copy

### Museum (default route)
- Brand: **Museum of Ordinary Things**
- Headline: **Ordinary objects. Extraordinary stories.**
- Supporting text: **A museum of the things we keep, and the stories behind them.**
- Primary button: **Add an object**
- Gallery navigation: **Previous exhibit**, **Next exhibit**
- Empty state: **The museum is waiting for its first object.**
- Gallery detail affordance: **Read the story**

### Exhibit detail
- Large object photograph with meaningful alt text (use submitted title).
- Exhibit title.
- Story in readable, unmodified user-submitted text.
- **Contributed by [display name]** (fallback: **Anonymous**).
- Optional location.
- **Close exhibit** control and Escape-key dismissal.
- Optional **Listen to the story** only for real, consented and retained audio.

### Contribution dialog / screen
- Heading: **Add an object**
- Intro: **What is something ordinary that means a lot to you?**
- Fields: **Object photo**, **Exhibit title**, **Your story**, **Your name (optional)**, **City or country (optional)**.
- Photo action: **Upload a photo**
- Optional voice action: **Tell your story aloud**
- Public disclosure: **Your photo, story and any name or location you provide will appear in the public museum. Only share what you are comfortable making public.**
- Confirmation checkbox: **I have permission to share this photo and story publicly.**
- Submit: **Add to the museum**
- Pending: **Adding your object…**
- Failure: **We couldn't add your object. Please try again.**
- Success: **Your object is now part of the museum.**
- Cancel: **Cancel**

## 6. Visual and interaction requirements

**Art direction:** A quiet editorial museum. Warm ivory/plaster walls, charcoal typography, restrained brass/stone accents, generous whitespace, serif display type and readable body text. Real object photography; vary the pedestal heights and image aspect ratios without clipping objects.

- Build the exhibition in React/CSS, not WebGL. A shallow perspective, soft contact shadows and subtle motion create dimensionality.
- Use the same gallery scene across devices. Desktop can show multiple exhibits; mobile should show one large exhibit and permit adjacent browsing.
- Object images use object-contain where appropriate; preserve original proportions. Do not automatically remove photo backgrounds or promise product segmentation.
- Motion is subtle (focus, lateral glide, reveal), with reduced-motion support.
- The object and its story are the primary visual content. No admin-style cards, large dashboard grids, decorative badges or unnecessary copy.
- Story panel should be scrollable on short screens. Focus management, accessible labels and Escape dismissal are required.

## 7. Technical design

**Stack:** Vite + React + TypeScript; Tailwind CSS; Motion; Convex; Sentry. AssemblyAI through a server-side action if credentials are available. Mastra only as the optional curator.

### Data model
A Convex `exhibits` table:
- title: string
- story: string
- contributorName?: string
- location?: string
- imageStorageId?: Id<"_storage"> (required for real contributions)
- demoImageUrl?: string (trusted seeded exhibits only; never accepted from visitors)
- isDemo: boolean (server controlled)
- createdAt: number

### Operations
- `listExhibits`: public reactive query, bounded to the newest 50 real exhibits plus a small set of demo exhibits, ordered consistently; returns resolved image URLs.
- `generateUploadUrl`: return a short-lived Convex Storage upload URL.
- `createExhibit`: server mutation validates and trims input, verifies the image's storage metadata and writes a real exhibit. Only allow approved image types and size. Never accept client-supplied isDemo or createdAt.
- `transcribeStory` (P1): server action submits a temporary accessible audio file/URL to AssemblyAI. Handle errors/timeouts; return text for review. Use server-side secrets only. For a short MVP, persist status if asynchronous; do not busy-poll in the UI or claim captions before completion.

### Validation and privacy
- Title 3–80 characters; story 10–1,500; display name and location max 60 characters each.
- Photo required; JPEG, PNG or WebP; max 5 MB; verify MIME/size server-side as well as client-side.
- If voice enabled, select a supported browser recording format, limit duration to 60 seconds and provide a typed fallback; verify browser/AssemblyAI compatibility.
- Before audio is sent, explicitly disclose third-party transcription, and clean up temporary audio where supported. No public audio unless explicitly agreed and implemented.
- Render plain escaped text. No arbitrary HTML or remote media URLs from submissions.
- Do not ship access keys in client code or Git. Sentry events must not include story content, audio, contributor names or uploaded files.
- Seed examples must be labeled demo / fictional; never fabricate user counts or real contributors.
- Public anonymous submissions are a hackathon tradeoff: no mature moderation or ownership recovery; validate uploads, cap returned results, prevent repeated form submits. Robust abuse prevention and moderation are post-MVP requirements.

## 8. Acceptance checks

- Open two browser sessions; submit in one with a real upload. The other shows the same exhibit without refresh.
- Click it; displayed story and attribution match the original submission exactly.
- An omitted name renders Anonymous. An omitted location is hidden.
- Invalid text, oversized files and unsupported types never publish. Failed requests leave entered text intact.
- Mobile can browse, read, submit and dismiss without horizontal page overflow; keyboard and reduced motion work.
- If P1 exists, actual recorded/uploaded speech produces an editable transcript; unavailable credentials or errors leave typed submission working.
- Sentry receives a controlled test error without personal content.
- Production deployment uses production Convex configuration; repository does not contain secrets.
- The README and hackathon.md list only verified partner features, distinguish demo data, and link the public repo, live URL and optional demo video.

## 9. Decision notes

This is an intentionally small, public, anonymous museum. The core differentiator is the physical-gallery-inspired experience plus real-time collective contributions. Full 3D, AI curation, audio hosting, social features and long-term moderation are not required to demonstrate the product. P0 is the submission baseline; do not block it on optional APIs.
