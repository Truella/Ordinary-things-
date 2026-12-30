import { useEffect, useState } from "react";
import { galleries, type Space } from "../convex/rooms";
import { samples } from "./collection";

export function useDaily() {
  const [day, change] = useState(() => Math.floor(Date.now() / 86400000));
  useEffect(() => {
    const refresh = () => change(Math.floor(Date.now() / 86400000));
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return samples[day % samples.length];
}

const key = "museum-passport-v1";
function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}") as {
      rooms?: Space[];
      stories?: string[];
      last?: number;
    };
    return {
      rooms: new Set<Space>(
        (raw.rooms ?? []).filter(
          (x) => x === "Grand Hall" || galleries.includes(x),
        ),
      ),
      stories: new Set(
        (raw.stories ?? []).filter((x) => typeof x === "string"),
      ),
      last: Number(raw.last) || 0,
    };
  } catch {
    return { rooms: new Set<Space>(), stories: new Set<string>(), last: 0 };
  }
}
export function usePassport() {
  const [previous] = useState(read);
  useEffect(() => {
    const record = (e: Event) => {
      const { room, id } = (e as CustomEvent<{ room?: Space; id?: string }>)
        .detail;
      const data = read();
      if (room) data.rooms.add(room);
      if (id) data.stories.add(id);
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            rooms: [...data.rooms],
            stories: [...data.stories].slice(-500),
            last: Date.now(),
          }),
        );
      } catch {
        /* Optional on private devices. */
      }
    };
    window.addEventListener("museum:visit", record);
    return () => window.removeEventListener("museum:visit", record);
  }, []);
  return previous;
}
export function rememberVisit(room?: Space, id?: string) {
  window.dispatchEvent(
    new CustomEvent("museum:visit", { detail: { room, id } }),
  );
}
