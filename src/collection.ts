import type { Room } from "../convex/rooms";
export type Exhibit = {
  _id: string;
  title: string;
  story: string;
  room: Room;
  audioUrl?: string | null;
  imageUrl?: string | null;
  contributorName?: string;
  location?: string;
  isDemo: boolean;
};
const originals: Pick<Exhibit, "_id" | "title" | "room" | "story">[] = [
  {
    _id: "camera",
    title: "The last frame",
    room: "Journeys",
    story:
      "Dad always saved the last frame on every roll of film for the journey home.\n\nWe’d spend two weeks by the sea and he’d have one picture left for the long drive back. I used to beg him to take another of the beach.\n\nYears later, I lined up all those last frames. In every one, my sister and I are asleep in the back seat, a little taller each summer.",
  },
  {
    _id: "cup",
    title: "Sunday enamel",
    room: "Home & Rituals",
    story:
      "Dad measured flour with this cup. When I asked him for the pancake recipe he sent me the cup in a shoebox.",
  },
  {
    _id: "train",
    title: "Platform seven",
    room: "Childhood",
    story:
      "Our carpet had seven stripes. Every evening I’d drive the little engine to the seventh one, just in time for Mum to come through the door.\n\nShe still calls the front step platform seven.",
  },
  {
    _id: "tape",
    title: "Side B, August",
    room: "Connections",
    story:
      "I recorded the last night of summer camp over my piano exercises. Somewhere between two songs you can still hear me practising scales.",
  },
  {
    _id: "key",
    title: "The spare key",
    room: "Home & Rituals",
    story:
      "We moved out in April. My little brother kept this key because he thought the next house would open with it too.",
  },
];
export const samples: Exhibit[] = originals.map((item) => ({
  ...item,
  isDemo: true,
  imageUrl: "/art/" + item._id + ".webp",
}));
export const number = (value: number) => String(value).padStart(2, "0");
