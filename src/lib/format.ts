export function formatKes(n: number | string) {
  return `KES ${Number(n).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
}

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-KE", { timeZone: "Africa/Nairobi", hour: "numeric", minute: "2-digit" });
}

export function nairobiDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
}

export function nextDays(count: number) {
  const [y, m, d] = nairobiDate(new Date().toISOString()).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i, 12));
    return {
      value: dt.toISOString().slice(0, 10),
      weekday: dt.toLocaleDateString("en-KE", { weekday: "short", timeZone: "UTC" }),
      day: dt.getUTCDate(),
    };
  });
}

// Display only. The database recalculates the real deposit when the booking is created.
export function depositFor(price: number, type: string, value: number) {
  if (type === "fixed") return Math.min(value, price);
  if (type === "percent") return Math.round(((price * value) / 100) * 100) / 100;
  return 0;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-KE", { timeZone: "Africa/Nairobi", hour: "numeric", minute: "2-digit" });
}

export function nairobiDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Nairobi" });
}

export function nextDays(count: number) {
  const [y, m, d] = nairobiDate(new Date().toISOString()).split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i, 12));
    return {
      value: dt.toISOString().slice(0, 10),
      weekday: dt.toLocaleDateString("en-KE", { weekday: "short", timeZone: "UTC" }),
      day: dt.getUTCDate(),
    };
  });
}

// Display only. The database recalculates the real deposit when the booking is created.
export function depositFor(price: number, type: string, value: number) {
  if (type === "fixed") return Math.min(value, price);
  if (type === "percent") return Math.round(((price * value) / 100) * 100) / 100;
  return 0;
}
