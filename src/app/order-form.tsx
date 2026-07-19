"use client";

import { useActionState, useRef, useEffect, useState } from "react";
import { createOrder, getCustomerInfo, type CreateOrderState } from "@/app/actions";
import { normalizePhone, isValidPhone } from "@/lib/phone";
import { input, label as labelClass, primaryButton, cardBg, heading } from "@/lib/ui";

const initialState: CreateOrderState = { ok: false };

type Product = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  unit: string;
};

type Line = { productId: string; qty: string };

type PlacedOrder = {
  customerName: string;
  phone: string;
  houseNumber: string;
  deliveryDate: string;
  notes: string;
  items: { name: string; qty: number; unit: string; price: number }[];
  total: number;
};

function todayIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function emptyLines(products: Product[]): Line[] {
  return [{ productId: products[0]?.id ?? "", qty: "1" }];
}

export default function OrderForm({ products }: { products: Product[] }) {
  const [state, formAction, pending] = useActionState(createOrder, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [lines, setLines] = useState<Line[]>(emptyLines(products));
  const [phone, setPhone] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [knownCustomer, setKnownCustomer] = useState(false);
  const [deliveryDate, setDeliveryDate] = useState(todayIso());
  const [notes, setNotes] = useState("");
  const autofilled = useRef(false);
  const pendingSnapshot = useRef<PlacedOrder | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);

  useEffect(() => {
    if (!pending && state.ok && pendingSnapshot.current) {
      setPlacedOrder(pendingSnapshot.current);
      pendingSnapshot.current = null;
    }
  }, [pending, state.ok]);

  useEffect(() => {
    const normalized = normalizePhone(phone);
    if (!isValidPhone(normalized)) {
      setBalance(null);
      setBalanceLoading(false);
      setKnownCustomer(false);
      if (autofilled.current) {
        setCustomerName("");
        setHouseNumber("");
        autofilled.current = false;
      }
      return;
    }
    setBalanceLoading(true);
    const timeout = setTimeout(() => {
      getCustomerInfo(normalized).then((info) => {
        setBalance(info?.balance ?? null);
        if (info) {
          setCustomerName(info.name);
          setHouseNumber(info.houseNumber ?? "");
          setKnownCustomer(true);
          autofilled.current = true;
        } else {
          setKnownCustomer(false);
          if (autofilled.current) {
            setCustomerName("");
            setHouseNumber("");
            autofilled.current = false;
          }
        }
        setBalanceLoading(false);
      });
    }, 400);
    return () => clearTimeout(timeout);
  }, [phone]);

  function updateLine(index: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  }

  function addLine() {
    setLines((prev) => [...prev, { productId: products[0]?.id ?? "", qty: "1" }]);
  }

  function removeLine(index: number) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(formData: FormData) {
    const items = lines
      .filter((l) => l.productId && Number(l.qty) > 0)
      .map((l) => ({ productId: l.productId, qty: Number(l.qty) }));
    formData.set("items", JSON.stringify(items));

    const itemDetails = items.map((l) => {
      const product = products.find((p) => p.id === l.productId);
      return {
        name: product?.name ?? "Item",
        qty: l.qty,
        unit: product?.unit ?? "unit",
        price: product?.price ?? 0,
      };
    });
    const total = itemDetails.reduce((sum, i) => sum + i.qty * i.price, 0);

    pendingSnapshot.current = {
      customerName,
      phone,
      houseNumber,
      deliveryDate: String(formData.get("deliveryDate") ?? deliveryDate),
      notes: String(formData.get("notes") ?? notes),
      items: itemDetails,
      total,
    };

    formAction(formData);
  }

  function placeFreshOrder() {
    setPlacedOrder(null);
    formRef.current?.reset();
    setLines(emptyLines(products));
    setPhone("");
    setBalance(null);
    setCustomerName("");
    setHouseNumber("");
    setKnownCustomer(false);
    setDeliveryDate(todayIso());
    setNotes("");
    autofilled.current = false;
  }

  if (products.length === 0) {
    return <p className="text-sm text-zinc-400">No products are available to order right now. Please check back soon.</p>;
  }

  if (placedOrder) {
    return (
      <div className={`flex flex-col gap-4 ${cardBg} p-5`}>
        <h2 className={heading}>Order confirmed</h2>
        <p className="text-sm text-emerald-400">
          Thanks, {placedOrder.customerName}! We&apos;ll deliver to {placedOrder.houseNumber} on{" "}
          {placedOrder.deliveryDate}. Payment is collected in person.
        </p>

        <div className="flex flex-col gap-1 text-sm text-zinc-300">
          <div>
            <span className="text-zinc-500">Phone:</span> {placedOrder.phone}
          </div>
          <div>
            <span className="text-zinc-500">Delivery to:</span> {placedOrder.houseNumber}
          </div>
          {placedOrder.notes && (
            <div>
              <span className="text-zinc-500">Notes:</span> {placedOrder.notes}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1 border-t border-zinc-800 pt-3">
          {placedOrder.items.map((item, i) => (
            <div key={i} className="flex justify-between text-sm text-zinc-300">
              <span>
                {item.name} × {item.qty} {item.unit}
              </span>
              <span>₹{item.qty * item.price}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-zinc-800 pt-2 font-medium text-zinc-100">
            <span>Total</span>
            <span>₹{placedOrder.total}</span>
          </div>
        </div>

        <button onClick={placeFreshOrder} className={primaryButton}>
          Place fresh order
        </button>
      </div>
    );
  }

  return (
    <form ref={formRef} action={handleSubmit} className="flex flex-col gap-5 w-full max-w-md">
      <div className="flex flex-col gap-1">
        <label htmlFor="phone" className={labelClass}>
          Phone number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={input}
          placeholder="e.g. 9876543210"
        />
        {balanceLoading && <p className="text-xs text-zinc-500">Checking your account...</p>}
        {!balanceLoading && knownCustomer && (
          <p className="text-xs text-zinc-500">Welcome back! Loaded your saved details.</p>
        )}
        {!balanceLoading && balance !== null && balance > 0 && (
          <p className="text-sm text-emerald-400">You have an advance of ₹{balance} with the store.</p>
        )}
        {!balanceLoading && balance !== null && balance < 0 && (
          <p className="text-sm text-red-400">You have a pending due of ₹{Math.abs(balance)} with the store.</p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="customerName" className={labelClass}>
          Your name
        </label>
        <input
          id="customerName"
          name="customerName"
          required
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          readOnly={knownCustomer}
          className={`${input} ${knownCustomer ? "cursor-not-allowed opacity-70" : ""}`}
          placeholder="e.g. Priya Sharma"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="houseNumber" className={labelClass}>
          Apartment / house number
        </label>
        <input
          id="houseNumber"
          name="houseNumber"
          required
          value={houseNumber}
          onChange={(e) => setHouseNumber(e.target.value)}
          readOnly={knownCustomer}
          className={`${input} ${knownCustomer ? "cursor-not-allowed opacity-70" : ""}`}
          placeholder="e.g. 204B"
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className={labelClass}>Items</span>
        {lines.map((line, i) => (
          <div key={i} className="flex items-center gap-2">
            <select
              value={line.productId}
              onChange={(e) => updateLine(i, { productId: e.target.value })}
              className={`flex-1 ${input}`}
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
              onChange={(e) => updateLine(i, { qty: e.target.value })}
              className={`w-20 ${input}`}
            />
            {lines.length > 1 && (
              <button
                type="button"
                onClick={() => removeLine(i)}
                className="text-sm text-red-400"
                aria-label="Remove item"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addLine}
          className="self-start text-sm font-medium text-indigo-400 hover:text-indigo-300"
        >
          + Add another item
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="deliveryDate" className={labelClass}>
          Delivery date
        </label>
        <input
          id="deliveryDate"
          name="deliveryDate"
          type="date"
          required
          value={deliveryDate}
          onChange={(e) => setDeliveryDate(e.target.value)}
          className={input}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className={labelClass}>
          Notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className={input}
          placeholder="e.g. leave at the gate"
        />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Placing order..." : "Place order"}
      </button>
    </form>
  );
}
