import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  exhibits: defineTable({
    title: v.string(),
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
