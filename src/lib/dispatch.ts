/**
 * PART 2 - implement this.
 *
 * Return the UK calendar date ("YYYY-MM-DD") on which an order that our
 * prescriber approved at `approvedAt` will be dispatched by the pharmacy.
 *
 * Rules:
 *  - The pharmacy dispatches Monday to Friday only.
 *  - Orders approved BEFORE 12:00 (midday) UK time on a dispatch day go out
 *    the same day. At 12:00 or later, they go out on the next dispatch day.
 *  - `closures` lists extra closed dates ("YYYY-MM-DD", UK dates), e.g. bank
 *    holidays and Christmas. A closed date is never a dispatch day.
 *  - "UK time" means Europe/London, so remember GMT in winter and BST
 *    (GMT+1) in summer. The server itself runs in UTC.
 *
 * You may not add new npm dependencies for this part.
 */
const CUTOFF_HOUR = 12;
const DAY_MS = 24 * 60 * 60 * 1000;

const londonClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

export function nextDispatchDate(
  approvedAt: Date,
  closures: string[] = [],
): string {
  const parts = Object.fromEntries(
    londonClock.formatToParts(approvedAt).map((p) => [p.type, p.value]),
  );

  // From here on we only move between calendar dates. Holding the London date
  // at UTC midnight means clock changes can't shift it.
  const date = new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`);
  const isoDate = () => date.toISOString().slice(0, 10);
  const nextDay = () => date.setTime(date.getTime() + DAY_MS);

  if (Number(parts.hour) >= CUTOFF_HOUR) nextDay();

  const closed = new Set(closures);
  const isWeekend = () => date.getUTCDay() === 0 || date.getUTCDay() === 6;
  while (isWeekend() || closed.has(isoDate())) nextDay();

  return isoDate();
}
