"use client";

import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Lock } from "lucide-react";
import { useActionState } from "react";
import { useTr } from "@/components/locale-provider";
import { unlockAdminAction, type UnlockState } from "@/app/admin/actions";

const EMPTY: UnlockState = { error: "" };

/**
 * Second factor for /admin: the account must already be in ADMIN_EMAILS, and
 * this password is verified against ADMIN_PASSWORD_HASH from the project env.
 */
export function AdminUnlock() {
  const [state, action, pending] = useActionState(unlockAdminAction, EMPTY);
  const t = useTr();

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 45% at 50% 35%, oklch(0.34 0.1 255 / 0.5), transparent 70%)",
        }}
      />

      <form
        action={action}
        className="relative w-full max-w-[400px] rounded-[32px] border border-line bg-white/5 p-7 backdrop-blur-2xl"
      >
        <Link
          href="/"
          className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink"
        >
          <BrandMark />
        </Link>

        <h1 className="mt-8 font-display text-[34px] font-semibold leading-[0.92] tracking-[-0.03em]">
          {t("admin")}
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          {t("restricted area. enter the password to continue.")}
        </p>

        <label className="mt-6 block">
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-faint">
            {t("password")}
          </span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            autoFocus
            required
            className="w-full rounded-[12px] border border-line bg-white/5 px-3.5 py-2.5 text-[14px] text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/50 focus:bg-white/10"
            placeholder={t("admin password")}
          />
        </label>

        {state.error && (
          <p role="alert" className="mt-3 text-[12.5px] text-err">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="shine grad-brand mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
        >
          <Lock className="size-4" strokeWidth={2} />
          {pending ? t("checking…") : t("unlock")}
        </button>

        <Link
          href="/"
          className="mt-4 block text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
        >
          {t("back home")}
        </Link>
      </form>
    </main>
  );
}
