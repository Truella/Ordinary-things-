// A private bearer key for this browser. Never put it in exhibit links or cards.
let session: string | undefined;
export function newSecret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
export function browserKey() {
  if (session) return session;
  const key = "museum-private-key";
  const value = newSecret();
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[a-f0-9]{64}$/.test(existing))
      return (session = existing);
    localStorage.setItem(key, value);
  } catch {
    /* Private browsing may only support this page session. */
  }
  return (session = value);
}
