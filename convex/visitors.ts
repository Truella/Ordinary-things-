import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { visitorFields, spaceValidator } from "./schema";
import { skin, hair, coats, extras } from "./appearance";

const lifetime = 25000;
const switchGrace = 90000;

// Each browser tab holds a private random capability. Only the row ID is public.
export const move = mutation({
  args: {
    ...visitorFields,
    away: v.optional(v.boolean()),
    token: v.string(),
    heart: v.boolean(),
  },
  handler: async (
    ctx,
    { token, room, section, look, pose, heart, away = false },
  ) => {
    const choices = [look.skin, look.hair, look.coat, look.extra];
    if (
      !/^[0-9a-f]{32}$/.test(token) ||
      look.name.length > 22 ||
      [skin, hair, coats, extras].some(
        (palette, i) => !Number.isInteger(choices[i]) || !palette[choices[i]],
      ) ||
      !Object.values(pose).every(Number.isFinite) ||
      Math.abs(pose.x) > 7 ||
      Math.abs(pose.z) > 6 ||
      Math.abs(pose.yaw) > Math.PI
    )
      throw new Error("Invalid visitor");
    const updated = Date.now();
    const row = await ctx.db
      .query("visitors")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    const state = {
      section: section ?? 0,
      away,
      room,
      look,
      pose,
      updated,
      ...(heart ? { heartAt: updated } : {}),
    };
    if (row) {
      if (
        updated - row.updated >= 180 ||
        row.away !== away ||
        row.room !== room ||
        row.section !== state.section
      )
        await ctx.db.patch("visitors", row._id, state);
      return row._id;
    }
    const id = await ctx.db.insert("visitors", { ...state, token });
    await ctx.scheduler.runAfter(lifetime, internal.visitors.expire, { id });
    return id;
  },
});
export const expire = internalMutation({
  args: { id: v.id("visitors") },
  handler: async (ctx, { id }) => {
    const row = await ctx.db.get("visitors", id);
    if (!row) return;
    const remaining =
      row.updated + (row.away ? switchGrace : lifetime) - Date.now();
    if (remaining > 0)
      await ctx.scheduler.runAfter(remaining, internal.visitors.expire, { id });
    else await ctx.db.delete("visitors", id);
  },
});
export const leave = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const row = await ctx.db
      .query("visitors")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();
    if (row) await ctx.db.delete("visitors", row._id);
  },
});
export const list = query({
  args: { room: spaceValidator },
  handler: async (ctx, { room }) => {
    const rows = await ctx.db
      .query("visitors")
      .withIndex("by_room", (q) => q.eq("room", room))
      .order("desc")
      .take(16);
    return rows.map(({ _id, look, pose, heartAt, section }) => ({
      section,
      _id,
      look,
      pose,
      heartAt,
    }));
  },
});

// Keep counts independent of which section is on screen. Bound both reads.
export const overview = query({
  args: { room: spaceValidator, section: v.number() },
  handler: async (ctx, { room, section }) => {
    const occupants = await ctx.db
      .query("visitors")
      .withIndex("by_room", (q) => q.eq("room", room))
      .take(101);
    const nearby = await ctx.db
      .query("visitors")
      .withIndex("by_section", (q) => q.eq("room", room).eq("section", section))
      .order("desc")
      .take(16);
    return {
      count: occupants.length > 100 ? "100+" : String(occupants.length),
      nearby: nearby.map(({ _id, look, pose, heartAt }) => ({
        _id,
        look,
        pose,
        heartAt,
      })),
    };
  },
});
