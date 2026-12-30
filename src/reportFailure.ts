import type { Category } from "../convex/sentry";
const last = new Map<Category, number>();
export function reportFailure(category: Exclude<Category, "verification">) {
  const now = Date.now();
  if (now - (last.get(category) ?? 0) < 60000) return;
  last.set(category, now);
  window.dispatchEvent(new CustomEvent("museum:failure", { detail: category }));
}
