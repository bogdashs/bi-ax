"use client";

import { useActionState } from "react";
import { useTr } from "@/components/locale-provider";
import { confirmAccountDeletionAction } from "@/lib/auth/recovery-actions";
import { EMPTY_NOTICE_STATE } from "@/lib/auth/types";

export function DeleteConfirmForm({ token }: { token: string }) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    confirmAccountDeletionAction,
    EMPTY_NOTICE_STATE,
  );

  return (
    <form action={formAction} className="mt-7">
      <input type="hidden" name="token" value={token} />

      <div className="rounded-[16px] border border-err/35 bg-err/8 px-4 py-3.5 text-[12.5px] leading-relaxed text-ink/85">
        {t(
          "this is permanent: the page, the links and every uploaded file are removed immediately.",
        )}
      </div>

      {state.error && (
        <p role="alert" className="mt-3 text-[12.5px] text-err">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-5 flex w-full items-center justify-center rounded-full border border-err/50 bg-err/15 px-5 py-3.5 text-[14px] font-semibold text-err transition-colors duration-200 hover:bg-err/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? t("deleting…") : t("delete everything")}
      </button>

      <a
        href="/dashboard"
        className="mt-4 block text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
      >
        {t("keep my account")}
      </a>
    </form>
  );
}
