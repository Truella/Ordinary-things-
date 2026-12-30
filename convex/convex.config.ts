import { v } from "convex/values";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import { defineApp } from "convex/server";

const app = defineApp({
  httpPrefix: "/api",
  env: {
    SENTRY_DSN: v.optional(v.string()),
    ASSEMBLYAI_API_KEY: v.optional(v.string()),
  },
});
app.use(staticHosting, { httpPrefix: "/" });

export default app;
