import { v } from "convex/values";
import { internal } from "./_generated/api";
import { env, mutation, internalAction } from "./_generated/server";
import { categories, deliver } from "./sentry";
import { limit } from "./community";

const category = v.union(...categories.map((name) => v.literal(name)));
export const report = mutation({
  args: { category },
  handler: async (ctx, args) => {
    if (!env.SENTRY_DSN || args.category === "verification") return;
    await limit(ctx, args.category, "error");
    await ctx.scheduler.runAfter(0, internal.monitoring.send, args);
  },
});

// Curators can run this with category "verification" from the dashboard.
export const send = internalAction({
  args: { category },
  handler: async (_ctx, args): Promise<string> => {
    if (!env.SENTRY_DSN) return "Sentry is disabled";
    return deliver(env.SENTRY_DSN, args.category);
  },
});
