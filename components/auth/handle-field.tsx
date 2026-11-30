"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTr } from "@/components/locale-provider";
import {
  checkUsername,
  inspectUsername,
  type UsernameStatus,
  type UsernameVerdict,
} from "@/lib/username";

const BORDER: Record<UsernameStatus, string> = {
  empty: "border-line",
  short: "border-err/50",
  long: "border-err/50",
  invalid: "border-err/50",
  reserved: "border-err/50",
  checking: "border-line",
  taken: "border-err/50",
  available: "border-ok/60",
};

const TEXT: Record<UsernameStatus, string> = {
  empty: "text-faint",
  short: "text-err",
  long: "text-err",
  invalid: "text-err",
  reserved: "text-err",
  checking: "text-faint",
  taken: "text-err",
  available: "text-ok",
};

/**
 * Controlled handle input with the same live availability check as the
 * landing page, but usable inside a form and with a status callback.
 */
export function HandleField({
  value,
  onChange,
  onStatus,
}: {
  value: string;
  onChange: (value: string) => void;
  onStatus?: (status: UsernameStatus) => void;
}) {
  const inputId = useId();
  const locale = useLocale();
  const t = useTr();
  const [verdict, setVerdict] = useState<UsernameVerdict>(() =>
    inspectUsername(value, locale),
  );
  const requestId = useRef(0);

  useEffect(() => {
    const ticket = ++requestId.current;

    if (!value.trim()) {
      setVerdict({ status: "empty", message: "" });
      return;
    }

    const local = inspectUsername(value, locale);
    if (local.status !== "checking") {
      setVerdict(local);
      return;
    }

    setVerdict(local);

    const timer = setTimeout(async () => {
      const next = await checkUsername(value, locale);
      if (ticket !== requestId.current) return;
      setVerdict(next);
    }, 220);

    return () => clearTimeout(timer);
  }, [value, locale]);

  useEffect(() => {
    onStatus?.(verdict.status);
  }, [onStatus, verdict.status]);

  const status = verdict.status;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block font-display text-[12px] font-medium text-muted"
      >
        {t("your address")}
      </label>

      <div
        className={`flex items-center gap-1 rounded-[14px] border bg-white/5 px-3.5 py-3 transition-colors duration-200 focus-within:border-accent/50 ${BORDER[status]}`}
      >
        <span className="select-none font-mono text-[12px] text-faint">
          r1x.lol/
        </span>
        <input
          id={inputId}
          name="handle"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t("your name")}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={24}
          required
          pattern="[a-z0-9-]{3,20}"
          aria-describedby={`${inputId}-status`}
          aria-invalid={status === "taken" || status === "invalid"}
          className="min-w-0 flex-1 bg-transparent font-sans text-[15px] text-ink outline-none placeholder:text-faint"
        />
      </div>

      {status !== "empty" && status !== "checking" && (
        <p
          id={`${inputId}-status`}
          aria-live="polite"
          className={`mt-1.5 pl-1 text-[11.5px] ${TEXT[status]}`}
        >
          {verdict.message}
        </p>
      )}
    </div>
  );
}
