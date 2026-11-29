"use client";

import { useActionState } from "react";
import { useTr } from "@/components/locale-provider";
import { requestAccountDeletionAction } from "@/lib/auth/recovery-actions";
import { EMPTY_NOTICE_STATE } from "@/lib/auth/types";

export function DeleteRequestForm({
  email,
  enabled,
}: {
  email: string;
  enabled: boolean;
}) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    requestAccountDeletionAction,
    EMPTY_NOTICE_STATE,
  );

  if (!enabled) {
    return (
      <div className="mt-6 rounded-[16px] border border-line bg-white/5 px-4 py-3.5 text-[12.5px] leading-relaxed text-muted">
        {t("email delivery is off here, so the link can't be sent.")}
      </div>
    );
  }

  if (state.ok) {
    return (
      <div role="status" className="mt-6">
        <div className="rounded-[16px] border border-ok/30 bg-ok/10 px-4 py-3.5 text-[12.5px] leading-relaxed text-ink/85">
          {t("check your inbox — the deletion link is on its way.")}
        </div>
        <p className="mt-3 text-[11.5px] leading-relaxed text-faint">
          {t("the link works once and expires in an hour.")}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6">
      <p className="text-[12.5px] leading-relaxed text-muted">
        {t("we'll email a confirmation link to")}{" "}
        <span className="text-ink/85">{email}</span>.
      </p>

      {state.error && (
        <p role="alert" className="mt-3 text-[12.5px] text-err">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 flex w-full items-center justify-center rounded-full border border-err/45 bg-err/10 px-5 py-3.5 text-[14px] font-semibold text-err transition-colors duration-200 hover:bg-err/15 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? t("sending…") : t("send the confirmation link")}
      </button>
    </form>
  );
}
