"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { updateCustomer, deleteCustomer } from "@/app/customers-actions";
import { secondaryButton, dangerButton, badgeAdvance, badgeDue, badgeNeutral } from "@/lib/ui";
import Spinner from "@/components/spinner";

type Customer = {
  phone: string;
  name: string;
  houseNumber: string | null;
  balance: number;
  activeOrderAmount: number;
};

const smallInput =
  "rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none";

function BalanceBadge({ balance }: { balance: number }) {
  if (balance > 0) return <span className={badgeAdvance}>Advance ₹{balance}</span>;
  if (balance < 0) return <span className={badgeDue}>Due ₹{Math.abs(balance)}</span>;
  return <span className={badgeNeutral}>Settled</span>;
}

export default function CustomerRow({ customer }: { customer: Customer }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(customer.name);
  const [houseNumber, setHouseNumber] = useState(customer.houseNumber ?? "");
  const [balance, setBalance] = useState(String(customer.balance));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    setError(null);
    const balanceNum = Number(balance);
    if (!name.trim() || !Number.isFinite(balanceNum)) {
      setError("Enter a valid name and balance.");
      return;
    }
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("houseNumber", houseNumber.trim());
    fd.set("balance", balance);
    startTransition(() => {
      updateCustomer(customer.phone, fd);
    });
    setEditing(false);
  }

  function handleDelete() {
    if (!confirm(`Delete customer record for ${customer.name} (${customer.phone})?`)) return;
    startTransition(() => {
      deleteCustomer(customer.phone);
    });
  }

  return (
    <tr className="border-b border-zinc-800 align-top">
      <td className="py-3 pr-4 font-medium text-zinc-100">{customer.phone}</td>
      <td className="py-3 pr-4">
        {editing ? (
          <input value={name} onChange={(e) => setName(e.target.value)} className={`w-32 ${smallInput}`} />
        ) : (
          <span className="text-zinc-200">{name}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing ? (
          <input
            value={houseNumber}
            onChange={(e) => setHouseNumber(e.target.value)}
            className={`w-24 ${smallInput}`}
          />
        ) : (
          <span className="text-zinc-400">{houseNumber || "—"}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        {editing ? (
          <input
            type="number"
            step="0.01"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className={`w-24 ${smallInput}`}
          />
        ) : (
          <BalanceBadge balance={Number(balance)} />
        )}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {customer.activeOrderAmount > 0 ? `₹${customer.activeOrderAmount}` : "—"}
      </td>
      <td className="py-3">
        <div className="flex flex-col items-start gap-1">
          {editing ? (
            <>
              <button onClick={handleSave} disabled={isPending} className={secondaryButton}>
                {isPending ? <Spinner /> : "Save"}
              </button>
              <button
                onClick={() => {
                  setEditing(false);
                  setName(customer.name);
                  setHouseNumber(customer.houseNumber ?? "");
                  setBalance(String(customer.balance));
                }}
                className={secondaryButton}
              >
                Cancel
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className={secondaryButton}>
              Edit
            </button>
          )}
          <Link href={`/dashboard/transactions?range=all&phone=${customer.phone}`} className={secondaryButton}>
            Transactions
          </Link>
          <button onClick={handleDelete} disabled={isPending} className={dangerButton}>
            {isPending ? <Spinner /> : "Delete"}
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      </td>
    </tr>
  );
}
