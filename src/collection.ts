import type { Room, Space } from "../convex/rooms";
export type Exhibit = {
  _id: string;
  createdAt?: number;
  title: string;
  story: string;
  room: Room;
  vintage?: string;
  audioUrl?: string | null;
  imageUrl?: string | null;
  contributorName?: string;
  location?: string;
  isDemo: boolean;
};
const originals: Pick<
  Exhibit,
  "_id" | "title" | "room" | "story" | "vintage"
>[] = [
  {
    _id: "camera",
    vintage: "1998",
    title: "The last frame",
    room: "Journeys",
    story:
      "Dad always saved the last frame on every roll of film for the journey home.\n\nWe’d spend two weeks by the sea and he’d have one picture left for the long drive back. I used to beg him to take another of the beach.\n\nYears later, I lined up all those last frames. In every one, my sister and I are asleep in the back seat, a little taller each summer.",
  },
  {
    _id: "cup",
    vintage: "1974",
    title: "Sunday enamel",
    room: "Home & Rituals",
    story:
      "Dad measured flour with this cup. When I asked him for the pancake recipe he sent me the cup in a shoebox.",
  },
  {
    _id: "train",
    vintage: "2005",
    title: "Platform seven",
    room: "Childhood",
    story:
      "Our carpet had seven stripes. Every evening I’d drive the little engine to the seventh one, just in time for Mum to come through the door.\n\nShe still calls the front step platform seven.",
  },
  {
    _id: "tape",
    vintage: "1987",
    title: "Side B, August",
    room: "Connections",
    story:
      "I recorded the last night of summer camp over my piano exercises. Somewhere between two songs you can still hear me practising scales.",
  },
  {
    _id: "key",
    vintage: "2012",
    title: "The spare key",
    room: "Home & Rituals",
    story:
      "We moved out in April. My little brother kept this key because he thought the next house would open with it too.",
  },
  {
    _id: "tin",
    vintage: "1960s",
    room: "Connections",
    title: "Butter cookies",
    story:
      "The blue tin made a particular rattle when Gran took it down. I knew it was full of buttons. I checked for biscuits anyway.\n\nWhen I got married she sewed a tiny blue one inside the hem of my dress.",
  },
  {
    _id: "lunchbox",
    vintage: "1990s",
    room: "Childhood",
    title: "Two spoons",
    story:
      "On my first day at school in Lagos, Mum packed jollof rice and two spoons. I tried to hand one back. ‘You’ll need it,’ she said.\n\nAt break a girl beside me opened her lunch and found no spoon. Thirty years later we still meet for lunch.",
  },
  {
    _id: "lantern",
    vintage: "1958",
    room: "Home & Rituals",
    title: "The longest shadows",
    story:
      "At dusk my brother cleaned the glass of our kerosene lamp with yesterday’s paper. I held the matches. Once the wick was lit we had just enough time for a shadow puppet show before supper.",
  },
];
export const samples: Exhibit[] = originals.map((item) => ({
  ...item,
  isDemo: true,
  imageUrl:
    item._id === "camera"
      ? "/art/last-frame.jpg"
      : "/art/" +
        item._id +
        (["tin", "lunchbox", "lantern"].includes(item._id) ? ".svg" : ".webp"),
}));
export const number = (value: number) => String(value).padStart(2, "0");

export const route = ["cup", "train", "camera"].map((id) =>
  samples.find((item) => item._id === id)!,
);
export function inRoom(items: Exhibit[], space: Space) {
  if (space === "Grand Hall") return [route[0]];
  if (space === "Vintage Wing")
    return items
      .filter((item) => item.vintage)
      .sort((a, b) => parseInt(a.vintage!) - parseInt(b.vintage!));
  return items.filter((item) => item.room === space);
}
