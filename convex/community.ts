import { ConvexError, v } from "convex/values";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { sampleIds } from "./rooms";

// Only the digest is persisted. Never expose it in public exhibit or note data.
export async function identity(secret: string) {
  if (!/^[a-f0-9]{64}$/.test(secret))
    throw new ConvexError("Invalid browser key.");
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(secret),
  );
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

const caps = {
  upload: [12, 120],
  transcribe: [2, 6],
  publish: [6, 60],
  note: [6, 120],
  report: [10, 100],
  error: [1, 5],
};
export async function limit(
  ctx: MutationCtx,
  owner: string,
  kind: keyof typeof caps,
) {
  const now = Date.now();
  for (const [index, scope] of [owner, "all"].entries()) {
    const key = kind + ":" + scope;
    const row = await ctx.db
      .query("limits")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!row) {
      const id = await ctx.db.insert("limits", { key, start: now, count: 1 });
      await ctx.scheduler.runAfter(120000, internal.community.expireLimit, {
        id,
      });
    } else if (now - row.start >= 60000)
      await ctx.db.patch("limits", row._id, { start: now, count: 1 });
    else if (row.count >= caps[kind][index])
      throw new ConvexError("Too many requests. Try again in a minute.");
    else await ctx.db.patch("limits", row._id, { count: row.count + 1 });
  }
}
export const expireLimit = internalMutation({
  args: { id: v.id("limits") },
  handler: async (ctx, { id }) => {
    const row = await ctx.db.get("limits", id);
    if (!row) return;
    if (Date.now() - row.start >= 60000) await ctx.db.delete("limits", id);
    else
      await ctx.scheduler.runAfter(60000, internal.community.expireLimit, {
        id,
      });
  },
});

export async function lookup(ctx: QueryCtx, id: string) {
  if (sampleIds.some((sample) => sample === id))
    return { _id: id, title: null };
  const key = id.length <= 64 && ctx.db.normalizeId("exhibits", id);
  const row = key && (await ctx.db.get("exhibits", key));
  return row && !row.isDemo ? row : null;
}
const visit = { exhibit: v.string(), secret: v.string() };
const target = { ...visit, note: v.optional(v.id("notes")) };
async function requireTarget(
  ctx: QueryCtx,
  exhibit: string,
  note?: Id<"notes">,
) {
  const item = await lookup(ctx, exhibit);
  const entry = note && (await ctx.db.get("notes", note));
  if (!item || (note && entry?.exhibit !== exhibit))
    throw new ConvexError("This entry is no longer on display.");
  return { item, entry };
}

export const book = query({
  args: visit,
  handler: async (ctx, { exhibit, secret }) => {
    const item = await lookup(ctx, exhibit);
    if (!item) return null;
    const owner = await identity(secret);
    const parent =
      "inspiredBy" in item && item.inspiredBy
        ? await lookup(ctx, item.inspiredBy)
        : null;
    const notes = await ctx.db
      .query("notes")
      .withIndex("by_exhibit", (q) => q.eq("exhibit", exhibit))
      .order("desc")
      .take(30);
    const replies = await ctx.db
      .query("exhibits")
      .withIndex("by_parent", (q) => q.eq("inspiredBy", exhibit))
      .order("desc")
      .take(12);
    return {
      recoverable: "owner" in item && !!item.owner,
      mine: "owner" in item && item.owner === owner,
      parent: parent ? { id: parent._id, title: parent.title } : null,
      replies: replies.map((row) => ({ id: row._id, title: row.title })),
      notes: notes.map((row) => ({
        id: row._id,
        body: row.body,
        mine: row.owner === owner,
      })),
    };
  },
});
export const sign = mutation({
  args: { ...visit, body: v.string() },
  handler: async (ctx, args) => {
    const { exhibit } = args;
    const body = args.body.trim().replace(/\s+/g, " ");
    if (!body || body.length > 180 || /(https?:|www\.)/i.test(body))
      throw new ConvexError("Write 1–180 characters without web links.");
    const owner = await identity(args.secret);
    await requireTarget(ctx, exhibit);
    await limit(ctx, owner, "note");
    return ctx.db.insert("notes", { exhibit, body, owner });
  },
});
export const report = mutation({
  args: {
    ...target,
    reason: v.union(
      v.literal("Spam"),
      v.literal("Harmful content"),
      v.literal("Privacy or rights"),
    ),
  },
  handler: async (ctx, { exhibit, secret, note, reason }) => {
    const reporter = await identity(secret);
    await requireTarget(ctx, exhibit, note);
    const prior = await ctx.db
      .query("reports")
      .withIndex("by_target", (q) =>
        q.eq("exhibit", exhibit).eq("note", note).eq("reporter", reporter),
      )
      .first();
    if (prior) return;
    await limit(ctx, reporter, "report");
    await ctx.db.insert("reports", { exhibit, note, reason, reporter });
  },
});

async function erase(
  ctx: MutationCtx,
  exhibit: string,
  note?: Id<"notes">,
  owner?: string,
) {
  const { item, entry } = await requireTarget(ctx, exhibit, note);
  const author = entry ? entry.owner : "owner" in item ? item.owner : undefined;
  if (owner && author !== owner)
    throw new ConvexError("This browser cannot remove that entry.");
  if (entry) await ctx.db.delete("notes", entry._id);
  else {
    if (!("isDemo" in item))
      throw new ConvexError("Collection samples are managed in source.");
    for (const file of [item.audioStorageId, item.imageStorageId])
      if (file) await ctx.storage.delete(file);
    await ctx.db.delete("exhibits", item._id);
    const total = await ctx.db
      .query("totals")
      .withIndex("by_exhibit", (q) => q.eq("exhibit", exhibit))
      .first();
    if (total) await ctx.db.delete("totals", total._id);
  }
  await ctx.scheduler.runAfter(0, internal.community.clean, { exhibit, note });
}
export const remove = mutation({
  args: target,
  handler: async (ctx, { exhibit, secret, note }) =>
    erase(ctx, exhibit, note, await identity(secret)),
});

// Called only from the authenticated Convex dashboard or CLI.
export const review = internalMutation({
  args: {
    report: v.id("reports"),
    decision: v.union(v.literal("remove"), v.literal("dismiss")),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.get("reports", args.report);
    if (!row) return;
    if (args.decision === "remove") await erase(ctx, row.exhibit, row.note);
    else await ctx.db.delete("reports", row._id);
  },
});
export const clean = internalMutation({
  args: { exhibit: v.string(), note: v.optional(v.id("notes")) },
  handler: async (ctx, { exhibit, note }) => {
    const reports = await ctx.db
      .query("reports")
      .withIndex("by_target", (q) =>
        note
          ? q.eq("exhibit", exhibit).eq("note", note)
          : q.eq("exhibit", exhibit),
      )
      .take(50);
    for (const row of reports) await ctx.db.delete("reports", row._id);
    let more = reports.length === 50;
    if (!note) {
      const notes = await ctx.db
        .query("notes")
        .withIndex("by_exhibit", (q) => q.eq("exhibit", exhibit))
        .take(50);
      const votes = await ctx.db
        .query("recollections")
        .withIndex("by_visitor", (q) => q.eq("exhibit", exhibit))
        .take(50);
      const children = await ctx.db
        .query("exhibits")
        .withIndex("by_parent", (q) => q.eq("inspiredBy", exhibit))
        .take(50);
      for (const row of notes) await ctx.db.delete("notes", row._id);
      for (const row of votes) await ctx.db.delete("recollections", row._id);
      for (const row of children)
        await ctx.db.patch("exhibits", row._id, { inspiredBy: undefined });
      more ||= [notes, votes, children].some((batch) => batch.length === 50);
    }
    if (more)
      await ctx.scheduler.runAfter(0, internal.community.clean, {
        exhibit,
        note,
      });
  },
});

// Recovery is scoped to one exhibit. Successful transfers revoke the old key
// for this exhibit and consume the recovery code in the same transaction.
export const recover = mutation({
  args: {
    ...visit,
    code: v.string(),
    operation: v.union(v.literal("issue"), v.literal("transfer")),
  },
  handler: async (ctx, { exhibit, secret, code, operation }) => {
    const { item } = await requireTarget(ctx, exhibit);
    const owner = await identity(secret);
    const digest = await identity(code);
    if (!("owner" in item) || !item.owner || owner === digest)
      throw new ConvexError("Recovery unavailable.");
    if (operation === "issue") {
      if (owner !== item.owner)
        throw new ConvexError("Only the original contributor can make a code.");
      await ctx.db.patch("exhibits", item._id, { recovery: digest });
    } else {
      if (item.recovery !== digest)
        throw new ConvexError("This code is invalid or has already been used.");
      await ctx.db.patch("exhibits", item._id, { owner, recovery: undefined });
    }
  },
});
