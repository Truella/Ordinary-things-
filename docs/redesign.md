# Museum of Ordinary Things · Redesign roadmap

The aim is to get a first-time visitor from the front door to a story that reminds them of their own life. Keep the gallery fast, keep exploratory visits anonymous and make publishing a deliberate choice. This roadmap supersedes the original MVP timebox and its exclusion of 3D. See [the build log](../hackathon.md) for verified releases.

## Baseline

The four themed collections, gallery, exhibit links, 3D walk, avatar picker, opt-in presence and hearts, camera capture, voice playback and automatic room suggestions already exist. A visitor can publish a picture, a recording or both. Voice is public with permission. Convex hosts the site, functions, storage and live data. No second partner is verified yet.

## 1 · Arrival and wayfinding

- [x] Use a photograph of a film camera and travel prints at the entrance. Give Explore, guided tour, contribution and the lightweight gallery clear paths. Keep shared exhibit links direct.
- [x] Add a walkable Grand Hall with five labelled doors, a curator’s desk and return routes. Keep the centre aisle clear. Use the same coordinates for walking, obstacles and the map.
- [x] Show position, heading, exits, pedestals, desk and nearby shared visitors on a collapsible map. Expand it to select a stop or jump rooms.
- [x] Draw the auto-walk path on the map and count visited spaces and stories within the current visit.
- [x] Add a physical directory, golden floor directions, cross-room auto-walk, pinch zoom, pan and recenter. Save progress between visits and mark new additions. Use accurate aggregate counts before displaying totals at the entrance. Never count solo visitors as shared.
- [x] Add Follow, First person and Overhead camera controls, drag to turn and tilt, pinch and wheel zoom, reset behind the avatar and camera-relative movement.
- [x] Add a wave, new room materials and lighting.
- [ ] Check the entrance photograph and the Hall on physical phones. Keep reduced motion, keyboard access and a non-WebGL route.

**Check** Walk from the entrance to every room and back. Test map alignment during taps, keyboard movement, touch and two shared visits. Visitors should reach an exhibit without learning controls first.

## 2 · Exploring the collections

- [x] Offer a short, three-stop route with automatic approach and visitor-paced progression. Keep the existing optional read-aloud control where supported.
- [x] Keep the room visible under a half-height story sheet, provide Next exhibit when there are multiple objects in the room and raise the camera near plinths.
- [x] Add optional spoken introductions to each stop, skip, pause and resume. Use a local English voice when available.
- [x] Open a lightweight 2D tour when WebGL 2 is unavailable or the 3D view fails. Keep stories, rooms, sharing, reactions and contributions accessible.
- [ ] Test interruptions, muted devices and reduced motion on physical phones.
- [x] Give each gallery a distinct identity. Use warm wood and domestic scenes for Home & Rituals, maps and brass for Journeys, playful colours for Childhood and letters and photographs for Connections. Show two or three side plinths where available, with benches and wall details.

### Vintage Wing · Things We Used to Know

- [x] Connect the Hall to a wing with dark wood plinths, amber light, a grandfather clock and three fictional objects. A kerosene lantern, Nigerian school lunchbox and biscuit tin of sewing supplies join the collection.
- [x] Browse the 1950s–60s together, then the 1970s through 2010s by decade. Ask optionally when the object was part of the contributor’s life. Accept an approximate year, decade or unknown. Keep one exhibit ID and its original room when also showing it in Vintage. Confirm the suggestion with the contributor.
- [x] Count real reactions to “Do you remember this?” for owning one, family ownership, nostalgia and first encounters. Visitors can change or remove their choice.
- [x] Play published voice memories on a cassette and open decade navigation from the clock.
- Future ideas include a rotary dial, typewriter notes, a camera portrait, radio stories, and photo albums.

**Check** Complete a tour on a phone, leave at any stop, find the same vintage memory in both collections and verify reactions across two sessions.

## 3 · Contributing and sharing

- [x] Capture or choose a photo, record up to a minute of voice, or combine the two. Preserve voice-only contributions. Keep progress on Back and failed uploads.
- [x] Add a title and optional memory. Offer prompts such as “Who gave it to you?” and “What would someone never know just by looking at this?” Keep typed input available.
- [x] Gate optional AssemblyAI transcription on a server key and separate consent. Allow transcript editing, delete temporary audio and require permission before publishing.
- [ ] Verify the provider with a configured account and consented recording.
- [x] Suggest a room from the title and story, explain why, allow override and offer optional date, name and location. The visitor picks the room and the museum assigns the pedestal.

- [x] Preview the actual framed object, title plaque and room before confirming public sharing. Keep the quick path short. Prevent duplicate submissions.
- [x] Glide to the new exhibit, light the plinth and show “Your memory has found a home.” Provide a reduced-motion jump. Offer a share link and downloadable museum card with title, number, room and QR code. Let a second device see the new display in real time.

**Check** Test photo, voice and combined paths, permission denial, editing, retry, mobile camera access, correct placement and link opening on another device.

## 4 · Community and public launch

- [x] Check file signatures, limit uploads and posts, expire abandoned drafts, and support private reports and curator review. Authorize removal of new uploads using a browser key. Delete media and associated notes while preserving linked contributions.
- [x] Transfer control of one exhibit with a private, single-use recovery code. Support uploading a saved voice clip.
- [ ] Before wider promotion assess full media decoding and stronger abuse controls.
- [x] Add short exhibit guestbook notes and “This reminds me of…” contributions. Store explicit links between existing exhibit IDs, avoid loops in trails and hide removed items.
- Future research could evaluate Supermemory for consented related memories and Mastra for personalized tours only after the basic path works.
- [x] Add daily spotlight and distinct muted-by-default room ambience last. Keep narration and recorded voices intelligible. Avoid surprise audio.
- [x] Wire optional Sentry reporting with fixed categories and test the envelope locally.
- [ ] Confirm delivery of a controlled event in Sentry. Exclude personal content. Confirm the current Build Break deadline, eligibility and partner list on the official site. Record only verified integrations in the log. Test Production separately before submission.

**Check** Verify rate limits, deletion authority, moderation, privacy and live updates in independent sessions. Test evergreen shared links and accessible alternatives.

## Demo · 75 seconds

| Seconds | What the viewer sees |
| --- | --- |
| 0–12 | An ordinary object, the entrance and the question of why someone kept it |
| 12–22 | The avatar enters the Hall and follows the map |
| 22–32 | Platform seven or a consented personal recording |
| 32–45 | A contributor captures a meaningful object and speaks a memory |
| 45–55 | Suggested placement, preview and reveal |
| 55–65 | Two devices showing the same new object and a live reaction |
| 65–75 | A related memory, share card and public URL |

Use real interactions, permission-cleared material and clearly identified fictional samples. Cut unfinished scenes. Plan captions, optional voiceover and original sound, then check the final 1080p MP4 on a phone. A demo recording is a separate deliverable.
