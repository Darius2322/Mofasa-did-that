// Only allow same-site relative redirects (blocks open-redirect tricks like //evil.com)
export function safeNext(value: string | undefined | null, fallback = "/bookings") {
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return fallback;
}
