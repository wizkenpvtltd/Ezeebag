"use client";

import { useState, useTransition } from "react";
import { deleteOrder, markDelivered, payRemainingDue, modifyOrderItems, getCustomerInfo } from "@/app/actions";
import { secondaryButton, dangerButton, successButton, primaryButton, cardBg, badgeNeutral, badgeDue } from "@/lib/ui";
import Spinner from "@/components/spinner";

type OrderItem = {
  id: string;
  productId: string | null;
  productName: string;
  unit: string;
  unitPrice: number;
  qty: number;
};

type Product = { id: string; name: string; price: number; unit: string };

type Order = {
  id: string;
  customerName: string;
  phone: string;
  houseNumber: string | null;
  deliveryDate: string;
  notes: string | null;
  delivered: boolean;
  settled: boolean;
  items: OrderItem[];
};

type Line = { productId: string; qty: string };

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const smallInput =
  "rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none";

export default function OrderRow({ order, products }: { order: Order; products: Product[] }) {
  const total = order.items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);
  const [isPending, startTransition] = useTransition();

  const [delivering, setDelivering] = useState(false);
  const [deliverLoading, setDeliverLoading] = useState(false);
  const [deliverBalance, setDeliverBalance] = useState<number | null>(null);

  const [paying, setPaying] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("Cash");
  const [payDate, setPayDate] = useState(todayIso());
  const [payBalance, setPayBalance] = useState<number | null>(null);
  const [payError, setPayError] = useState<string | null>(null);

  const [modifying, setModifying] = useState(false);
  const [modifyLines, setModifyLines] = useState<Line[]>(
    order.items.map((i) => ({ productId: i.productId ?? products[0]?.id ?? "", qty: String(i.qty) }))
  );
  const [modifyError, setModifyError] = useState<string | null>(null);

  function openDeliver() {
    setDelivering(true);
    setDeliverLoading(true);
    getCustomerInfo(order.phone).then((info) => {
      setDeliverBalance(info?.balance ?? 0);
      setDeliverLoading(false);
    });
  }

  function confirmDeliver() {
    startTransition(() => {
      markDelivered(order.id);
    });
    setDelivering(false);
  }

  function handleDelete() {
    if (!confirm(`Delete order from ${order.customerName}?`)) return;
    startTransition(() => {
      deleteOrder(order.id);
    });
  }

  function openPay() {
    setPaying(true);
    setPayLoading(true);
    getCustomerInfo(order.phone).then((info) => {
      const balance = info?.balance ?? 0;
      setPayBalance(balance);
      setPayAmount(balance < 0 ? String(Math.abs(balance)) : String(total));
      setPayLoading(false);
    });
  }

  function confirmPay() {
    const value = Number(payAmount);
    if (!Number.isFinite(value) || value < 0) {
      setPayError("Enter a valid amount.");
      return;
    }
    if (!payDate) {
      setPayError("Enter a valid date.");
      return;
    }
    setPayError(null);
    startTransition(() => {
      payRemainingDue(order.id, payAmount, payDate, payMethod);
    });
  }

  function openModify() {
    setModifyLines(order.items.map((i) => ({ productId: i.productId ?? products[0]?.id ?? "", qty: String(i.qty) })));
    setModifyError(null);
    setModifying(true);
  }

  function updateModifyLine(index: number, patch: Partial<Line>) {
    setModifyLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function addModifyLine() {
    setModifyLines((prev) => [...prev, { productId: products[0]?.id ?? "", qty: "1" }]);
  }

  function removeModifyLine(index: number) {
    setModifyLines((prev) => prev.filter((_, i) => i !== index));
  }

  function confirmModify() {
    const items = modifyLines
      .filter((l) => l.productId && Number(l.qty) > 0)
      .map((l) => ({ productId: l.productId, qty: Number(l.qty) }));
    if (items.length === 0) {
      setModifyError("Add at least one item.");
      return;
    }
    setModifyError(null);
    startTransition(() => {
      modifyOrderItems(order.id, JSON.stringify(items));
    });
    setModifying(false);
  }

  const status = order.settled ? "Settled" : order.delivered ? "Delivered — awaiting payment" : "Pending";
  const deliverCovered = deliverBalance !== null ? Math.min(Math.max(0, deliverBalance), total) : 0;
  const deliverRemaining = total - deliverCovered;

  return (
    <tr className="border-b border-zinc-800 align-top">
      <td className="py-3 pr-4">
        <div className="font-medium text-zinc-100">{order.customerName}</div>
        <div className="text-sm text-zinc-500">{order.phone}</div>
        {order.houseNumber && <div className="text-sm text-zinc-500">House: {order.houseNumber}</div>}
        {order.notes && <div className="mt-1 text-xs text-zinc-500">{order.notes}</div>}
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-300">{order.deliveryDate}</td>
      <td className="py-3 pr-4 text-sm text-zinc-300">
        {modifying ? (
          <div className={`flex flex-col gap-2 ${cardBg} p-2`}>
            {modifyLines.map((line, i) => (
              <div key={i} className="flex items-center gap-1">
                <select
                  value={line.productId}
                  onChange={(e) => updateModifyLine(i, { productId: e.target.value })}
                  className={`flex-1 ${smallInput}`}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.price}/{p.unit})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={line.qty}
                  onChange={(e) => updateModifyLine(i, { qty: e.target.value })}
                  className={`w-14 ${smallInput}`}
                />
                {modifyLines.length > 1 && (
                  <button type="button" onClick={() => removeModifyLine(i)} className="text-xs text-red-400">
                    ✕
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addModifyLine} className="self-start text-xs font-medium text-indigo-400">
              + Add item
            </button>
            {modifyError && <p className="text-xs text-red-400">{modifyError}</p>}
            <div className="mt-1 flex gap-2">
              <button onClick={confirmModify} disabled={isPending} className={successButton}>
                {isPending ? <Spinner /> : "Save"}
              </button>
              <button onClick={() => setModifying(false)} className={secondaryButton}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            {order.items.map((item) => (
              <div key={item.id}>
                {item.productName}: {item.qty} {item.unit}
              </div>
            ))}
            {total > 0 && <div className="mt-1 font-medium text-zinc-100">Total: ₹{total}</div>}
          </>
        )}
      </td>
      <td className="py-3 pr-4">
        <span className={order.settled || (order.delivered && !order.settled) ? badgeDue : badgeNeutral}>
          {status}
        </span>

        {delivering && (
          <div className={`mt-2 flex flex-col gap-1 ${cardBg} p-2`}>
            {deliverLoading ? (
              <p className="flex items-center gap-1 text-xs text-zinc-500">
                <Spinner /> Checking balance...
              </p>
            ) : (
              <p className={`text-xs ${deliverRemaining > 0 ? "text-red-400" : "text-emerald-400"}`}>
                {deliverRemaining > 0
                  ? `₹${deliverRemaining} will remain due after applying their advance.`
                  : `Full ₹${total} covered by advance — will be marked Settled.`}
              </p>
            )}
            <div className="mt-1 flex gap-2">
              <button onClick={confirmDeliver} disabled={isPending || deliverLoading} className={successButton}>
                {isPending ? <Spinner /> : "Confirm delivery"}
              </button>
              <button onClick={() => setDelivering(false)} className={secondaryButton}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {paying && (
          <div className={`mt-2 flex flex-col gap-1 ${cardBg} p-2`}>
            {payLoading ? (
              <p className="flex items-center gap-1 text-xs text-zinc-500">
                <Spinner /> Checking balance...
              </p>
            ) : (
              payBalance !== null && (
                <p className={`text-xs ${payBalance < 0 ? "text-red-400" : "text-emerald-400"}`}>
                  {payBalance < 0
                    ? `Current due on file: ₹${Math.abs(payBalance)}`
                    : `Advance on file: ₹${payBalance}`}
                </p>
              )
            )}
            <label className="text-xs text-zinc-500">Amount paid</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className={`w-28 ${smallInput}`}
            />
            <label className="text-xs text-zinc-500">Method</label>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={smallInput}>
              <option>Cash</option>
              <option>UPI</option>
              <option>Other</option>
            </select>
            <label className="text-xs text-zinc-500">Date paid</label>
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className={`w-32 ${smallInput}`}
            />
            {payError && <p className="text-xs text-red-400">{payError}</p>}
            <div className="mt-1 flex gap-2">
              <button onClick={confirmPay} disabled={isPending} className={successButton}>
                {isPending ? <Spinner /> : "Confirm"}
              </button>
              <button onClick={() => setPaying(false)} className={secondaryButton}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </td>
      <td className="py-3">
        <div className="flex flex-col items-start gap-2">
          {!order.delivered && !delivering && (
            <button onClick={openDeliver} className={primaryButton}>
              Delivered
            </button>
          )}
          {order.delivered && !order.settled && !paying && (
            <button onClick={openPay} className={successButton}>
              Pay
            </button>
          )}
          {!order.delivered && !modifying && (
            <button onClick={openModify} className={secondaryButton}>
              Modify
            </button>
          )}
          <button onClick={handleDelete} disabled={isPending} className={dangerButton}>
            {isPending ? <Spinner /> : "Delete"}
          </button>
        </div>
      </td>
    </tr>
  );
}
