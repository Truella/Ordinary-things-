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
  count,
  heart,
}: {
  room: Space;
  section: number;
  look: Look;
  ctrl: Controls;
  count: (value: string) => void;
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
  const people = useQuery(api.visitors.overview, { room, section });
  const [id, setId] = useState("");
  const [failed, setFailed] = useState(false);
  const reaction = useRef(false);
  useEffect(() => {
    if (heart) reaction.current = true;
  }, [heart]);
  useEffect(() => {
    update(id && people ? people.nearby.filter((p) => p._id !== id) : []);
    count(id && people && people.count !== "0" ? people.count : "…");
  }, [people, id, update, count]);
  useEffect(
    () => () => {
      void leave({ token }).catch(() => {});
    },
    [leave, token],
  );
  useEffect(() => {
    let last = "",
      sent = 0,
      busy = false,
      closed = false;
    function tick(force = false) {
      if (!force && (busy || document.hidden)) return;
      const pose = { ...ctrl.pose };
      const key = JSON.stringify(pose);
      if (
        !force &&
        !reaction.current &&
        key === last &&
        Date.now() - sent < 7000
      )
        return;
      busy = true;
      const pulse = reaction.current;
      reaction.current = false;
      send({
        away: document.hidden,
        room,
        section,
        token,
        pose,
        look,
        heart: pulse,
      })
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
    const refresh = () => tick(true);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("pageshow", refresh);
    const timer = window.setInterval(() => tick(), 320);
    refresh();
    return () => {
      closed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [ctrl, room, section, token, look, send]);
  return failed ? (
    <div role="status" className="walk-warning">
      Reconnecting to visitors…
    </div>
  ) : null;
}
