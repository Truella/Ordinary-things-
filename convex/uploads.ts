import { ConvexError, v } from "convex/values";
import {
  action,
  internalMutation,
  type MutationCtx,
} from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { identity, limit } from "./community";
import { mediaError } from "./validation";

export const reserve = internalMutation({
  args: { owner: v.string() },
  handler: async (ctx, { owner }) => limit(ctx, owner, "upload"),
});
export const track = internalMutation({
  args: { owner: v.string(), file: v.id("_storage") },
  handler: async (ctx, args) => {
    const id = await ctx.db.insert("drafts", args);
    await ctx.scheduler.runAfter(24 * 60 * 60 * 1000, internal.uploads.expire, {
      id,
    });
  },
});
export const expire = internalMutation({
  args: { id: v.id("drafts") },
  handler: async (ctx, { id }) => {
    const draft = await ctx.db.get("drafts", id);
    if (!draft) return;
    await ctx.storage.delete(draft.file);
    await ctx.db.delete("drafts", id);
  },
});
export const upload = action({
  args: { secret: v.string(), bytes: v.bytes(), contentType: v.string() },
  handler: async (
    ctx,
    { secret, bytes, contentType },
  ): Promise<Id<"_storage">> => {
    const owner = await identity(secret);
    const error = mediaError(new Uint8Array(bytes), contentType);
    if (error) throw new ConvexError(error);
    await ctx.runMutation(internal.uploads.reserve, { owner });
    const file = await ctx.storage.store(
      new Blob([bytes], { type: contentType }),
    );
    try {
      await ctx.runMutation(internal.uploads.track, { file, owner });
    } catch (error) {
      await ctx.storage.delete(file);
      throw error;
    }
    return file;
  },
});
export async function claim(
  ctx: MutationCtx,
  file: Id<"_storage">,
  owner: string,
) {
  const draft = await ctx.db
    .query("drafts")
    .withIndex("by_file", (q) => q.eq("file", file))
    .unique();
  if (!draft || draft.owner !== owner)
    throw new ConvexError("Upload unavailable. Choose your media again.");
  await ctx.db.delete("drafts", draft._id);
}
