import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { visitorFields, spaceValidator } from "./schema";
import { skin, hair, coats, extras } from "./appearance";

const lifetime = 25000;

// Each browser tab holds a private random capability. Only the row ID is public.
export const move = mutation({
  args: { ...visitorFields, token: v.string(), heart: v.boolean() },
  handler: async (ctx, { token, room, section, look, pose, heart }) => {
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
      section,
      room,
      look,
      pose,
      updated,
      ...(heart ? { heartAt: updated } : {}),
    };
    if (row) {
      if (updated - row.updated >= 180)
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
    const remaining = row.updated + lifetime - Date.now();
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
