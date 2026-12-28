import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { photoError, textError, types } from "../convex/validation";

export function Contribution({
  done,
  close,
}: {
  done: (id: Id<"exhibits">) => void;
  close: () => void;
}) {
  const upload = useMutation(api.myFunctions.generateUploadUrl);
  const create = useMutation(api.myFunctions.createExhibit);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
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
      title: field("title"),
      story: field("story"),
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
        }),
      );
    } catch {
      setError("We couldn't add your object. Please try again.");
      setPending(false);
    }
  }
  return (
    <dialog
      aria-labelledby="form-title"
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else close();
      }}
    >
      <form onSubmit={(event) => void submit(event)}>
        <fieldset disabled={pending}>
          <button
            type="button"
            className="float-right underline"
            onClick={close}
          >
            Cancel
          </button>
          <h2 id="form-title">Add an object</h2>
          <p>What is something ordinary that means a lot to you?</p>
          <label>
            Object photo <small>JPEG, PNG or WebP · 5 MB max</small>
            <input
              type="file"
              name="photo"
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
          </label>
          {preview && (
            <img className="h-28" src={preview} alt="Object preview" />
          )}
          <label>
            Exhibit title
            <input name="title" required minLength={3} maxLength={80} />
          </label>
          <label>
            Your story
            <textarea
              name="story"
              required
              minLength={10}
              maxLength={1500}
              rows={4}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              Your name (optional)
              <input name="name" maxLength={60} />
            </label>
            <label>
              City or country (optional)
              <input name="location" maxLength={60} />
            </label>
          </div>
          <p className="mt-4 text-sm">
            Your photo, story and any name or location you provide will appear
            in the public museum. Only share what you are comfortable making
            public.
          </p>
          <label>
            <input name="permission" type="checkbox" required /> I have
            permission to share this photo and story publicly.
          </label>
          {error && (
            <p role="alert" className="text-red-800">
              {error}
            </p>
          )}
          <button className="primary mt-4">
            {pending ? "Adding your object…" : "Add to the museum"}
          </button>
        </fieldset>
      </form>
    </dialog>
  );
}
