import { restaurant } from "@/config/restaurant";

function clock(hour: number) {
  const h = hour % 12 || 12;
  return `${h}${hour < 12 || hour === 24 ? "am" : "pm"}`;
}

/** Day of week and fractional hour at the restaurant, whatever the visitor's time zone. */
function localTime(now: number) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: restaurant.timeZone,
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date(now));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

export type OpenStatus = { open: boolean; closingSoon: boolean; label: string };

export function openStatus(now: number): OpenStatus {
  const { day, hour } = localTime(now);
  const [open, close] = restaurant.schedule[day];
  if (hour >= open && hour < close) {
    const closingSoon = close - hour <= 1;
    return { open: true, closingSoon, label: closingSoon ? `Closing soon, at ${clock(close)}` : `Open now until ${clock(close)}` };
  }
  if (hour < open) return { open: false, closingSoon: false, label: `Closed, opens at ${clock(open)} today` };
  const tomorrow = restaurant.schedule[(day + 1) % 7][0];
  return { open: false, closingSoon: false, label: `Closed, opens at ${clock(tomorrow)} tomorrow` };
}
