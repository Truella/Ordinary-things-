import { reportFailure } from "./reportFailure";
import { Transcript } from "./Transcript";
import { useState, useRef, type FormEvent } from "react";
import { browserKey } from "./ownership";
import type { Exhibit } from "./collection";
import { ConvexError } from "convex/values";
import { useAction, useMutation } from "convex/react";
import {
  Camera,
  ImagePlus,
  Mic,
  Square,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { api } from "../convex/_generated/api";
import { preparePhoto, usePreview, useVoice } from "./capture";
import type { Id } from "../convex/_generated/dataModel";
import { textError, types } from "../convex/validation";
import { Pedestal } from "./Pedestal";
import { rooms, recommendation, type Room } from "../convex/rooms";

export function Contribution({
  parent,
  done,
  pending,
  setPending,
}: {
  parent?: Exhibit;
  done: (id: string) => void;
  pending: boolean;
  setPending: (b: boolean) => void;
}) {
  const upload = useAction(api.uploads.upload);
  const [linked, link] = useState(!!parent);
  const create = useMutation(api.myFunctions.createExhibit);
  const [error, setError] = useState("");
  const [photo, preview, setPhoto] = usePreview();
  const [processing, setProcessing] = useState(false);
  const voice = useVoice(setError);
  const clip = voice.clipUrl;
  const recording = voice.seconds !== undefined;
  const busy = processing || voice.requesting || recording;
  const uploads = useRef(new WeakMap<Blob, Promise<Id<"_storage">>>());
  const [choice, choose] = useState<Room>();
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const { room: suggested, match } = recommendation(title, story);
  const [step, change] = useState(1);
  const [prompt, cycle] = useState(0);
  const prompts = [
    "Who gave it to you?",
    "What would someone never know just by looking at it?",
    "When did you last use it?",
    "What sound or smell brings that moment back?",
  ];
  const [name, setName] = useState("");
  const [place, setPlace] = useState("");
  const [vintage, setVintage] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const saving = useRef(false);
  function move(next: number) {
    change(next);
    setError("");
    requestAnimationFrame(() => {
      heading.current?.closest("dialog")?.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    });
  }
  async function selectPhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setProcessing(true);
    setError("");
    try {
      setPhoto(await preparePhoto(file));
    } catch {
      setError(
        "Couldn’t open this photo. Try a JPEG, PNG or WebP up to 30 MB.",
      );
    } finally {
      setProcessing(false);
    }
  }
  // Reuse successful uploads if the other file or final save needs a retry.
  function send(blob?: Blob) {
    if (!blob) return;
    const previous = uploads.current.get(blob);
    if (previous) return previous;
    const request = blob
      .arrayBuffer()
      .then((bytes) =>
        upload({ secret: browserKey(), bytes, contentType: blob.type }),
      )
      .catch((error) => {
        uploads.current.delete(blob);
        throw error;
      });
    uploads.current.set(blob, request);
    return request;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || saving.current || busy) return;
    if (!photo && !voice.audio)
      return setError("Take a photo, choose one or record a voice memory.");
    if (step === 1) return move(2);
    const fields = {
      title: title.trim(),
      story: story.trim(),
      contributorName: name.trim(),
      location: place.trim(),
    };
    const invalid = textError(fields);
    if (invalid) return setError(invalid);
    if (step === 2) return move(3);
    const data = new FormData(event.currentTarget);
    if (!data.has("permission"))
      return setError("Confirm permission to share.");
    saving.current = true;
    setPending(true);
    setError("");
    try {
      const [imageStorageId, audioStorageId] = await Promise.all([
        send(photo),
        send(voice.audio),
      ]);
      done(
        await create({
          ...fields,
          secret: browserKey(),
          inspiredBy: linked ? parent?._id : undefined,
          imageStorageId,
          audioStorageId,
          permission: true,
          room: choice,
          vintage: vintage || undefined,
        }),
      );
    } catch (cause) {
      if (!(cause instanceof ConvexError)) reportFailure("upload");
      setError(
        cause instanceof ConvexError
          ? String(cause.data)
          : "We couldn’t add your object. Check your connection, then try again.",
      );
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <span className="kicker">Curator’s desk · {step} of 3</span>
      <div className="steps" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <i key={n} data-filled={n <= step} />
        ))}
      </div>
      <h2 id="panel-title" ref={heading} tabIndex={-1}>
        {["Add an object", "Tell its story", "Find its place"][step - 1]}
      </h2>
      <fieldset disabled={pending}>
        {linked && parent && (
          <div className="reply-to">
            Inspired by <b>{parent.title}</b>
            <button type="button" onClick={() => link(false)}>
              Unlink
            </button>
          </div>
        )}
        {step === 1 && (
          <>
            <p>Share a photo, a voice memory or both.</p>
            <div className="capture">
              {preview && (
                <>
                  <img
                    className="capture-preview"
                    src={preview}
                    alt="Object preview"
                  />
                  <button
                    className="text-btn"
                    type="button"
                    onClick={() => setPhoto(undefined)}
                  >
                    Remove photo
                  </button>
                </>
              )}
              <div className="capture-pair">
                <label className="upload">
                  <Camera /> Take photo
                  <input
                    type="file"
                    aria-label="Take photo"
                    accept="image/*"
                    capture="environment"
                    disabled={busy}
                    onChange={(e) => void selectPhoto(e.currentTarget)}
                  />
                </label>
                <label className="upload">
                  <ImagePlus /> Choose photo
                  <input
                    type="file"
                    name="photo"
                    aria-label="Object photo"
                    accept={types.join(",")}
                    disabled={busy}
                    onChange={(e) => void selectPhoto(e.currentTarget)}
                  />
                </label>
              </div>
              {processing && <small role="status">Preparing media…</small>}
              {clip ? (
                <>
                  <audio
                    className="memory"
                    aria-label="Preview voice memory"
                    controls
                    src={clip}
                  />
                  <button
                    type="button"
                    className="text-btn"
                    onClick={voice.remove}
                  >
                    Remove recording
                  </button>
                </>
              ) : recording ? (
                <button
                  className="record stop"
                  type="button"
                  onClick={voice.stop}
                >
                  <Square fill="currentColor" /> Stop recording ·{" "}
                  {voice.seconds}s
                </button>
              ) : (
                <button
                  className="record"
                  type="button"
                  disabled={busy}
                  onClick={() => void voice.record()}
                >
                  <Mic />
                  {voice.requesting
                    ? "Allow microphone access…"
                    : "Record voice · 60s max"}
                </button>
              )}
              {!recording && !clip && (
                <label className="voice-file">
                  Choose a voice recording
                  <input
                    type="file"
                    aria-label="Voice recording file"
                    accept="audio/mp4,audio/ogg,audio/webm,audio/x-m4a,.m4a"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) {
                        setProcessing(true);
                        setError("");
                        void voice
                          .choose(file)
                          .finally(() => setProcessing(false));
                      }
                    }}
                  />
                </label>
              )}
              <small>
                Media stays on this device until you publish or request
                transcription.
              </small>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <label>
              Exhibit title
              <input
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                minLength={3}
                maxLength={80}
                placeholder="What do you call it?"
              />
            </label>
            <label>
              Your story (optional)
              <textarea
                name="story"
                value={story}
                onChange={(e) => setStory(e.target.value)}
                maxLength={1500}
                rows={3}
                placeholder="Take us back to a moment you remember…"
              />
            </label>
            {voice.audio && <Transcript clip={voice.audio} insert={setStory} />}
            <div className="memory-prompt">
              <span aria-live="polite">{prompts[prompt]}</span>
              <button
                type="button"
                onClick={() => cycle((prompt + 1) % prompts.length)}
              >
                Another prompt
              </button>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <Pedestal
              title={title.trim()}
              image={preview ?? "/voice.svg"}
              room={choice ?? suggested}
            />
            {clip && (
              <audio
                aria-label="Review recording"
                controls
                className="memory"
                src={clip}
              />
            )}
            <label>
              Exhibition room
              <select
                value={choice ?? ""}
                onChange={(e) =>
                  choose(rooms.find((room) => room === e.target.value))
                }
              >
                <option value="">Auto · {suggested}</option>
                {rooms.map((room) => (
                  <option key={room}>{room}</option>
                ))}
              </select>
            </label>
            <small>
              {choice
                ? "You chose this room. The museum assigns the pedestal."
                : match
                  ? "“" +
                    match +
                    "” suggests " +
                    suggested +
                    ". You can choose another room."
                  : "We start with Home & Rituals when no theme stands out. You can change it."}
            </small>
            <details open={!!(vintage || name || place) || undefined}>
              <summary>Vintage Wing, name & location (optional)</summary>
              <label>
                Also show in the Vintage Wing (optional)
                <select
                  name="vintage"
                  value={vintage}
                  onChange={(e) => setVintage(e.target.value)}
                >
                  <option value="">Keep in my room only / date unknown</option>
                  {Array.from({ length: 7 }, (_, i) => 1950 + i * 10).map(
                    (year) => (
                      <optgroup key={year} label={year + "s"}>
                        <option value={year + "s"}>Around the {year}s</option>
                        {Array.from({ length: 10 }, (_, i) => (
                          <option key={i} value={year + i}>
                            {year + i}
                          </option>
                        ))}
                      </optgroup>
                    ),
                  )}
                </select>
              </label>
              <small>
                Choose when this object was part of your life. It stays in your
                room too.
              </small>
              <div className="pair">
                <label>
                  Your name (optional)
                  <input
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={60}
                    placeholder="Anonymous"
                  />
                </label>
                <label>
                  City or country (optional)
                  <input
                    name="location"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    maxLength={60}
                  />
                </label>
              </div>
            </details>
            <small>
              Your exhibit and details will be public. Keep this browser’s site
              data to remove it later.
            </small>
            <label className="permission">
              <input
                key={clip ?? "no-recording"}
                name="permission"
                type="checkbox"
                required
              />{" "}
              I have permission to share{" "}
              {voice.audio ? "this recording and my exhibit" : "this exhibit"}{" "}
              publicly.
            </label>
          </>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-nav">
          {step > 1 && (
            <button type="button" onClick={() => move(step - 1)}>
              Back
            </button>
          )}
          <button type="submit" disabled={busy} className="pill dark">
            {pending ? (
              <>
                Adding your object… <LoaderCircle className="spin" />
              </>
            ) : (
              <>
                {step === 1
                  ? "Continue"
                  : step === 2
                    ? "Preview exhibit"
                    : "Publish exhibit"}{" "}
                <ArrowRight />
              </>
            )}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
