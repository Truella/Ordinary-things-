// Only these labels may leave Convex. No error text, location or browser data.
export const categories = [
  "gallery",
  "walk",
  "upload",
  "runtime",
  "promise",
  "verification",
] as const;
export type Category = (typeof categories)[number];
export async function deliver(
  dsn: string,
  category: Category,
  send: typeof fetch = fetch,
) {
  const config = new URL(dsn);
  const project = config.pathname.split("/").pop();
  if (
    config.protocol !== "https:" ||
    !project ||
    !/^\d+$/.test(project) ||
    !config.username ||
    !categories.includes(category)
  )
    throw new Error("Invalid monitoring configuration.");
  const endpoint = config.origin + "/api/" + project + "/envelope/";
  const event_id = crypto.randomUUID().replace(/-/g, "");
  const envelope =
    [
      { event_id, sent_at: new Date().toISOString() },
      { type: "event" },
      {
        event_id,
        platform: "javascript",
        level: "error",
        timestamp: Date.now() / 1000,
        exception: {
          values: [
            { type: "MuseumError", value: "Museum frontend · " + category },
          ],
        },
        fingerprint: ["ordinary-things", category],
      },
    ]
      .map((row) => JSON.stringify(row))
      .join("\n") + "\n";
  const response = await send(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-sentry-envelope",
      "X-Sentry-Auth": "Sentry sentry_version=7, sentry_key=" + config.username,
    },
    body: envelope,
    redirect: "error",
  });
  if (!response.ok) throw new Error("Sentry did not accept the event.");
  return event_id;
}
