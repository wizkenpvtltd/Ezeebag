"use client";

import { useMemo, useState } from "react";
import CustomerRow from "./customer-row";
import { input, secondaryButton, cardBg } from "@/lib/ui";

type Customer = {
  phone: string;
  name: string;
  houseNumber: string | null;
  balance: number;
  activeOrderAmount: number;
};

export default function CustomersTable({ customers }: { customers: Customer[] }) {
  const [duesOnly, setDuesOnly] = useState(false);
  const [houseSearch, setHouseSearch] = useState("");

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (duesOnly && c.balance >= 0) return false;
      if (houseSearch && !(c.houseNumber ?? "").toLowerCase().includes(houseSearch.toLowerCase())) return false;
      return true;
    });
  }, [customers, duesOnly, houseSearch]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setDuesOnly((v) => !v)}
          className={secondaryButton + (duesOnly ? " ring-1 ring-red-500" : "")}
        >
          {duesOnly ? "Showing dues only" : "Show dues only"}
        </button>
        <input
          value={houseSearch}
          onChange={(e) => setHouseSearch(e.target.value)}
          placeholder="Search by house number"
          className={`w-56 ${input}`}
        />
        {(duesOnly || houseSearch) && (
          <button
            onClick={() => {
              setDuesOnly(false);
              setHouseSearch("");
            }}
            className={secondaryButton}
          >
            Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="text-zinc-400">No customers match this filter.</p>
      ) : (
        <div className={`overflow-x-auto ${cardBg} p-4`}>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-xs uppercase tracking-wide text-zinc-500">
                <th className="pb-2 pr-4 font-medium">Phone</th>
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">House number</th>
                <th className="pb-2 pr-4 font-medium">Due / Advance</th>
                <th className="pb-2 pr-4 font-medium">Active orders</th>
                <th className="pb-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <CustomerRow key={c.phone} customer={c} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
