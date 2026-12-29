import { useState, useRef, type FormEvent } from "react";
import { useMutation } from "convex/react";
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
import { rooms, suggestRoom, type Room } from "../convex/rooms";

export function Contribution({
  done,
  pending,
  setPending,
}: {
  done: (id: string) => void;
  pending: boolean;
  setPending: (b: boolean) => void;
}) {
  const upload = useMutation(api.myFunctions.generateUploadUrl);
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
  const suggested = suggestRoom(title, story);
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
    const request = upload()
      .then(async (url) => {
        const response = await fetch(url, {
          method: "POST",
          body: blob,
          headers: { "Content-Type": blob.type },
        });
        if (!response.ok) throw new Error("Upload failed");
        const { storageId } = (await response.json()) as {
          storageId: Id<"_storage">;
        };
        return storageId;
      })
      .catch((error) => {
        uploads.current.delete(blob);
        throw error;
      });
    uploads.current.set(blob, request);
    return request;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || busy) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => {
      const value = data.get(name);
      return typeof value === "string" ? value.trim() : "";
    };
    const fields = {
      title: title.trim(),
      story: story.trim(),
      contributorName: field("name"),
      location: field("location"),
    };
    if (!photo && !voice.audio)
      return setError("Take a photo, choose one or record a voice memory.");
    const invalid = textError(fields);
    if (invalid) return setError(invalid);
    if (!data.has("permission"))
      return setError("Confirm permission to share.");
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
          imageStorageId,
          audioStorageId,
          permission: true,
          room: choice,
          vintage: field("vintage") || undefined,
        }),
      );
    } catch {
      setError(
        "We couldn’t add your object. Check your connection, then try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <span className="kicker">New acquisition</span>
      <h2 id="panel-title">Add an object</h2>
      <p>Share a photo, a voice memory or both.</p>
      <fieldset disabled={pending}>
        <div className="inputs">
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
            {processing && <small role="status">Preparing photo…</small>}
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
                <Square fill="currentColor" /> Stop recording · {voice.seconds}s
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
            <small>
              Preview before sharing. Nothing uploads until you publish.
            </small>
          </div>
          <div>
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
            <details>
              <summary>
                Room · {choice ?? "Auto"} &nbsp; / &nbsp; Vintage, name &
                location
              </summary>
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
                We suggest a room from your title and written story.
              </small>
              <label>
                Also show in the Vintage Wing (optional)
                <select name="vintage" defaultValue="">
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
                  <input name="name" maxLength={60} placeholder="Anonymous" />
                </label>
                <label>
                  City or country (optional)
                  <input name="location" maxLength={60} />
                </label>
              </div>
            </details>
          </div>
        </div>
        <small>Your exhibit and any details you add will be public.</small>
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
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button disabled={busy} className="pill dark">
          {pending ? (
            <>
              Adding your object… <LoaderCircle className="spin" />
            </>
          ) : (
            <>
              Add to the museum <ArrowRight />
            </>
          )}
        </button>
      </fieldset>
    </form>
  );
}
