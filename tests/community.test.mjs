import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import { mediaError } from "../convex/validation.ts";

const photo = readFileSync("public/art/gallery.webp");
const bytes = Uint8Array.from(photo).buffer;
test("uploads reject mismatched types and truncated files", () => {
  assert.equal(mediaError(photo, "image/webp"), undefined);
  for (const type of [
    "image/jpeg",
    "image/png",
    "audio/ogg",
    "audio/mp4",
    "audio/webm",
    "image/svg+xml",
  ])
    assert.ok(mediaError(photo, type));
  assert.ok(mediaError(photo.subarray(0, 20), "image/webp"));
});

const local = { skip: process.env.TEST_LOCAL_CONVEX !== "1" };
const key = () => randomBytes(32).toString("hex");
const c = new ConvexHttpClient("http://127.0.0.1:3210", { logger: false });
const { book, sign, report, remove } = api.community;
const post = (secret, inspiredBy, imageStorageId) =>
  c.mutation(api.myFunctions.createExhibit, {
    secret,
    imageStorageId,
    inspiredBy,
    title: "Local test",
    story: "",
    permission: true,
  });
const upload = (secret) =>
  c.action(api.uploads.upload, { secret, bytes, contentType: "image/webp" });

test(
  "only contributors can claim uploads and remove their work, linked children survive",
  local,
  async () => {
    const secret = key(),
      visitor = key();
    const image = await upload(secret);
    await assert.rejects(post(visitor, "cup", image), /unavailable/);
    const exhibit = await post(secret, "cup", image);
    const mine = { secret, exhibit },
      other = { secret: visitor, exhibit };
    const view = () => c.query(book, mine);
    const item = await c.query(api.myFunctions.findExhibit, { id: exhibit });
    assert.ok(item.imageUrl);
    assert.equal("owner" in item, false);
    assert.equal((await view()).mine, true);
    assert.equal((await view()).parent.id, "cup");
    assert.equal((await c.query(book, other)).mine, false);
    await assert.rejects(post(secret, "cup", image));
    await assert.rejects(c.mutation(remove, other));
    const note = await c.mutation(sign, { ...other, body: "My gran had one." });
    assert.deepEqual((await view()).notes, [
      { id: note, mine: false, body: "My gran had one." },
    ]);
    await assert.rejects(c.mutation(remove, { ...mine, note }));
    await c.mutation(report, { ...mine, note, reason: "Spam" });
    await c.mutation(remove, { ...other, note });
    assert.deepEqual((await view()).notes, []);
    const child = await post(visitor, exhibit, await upload(visitor));
    assert.equal((await view()).replies[0].id, child);
    await c.mutation(remove, mine);
    assert.equal(await view(), null);
    assert.equal(
      await c.query(api.myFunctions.findExhibit, { id: exhibit }),
      null,
    );
    assert.equal((await fetch(item.imageUrl)).ok, false);
    assert.equal(
      (await c.query(book, { secret: visitor, exhibit: child })).parent,
      null,
    );
    await assert.rejects(
      c.mutation(sign, { ...other, body: "No longer here" }),
    );
    await c.mutation(remove, { secret: visitor, exhibit: child });
  },
);

test("guestbook enforces length, links and posting limits", local, async () => {
  const args = { secret: key(), exhibit: "train" };
  for (const body of ["   ", "a".repeat(181), "https://example.org"])
    await assert.rejects(c.mutation(sign, { ...args, body }));
  const ids = [];
  try {
    for (let i = 0; i < 6; i++)
      ids.push(await c.mutation(sign, { ...args, body: "Testing " + i }));
    await assert.rejects(
      c.mutation(sign, { ...args, body: "one more" }),
      /minute/,
    );
  } finally {
    for (const note of ids) await c.mutation(remove, { ...args, note });
  }
});

test(
  "one-time recovery transfers a single exhibit and revokes its previous browser",
  local,
  async () => {
    const secret = key(),
      second = key(),
      code = key();
    const exhibit = await post(secret, undefined, await upload(secret));
    const recover = api.community.recover;
    const issue = { secret, exhibit, code, operation: "issue" };
    const transfer = { ...issue, secret: second, operation: "transfer" };
    await assert.rejects(c.mutation(recover, { ...issue, secret: second }));
    await c.mutation(recover, issue);
    const publicItem = await c.query(api.myFunctions.findExhibit, {
      id: exhibit,
    });
    assert.equal("recovery" in publicItem, false);
    await assert.rejects(c.mutation(recover, { ...transfer, code: key() }));
    await c.mutation(recover, transfer);
    await assert.rejects(c.mutation(recover, { ...transfer, secret: key() }));
    await assert.rejects(c.mutation(remove, { secret, exhibit }));
    await c.mutation(remove, { secret: second, exhibit });
  },
);
