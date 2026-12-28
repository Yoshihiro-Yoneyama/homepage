const dateInTokyo = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDate(isoDateTime: string): string {
  return dateInTokyo.format(new Date(isoDateTime));
}

export function formatDateTime(isoDateTime: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" }).format(
    new Date(isoDateTime),
  );
}
