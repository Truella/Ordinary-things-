import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { Space } from "../convex/rooms";

// Non-musical room tone. Generate a fresh texture when the visitor changes rooms.
const profiles: Record<Space, [string, number, number, number]> = {
  "Grand Hall": ["Air under the arches", 360, 7, 0],
  "Home & Rituals": ["Rain on the kitchen window", 1300, 5, 42],
  Journeys: ["Waves at the shore", 680, 9, 1],
  Childhood: ["Leaves in the breeze", 2100, 3, 6],
  Connections: ["A quiet reading room", 510, 12, 2],
  "Vintage Wing": ["Soft vinyl crackle", 970, 4, 12],
};
function roomTone(context: AudioContext, room: Space) {
  const [, cutoff, period, density] = profiles[room];
  const rate = context.sampleRate;
  const buffer = context.createBuffer(2, rate * period, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let burst = 0;
    for (let i = 0; i < data.length; i++) {
      if (Math.random() < density / rate) burst = Math.random();
      burst *= room === "Vintage Wing" ? 0.95 : 0.998;
      const swell = 0.5 - 0.45 * Math.cos((2 * Math.PI * i) / data.length);
      data[i] = (Math.random() * 2 - 1) * (0.23 * swell + burst * 0.42);
    }
  }
  const source = context.createBufferSource();
  source.loop = true;
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  const gain = context.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
  return { source, gain };
}

export function RoomSound({
  room,
  quiet = false,
}: {
  room: Space;
  quiet?: boolean;
}) {
  const [context, setContext] = useState<AudioContext>();
  const [failed, fail] = useState(false);
  const output = useRef<GainNode | null>(null);
  useEffect(
    () => () => {
      if (context) void context.close();
    },
    [context],
  );
  useEffect(() => {
    if (!context) return;
    const { source, gain } = roomTone(context, room);
    output.current = gain;
    return () => {
      source.stop();
      gain.disconnect();
      output.current = null;
    };
  }, [context, room]);
  useEffect(() => {
    if (!context) return;
    function adjust() {
      if (!output.current || !context) return;
      const speech = window.speechSynthesis?.speaking;
      const playing = Array.from(document.querySelectorAll("audio")).some(
        (el) => !el.paused,
      );
      output.current.gain.setTargetAtTime(
        document.hidden || quiet || speech || playing ? 0 : 0.25,
        context.currentTime,
        0.1,
      );
    }
    adjust();
    const timer = setInterval(adjust, 180);
    document.addEventListener("visibilitychange", adjust);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", adjust);
    };
  }, [context, room, quiet]);
  if (!window.AudioContext || failed) return null;
  return (
    <button
      className="room-sound"
      title={profiles[room][0]}
      aria-label="Room sound"
      aria-pressed={!!context}
      onClick={() => {
        if (context) {
          setContext(undefined);
          return;
        }
        try {
          const audio = new AudioContext();
          setContext(audio);
          void audio.resume().catch(() => {
            setContext(undefined);
            fail(true);
          });
        } catch {
          fail(true);
        }
      }}
    >
      {context ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
