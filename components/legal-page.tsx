import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { LEGAL } from "@/lib/legal";

const NAV = [
  { href: "/privacy", label: "конфиденциальность" },
  { href: "/terms", label: "соглашение" },
  { href: "/offer", label: "оферта" },
  { href: "/cookies", label: "cookie" },
  { href: "/abuse", label: "жалобы" },
];

/** Общая обёртка юридических страниц: один вид, одна навигация. */
export function LegalPage({
  title,
  updated = LEGAL.updatedAt,
  children,
}: {
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-[780px] px-5 py-12 sm:py-16">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="font-display text-[18px] font-semibold tracking-[-0.02em]"
        >
          <BrandMark />
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-faint">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <h1 className="mt-10 font-display text-[clamp(2.1rem,6vw,3.2rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
        {title}
      </h1>
      <p className="mt-3 font-mono text-[11px] text-faint">
        редакция от {updated}
      </p>

      <article className="legal-prose mt-8">{children}</article>

      <p className="mt-2 text-[12px] leading-relaxed text-faint">
        <span className="mr-2 inline-flex items-center rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-muted">
          {LEGAL.contentRating}
        </span>
        возрастная маркировка по 436-ФЗ.
      </p>

      <footer className="mt-12 border-t border-line pt-5 text-[11.5px] leading-relaxed text-faint">
        <p>
          {LEGAL.operatorName} · {LEGAL.operatorStatus} · ИНН{" "}
          {LEGAL.operatorInn}
        </p>
        <p className="mt-1">
          обращения:{" "}
          <a
            href={`mailto:${LEGAL.contactEmail}`}
            className="font-mono text-muted transition-colors hover:text-ink"
          >
            {LEGAL.contactEmail}
          </a>
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-faint transition-colors hover:text-ink/80"
        >
          на главную
        </Link>
      </footer>
    </main>
  );
}
