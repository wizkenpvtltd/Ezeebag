"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { secondaryButton, input } from "@/lib/ui";

export default function DateFilter({ activeDate }: { activeDate: string }) {
  const router = useRouter();
  const [date, setDate] = useState(activeDate);

  function apply() {
    if (!date) return;
    router.push(`/dashboard?date=${date}`);
  }

  function clear() {
    setDate("");
    router.push("/dashboard");
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-sm text-zinc-400">Delivery date:</label>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`w-40 ${input}`} />
      <button onClick={apply} className={secondaryButton}>
        Filter
      </button>
      {activeDate && (
        <button onClick={clear} className={secondaryButton}>
          Show all dates
        </button>
      )}
    </div>
  );
}
