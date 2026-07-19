"use client";

import { useActionState, useRef, useEffect } from "react";
import { createProduct, type ProductFormState } from "@/app/products-actions";
import { input, label as labelClass, primaryButton, cardBg } from "@/lib/ui";
import Spinner from "@/components/spinner";

const initialState: ProductFormState = { ok: false };

export default function ProductForm() {
  const [state, formAction, pending] = useActionState(createProduct, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className={`flex flex-col gap-4 ${cardBg} p-4 sm:flex-row sm:flex-wrap sm:items-end`}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className={labelClass}>
          Product name
        </label>
        <input id="name" name="name" required placeholder="e.g. Milk" className={input} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="price" className={labelClass}>
          Price (₹)
        </label>
        <input id="price" name="price" type="number" min={0} step="0.01" required className={`w-28 ${input}`} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="unit" className={labelClass}>
          Unit
        </label>
        <input
          id="unit"
          name="unit"
          placeholder="e.g. litre, dozen, piece"
          defaultValue="unit"
          className={`w-36 ${input}`}
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="image" className={labelClass}>
          Photo (optional)
        </label>
        <input
          id="image"
          name="image"
          type="file"
          accept="image/*"
          className="text-sm text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-sm file:text-zinc-200"
        />
      </div>

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? (
          <span className="flex items-center gap-1.5">
            <Spinner /> Adding...
          </span>
        ) : (
          "Add product"
        )}
      </button>

      {state.error && <p className="w-full text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
