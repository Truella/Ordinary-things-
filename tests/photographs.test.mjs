import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { samples } from "../src/collection.ts";
import { mediaError } from "../convex/validation.ts";

test("starter photographs ship locally with matching sources and licenses", () => {
  const credits = readFileSync("docs/photographs.md", "utf8");
  for (const item of samples) {
    assert.equal(item.isDemo, true);
    assert.match(item.imageUrl, /^\/art\/[\w-]+\.jpg$/);
    const image = readFileSync("public" + item.imageUrl);
    assert.equal(mediaError(image, "image/jpeg"), undefined, item.title);
    const { artist, alt, source, license, terms } = item.photoCredit;
    assert.ok(alt.length > 0 && artist.length > 0);
    const row = credits.split("\n").find((line) => line.includes(source));
    assert.ok(
      row?.includes(artist) && row.includes(license) && row.includes(terms),
      item.title,
    );
  }
});
