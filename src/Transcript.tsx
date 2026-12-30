import { useAction, useQuery } from "convex/react";
import { useState } from "react";
import { ConvexError } from "convex/values";
import { api } from "../convex/_generated/api";
import { browserKey } from "./ownership";

export function Transcript({
  clip,
  insert,
}: {
  clip: Blob;
  insert: (text: string) => void;
}) {
  const enabled = useQuery(api.transcription.enabled);
  const transcribe = useAction(api.transcription.transcribe);
  const [busy, wait] = useState(false);
  const [draft, setDraft] = useState("");
  const [consent, agree] = useState(false);
  const [error, fail] = useState("");
  if (!enabled) return null;
  async function request() {
    if (!consent || busy) return;
    wait(true);
    fail("");
    try {
      setDraft(
        await transcribe({
          secret: browserKey(),
          contentType: clip.type,
          bytes: await clip.arrayBuffer(),
          consent: true,
        }),
      );
    } catch (error) {
      fail(
        error instanceof ConvexError
          ? String(error.data)
          : "Transcription unavailable. You can still write your story.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <details className="transcript">
      <summary>Turn my recording into editable text</summary>
      {draft ? (
        <>
          <label>
            Review transcript
            <textarea
              rows={4}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          {draft.length > 1500 ? (
            <small>Shorten to 1,500 characters before using this text.</small>
          ) : (
            <button
              type="button"
              className="text-btn"
              onClick={() => insert(draft)}
            >
              Replace story with this text
            </button>
          )}
        </>
      ) : (
        <>
          <label className="permission">
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => agree(e.target.checked)}
            />{" "}
            I agree to send my voice recording to AssemblyAI for transcription.
          </label>
          <small>
            Separate from publishing. You can keep typing while it runs. Going
            back won’t cancel a request already sent.
          </small>
          <button
            type="button"
            className="text-btn"
            disabled={!consent || busy}
            onClick={() => void request()}
          >
            {busy ? "Transcribing…" : "Send for transcription"}
          </button>
          {error && <small role="alert">{error}</small>}
        </>
      )}
    </details>
  );
}
