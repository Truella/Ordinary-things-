// Stable room names are stored on the exhibit. Suggestions never overwrite a choice.
export const rooms = [
  "Home & Rituals",
  "Journeys",
  "Childhood",
  "Connections",
] as const;
export type Room = (typeof rooms)[number];

export type Space = Gallery | "Grand Hall";

const themes = [
  "home house ritual morning coffee tea kitchen cup dinner meal bake cooking garden recipe bread breakfast apartment room",
  "trip road train travel travels traveling travelling airport abroad flight suitcase journey vacation holiday bus station ticket country passport coast moved car miles map",
  "school child children childhood kid kids toy toys grew play playground kindergarten bike bicycle little grade birthday elementary",
  "friends friend together love wedding married letter letters family husband wife brother sister grandmother grandfather mother father dad mom mum grandma grandpa partner gift gave",
].map((words) => new Set(words.split(" ")));

export function suggestRoom(title: string, story: string): Room {
  return recommendation(title, story).room;
}
export function recommendation(title: string, story: string) {
  const words = (text: string) => new Set(text.toLowerCase().match(/[a-z]+/g));
  const titleWords = words(title);
  const storyWords = words(story);
  const scores = themes.map((theme) => {
    let score = 0;
    for (const word of titleWords) if (theme.has(word)) score += 1;
    for (const word of storyWords) if (theme.has(word)) score += 2;
    return score;
  });
  const index = scores.indexOf(Math.max(...scores));
  const match = [...storyWords, ...titleWords].find((word) =>
    themes[index].has(word),
  );
  return { room: rooms[index], match };
}

export const galleries = [...rooms, "Vintage Wing"] as const;
export type Gallery = (typeof galleries)[number];
export const eras = [
  "1950s–60s",
  "1970s",
  "1980s",
  "1990s",
  "2000s",
  "2010s",
] as const;
export function eraOf(date?: string) {
  if (!date || !/^(19[5-9]|20[01])([0-9]|0s)$/.test(date)) return undefined;
  return eras[Math.max(0, Number(date.slice(0, 3)) - 196)];
}
export const memories = [
  "I had one",
  "My family had one",
  "I miss this",
  "New to me",
] as const;
export const sampleIds = [
  "camera",
  "cup",
  "train",
  "tape",
  "key",
  "tin",
  "lunchbox",
  "lantern",
] as const;
