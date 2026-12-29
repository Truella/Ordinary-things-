import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { rooms } from "./rooms";
export const roomValidator = v.union(...rooms.map((room) => v.literal(room)));

export default defineSchema({
  exhibits: defineTable({
    title: v.string(),
    room: v.optional(roomValidator),
    story: v.string(),
    contributorName: v.optional(v.string()),
    location: v.optional(v.string()),
    imageStorageId: v.optional(v.id("_storage")),
    demoImageUrl: v.optional(v.string()),
    isDemo: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_image", ["imageStorageId"])
    .index("by_demo_created", ["isDemo", "createdAt"]),
});
