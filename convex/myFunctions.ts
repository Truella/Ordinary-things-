import { query, mutation, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { paginationOptsValidator } from "convex/server";
import { v, ConvexError } from "convex/values";
import { photoError, textError, audioError } from "./validation";
import { roomValidator } from "./schema";
import { suggestRoom } from "./rooms";

async function present(ctx: QueryCtx, exhibit: Doc<"exhibits">) {
  return {
    _id: exhibit._id,
    title: exhibit.title,
    story: exhibit.story,
    contributorName: exhibit.contributorName,
    location: exhibit.location,
    room: exhibit.room ?? suggestRoom(exhibit.title, exhibit.story),
    imageUrl: exhibit.imageStorageId
      ? await ctx.storage.getUrl(exhibit.imageStorageId)
      : exhibit.audioStorageId
        ? "/voice.svg"
        : null,
    audioUrl: exhibit.audioStorageId
      ? await ctx.storage.getUrl(exhibit.audioStorageId)
      : null,
    isDemo: false,
  };
}

// The fictional collection ships with the app. Old seeded records stay out of the public feed.
export const listExhibits = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    const results = await ctx.db
      .query("exhibits")
      .withIndex("by_demo_created", (q) => q.eq("isDemo", false))
      .order("desc")
      .paginate(paginationOpts);
    return {
      ...results,
      page: await Promise.all(results.page.map((row) => present(ctx, row))),
    };
  },
});

export const findExhibit = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const key = ctx.db.normalizeId("exhibits", id);
    const exhibit = key && (await ctx.db.get("exhibits", key));
    return exhibit && !exhibit.isDemo ? present(ctx, exhibit) : null;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: (ctx) => ctx.storage.generateUploadUrl(),
});

export const createExhibit = mutation({
  args: {
    imageStorageId: v.optional(v.id("_storage")),
    audioStorageId: v.optional(v.id("_storage")),
    title: v.string(),
    story: v.string(),
    contributorName: v.optional(v.string()),
    location: v.optional(v.string()),
    permission: v.literal(true),
    room: v.optional(roomValidator),
  },
  handler: async (ctx, args) => {
    const { imageStorageId, audioStorageId } = args;
    const fields = {
      title: args.title.trim(),
      story: args.story.trim(),
      contributorName: args.contributorName?.trim() || undefined,
      location: args.location?.trim() || undefined,
    };
    if (!imageStorageId && !audioStorageId)
      throw new ConvexError("Add a photo or recording.");
    const error =
      textError(fields) ??
      (imageStorageId &&
        photoError(await ctx.db.system.get("_storage", imageStorageId))) ??
      (audioStorageId &&
        audioError(await ctx.db.system.get("_storage", audioStorageId)));
    if (error) throw new ConvexError(error);
    const existing =
      imageStorageId &&
      (await ctx.db
        .query("exhibits")
        .withIndex("by_image", (q) => q.eq("imageStorageId", imageStorageId))
        .first());
    if (existing) throw new ConvexError("This photo is already on display.");
    if (
      audioStorageId &&
      (await ctx.db
        .query("exhibits")
        .withIndex("by_audio", (q) => q.eq("audioStorageId", audioStorageId))
        .first())
    )
      throw new ConvexError("This recording is already on display.");
    return ctx.db.insert("exhibits", {
      audioStorageId,
      ...fields,
      room: args.room ?? suggestRoom(fields.title, fields.story),
      imageStorageId,
      createdAt: Date.now(),
      isDemo: false,
    });
  },
});
