"use client";

import { useActionState } from "react";
import { useTr } from "@/components/locale-provider";
import { resetPasswordAction } from "@/lib/auth/recovery-actions";
import { EMPTY_NOTICE_STATE } from "@/lib/auth/types";

const inputClass =
  "w-full rounded-[14px] border border-line bg-white/5 px-3.5 py-3 font-sans text-[15px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

const labelClass =
  "mb-1.5 block font-display text-[12px] font-medium text-muted";

export function ResetForm({ token }: { token: string }) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    EMPTY_NOTICE_STATE,
  );

  return (
    <form action={formAction} className="mt-7">
      <input type="hidden" name="token" value={token} />

      <div className="space-y-4">
        <div>
          <label htmlFor="reset-password" className={labelClass}>
            {t("new password")}
          </label>
          <input
            id="reset-password"
            name="password"
            type="password"
            placeholder={t("at least 8 characters")}
            autoComplete="new-password"
            minLength={8}
            maxLength={200}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="reset-confirm" className={labelClass}>
            {t("repeat the password")}
          </label>
          <input
            id="reset-confirm"
            name="confirm"
            type="password"
            placeholder={t("repeat the password")}
            autoComplete="new-password"
            minLength={8}
            maxLength={200}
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
        {pending ? t("saving…") : t("save the new password")}
      </button>

      <p className="mt-3 text-center text-[11.5px] leading-relaxed text-faint">
        {t("every other signed-in device is logged out after the change.")}
      </p>
    </form>
  );
}
