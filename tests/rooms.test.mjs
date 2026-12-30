import { test } from "node:test";
import assert from "node:assert/strict";
import { suggestRoom } from "../convex/rooms.ts";

test("the memory carries more weight than the object", () => {
  assert.equal(
    suggestRoom("My cup", "A gift from my best friend."),
    "Connections",
  );
  assert.equal(suggestRoom("My cup", "I took it on the bus."), "Journeys");
  assert.equal(
    suggestRoom("My cup", "I kept it in my school desk."),
    "Childhood",
  );
  assert.equal(
    suggestRoom("My cup", "We used it every morning."),
    "Home & Rituals",
  );
});
test("matches whole words, ignores case and defaults to Home & Rituals", () => {
  assert.equal(suggestRoom("My dress", "At our WEDDING!"), "Connections");
  assert.equal(suggestRoom("", "My carpet has stripes."), "Home & Rituals");
  assert.equal(suggestRoom("", ""), "Home & Rituals");
});

test("room explanations cite a word in the suggested theme or explain the default", async () => {
  const { recommendation } = await import("../convex/rooms.ts");
  assert.deepEqual(recommendation("Coffee", "At school"), {
    room: "Childhood",
    match: "school",
  });
  assert.deepEqual(recommendation("My train", ""), {
    room: "Journeys",
    match: "train",
  });
  assert.deepEqual(recommendation("The blue one", ""), {
    room: "Home & Rituals",
    match: undefined,
  });
});
