import { useState } from "react";
import { BookOpen, CornerDownRight, Flag, Trash2 } from "lucide-react";
import { useQuery, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../convex/_generated/api";
import type { Id } from "../convex/_generated/dataModel";
import { samples, type Exhibit } from "./collection";
import { newSecret, browserKey } from "./ownership";
import "./guestbook.css";

const reasons = ["Spam", "Harmful content", "Privacy or rights"] as const;
type Control = { action: "report" | "remove"; note?: Id<"notes"> };
export function Guestbook({
  item,
  reply,
  removed,
}: {
  item: Exhibit;
  reply: () => void;
  removed: () => void;
}) {
  const args = { exhibit: item._id, secret: browserKey() };
  const book = useQuery(api.community.book, args);
  const sign = useMutation(api.community.sign);
  const remove = useMutation(api.community.remove);
  const report = useMutation(api.community.report);
  const recover = useMutation(api.community.recover);
  const [code, setCode] = useState("");
  const [body, write] = useState("");
  const [busy, wait] = useState(false);
  const [control, setControl] = useState<Control>();
  const [message, notify] = useState("");
  if (book === undefined) return <small>Opening guestbook…</small>;
  if (!book) return <p>This exhibit has left the museum.</p>;
  const parent = book.parent;
  async function run(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    notify("");
    try {
      await task();
      setControl(undefined);
    } catch (error) {
      notify(
        error instanceof ConvexError
          ? String(error.data)
          : "Couldn’t save that change. Please try again.",
      );
    } finally {
      wait(false);
    }
  }
  function controls(mine: boolean, note?: Id<"notes">) {
    const active = control && control.note === note;
    const label = note ? "note" : "exhibit";
    return (
      <div className="book-actions">
        {!active ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              notify("");
              setControl({ action: mine ? "remove" : "report", note });
            }}
          >
            {mine ? (
              <>
                <Trash2 /> Remove my {label}
              </>
            ) : (
              <>
                <Flag /> Report {label}
              </>
            )}
          </button>
        ) : (
          <>
            {control.action === "remove" ? (
              <>
                <strong>
                  {note
                    ? "Delete this note permanently?"
                    : "Permanently delete your exhibit, media and guestbook? Linked exhibits will stay."}
                </strong>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      await remove({ ...args, note });
                      if (!note) removed();
                      else notify("Note removed.");
                    })
                  }
                >
                  Yes, delete {label}
                </button>
              </>
            ) : (
              <>
                <strong>Why are you reporting this {label}?</strong>
                {reasons.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await report({ ...args, note, reason });
                        notify("Report sent for curator review.");
                      })
                    }
                  >
                    {reason}
                  </button>
                ))}
              </>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => setControl(undefined)}
            >
              Cancel
            </button>
          </>
        )}
      </div>
    );
  }
  return (
    <section className="guestbook" aria-label="Exhibit guestbook">
      <h3>
        <BookOpen /> Guestbook
      </h3>
      {!book.notes.length && <p>What does this bring back for you?</p>}
      {book.notes.length > 0 && (
        <div className="entries">
          {book.notes.map((note) => (
            <div className="entry-note" key={note.id}>
              <p>{note.body}</p>
              {controls(note.mine, note.id)}
            </div>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await sign({ ...args, body });
            write("");
            notify("Your note is in the guestbook.");
          });
        }}
      >
        <textarea
          aria-label="Guestbook note"
          maxLength={180}
          rows={2}
          placeholder="My gran had one of these too…"
          value={body}
          onChange={(e) => write(e.target.value)}
        />
        <div className="book-send">
          <small>Public · {body.length}/180</small>
          <button className="pill dark" disabled={busy || !body.trim()}>
            Leave a note
          </button>
        </div>
      </form>
      <div role="status">{message}</div>
      <div className="memory-links">
        {parent && (
          <a href={"#exhibit/" + parent.id}>
            Inspired by{" "}
            {parent.title ?? samples.find((x) => x._id === parent.id)?.title}
          </a>
        )}
        {book.replies.length > 0 && <strong>Memories this inspired</strong>}
        {book.replies.map((child) => (
          <a key={child.id} href={"#exhibit/" + child.id}>
            <CornerDownRight />
            {child.title}
          </a>
        ))}
        <button className="text-btn" onClick={reply}>
          This reminds me of…
        </button>
        <small>Add a linked exhibit of your own.</small>
      </div>
      {!item.isDemo && controls(book.mine)}
      {book.recoverable && (
        <details className="recovery" key={String(book.mine)}>
          <summary>
            {book.mine ? "Keep a recovery code" : "Recover my exhibit"}
          </summary>
          {book.mine ? (
            <>
              <small>
                Keep this code private. Anyone with the code and exhibit link
                can take control of this exhibit. Creating a code replaces any
                previous one.
              </small>
              <button
                className="text-btn"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const next = newSecret();
                    await recover({ ...args, operation: "issue", code: next });
                    setCode(next);
                  })
                }
              >
                Create one-time code
              </button>
              {code && (
                <input
                  readOnly
                  autoComplete="off"
                  aria-label="Private recovery code"
                  value={code}
                  onFocus={(e) => e.target.select()}
                />
              )}
            </>
          ) : (
            <>
              <small>
                Moving control to this browser uses the code once. The previous
                browser will lose removal rights for this exhibit.
              </small>
              <input
                aria-label="Enter recovery code"
                autoComplete="off"
                type="password"
                value={code}
                maxLength={64}
                onChange={(e) => setCode(e.target.value.trim())}
              />
              <button
                className="text-btn"
                disabled={busy || code.length !== 64}
                onClick={() =>
                  void run(async () => {
                    await recover({ ...args, operation: "transfer", code });
                    setCode("");
                    notify("You now control this exhibit on this browser.");
                  })
                }
              >
                Move control here
              </button>
            </>
          )}
        </details>
      )}
    </section>
  );
}
