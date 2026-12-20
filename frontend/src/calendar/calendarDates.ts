export function shiftMonth(month: string, amount: number) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7);
}

export function shiftDay(day: string, amount: number) {
  const date = new Date(day + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function monthDays(month: string, monday = false) {
  const first = month + "-01";
  const weekday = new Date(first + "T00:00:00Z").getUTCDay();
  const offset = (weekday + (monday ? 6 : 0)) % 7;
  const start = shiftDay(first, -offset);
  return Array.from({ length: 42 }, (_, index) => shiftDay(start, index));
}

export function calendarLabel(day: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-MY", { ...options, timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));
}
