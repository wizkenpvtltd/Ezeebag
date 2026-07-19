"use client";

import { useActionState, useRef, useEffect } from "react";
import { createCustomer, type CustomerFormState } from "@/app/customers-actions";
import { input, label as labelClass, primaryButton, cardBg } from "@/lib/ui";
import Spinner from "@/components/spinner";

const initialState: CustomerFormState = { ok: false };

export default function CustomerForm() {
  const [state, formAction, pending] = useActionState(createCustomer, initialState);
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
        <label htmlFor="phone" className={labelClass}>
          Phone number
        </label>
        <input id="phone" name="phone" required placeholder="e.g. 9876543210" className={`w-40 ${input}`} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="name" className={labelClass}>
          Name
        </label>
        <input id="name" name="name" required placeholder="e.g. Priya Sharma" className={input} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="houseNumber" className={labelClass}>
          House number
        </label>
        <input id="houseNumber" name="houseNumber" placeholder="e.g. 204B" className={`w-32 ${input}`} />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="balance" className={labelClass}>
          Starting balance (₹)
        </label>
        <input
          id="balance"
          name="balance"
          type="number"
          step="0.01"
          defaultValue={0}
          className={`w-32 ${input}`}
        />
      </div>

      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? (
          <span className="flex items-center gap-1.5">
            <Spinner /> Adding...
          </span>
        ) : (
          "Add customer"
        )}
      </button>

      {state.error && <p className="w-full text-sm text-red-400">{state.error}</p>}
    </form>
  );
}
