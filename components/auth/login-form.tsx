"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/lib/auth/actions";
import { EMPTY_AUTH_STATE } from "@/lib/auth/types";

const inputClass =
  "w-full rounded-[12px] border border-line bg-white/5 px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

const labelClass =
  "mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.12em] text-faint";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    EMPTY_AUTH_STATE,
  );

  return (
    <form action={formAction} className="mt-7">
      <div className="space-y-4">
        <div>
          <label htmlFor="login-email" className={labelClass}>
            email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="login-password" className={labelClass}>
            password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            placeholder="your password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </div>
      </div>

      {state.error && (
        <p role="alert" className="mt-3 text-[12.5px] text-err">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="shine grad-brand mt-6 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {pending ? "logging in…" : "log in"}
      </button>

      <p className="mt-5 text-center text-[12.5px] text-faint">
        no account yet?{" "}
        <Link
          href="/register"
          className="text-ink/80 underline-offset-2 hover:underline"
        >
          claim a name
        </Link>
      </p>
    </form>
  );
}
