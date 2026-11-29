"use client";

import Link from "next/link";
import { useActionState } from "react";
import { SmartCaptcha } from "@/components/auth/smart-captcha";
import { useTr } from "@/components/locale-provider";
import { loginAction } from "@/lib/auth/actions";
import { EMPTY_AUTH_STATE } from "@/lib/auth/types";

const inputClass =
  "w-full rounded-[14px] border border-line bg-white/5 px-3.5 py-3 font-sans text-[15px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

const labelClass =
  "mb-1.5 block font-display text-[12px] font-medium text-muted";

export function LoginForm({ notice }: { notice?: string }) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    loginAction,
    EMPTY_AUTH_STATE,
  );

  return (
    <form action={formAction} className="mt-7">
      {notice && (
        <p
          role="status"
          className="mb-4 rounded-[14px] border border-ok/30 bg-ok/10 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink/85"
        >
          {notice}
        </p>
      )}
      <div className="space-y-4">
        <div>
          <label htmlFor="login-email" className={labelClass}>
            {t("email")}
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
            {t("password")}
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            placeholder={t("your password")}
            autoComplete="current-password"
            required
            className={inputClass}
          />
          <div className="mt-1.5 text-right">
            <Link
              href="/forgot"
              className="text-[11.5px] text-faint underline-offset-2 transition-colors hover:text-ink/80"
            >
              {t("forgot password?")}
            </Link>
          </div>
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-line bg-white/5 p-3 text-[11.5px] leading-relaxed text-muted">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-0.5 size-4 shrink-0 accent-[#87fbea]"
        />
        <span>
          {t("i accept the")}{" "}
          <Link
            href="/terms"
            target="_blank"
            className="text-accent underline-offset-2 hover:underline"
          >
            {t("terms")}
          </Link>{" "}
          {t("and the")}{" "}
          <Link
            href="/privacy"
            target="_blank"
            className="text-accent underline-offset-2 hover:underline"
          >
            {t("privacy policy")}
          </Link>
          .
        </span>
      </label>

      <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-[12.5px] text-muted">
        <input
          type="checkbox"
          name="remember"
          defaultChecked
          className="size-4 shrink-0 accent-[#87fbea]"
        />
        <span>{t("remember me")}</span>
      </label>

      <SmartCaptcha />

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
        {pending ? t("logging in…") : t("log in")}
      </button>

      <p className="mt-5 text-center text-[12.5px] text-faint">
        {t("no account yet?")}{" "}
        <Link
          href="/register"
          className="text-ink/80 underline-offset-2 hover:underline"
        >
          {t("claim a name")}
        </Link>
      </p>
    </form>
  );
}
