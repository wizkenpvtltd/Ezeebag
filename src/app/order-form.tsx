"use client";

import { useActionState, useRef, useEffect, useState } from "react";
import { createOrder, getCustomerInfo, type CreateOrderState } from "@/app/actions";
import { input, label as labelClass, primaryButton } from "@/lib/ui";

const initialState: CreateOrderState = { ok: false };

type Product = {
  id: string;
  name: string;
  imageUrl: string | null;
  price: number;
  unit: string;
};

type Line = { productId: string; qty: string };

function todayIso() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function OrderForm({ products }: { products: Product[] }) {
  const [state, formAction, pending] = useActionState(createOrder, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const [lines, setLines] = useState<Line[]>([{ productId: products[0]?.id ?? "", qty: "1" }]);
  const [phone, setPhone] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [houseNumber, setHouseNumber] = useState("");
  const [knownCustomer, setKnownCustomer] = useState(false);
  const autofilled = useRef(false);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setLines([{ productId: products[0]?.id ?? "", qty: "1" }]);
      setPhone("");
      setBalance(null);
      setCustomerName("");
      setHouseNumber("");
      setKnownCustomer(false);
      autofilled.current = false;
    }
  }, [state.ok, products]);

  useEffect(() => {
    const trimmed = phone.trim();
    if (trimmed.length < 10) {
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
      getCustomerInfo(trimmed).then((info) => {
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
    formAction(formData);
  }

  if (products.length === 0) {
    return <p className="text-sm text-zinc-400">No products are available to order right now. Please check back soon.</p>;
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
          defaultValue={todayIso()}
          className={input}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className={labelClass}>
          Notes (optional)
        </label>
        <textarea id="notes" name="notes" rows={2} className={input} placeholder="e.g. leave at the gate" />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      {state.ok && (
        <p className="text-sm text-emerald-400">
          Order placed! We&apos;ll see you at delivery. Payment is collected in person.
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Placing order..." : "Place order"}
      </button>
    </form>
  );
}
