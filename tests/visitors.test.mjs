import { test } from "node:test";
import assert from "node:assert/strict";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../convex/_generated/api.js";
import { setTimeout as wait } from "node:timers/promises";

// Keep the default unit suite offline. Only target a local development instance.
test(
  "shared visits publish movement, separate rooms and expire",
  {
    skip: process.env.TEST_LOCAL_CONVEX !== "1",
    timeout: 42000,
  },
  async () => {
    const client = new ConvexHttpClient("http://127.0.0.1:3210", {
      logger: false,
    });
    const session = {
      token: crypto.randomUUID().replaceAll("-", ""),
      room: "Journeys",
      section: 0,
      heart: false,
      look: { name: "", skin: 1, coat: 2, hair: 0, extra: 1 },
      pose: { x: 0, z: 2, yaw: 0 },
    };
    const { move, list, leave } = api.visitors;
    const id = await client.mutation(move, session);
    const find = async (room) =>
      (await client.query(list, { room })).find((p) => p._id === id);
    try {
      const me = await find(session.room);
      assert.ok(me);
      assert.equal("token" in me, false);
      assert.equal(await find("Childhood"), undefined);
      await wait(250);
      await client.mutation(move, {
        ...session,
        heart: true,
        pose: { ...session.pose, x: 1 },
      });
      const changed = await find(session.room);
      assert.equal(changed.pose.x, 1);
      assert.ok(changed.heartAt);
      await assert.rejects(
        client.mutation(move, {
          ...session,
          pose: { ...session.pose, x: 900 },
        }),
      );
      for (let i = 0; i < 33; i++) {
        if (!(await find(session.room))) return;
        await wait(1000);
      }
      assert.fail("stale visitor still present");
    } finally {
      await client.mutation(leave, { token: session.token });
    }
  },
);

test(
  "Vintage reactions count each browser once, allow changes and undo",
  { skip: process.env.TEST_LOCAL_CONVEX !== "1" },
  async () => {
    const client = new ConvexHttpClient("http://127.0.0.1:3210", {
      logger: false,
    });
    const a = { exhibit: "tin", token: crypto.randomUUID() };
    const b = { ...a, token: crypto.randomUUID() };
    const { remember, reactions } = api.myFunctions;
    const read = (who) => client.query(reactions, who);
    const vote = (who, choice) => client.mutation(remember, { ...who, choice });
    const before = (await read(a)).counts;
    try {
      await Promise.all([vote(a, 0), vote(b, 0)]);
      await vote(a, 0);
      assert.equal((await read(b)).counts[0], before[0] + 2);
      await vote(b, 2);
      assert.equal((await read(a)).counts[0], before[0] + 1);
      assert.equal((await read(a)).counts[2], before[2] + 1);
      assert.equal((await read(b)).choice, 2);
      await assert.rejects(vote(a, 4));
      await assert.rejects(vote({ ...a, exhibit: "invalid" }, 0));
    } finally {
      await vote(a, null);
      await vote(b, null);
    }
    assert.deepEqual((await read(a)).counts, before);
  },
);

test(
  "a hidden visitor stays in the room across sections until return or expiry",
  { skip: process.env.TEST_LOCAL_CONVEX !== "1", timeout: 110000 },
  async () => {
    const client = new ConvexHttpClient("http://127.0.0.1:3210", {
      logger: false,
    });
    const a = {
      room: "Connections",
      token: crypto.randomUUID().replaceAll("-", ""),
      section: 0,
      heart: false,
      look: { name: "", skin: 1, coat: 2, hair: 0, extra: 1 },
      pose: { x: 0, z: 1, yaw: 0 },
    };
    const b = { ...a, token: crypto.randomUUID().replaceAll("-", "") };
    const { overview, move, leave } = api.visitors;
    const read = () => client.query(overview, { room: a.room, section: 0 });
    const initial = Number((await read()).count);
    try {
      const id = await client.mutation(move, a);
      await client.mutation(move, { ...a, away: true });
      await client.mutation(move, b);
      assert.equal(
        (await read()).nearby.some((p) => p._id === id),
        true,
      );
      await client.mutation(move, { ...b, section: 3 });
      assert.equal((await read()).count, String(initial + 2));
      await wait(28000);
      const here = await read();
      assert.equal(here.count, String(initial + 1));
      assert.ok(here.nearby.some((p) => p._id === id));
      // No updates from a suspended tab.
      await wait(66000);
      assert.ok(!(await read()).nearby.some((p) => p._id === id));
    } finally {
      for (const { token } of [a, b]) await client.mutation(leave, { token });
    }
  },
);
