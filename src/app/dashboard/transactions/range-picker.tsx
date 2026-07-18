"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RANGE_LABELS, type RangeKey } from "@/lib/date-range";

const PRESETS: Exclude<RangeKey, "custom">[] = ["today", "7d", "30d", "thismonth", "lastmonth", "all"];

function rangeButtonClass(active: boolean) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
    active ? "bg-indigo-600 text-white" : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
  }`;
}

export default function RangePicker({
  activeRange,
  customStart,
  customEnd,
}: {
  activeRange: RangeKey;
  customStart: string;
  customEnd: string;
}) {
  const router = useRouter();
  const [start, setStart] = useState(customStart);
  const [end, setEnd] = useState(customEnd);

  function goToPreset(key: RangeKey) {
    router.push(`/dashboard/transactions?range=${key}`);
  }

  function applyCustom() {
    if (!start || !end) return;
    router.push(`/dashboard/transactions?range=custom&start=${start}&end=${end}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {PRESETS.map((key) => (
        <button key={key} onClick={() => goToPreset(key)} className={rangeButtonClass(activeRange === key)}>
          {RANGE_LABELS[key]}
        </button>
      ))}
      <div className="flex items-center gap-1">
        <input
          type="date"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
        />
        <span className="text-sm text-zinc-500">to</span>
        <input
          type="date"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
        />
        <button onClick={applyCustom} className={rangeButtonClass(activeRange === "custom")}>
          Apply
        </button>
      </div>
    </div>
  );
}
