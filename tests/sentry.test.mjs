import { test } from "node:test";
import assert from "node:assert/strict";
import { deliver } from "../convex/sentry.ts";

test("controlled Sentry verification sends only a fixed category and generated metadata", async () => {
  const dsn = "https://exampleKey@o123.ingest.sentry.io/42";
  const id = await deliver(dsn, "verification", async (url, init) => {
    assert.equal(url, "https://o123.ingest.sentry.io/api/42/envelope/");
    assert.equal(init.method, "POST");
    const [header, type, event] = init.body
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.equal(type.type, "event");
    assert.equal(event.event_id, header.event_id);
    assert.equal(
      event.exception.values[0].value,
      "Museum frontend · verification",
    );
    assert.deepEqual(Object.keys(event).sort(), [
      "event_id",
      "exception",
      "fingerprint",
      "level",
      "platform",
      "timestamp",
    ]);
    assert.ok(!init.body.includes("exampleKey"));
    return new Response("{}");
  });
  assert.match(id, /^[a-f0-9]{32}$/);
  let called = false;
  await assert.rejects(
    deliver(dsn, "private story", async () => {
      called = true;
    }),
  );
  assert.equal(called, false);
  await assert.rejects(
    deliver(dsn, "runtime", async () => new Response(null, { status: 403 })),
  );
});
