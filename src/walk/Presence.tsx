import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Space } from "../../convex/rooms";
import type { Look } from "../../convex/appearance";
import type { Controls } from "./controls";
import type { Peer } from "./Scene";
export default function Presence({
  room,
  section,
  look,
  ctrl,
  update,
  heart,
}: {
  room: Space;
  section: number;
  look: Look;
  ctrl: Controls;
  update: (peers: Peer[]) => void;
  heart: boolean;
}) {
  const [token] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
  );
  const send = useMutation(api.visitors.move);
  const leave = useMutation(api.visitors.leave);
  const people = useQuery(api.visitors.list, { room });
  const [id, setId] = useState("");
  const [failed, setFailed] = useState(false);
  const reaction = useRef(false);
  useEffect(() => {
    if (heart) reaction.current = true;
  }, [heart]);
  useEffect(() => {
    update(
      id && people
        ? people.filter((p) => p._id !== id && (p.section ?? 0) === section)
        : [],
    );
  }, [people, id, update, section]);
  useEffect(() => {
    let last = "",
      sent = 0,
      busy = false,
      closed = false;
    function tick() {
      if (busy || document.hidden) return;
      const pose = { ...ctrl.pose };
      const key = JSON.stringify(pose);
      if (!reaction.current && key === last && Date.now() - sent < 7000) return;
      busy = true;
      const pulse = reaction.current;
      reaction.current = false;
      send({ room, section, token, pose, look, heart: pulse })
        .then((result) => {
          if (closed) return;
          setId(result);
          setFailed(false);
          sent = Date.now();
          last = key;
        })
        .catch(() => {
          if (!closed) setFailed(true);
        })
        .finally(() => {
          busy = false;
        });
    }
    const timer = window.setInterval(tick, 320);
    tick();
    return () => {
      closed = true;
      clearInterval(timer);
      void leave({ token }).catch(() => {});
    };
  }, [ctrl, room, section, token, look, send, leave]);
  return failed ? (
    <div role="status" className="walk-warning">
      Reconnecting to visitors…
    </div>
  ) : null;
}
