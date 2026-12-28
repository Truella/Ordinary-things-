import { query } from "./_generated/server";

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
