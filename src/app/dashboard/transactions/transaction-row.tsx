"use client";

import { useState, useTransition } from "react";
import { updateTransaction, deleteTransaction } from "@/app/actions";
import { secondaryButton, dangerButton } from "@/lib/ui";
import Spinner from "@/components/spinner";

type OrderItem = {
  id: string;
  productName: string;
  unit: string;
  qty: number;
};

type Order = {
  id: string;
  customerName: string;
  phone: string;
  houseNumber: string | null;
  deliveryDate: string;
  datePaid: string | null;
  amount: number | null;
  amountPaid: number | null;
  items: OrderItem[];
};

const smallInput =
  "rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none";

export default function TransactionRow({ order }: { order: Order }) {
  const [editing, setEditing] = useState(false);
  const [amountPaid, setAmountPaid] = useState(String(order.amountPaid ?? 0));
  const [datePaid, setDatePaid] = useState(order.datePaid ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    const value = Number(amountPaid);
    if (!Number.isFinite(value) || value < 0) {
      setError("Enter a valid amount.");
      return;
    }
    if (!datePaid) {
      setError("Enter a valid date.");
      return;
    }
    setError(null);
    startTransition(() => {
      updateTransaction(order.id, amountPaid, datePaid);
    });
    setEditing(false);
  }

  function handleDelete() {
    if (!confirm(`Delete this settled transaction for ${order.customerName}?`)) return;
    startTransition(() => {
      deleteTransaction(order.id);
    });
  }

  return (
    <tr className="border-b border-zinc-800 align-top">
      <td className="py-3 pr-4">
        <div className="font-medium text-zinc-100">{order.customerName}</div>
        <div className="text-sm text-zinc-500">{order.phone}</div>
        {order.houseNumber && <div className="text-sm text-zinc-500">House: {order.houseNumber}</div>}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">{order.deliveryDate}</td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {order.items.map((item) => (
          <div key={item.id}>
            {item.productName}: {item.qty} {item.unit}
          </div>
        ))}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {editing ? (
          <input
            type="date"
            value={datePaid}
            onChange={(e) => setDatePaid(e.target.value)}
            className={`w-32 ${smallInput}`}
          />
        ) : (
          order.datePaid
        )}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {editing ? (
          <input
            type="number"
            min={0}
            step="0.01"
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            className={`w-24 ${smallInput}`}
          />
        ) : (
          `₹${order.amount ?? 0}`
        )}
      </td>
      <td className="py-3 pr-4 font-medium text-zinc-100">
        {editing ? (
          <input
            type="number"
            min={0}
            step="0.01"
            value={amountPaid}
            onChange={(e) => setAmountPaid(e.target.value)}
            className={`w-24 ${smallInput}`}
          />
        ) : (
          `₹${order.amountPaid}`
        )}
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
                  setAmountPaid(String(order.amountPaid ?? 0));
                  setDatePaid(order.datePaid ?? "");
                  setError(null);
                }}
                className={secondaryButton}
              >
                Cancel
              </button>
            </>
          ) : (
            <button onClick={() => setEditing(true)} className={secondaryButton}>
              Modify
            </button>
          )}
          <button onClick={handleDelete} disabled={isPending} className={dangerButton}>
            {isPending ? <Spinner /> : "Delete"}
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      </td>
    </tr>
  );
}
