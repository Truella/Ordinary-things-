import { useState, useEffect, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { ImagePlus, ArrowRight, LoaderCircle } from "lucide-react";
import { api } from "../convex/_generated/api";
import { photoError, textError, types } from "../convex/validation";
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
  const [preview, setPreview] = useState("");
  const [choice, choose] = useState<Room>();
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const suggested = suggestRoom(title, story);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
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
    const file = data.get("photo") as File;
    const invalid =
      textError(fields) ??
      photoError({ size: file.size, contentType: file.type });
    if (invalid) return setError(invalid);
    if (!data.has("permission"))
      return setError("Confirm permission to share.");
    setPending(true);
    setError("");
    try {
      const photo = new Image();
      photo.src = preview;
      await photo.decode();
      const response = await fetch(await upload(), {
        method: "POST",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!response.ok) throw new Error("Upload failed");
      const { storageId } = await response.json();
      done(
        await create({
          ...fields,
          imageStorageId: storageId,
          permission: true,
          room: choice,
        }),
      );
    } catch {
      setError(
        "We couldn’t add your object. Check the photo and connection, then try again.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)}>
      <span className="kicker">New acquisition</span>
      <h2 id="panel-title">Add an object</h2>
      <p>What’s something ordinary that means a lot to you?</p>
      <fieldset disabled={pending}>
        <div className="inputs">
          <div>
            <label className="upload">
              <input
                type="file"
                name="photo"
                aria-label="Object photo"
                accept={types.join(",")}
                required
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  const problem =
                    file &&
                    photoError({ size: file.size, contentType: file.type });
                  setError(problem ?? "");
                  setPreview(file && !problem ? URL.createObjectURL(file) : "");
                }}
              />
              {preview ? (
                <img src={preview} alt="Object preview" />
              ) : (
                <ImagePlus size={32} strokeWidth={1.25} />
              )}
              {preview ? "Change photo" : "Upload a photo"}
              <small>JPEG, PNG or WebP · Up to 5 MB</small>
            </label>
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
              We suggest a room from your words. Choose another if it feels more
              fitting.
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
              Your story
              <textarea
                name="story"
                value={story}
                onChange={(e) => setStory(e.target.value)}
                required
                minLength={10}
                maxLength={1500}
                rows={5}
                placeholder="Take us back to a moment you remember…"
              />
            </label>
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
          </div>
        </div>
        <small>
          Your photo, story and any name or location you provide will appear in
          the public museum. Only share what you are comfortable making public.
        </small>
        <label className="permission">
          <input name="permission" type="checkbox" required /> I have permission
          to share this photo and story publicly.
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="pill dark">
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
