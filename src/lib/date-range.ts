export type RangeKey = "today" | "7d" | "30d" | "thismonth" | "lastmonth" | "all" | "custom";

export const RANGE_LABELS: Record<Exclude<RangeKey, "custom">, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  thismonth: "This month",
  lastmonth: "Last month",
  all: "All time",
};

function toIso(d: Date) {
  return d.toISOString().slice(0, 10);
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export function resolveRange(
  range: string | undefined,
  customStart: string | undefined,
  customEnd: string | undefined
): { start: string | null; end: string | null; key: RangeKey } {
  const today = toIso(new Date());

  switch (range) {
    case "7d":
      return { start: toIso(daysAgo(6)), end: today, key: "7d" };
    case "30d":
      return { start: toIso(daysAgo(29)), end: today, key: "30d" };
    case "thismonth": {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: toIso(first), end: today, key: "thismonth" };
    }
    case "lastmonth": {
      const now = new Date();
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: toIso(first), end: toIso(last), key: "lastmonth" };
    }
    case "all":
      return { start: null, end: null, key: "all" };
    case "custom":
      return { start: customStart || null, end: customEnd || null, key: "custom" };
    case "today":
    default:
      return { start: today, end: today, key: "today" };
  }
}
