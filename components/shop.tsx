"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  Crown,
  Eye,
  Home,
  LogOut,
  Search,
  Share2,
  ShoppingBag,
  SquarePen,
  Tag,
  X,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { useTr } from "@/components/locale-provider";
import { formatRubles } from "@/lib/shop";
import { setBrandingRemovalAction } from "@/lib/shop/actions";
import { SITE } from "@/lib/site";

/**
 * The shop shell, transposed from a phone menu: identity row, search, the
 * store list, the offer, a three-button action row, the account row and the
 * tab bar at the bottom. The palette and type stay r1x's own — only the
 * arrangement is borrowed.
 *
 * Nothing here charges money. The checkout action flips a flag and the card
 * says so; wiring a provider later should not change this layout.
 */
export function Shop({
  handle,
  name,
  avatar,
  hueA,
  hueB,
  brandingRemoved,
  priceRub,
}: {
  handle: string;
  name: string;
  avatar: string;
  hueA: number;
  hueB: number;
  brandingRemoved: boolean;
  priceRub: number;
}) {
  const t = useTr();
  const [removed, setRemoved] = useState(brandingRemoved);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const items = useMemo(
    () => [
      {
        id: "branding",
        title: t("branding"),
        note: t("the line under your public card"),
        active: removed,
      },
    ],
    [removed, t],
  );

  const needle = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      !needle ||
      item.title.toLowerCase().includes(needle) ||
      item.note.toLowerCase().includes(needle),
  );
  const found = visible.length > 0;

  function toggle() {
    const next = !removed;
    setRemoved(next);
    startTransition(async () => {
      const result = await setBrandingRemovalAction(next);
      if (!result.ok) setRemoved(!next);
    });
  }

  async function share() {
    const url = `${SITE.url}/${handle}`;
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: `@${handle}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* dismissed share sheet — nothing to do */
    }
  }

  const initials = handle.slice(0, 2).toUpperCase();

  return (
    <main className="relative mx-auto min-h-dvh w-full max-w-[560px] px-5 pb-32 pt-5">
      <header className="flex items-center gap-3">
        <Link
          href="/dashboard"
          aria-label={t("back to the editor")}
          className="grid size-11 shrink-0 place-items-center rounded-[16px] border border-line bg-ink/[0.04] text-muted transition-colors duration-200 hover:border-line-strong hover:text-ink"
        >
          <ChevronLeft className="size-[18px]" strokeWidth={2} />
        </Link>
        <Avatar
          name={name || handle}
          hueA={hueA}
          hueB={hueB}
          src={avatar}
          size={52}
          shape="squircle"
        />
        <div className="min-w-0">
          <p className="truncate font-display text-[20px] font-semibold leading-tight tracking-[-0.02em]">
            @{handle}
          </p>
          <p className="truncate text-[12px] text-faint">
            {name || t("your page")}
          </p>
        </div>
      </header>

      <div className="mt-6 flex items-center gap-2.5 rounded-[18px] border border-line bg-ink/[0.03] px-4 py-3 transition-colors duration-200 focus-within:border-line-strong">
        <Search className="size-4 shrink-0 text-faint" strokeWidth={2} />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={t("search the shop")}
          placeholder={t("search the shop")}
          className="min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-faint focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={t("clear the search")}
            className="grid size-6 shrink-0 place-items-center rounded-full text-faint transition-colors hover:text-ink"
          >
            <X className="size-3.5" strokeWidth={2} />
          </button>
        )}
      </div>

      <section className="mt-8" aria-labelledby="shop-store">
        <div className="flex items-center gap-2">
          <ShoppingBag className="size-3.5 text-faint" strokeWidth={2} />
          <h2
            id="shop-store"
            className="text-[10.5px] font-semibold tracking-[0.02em] text-faint"
          >
            {t("store")}
          </h2>
        </div>

        <div className="mt-3 overflow-hidden rounded-[20px] border border-line">
          {found ? (
            visible.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={item.active ? "true" : undefined}
                className={`flex items-center gap-3 px-4 py-3.5 transition-colors duration-200 ${
                  item.active
                    ? "bg-accent/[0.07]"
                    : "hover:bg-ink/[0.04] focus-visible:bg-ink/[0.04]"
                }`}
              >
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-[11px] border ${
                    item.active
                      ? "border-accent/45 bg-accent/10 text-accent"
                      : "border-line text-muted"
                  }`}
                >
                  <Tag className="size-4" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-[14px] ${
                      item.active ? "text-accent" : "text-ink/85"
                    }`}
                  >
                    {item.title}
                  </span>
                  <span className="block truncate text-[11.5px] text-faint">
                    {item.note}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[12px] text-muted">
                  {item.active ? t("active") : formatRubles(priceRub)}
                </span>
              </a>
            ))
          ) : (
            <div className="flex flex-col items-start gap-1 px-4 py-6">
              <p className="text-[13.5px] text-ink/80">
                {t("nothing matches “{query}”", { query: query.trim() })}
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[12.5px] text-accent underline-offset-4 hover:underline"
              >
                {t("clear the search")}
              </button>
            </div>
          )}
        </div>
      </section>

      {found && (
        <section id="branding" className="mt-6 scroll-mt-6">
          <div
            className={`relative overflow-hidden rounded-[22px] border p-5 transition-colors duration-300 ${
              removed
                ? "border-accent/45 bg-accent/[0.06]"
                : "border-line-strong bg-ink/[0.04]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-[14px] border ${
                  removed
                    ? "border-accent/45 bg-accent/12 text-accent"
                    : "border-line-strong bg-ink/[0.05] text-ink/80"
                }`}
              >
                {removed ? (
                  <Check className="size-5" strokeWidth={2.4} />
                ) : (
                  <Crown className="size-5" strokeWidth={1.9} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-[17px] font-semibold leading-tight tracking-[-0.01em]">
                  {t("remove the r1x.lol badge")}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {removed
                    ? t("active on your page. the badge is gone.")
                    : t("pay once, keep forever")}
                </p>
              </div>
            </div>

            <div className="my-4 border-t border-dashed border-line-strong" />

            <ul className="space-y-2 text-[12.5px] text-muted">
              {[
                t("gone from your public page"),
                t("stays gone after every edit"),
                t("one payment, no subscription"),
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check
                    className={`mt-0.5 size-3.5 shrink-0 ${
                      removed ? "text-accent" : "text-muted"
                    }`}
                    strokeWidth={2.6}
                  />
                  {line}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={toggle}
              disabled={pending}
              className={`mt-4 w-full rounded-full px-4 py-3 text-[13.5px] font-semibold transition-all duration-200 disabled:cursor-progress disabled:opacity-60 ${
                removed
                  ? "border border-line-strong text-muted hover:border-err/40 hover:text-err"
                  : "shine grad-brand text-white hover:-translate-y-0.5"
              }`}
            >
              {pending
                ? t("saving…")
                : removed
                  ? t("turn the badge back on")
                  : t("buy for {price}", { price: formatRubles(priceRub) })}
            </button>

            <p className="mt-2.5 text-center text-[10.5px] leading-relaxed text-faint">
              {t("demo checkout — no money is taken yet")}
            </p>
          </div>
        </section>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={share}
          className="flex flex-col items-center gap-1.5 rounded-[18px] border border-line bg-ink/[0.03] py-3 text-[11.5px] text-muted transition-colors duration-200 hover:border-line-strong hover:text-ink"
        >
          {copied ? (
            <Check className="size-[18px] text-ok" strokeWidth={2.2} />
          ) : (
            <Share2 className="size-[18px]" strokeWidth={2} />
          )}
          {copied ? t("copied") : t("share")}
        </button>
        <Link
          href={`/${handle}`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-1.5 rounded-[18px] border border-line bg-ink/[0.03] py-3 text-[11.5px] text-muted transition-colors duration-200 hover:border-line-strong hover:text-ink"
        >
          <ArrowUpRight className="size-[18px]" strokeWidth={2} />
          {t("view")}
        </Link>
        <Link
          href="/me"
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center gap-1.5 rounded-[18px] border border-line bg-ink/[0.03] py-3 text-[11.5px] text-muted transition-colors duration-200 hover:border-line-strong hover:text-ink"
        >
          <Eye className="size-[18px]" strokeWidth={2} />
          {t("preview")}
        </Link>
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-[20px] border border-line bg-ink/[0.03] p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/12 font-mono text-[12px] font-semibold text-accent">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium">@{handle}</p>
          <p className="truncate font-mono text-[11px] text-faint">
            {SITE.host}/{handle}
          </p>
        </div>
        <form action="/api/logout" method="post" className="contents">
          <button
            type="submit"
            aria-label={t("log out")}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line text-faint transition-colors duration-200 hover:border-err/45 hover:text-err"
          >
            <LogOut className="size-4" strokeWidth={2} />
          </button>
        </form>
      </div>

      <nav
        aria-label={t("shop")}
        className="fixed inset-x-0 bottom-0 z-40 pb-3"
      >
        <div className="mx-auto flex w-[min(560px,calc(100%-2rem))] items-center justify-between rounded-full border border-line bg-bg/85 px-2 py-1.5 backdrop-blur-xl">
          <Tab href="/" icon={<Home className="size-[18px]" strokeWidth={2} />} label={t("home")} />
          <Tab
            href="/dashboard"
            icon={<SquarePen className="size-[18px]" strokeWidth={2} />}
            label={t("editor")}
          />
          <Tab
            href="/shop"
            icon={<ShoppingBag className="size-[18px]" strokeWidth={2} />}
            label={t("shop")}
            active
          />
          <Tab
            href={`/${handle}`}
            icon={<ArrowUpRight className="size-[18px]" strokeWidth={2} />}
            label={t("page")}
          />
        </div>
      </nav>
    </main>
  );
}

function Tab({
  href,
  icon,
  label,
  active = false,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  active?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex min-w-[64px] flex-col items-center gap-1 rounded-full px-3 py-1.5 text-[10px] transition-colors duration-200 ${
        active
          ? "bg-accent font-semibold text-bg"
          : "text-faint hover:text-ink"
      }`}
    >
      {icon}
      {label}
    </Link>
  );
}
