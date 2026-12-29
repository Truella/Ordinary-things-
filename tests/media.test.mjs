import { test } from "node:test";
import assert from "node:assert/strict";
import { audioError, photoError, textError } from "../convex/validation.ts";

test("a caption is optional, a title is required", () => {
  assert.equal(textError({ title: "A blue cup", story: "" }), undefined);
  assert.ok(textError({ title: "", story: "A memory" }));
  assert.ok(textError({ title: "My cup", story: "a".repeat(1501) }));
});

test("only supported, non-empty voice clips within the storage limit pass", () => {
  for (const contentType of ["audio/mp4", "audio/webm", "audio/ogg"]) {
    assert.equal(audioError({ contentType, size: 5 * 1024 * 1024 }), undefined);
    assert.ok(audioError({ contentType, size: 5 * 1024 * 1024 + 1 }));
    assert.ok(audioError({ contentType, size: 0 }));
    assert.ok(photoError({ contentType, size: 100 }));
  }
  assert.ok(audioError(null));
  assert.ok(audioError({ contentType: "image/jpeg", size: 100 }));
  assert.ok(audioError({ contentType: "video/webm", size: 100 }));
});
