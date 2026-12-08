const dateInTokyo = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDate(isoDateTime: string): string {
  return dateInTokyo.format(new Date(isoDateTime));
}
