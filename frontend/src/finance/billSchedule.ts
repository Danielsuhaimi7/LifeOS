export type BillFrequency = "once" | "weekly" | "monthly" | "yearly";

export function billToday(): string {
const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function validBillDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= "1900-01-01";
}

// Calculate each occurrence from the original date so a short month never
// permanently changes the day of a monthly or yearly schedule.
export function billOccurrenceDate(firstDate: string, frequency: BillFrequency, index: number): string | null {
  if (!validBillDate(firstDate) || !Number.isSafeInteger(index) || index < 0) return null;
  if (frequency === "once") return index === 0 ? firstDate : null;
  const [year, month, day] = firstDate.split("-").map(Number);
  if (frequency === "weekly") {
    const date = new Date(Date.UTC(year, month - 1, day + index * 7));
    return Number.isNaN(date.getTime()) || date.getUTCFullYear() > 9999 ? null : date.toISOString().slice(0, 10);
  }
  const target = new Date(Date.UTC(year, month - 1 + index * (frequency === "yearly" ? 12 : 1), 1));
  if (Number.isNaN(target.getTime()) || target.getUTCFullYear() > 9999) return null;
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

export function nextBillDate(firstDate: string, frequency: BillFrequency, today: string): string | null {
  if (!validBillDate(firstDate) || !validBillDate(today)) return null;
  if (frequency === "once" || firstDate >= today) return firstDate;
  // Find the first scheduled occurrence on or after today.
  let low = 0;
  let high = 1;
  while (true) {
    const date = billOccurrenceDate(firstDate, frequency, high);
    if (!date || date >= today) break;
    low = high;
    high *= 2;
  }
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    const date = billOccurrenceDate(firstDate, frequency, middle);
    if (!date || date >= today) high = middle;
    else low = middle;
  }
  return billOccurrenceDate(firstDate, frequency, high);
}

export function firstUnpaidBillOccurrence(firstDate: string, frequency: BillFrequency, paidDates: ReadonlySet<string>) {
  for (let index = 0; index <= paidDates.size; index++) {
    const date = billOccurrenceDate(firstDate, frequency, index);
    if (!date) return null;
    if (!paidDates.has(date)) return { date, index };
  }
  return null;
}
