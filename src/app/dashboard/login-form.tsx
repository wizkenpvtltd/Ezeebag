"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { input, label as labelClass, primaryButton } from "@/lib/ui";

export default function LoginForm({ redirectTo = "/owner" }: { redirectTo?: string }) {
  const [state, formAction, pending] = useActionState(login, {});

  return (
    <form action={formAction} className="flex w-full max-w-xs flex-col gap-4">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className={labelClass}>
          Owner password
        </label>
        <input id="password" name="password" type="password" required autoFocus className={input} />
      </div>
      {state.error && <p className="text-sm text-red-400">{state.error}</p>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Checking..." : "Log in"}
      </button>
    </form>
  );
}
