import {collection} from "./collection";
import { query, mutation, internalMutation } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import { photoError, textError } from "./validation";

export const listExhibits = query({
  args: {},
  handler: async (ctx) => {
    const latest = (demo: boolean, limit: number) =>
      ctx.db
        .query("exhibits")
        .withIndex("by_demo_created", (q) => q.eq("isDemo", demo))
        .order("desc")
        .take(limit);
    const [real, demos] = await Promise.all([
      latest(false, 50),
      latest(true, 5),
    ]);
    return Promise.all(
      [...real, ...demos].map(async (exhibit) => ({
        ...exhibit,
        imageUrl: exhibit.imageStorageId
          ? await ctx.storage.getUrl(exhibit.imageStorageId)
          : exhibit.demoImageUrl,
      })),
    );
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: (ctx) => ctx.storage.generateUploadUrl(),
});

export const createExhibit = mutation({
  args: {
    imageStorageId: v.id("_storage"),
    title: v.string(),
    story: v.string(),
    contributorName: v.optional(v.string()),
    location: v.optional(v.string()),
    permission: v.literal(true),
  },
  handler: async (ctx, args) => {
    const { imageStorageId } = args;
    const fields = {
      title: args.title.trim(),
      story: args.story.trim(),
      contributorName: args.contributorName?.trim() || undefined,
      location: args.location?.trim() || undefined,
    };
    const error =
      textError(fields) ??
      photoError(await ctx.db.system.get("_storage", imageStorageId));
    if (error) throw new ConvexError(error);
    const existing = await ctx.db
      .query("exhibits")
      .withIndex("by_image", (q) => q.eq("imageStorageId", imageStorageId))
      .first();
    if (existing) throw new ConvexError("This photo is already on display.");
    return ctx.db.insert("exhibits", {
      ...fields,
      imageStorageId,
      createdAt: Date.now(),
      isDemo: false,
    });
  },
});

export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    const demos = await ctx.db
      .query("exhibits")
      .withIndex("by_demo_created", (q) => q.eq("isDemo", true))
      .first();
    if (demos) return;
    for (const [i, [slug, title, story]] of collection.entries()) {
      await ctx.db.insert("exhibits", {
        title,
        story,
        demoImageUrl: "/" + slug + ".svg",
        isDemo: true,
        createdAt: Date.now() - i,
      });
    }
  },
});
