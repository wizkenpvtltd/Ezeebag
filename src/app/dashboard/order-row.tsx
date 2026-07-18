"use client";

import { useState, useTransition } from "react";
import { setPaid, deleteOrder, settleOrder, getCustomerInfo } from "@/app/actions";
import { secondaryButton, dangerButton, successButton, cardBg } from "@/lib/ui";

type OrderItem = {
  id: string;
  productName: string;
  unit: string;
  unitPrice: number;
  qty: number;
};

type Order = {
  id: string;
  customerName: string;
  phone: string;
  deliveryDate: string;
  notes: string | null;
  paid: boolean;
  paymentMethod: string | null;
  amount: number | null;
  items: OrderItem[];
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const smallInput =
  "rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none";

export default function OrderRow({ order }: { order: Order }) {
  const total = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const [paid, setPaidLocal] = useState(order.paid);
  const [method, setMethod] = useState(order.paymentMethod ?? "Cash");
  const [amount, setAmount] = useState(
    order.amount != null ? String(order.amount) : total > 0 ? String(total) : ""
  );
  const [isPending, startTransition] = useTransition();

  const [settling, setSettling] = useState(false);
  const [settleLoading, setSettleLoading] = useState(false);
  const [customerBalance, setCustomerBalance] = useState<number | null>(null);
  const [amountPaid, setAmountPaid] = useState(
    order.amount != null ? String(order.amount) : total > 0 ? String(total) : ""
  );
  const [datePaid, setDatePaid] = useState(todayIso());
  const [settleError, setSettleError] = useState<string | null>(null);

  function togglePaid() {
    const next = !paid;
    setPaidLocal(next);
    startTransition(() => {
      setPaid(order.id, next, method, amount);
    });
  }

  function savePaymentDetails() {
    startTransition(() => {
      setPaid(order.id, paid, method, amount);
    });
  }

  function handleDelete() {
    if (!confirm(`Delete order from ${order.customerName}?`)) return;
    startTransition(() => {
      deleteOrder(order.id);
    });
  }

  function openSettle() {
    setSettling(true);
    setSettleLoading(true);
    getCustomerInfo(order.phone).then((info) => {
      const balance = info?.balance ?? 0;
      setCustomerBalance(balance);
      if (order.amount == null && balance > 0) {
        // Suggest applying the existing advance against this order's total.
        setAmountPaid(String(Math.max(0, total - balance)));
      }
      setSettleLoading(false);
    });
  }

  function handleConfirmSettle() {
    const value = Number(amountPaid);
    if (!Number.isFinite(value) || value < 0) {
      setSettleError("Enter a valid amount.");
      return;
    }
    if (!datePaid) {
      setSettleError("Enter a valid date.");
      return;
    }
    setSettleError(null);
    startTransition(() => {
      settleOrder(order.id, amountPaid, datePaid);
    });
  }

  return (
    <tr className="border-b border-zinc-800 align-top">
      <td className="py-3 pr-4">
        <div className="font-medium text-zinc-100">{order.customerName}</div>
        <div className="text-sm text-zinc-500">{order.phone}</div>
        {order.notes && <div className="mt-1 text-xs text-zinc-500">{order.notes}</div>}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">{order.deliveryDate}</td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {order.items.map((item) => (
          <div key={item.id}>
            {item.productName}: {item.qty} {item.unit}
          </div>
        ))}
        {total > 0 && <div className="mt-1 font-medium text-zinc-100">Total: ₹{total}</div>}
      </td>
      <td className="py-3 pr-4">
        <label className="flex items-center gap-2 text-sm text-zinc-300">
          <input type="checkbox" checked={paid} onChange={togglePaid} disabled={isPending} className="h-4 w-4" />
          {paid ? "Paid" : "Unpaid"}
        </label>
        {paid && (
          <div className="mt-2 flex flex-col gap-1">
            <select value={method} onChange={(e) => setMethod(e.target.value)} onBlur={savePaymentDetails} className={smallInput}>
              <option>Cash</option>
              <option>UPI</option>
              <option>Other</option>
            </select>
            <input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onBlur={savePaymentDetails}
              className={`w-24 ${smallInput}`}
            />
          </div>
        )}
      </td>
      <td className="py-3">
        <div className="flex flex-col items-start gap-2">
          {settling ? (
            <div className={`flex flex-col gap-1 ${cardBg} p-2`}>
              {settleLoading ? (
                <p className="text-xs text-zinc-500">Checking customer balance...</p>
              ) : (
                customerBalance !== null &&
                customerBalance !== 0 && (
                  <p className={`text-xs ${customerBalance > 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {customerBalance > 0
                      ? `Advance on file: ₹${customerBalance} (applied below)`
                      : `Existing due: ₹${Math.abs(customerBalance)}`}
                  </p>
                )
              )}
              <label className="text-xs text-zinc-500">Amount paid (after advance)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className={`w-28 ${smallInput}`}
              />
              <label className="text-xs text-zinc-500">Date paid</label>
              <input
                type="date"
                value={datePaid}
                onChange={(e) => setDatePaid(e.target.value)}
                className={`w-32 ${smallInput}`}
              />
              {settleError && <p className="text-xs text-red-400">{settleError}</p>}
              <div className="mt-1 flex gap-2">
                <button onClick={handleConfirmSettle} disabled={isPending} className={successButton}>
                  Confirm
                </button>
                <button onClick={() => setSettling(false)} className={secondaryButton}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button onClick={openSettle} className={successButton}>
              Settle
            </button>
          )}
          <button onClick={handleDelete} disabled={isPending} className={dangerButton}>
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
