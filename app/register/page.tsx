import Link from "next/link";
import { RegisterForm } from "@/components/auth/register-form";
import { emailMode } from "@/lib/mail/config";
import { inspectUsername, normalizeUsername } from "@/lib/username";

export const metadata = { title: "claim your name" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const { u } = await searchParams;
  const preset = typeof u === "string" ? normalizeUsername(u) : "";
  // Prefill only values that pass the local rules; the field re-checks anyway.
  const defaultHandle =
    inspectUsername(preset).status === "checking" ? preset : "";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center px-6 py-16">
      <Link
        href="/"
        className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink"
      >
        bi.ax
      </Link>

      <h1 className="mt-10 font-display text-[clamp(2.4rem,7vw,3.4rem)] font-semibold leading-[0.9] tracking-[-0.03em]">
        claim your name
      </h1>

      <p className="mt-4 text-[15px] leading-relaxed text-muted">
        one page, one link. email and password, then the editor.
      </p>

      <div className="glass mt-8 rounded-[24px] p-6">
        <RegisterForm defaultHandle={defaultHandle} emailMode={emailMode()} />
      </div>

      <p className="mt-6 text-center text-[11.5px] leading-relaxed text-faint">
        by registering you accept the{" "}
        <Link href="/terms" className="text-ink/70 hover:text-ink">
          terms
        </Link>{" "}
        and the{" "}
        <Link href="/privacy" className="text-ink/70 hover:text-ink">
          privacy policy
        </Link>
        .
      </p>
    </main>
  );
}
