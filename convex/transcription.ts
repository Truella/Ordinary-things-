import { ConvexError, v } from "convex/values";
import { env, query, action, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { identity, limit } from "./community";
import { mediaError } from "./validation";
import { requestTranscript } from "./assembly";

export const enabled = query({
  args: {},
  handler: () => Boolean(env.ASSEMBLYAI_API_KEY),
});
export const reserve = internalMutation({
  args: { owner: v.string() },
  handler: (ctx, { owner }) => limit(ctx, owner, "transcribe"),
});
export const discard = internalMutation({
  args: { file: v.id("_storage") },
  handler: async (ctx, { file }) => {
    if (await ctx.db.system.get("_storage", file))
      await ctx.storage.delete(file);
  },
});
export const transcribe = action({
  args: {
    secret: v.string(),
    bytes: v.bytes(),
    contentType: v.string(),
    consent: v.literal(true),
  },
  handler: async (ctx, { secret, bytes, contentType }): Promise<string> => {
    const key = env.ASSEMBLYAI_API_KEY;
    if (!key) throw new ConvexError("Transcription isn’t available.");
    if (
      !contentType.startsWith("audio/") ||
      mediaError(new Uint8Array(bytes), contentType)
    )
      throw new ConvexError("Record a new voice memory first.");
    await ctx.runMutation(internal.transcription.reserve, {
      owner: await identity(secret),
    });
    const file = await ctx.storage.store(
      new Blob([bytes], { type: contentType }),
    );
    try {
      await ctx.scheduler.runAfter(600000, internal.transcription.discard, {
        file,
      });
      const url = await ctx.storage.getUrl(file);
      if (!url) throw new Error();
      return await requestTranscript(url, key);
    } catch {
      throw new ConvexError(
        "Couldn’t transcribe this recording. You can still write your story.",
      );
    } finally {
      await ctx.runMutation(internal.transcription.discard, { file });
    }
  },
});
