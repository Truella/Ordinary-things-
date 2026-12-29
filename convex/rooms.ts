// Stable room names are stored on the exhibit. Suggestions never overwrite a choice.
export const rooms = [
  "Home & Rituals",
  "Journeys",
  "Childhood",
  "Connections",
] as const;
export type Room = (typeof rooms)[number];

export type Space = Room | "Grand Hall";

const themes = [
  "home house ritual morning coffee tea kitchen cup dinner meal bake cooking garden recipe bread breakfast apartment room",
  "trip road train travel travels traveling travelling airport abroad flight suitcase journey vacation holiday bus station ticket country passport coast moved car miles map",
  "school child children childhood kid kids toy toys grew play playground kindergarten bike bicycle little grade birthday elementary",
  "friends friend together love wedding married letter letters family husband wife brother sister grandmother grandfather mother father dad mom mum grandma grandpa partner gift gave",
].map((words) => new Set(words.split(" ")));

export function suggestRoom(title: string, story: string): Room {
  const words = (text: string) => new Set(text.toLowerCase().match(/[a-z]+/g));
  const titleWords = words(title);
  const storyWords = words(story);
  const scores = themes.map((theme) => {
    let score = 0;
    for (const word of titleWords) if (theme.has(word)) score += 1;
    for (const word of storyWords) if (theme.has(word)) score += 2;
    return score;
  });
  return rooms[scores.indexOf(Math.max(...scores))];
}
