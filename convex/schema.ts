import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { rooms } from "./rooms";
export const roomValidator = v.union(...rooms.map((room) => v.literal(room)));

export const spaceValidator = v.union(
  roomValidator,
  v.literal("Grand Hall"),
  v.literal("Vintage Wing"),
);

export const visitorFields = {
  section: v.optional(v.number()),
  room: spaceValidator,
  look: v.object({
    name: v.string(),
    skin: v.number(),
    coat: v.number(),
    hair: v.number(),
    extra: v.number(),
  }),
  pose: v.object({ x: v.number(), z: v.number(), yaw: v.number() }),
};
export default defineSchema({
  visitors: defineTable({
    ...visitorFields,
    token: v.string(),
    away: v.optional(v.boolean()),
    updated: v.number(),
    heartAt: v.optional(v.number()),
  })
    .index("by_token", ["token"])
    .index("by_room", ["room", "updated"])
    .index("by_section", ["room", "section", "updated"]),
  recollections: defineTable({
    exhibit: v.string(),
    token: v.string(),
    choice: v.number(),
  }).index("by_visitor", ["exhibit", "token"]),
  totals: defineTable({
    exhibit: v.string(),
    counts: v.array(v.number()),
  }).index("by_exhibit", ["exhibit"]),
  limits: defineTable({
    key: v.string(),
    start: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
  drafts: defineTable({ file: v.id("_storage"), owner: v.string() }).index(
    "by_file",
    ["file"],
  ),
  notes: defineTable({
    exhibit: v.string(),
    owner: v.string(),
    body: v.string(),
  }).index("by_exhibit", ["exhibit"]),
  reports: defineTable({
    exhibit: v.string(),
    note: v.optional(v.id("notes")),
    reason: v.string(),
    reporter: v.string(),
  }).index("by_target", ["exhibit", "note", "reporter"]),
  exhibits: defineTable({
    owner: v.optional(v.string()),
    recovery: v.optional(v.string()),
    inspiredBy: v.optional(v.string()),
    vintage: v.optional(v.string()),
    title: v.string(),
    room: v.optional(roomValidator),
    story: v.string(),
    contributorName: v.optional(v.string()),
    location: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    audioStorageId: v.optional(v.id("_storage")),
    demoImageUrl: v.optional(v.string()),
    isDemo: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_parent", ["inspiredBy"])
    .index("by_audio", ["audioStorageId"])
    .index("by_image", ["imageStorageId"])
    .index("by_demo_created", ["isDemo", "createdAt"]),
});
