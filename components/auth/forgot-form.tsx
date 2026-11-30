"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { SmartCaptcha } from "@/components/auth/smart-captcha";
import { useTr } from "@/components/locale-provider";
import { requestPasswordResetAction } from "@/lib/auth/recovery-actions";
import { EMPTY_NOTICE_STATE } from "@/lib/auth/types";

const inputClass =
  "w-full rounded-[14px] border border-line bg-white/5 px-3.5 py-3 font-sans text-[15px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

const labelClass =
  "mb-1.5 block font-display text-[12px] font-medium text-muted";

export function ForgotForm({ enabled }: { enabled: boolean }) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    requestPasswordResetAction,
    EMPTY_NOTICE_STATE,
  );
  const [captchaReset, setCaptchaReset] = useState(0);
  const [email, setEmail] = useState("");

  // A spent token cannot be reused, and React 19 clears uncontrolled fields
  // after an action — keep both the address and a fresh challenge.
  useEffect(() => {
    if (state.captchaUsed) setCaptchaReset((count) => count + 1);
  }, [state]);

  if (!enabled) {
    return (
      <div className="mt-7 rounded-[16px] border border-line bg-white/5 px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
        {t("email delivery is off here, so the link can't be sent.")}
      </div>
    );
  }

  if (state.ok) {
    return (
      <div className="mt-7">
        <div
          role="status"
          className="rounded-[16px] border border-ok/30 bg-ok/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-ink/85"
        >
          {t(
            "if an account exists for that address, a link is on its way. it works for 30 minutes.",
          )}
        </div>
        <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
          {t("didn't get it? check spam, or ask for a new link in a couple of minutes.")}
        </p>
        <Link
          href="/login"
          className="mt-5 block text-center text-[12.5px] text-ink/80 underline-offset-2 hover:underline"
        >
          {t("back to log in")}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-7">
      <label htmlFor="forgot-email" className={labelClass}>
        {t("email")}
      </label>
      <input
        id="forgot-email"
        name="email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        required
        className={inputClass}
      />
      <p className="mt-1.5 pl-1 text-[11.5px] leading-relaxed text-faint">
        {t("we'll email a link to choose a new password.")}
      </p>

      <SmartCaptcha resetSignal={captchaReset} />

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
        {pending ? t("sending…") : t("send the link")}
      </button>

      <Link
        href="/login"
        className="mt-4 block text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
      >
        {t("back to log in")}
      </Link>
    </form>
  );
}
