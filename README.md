# Museum of Ordinary Things

[Visit the development museum](https://fantastic-grasshopper-159.eu-west-1.convex.site/) · [Redesign roadmap and demo plan](docs/redesign.md)

![A film camera and travel photographs at the museum entrance](docs/gallery/entrance-photo.png)

[Mobile entrance](docs/gallery/entry-photo-mobile.png) · [Browse the collection](docs/gallery/photograph-gallery.png)

A walkable museum where visitors share photographs, voice recordings and written memories. Built with Three.js, React, Vite, TypeScript, Tailwind and Convex.
See the [PRD](docs/museum-prd.md) and [build plan](docs/museum-build-plan.md).

Use Node 24 and run `npm ci`. Run `npm run frontend` for Vite alone.
Without VITE_CONVEX_URL the gallery shows a read-only sample collection.
Use the arrow keys or navigation buttons to move between exhibits. Swipe on
touch screens. Select an exhibit to read its story and press Escape to return.
To connect to an existing development backend, set VITE_CONVEX_URL in
.env.local and restart Vite. Run `npm run dev` only when ready to configure
Convex and sync the functions to a development deployment.

Run `npm run build`, `npm run lint` and `node --test tests/*.test.mjs` to check the app.

## Host the museum on Convex

[Convex Static Hosting](https://github.com/convex/static-hosting) serves the
Vite build at the root of the deployment's `.convex.site` domain. The browser
connects to the matching Convex backend. No separate frontend host is required.

1. After `npm ci`, run `npx convex login`. On the first setup, run
   `npx convex dev --configure existing --dev-deployment cloud --once` and
   select the museum project. This syncs the functions to Development.
2. Run `npm run deploy:dev` to sync functions, build the frontend and upload
   it to Development. Open the printed site URL. Check that you can open a
   story, reload its link and walk through the museum in two tabs.
3. When ready to publish, confirm the project's Production deployment and
   region in the Convex dashboard. Run `npm run deploy` and check the target
   before confirming. This builds and publishes both the functions and the
   site for Production. Share the production `.convex.site` URL.

Development and Production have separate exhibits and visitor sessions.
The hosting commands set `VITE_CONVEX_URL` at build time. Keep credentials
and local environment files private.

## Walk through the museum

**Enter the museum** opens the avatar picker. Choose a skin tone, jacket,
hair and accessory, then start in the Grand Hall. Its five arches lead to
the four themed rooms and the Vintage Wing. Each room has a central arch back to the Hall.
**Take a guided tour** starts a solo walk to Sunday enamel, Platform seven
and The last frame. Select Next exhibit at your own pace and finish in the Hall.

When WebGL 2 is unavailable or the 3D renderer fails, the museum opens a
2D tour. The room selector, stories, reactions and contribution form remain
available. Walking avatars and the floor plan require 3D.

**Browse collection** works without WebGL 2. Shared exhibit links skip the
entrance. Select **Walk through** in the gallery to approach the current exhibit
in 3D. Select the museum logo to return to the entrance.

[Choose a visitor](docs/gallery/visitor.webp) · [Visit the Grand Hall](docs/gallery/photograph-hall.png) · [Follow](docs/gallery/photograph-hall-mobile.png) · [First person](docs/gallery/first-person.png) · [Overhead](docs/gallery/overhead.png) · [A photo on its pedestal](docs/gallery/photograph-pedestal.png)

- Use the camera button below sound to switch between **Follow**, **First person**
  and **Overhead**. The overhead view lifts the roof and shows the room from above.
- Drag horizontally to turn or vertically to tilt. Pinch or use the mouse wheel to
  zoom. Double-tap an empty patch of floor or choose **Reset behind me** to
  return to Follow behind your visitor. Map gestures stay inside the map.
- Move with WASD, arrow keys, the joystick or a tap on the floor. Forward
  follows your view. You can turn while walking or following a route.
- On approach, the camera frames the exhibit and fades your avatar when it
  blocks the display. You can still adjust the angle. Reduced motion skips
  camera easing.
- Approach a display and press E or tap the prompt. You can also tap a display
  to walk to it and open its story. Read aloud appears when your browser
  offers an English voice that runs on your device.
- The gold arrow on the minimap shows position and heading. A dashed line
  follows a planned walk. Teal dots mark nearby shared visitors. Tap the
  map to walk to a numbered destination, jump rooms or check the spaces
  and stories you have explored in this browser. Each hall shows up to
  three exhibits. Select an object in the guide to visit its section.
- Choose **Walk to curator’s desk** in the guide to contribute an object.
  After publishing, your visitor heads to its display.
- Press Escape to dismiss a panel or return to the gallery. The shirt button
  reopens visitor settings.

The entrance and Hall spotlight a different sample story each day at midnight
UTC. The entrance shows a collection total only when all pages have loaded.
The browser remembers visited rooms and up to 500 stories and marks new arrivals
since the previous visit. Clearing site data resets that history.

Open the directory at the desk and choose **Walk there** to follow the gold
dots across rooms. Manual movement cancels the route. Pinch to zoom, drag
the map to pan or recenter it to see the whole room. The Vintage Wing clock opens
the decade guide. Vintage voice stories have a cassette player.

Room sound starts muted. Turn it on to hear each room’s ambience. It quiets
during narration and playback, and when the tab is hidden.

Visits start in solo mode. **Walk with other visitors** shares your optional
name, appearance, location within the museum and heart gestures. Each tab
has its own random session. The room count includes all sections and displays
100+ above 100 sessions. The map and 3D view use the 16 most recently updated
sessions in your section, excluding your own avatar from the other visitors.
Names are public and unverified. There is no chat. Editing an avatar keeps
the session open. Leaving explicitly clears it. Convex expires a silent visit
after 25 seconds or after 90 seconds when the browser reports a hidden tab.
Returning to the tab sends an immediate update. Heart gestures are temporary.

Run `TEST_LOCAL_CONVEX=1 node --test tests/*.test.mjs` with the current
functions running locally on port 3210 for the presence integration test.
It waits for the stale visit to expire. For a manual check, join the same
room in two separate browser windows, move one visitor, send a heart, and
walk into a different room. Check the visitor count in the first window.

## Vintage Wing

Open Rooms in the gallery or the map in the Hall and select **Vintage Wing**.
Choose a decade to jump to its first object. The 1950s and 1960s share a shelf.
The 1970s through 2010s each have their own. In the contribution form, expand
the room details to choose a year or decade. Leaving it blank keeps the object
in its original room only. The wing reuses the same exhibit and share link.

Visitors can change or undo their reaction on a dated story. Convex updates
counts live. A random browser identifier stored locally keeps track of the
choice. Clearing site data resets that identifier. Counts reflect responses,
not unique people.

## How the collection works

The walk shows up to three objects per section and one spotlight in the Hall.
Open the room guide and use the section arrows to see more. There is no
fixed per-room storage cap. To slow spam, Convex limits publishing to six
exhibits per browser key and 60 across the museum per minute. Upload requests
have separate limits of 12 and 120 respectively.

The 2D gallery displays one object at a time. Open Rooms to follow a theme, or
All objects to browse the index. The eight fictional exhibits in
`src/collection.ts` pair fictional memories with real photographs. See the [photo credits](docs/photographs.md) for sources and licenses.
The entrance and *The last frame* use [this photograph of a film camera and
travel prints](https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=1920&q=85)
under the [Unsplash License](https://unsplash.com/license). It illustrates
a fictional story. No database seed is required.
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

## Capture an exhibit

Start at **Add an object** or the curator’s desk.

1. Take or choose a photo, record up to a minute of audio, or combine both.
2. Give the exhibit a title. Write an optional memory or try another prompt.
3. Preview your framed exhibit and title plaque. Check the suggested room or
   choose another. Add a Vintage Wing date, name and location if you wish.
   Review the recording, confirm permission and choose **Publish exhibit**.

Back preserves the draft while the form is open. Closing the form discards it.
The room suggestion uses only the title and written story. Voice-only exhibits
use a framed sound wave. Recordings play in the visitor’s own voice. Optional
transcription requires separate consent and server configuration below.

After publication, the 3D visitor approaches the lit pedestal. Reduced motion
jumps straight to it. Gallery visitors see a framed reveal. Copy the link or
download a PNG museum card with a short exhibit reference and a QR code for
the full link. The browser creates the card locally.

Use HTTPS or localhost for microphone access. Photos up to 30 MB are resized
locally to a maximum edge of 1920 pixels and re-encoded as JPEG without EXIF.
Choose a saved M4A, WebM or Ogg clip up to one minute long, or record directly.
Recordings use MP4, WebM or Ogg depending on browser support. Convex checks
the declared media type, basic file signatures and the 5 MB limit per file. The one-minute timer is a
client-side recording limit. Publication uploads start on submission.

To smoke test locally, open the gallery in two tabs. Preview a photo and voice
clip, confirm permission and submit. Open the new exhibit in the second tab
and play the recording. Repeat with just a photo and just audio. Test declining
microphone permission and retrying after a failed upload. Only share content
you can make public. Uploads are anonymous.

## Guestbooks, ownership and moderation

Open any story in the gallery or either tour to read its 30 newest notes.
Public notes are limited to 180 characters. Use **This reminds me of…** to
create a linked exhibit. Each new object can refer to one older object, which
keeps the links acyclic. Each story shows its 12 most recent responses.

A random browser key authorizes removal of new notes and exhibits. Convex
stores the key’s digest and excludes it from public responses. People sharing
a browser profile share its removal rights.

Before losing browser access, open **Keep a recovery code** on your exhibit
and select **Create one-time code**. Save it privately with the exhibit link.
Anyone with both can take over the exhibit. A new code replaces the old one.
Open that link in the new browser, select **Recover my exhibit**, enter the
code and choose **Move control here**. This uses the code and revokes the
previous browser’s removal rights for this exhibit only. Create a fresh code
after moving. Without a saved code, clearing site data or closing a private
session can cost you access. Older anonymous uploads
have no removal key. Ask a curator to review those through **Report exhibit**.
Removing an object deletes its media and clears related notes, reactions and
reports in batches. Other people’s exhibits stay online with the link removed.

Curators can review the `reports` table in the Convex dashboard. Match
`exhibit` to the exhibit ID and `note` to the optional guestbook entry.
Run the internal mutation `community:review` with the report ID as `report`
and either `dismiss` or `remove` as `decision`. Removal permanently deletes
the reported note or exhibit. Public clients cannot run this mutation.

Per-minute limits apply per browser and museum-wide. The respective limits
are 12/120 uploads, 6/60 publications, 6/120 notes, 10/100 reports and 2/6
transcription requests. Browser limits can be bypassed by clearing storage.
Unclaimed staged uploads expire after 24 hours. File signatures do not prove
media safety. Review traffic, moderation capacity and provider spend before
a public launch.

## Optional AssemblyAI transcription

In the Convex dashboard for the intended deployment, set the server environment
variable `ASSEMBLYAI_API_KEY` to a key with access to the EU API. Keep it out
of Vite and Git. Without a key the recording and typing paths still work.
See [AssemblyAI documentation](https://www.assemblyai.com/docs).

After recording, open **Turn my recording into editable text** in step 2.
Only the separate checkbox and **Send for transcription** start a request.
AssemblyAI gets a URL for a temporary audio copy. The action deletes that
copy on completion or error, with scheduled cleanup after ten minutes. It
also requests transcript deletion from AssemblyAI. Provider retention and
billing policies still apply. Review the text before replacing your story.
To publish text with a photo but without the recording, go Back and remove
the audio. Transcription alone never publishes anything.

The provider tests use simulated responses. Verify a short, consented
recording against the actual account before claiming a live integration.

Adapted from the [Convex React Vite template](https://github.com/convex/templates/tree/main/template-react-vite)
under its [Apache license](docs/convex-template-license.txt).

## Optional Sentry monitoring

Set `SENTRY_DSN` on the intended Convex deployment to a hosted Sentry HTTPS
project DSN. Leave it unset to disable forwarding. The server rate limits
reports and sends fixed categories only. Visitor text, media, stack traces
and page URLs are excluded from the event. To verify delivery, run the
internal `monitoring:send` action in the Convex dashboard with
`{"category":"verification"}`. Match the returned event ID in Sentry.
Local tests use a mock receiver and cannot verify delivery to your account.
