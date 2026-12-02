"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { CodeInput } from "@/components/auth/code-input";
import { HandleField } from "@/components/auth/handle-field";
import { SmartCaptcha } from "@/components/auth/smart-captcha";
import { useTr } from "@/components/locale-provider";
import { registerAction, requestCodeAction } from "@/lib/auth/actions";
import { EMPTY_AUTH_STATE } from "@/lib/auth/types";
import { LEGAL } from "@/lib/legal";
import type { EmailMode } from "@/lib/mail/config";
import type { UsernameStatus } from "@/lib/username";

const inputClass =
  "w-full rounded-[14px] border border-line bg-white/5 px-3.5 py-3 font-sans text-[15px] text-ink outline-none transition-colors duration-200 placeholder:text-faint focus:border-accent/50 focus:bg-white/10";

const labelClass =
  "mb-1.5 block font-display text-[12px] font-medium text-muted";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterForm({
  defaultHandle,
  emailMode,
}: {
  defaultHandle: string;
  emailMode: EmailMode;
}) {
  const t = useTr();
  const [state, formAction, pending] = useActionState(
    registerAction,
    EMPTY_AUTH_STATE,
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [handle, setHandle] = useState(defaultHandle);
  const [handleStatus, setHandleStatus] =
    useState<UsernameStatus>(defaultHandle ? "checking" : "empty");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [requestError, setRequestError] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, startSending] = useTransition();
  const [captchaReset, setCaptchaReset] = useState(0);
  const [requestCaptchaReset, setRequestCaptchaReset] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  // Controlled so a failed attempt does not uncheck the required consent box.
  const [consent, setConsent] = useState(false);

  // A failed register call has already spent the one-time captcha token.
  // Reset the widget so the visitor can retry instead of reloading the page.
  useEffect(() => {
    if (state.captchaUsed) setCaptchaReset((count) => count + 1);
  }, [state]);

  const guest = emailMode === "guest";
  const handleOk = handleStatus === "available";
  const emailOk = EMAIL_RE.test(email.trim());
  const passwordOk = password.length >= 8;
  const canContinue = handleOk && emailOk && passwordOk;

  const consentField = (
    <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-line bg-white/5 p-3 text-[11.5px] leading-relaxed text-muted">
      <input
        type="checkbox"
        name="consent"
        checked={consent}
        onChange={(event) => setConsent(event.target.checked)}
        required
        className="mt-0.5 size-4 shrink-0 accent-[#87fbea]"
      />
      <span>
        {t("i'm {age}+ and i accept the", { age: LEGAL.minAge })}{" "}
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
          {t("privacy")}
        </Link>
        , {t("and i consent to the processing of my personal data.")}
      </span>
    </label>
  );

  const rememberField = (
    <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-[12px] text-muted">
      <input
        type="checkbox"
        name="remember"
        defaultChecked
        className="size-4 shrink-0 accent-[#87fbea]"
      />
      <span>{t("remember me")}</span>
    </label>
  );

  function requestCode(resend: boolean) {
    setRequestError("");
    setNotice("");
    startSending(async () => {
      try {
        // The widget writes its one-time token into a hidden input on the form.
        const captchaToken = formRef.current
          ? String(new FormData(formRef.current).get("smart-token") ?? "")
          : "";
        const result = await requestCodeAction({
          handle,
          email,
          captchaToken,
        });
        if (!result.ok) {
          setRequestError(result.error);
          // A token is single use; ask for a fresh challenge on every retry.
          setRequestCaptchaReset((count) => count + 1);
          return;
        }
        if (resend) {
          setNotice(t("a new code is on its way."));
        } else {
          setStep(2);
        }
      } catch {
        setRequestError(t("couldn't reach the server — try again."));
      }
    });
  }

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        // Step one has no submit action: Enter should ask for the code, not
        // send the half-filled form to registerAction.
        if (!guest && step === 1) {
          event.preventDefault();
          if (canContinue && !sending) requestCode(false);
        }
      }}
      className="mt-8"
    >
      <div className={step === 1 ? "" : "hidden"}>
        <div className="space-y-4">
          <HandleField
            value={handle}
            onChange={setHandle}
            onStatus={setHandleStatus}
          />

          <div>
            <label htmlFor="register-email" className={labelClass}>
              {t("email")}
            </label>
            <input
              id="register-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="register-password" className={labelClass}>
              {t("password")}
            </label>
            <input
              id="register-password"
              name="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t("at least 8 characters")}
              autoComplete="new-password"
              minLength={8}
              maxLength={200}
              required
              className={inputClass}
            />
            {password.length > 0 && !passwordOk && (
              <p className="mt-1.5 pl-1 text-[11.5px] text-err">
                {t("at least 8 characters.")}
              </p>
            )}
          </div>
        </div>

        {guest ? (
          <>
            {consentField}
            {rememberField}

            <SmartCaptcha resetSignal={captchaReset} />

            {state.error && (
              <p role="alert" className="mt-3 text-[12.5px] text-err">
                {state.error}
              </p>
            )}

            <button
              type="submit"
              formAction={formAction}
              disabled={pending}
              className="shine grad-brand mt-5 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {pending ? t("creating…") : t("create account")}
            </button>

            <p className="mt-3 text-center text-[11.5px] leading-relaxed text-faint">
              {t(
                "guest beta: no email confirmation. the address is only used to sign in later.",
              )}
            </p>
          </>
        ) : (
          <>
            <SmartCaptcha resetSignal={requestCaptchaReset} />

            {requestError && (
              <p role="alert" className="mt-3 text-[12.5px] text-err">
                {requestError}
              </p>
            )}

            <button
              type="button"
              onClick={() => requestCode(false)}
              disabled={!canContinue || sending}
              className="shine grad-brand mt-6 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-none disabled:bg-ink/10 disabled:text-ink/45 disabled:hover:translate-y-0"
            >
              {sending ? t("sending…") : t("continue")}
            </button>

            <p className="mt-3 text-center text-[11.5px] leading-relaxed text-faint">
              {t("next: confirm the code, then accept the terms & privacy policy.")}
            </p>
          </>
        )}
      </div>

      {!guest && step === 2 && (
        <div>
          <div className="rounded-[16px] border border-line bg-white/4 px-4 py-3">
            <p className="font-mono text-[12px] text-ink/80">
              r1x.lol/{handle || "…"}
            </p>
            <p className="mt-1 truncate text-[12.5px] text-faint">{email}</p>
          </div>

          <div className="mt-4">
            <label htmlFor="register-code" className={labelClass}>
              {emailMode === "smtp" ? t("code from the email") : t("access code")}
            </label>
            {emailMode === "smtp" ? (
              <CodeInput
                id="register-code"
                name="code"
                ariaLabel={t("code from the email")}
                error={state.error ?? requestError}
              />
            ) : (
              <input
                id="register-code"
                name="code"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={t("access code")}
                maxLength={64}
                required
                className={`${inputClass} font-mono`}
              />
            )}
            {emailMode === "smtp" ? (
              <p className="mt-1.5 pl-1 text-[11.5px] leading-relaxed text-faint">
                {t("we sent a 6-digit code to")}{" "}
                <span className="text-ink/80">{email}</span>.{" "}
                {t("it expires in 10 minutes.")}
              </p>
            ) : (
              <p className="mt-1.5 pl-1 text-[11.5px] leading-relaxed text-faint">
                {t("enter the access code you were given.")}
              </p>
            )}

            {emailMode === "smtp" && (
              <button
                type="button"
                onClick={() => requestCode(true)}
                disabled={sending}
                className="mt-2 pl-1 text-[11.5px] text-faint underline-offset-2 transition-colors hover:text-ink/80 disabled:opacity-50"
              >
                {sending ? t("sending…") : t("resend code")}
              </button>
            )}

            {requestError && (
              <p role="alert" className="mt-2 pl-1 text-[11.5px] text-err">
                {requestError}
              </p>
            )}
            {notice && (
              <p role="status" className="mt-2 pl-1 text-[11.5px] text-ok">
                {notice}
              </p>
            )}
          </div>

          <SmartCaptcha resetSignal={captchaReset} />

          {state.error && (
            <p role="alert" className="mt-3 text-[12.5px] text-err">
              {state.error}
            </p>
          )}

          {consentField}
          {rememberField}

          <button
            type="submit"
            formAction={formAction}
            disabled={pending}
            className="shine grad-brand mt-5 flex w-full items-center justify-center rounded-full px-5 py-3.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {pending ? t("creating…") : t("create account")}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setRequestError("");
              setNotice("");
            }}
            className="mt-3 w-full text-center text-[12.5px] text-faint transition-colors hover:text-ink/80"
          >
            {t("back")}
          </button>
        </div>
      )}

      <p className="mt-5 text-center text-[12.5px] text-faint">
        {t("already have an account?")}{" "}
        <Link href="/login" className="text-ink/80 underline-offset-2 hover:underline">
          {t("log in")}
        </Link>
      </p>
    </form>
  );
}
