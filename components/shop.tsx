"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronLeft,
  Crown,
  Eye,
  Home,
  LogOut,
  Search,
  Share2,
  ShoppingBag,
  Sparkles,
  SquarePen,
  Tag,
  X,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { useTr } from "@/components/locale-provider";
import { formatRubles, monthlyRub, PRO_PLANS, type ProPlanId } from "@/lib/shop";
import {
  activateProAction,
  endProAction,
  setBrandingRemovalAction,
} from "@/lib/shop/actions";
import { SITE } from "@/lib/site";

/**
 * The shop shell, transposed from a phone menu: identity row, search, the
 * store list, the offers, a three-button action row, the account row and the
 * tab bar at the bottom. The palette and type stay r1x's own — only the
 * arrangement is borrowed.
 *
 * Nothing here charges money yet. The checkout actions flip the perks and the
 * cards say so; wiring a provider later should not change this layout.
 */
export function Shop({
  handle,
  name,
  avatar,
  hueA,
  hueB,
  brandingRemoved,
  priceRub,
  proUntil: initialProUntil,
  demoCheckout,
}: {
  handle: string;
  name: string;
  avatar: string;
  hueA: number;
  hueB: number;
  brandingRemoved: boolean;
  priceRub: number;
  proUntil: string | null;
  demoCheckout: boolean;
}) {
  const t = useTr();
  const [removed, setRemoved] = useState(brandingRemoved);
  const [pending, startTransition] = useTransition();
  const [proPending, startProTransition] = useTransition();
  const [proUntil, setProUntil] = useState(initialProUntil);
  const [planId, setPlanId] = useState<ProPlanId>("pro90");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const proActive = useMemo(() => {
    if (!proUntil) return false;
    const until = Date.parse(proUntil);
    return Number.isFinite(until) && until > Date.now();
  }, [proUntil]);

  const plan = PRO_PLANS.find((item) => item.id === planId) ?? PRO_PLANS[0];

  const items = useMemo(
    () => [
      ...PRO_PLANS.map((item) => ({
        id: `plan-${item.id}`,
        kind: "pro" as const,
        planId: item.id,
        title: `r1x pro · ${t("{days} days", { days: item.days })}`,
        note:
          item.id === "pro30"
            ? t("a month at a time, no auto-renewal")
            : `≈ ${formatRubles(monthlyRub(item))} ${t("per month")}`,
        priceRub: item.priceRub,
        active: false,
      })),
      {
        id: "branding",
        kind: "branding" as const,
        planId: null,
        title: t("branding"),
        note: t("the line under your public card"),
        priceRub,
        active: removed,
      },
    ],
    [removed, t, priceRub],
  );

  const needle = query.trim().toLowerCase();
  const visible = items.filter(
    (item) =>
      !needle ||
      item.title.toLowerCase().includes(needle) ||
      item.note.toLowerCase().includes(needle),
  );
  const found = visible.length > 0;
  const showsPro = visible.some((item) => item.kind === "pro");
  const showsBranding = visible.some((item) => item.kind === "branding");

  function toggle() {
    const next = !removed;
    setRemoved(next);
    setError("");
    startTransition(async () => {
      const result = await setBrandingRemovalAction(next);
      if (!result.ok) {
        setRemoved(!next);
        setError(t("something went wrong — try again"));
      }
    });
  }

  function buyPro() {
    setError("");
    startProTransition(async () => {
      const result = await activateProAction(plan.id);
      if (result.ok) {
        setProUntil(result.proUntil);
        return;
      }
      setError(t("something went wrong — try again"));
    });
  }

  function endPro() {
    setError("");
    startProTransition(async () => {
      const result = await endProAction();
      if (result.ok) {
        setProUntil(null);
        return;
      }
      setError(t("something went wrong — try again"));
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
  const untilLabel = proUntil ? proUntil.slice(0, 10) : "";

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
                href={item.kind === "pro" ? "#pro" : "#branding"}
                onClick={() => {
                  if (item.planId) setPlanId(item.planId);
                }}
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
                      : item.kind === "pro"
                        ? "border-line text-accent/80"
                        : "border-line text-muted"
                  }`}
                >
                  {item.kind === "pro" ? (
                    <Sparkles className="size-4" strokeWidth={2} />
                  ) : (
                    <Tag className="size-4" strokeWidth={2} />
                  )}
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
                  {item.active ? t("active") : formatRubles(item.priceRub)}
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

      {showsPro && (
        <section id="pro" className="mt-6 scroll-mt-6">
          <div
            className={`relative overflow-hidden rounded-[22px] border p-5 transition-colors duration-300 ${
              proActive
                ? "border-accent/45 bg-accent/[0.06]"
                : "border-line-strong bg-ink/[0.04]"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-[14px] border ${
                  proActive
                    ? "border-accent/45 bg-accent/12 text-accent"
                    : "border-line-strong bg-ink/[0.05] text-ink/80"
                }`}
              >
                <Sparkles className="size-5" strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-[17px] font-semibold leading-tight tracking-[-0.01em]">
                  {t("r1x pro")}
                </h3>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {proActive
                    ? t("active until {date}. top it up whenever.", {
                        date: untilLabel,
                      })
                    : t("for the people who post every day")}
                </p>
              </div>
            </div>

            <div className="my-4 border-t border-dashed border-line-strong" />

            <ul className="space-y-2 text-[12.5px] text-muted">
              {[
                t("the r1x.lol badge disappears"),
                t("stats for 7, 30, 90 and 365 days"),
                t("a supporter badge on your card"),
                t("six pinned badges instead of four"),
                t("3 GiB of media and files up to 100 MB"),
                t("no auto-renewal — top it up when you want"),
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check
                    className={`mt-0.5 size-3.5 shrink-0 ${
                      proActive ? "text-accent" : "text-muted"
                    }`}
                    strokeWidth={2.6}
                  />
                  {line}
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2">
              {PRO_PLANS.map((item) => {
                const selected = item.id === planId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlanId(item.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between gap-3 rounded-[14px] border px-3.5 py-2.5 text-left transition-colors duration-200 ${
                      selected
                        ? "border-accent/55 bg-accent/10"
                        : "border-line hover:border-line-strong"
                    }`}
                  >
                    <span className="min-w-0">
                      <span
                        className={`block text-[13px] ${
                          selected ? "text-accent" : "text-ink/85"
                        }`}
                      >
                        {t("{days} days", { days: item.days })}
                      </span>
                      <span className="block text-[11px] text-faint">
                        ≈ {formatRubles(monthlyRub(item))} {t("per month")}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[12.5px] text-muted">
                      {formatRubles(item.priceRub)}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={buyPro}
              disabled={proPending || !demoCheckout}
              className="shine grad-brand mt-4 w-full rounded-full px-4 py-3 text-[13.5px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {proPending
                ? t("saving…")
                : demoCheckout
                  ? proActive
                    ? t("extend by {days} days for {price}", {
                        days: plan.days,
                        price: formatRubles(plan.priceRub),
                      })
                    : t("get pro for {price}", {
                        price: formatRubles(plan.priceRub),
                      })
                  : t("checkout is coming soon")}
            </button>

            {proActive && (
              <button
                type="button"
                onClick={endPro}
                disabled={proPending}
                className="mt-2 w-full rounded-full border border-line-strong px-4 py-2.5 text-[12.5px] text-muted transition-colors duration-200 hover:border-err/40 hover:text-err disabled:cursor-progress disabled:opacity-60"
              >
                {proPending ? t("saving…") : t("end the pro period (demo)")}
              </button>
            )}

            {error && (
              <p className="mt-2.5 text-center text-[11.5px] text-err">{error}</p>
            )}

            <p className="mt-2.5 text-center text-[10.5px] leading-relaxed text-faint">
              {demoCheckout
                ? t("demo checkout — no money is taken yet")
                : t("payment is not connected yet")}
            </p>
          </div>
        </section>
      )}

      {showsBranding && (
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
              disabled={pending || !demoCheckout}
              className={`mt-4 w-full rounded-full px-4 py-3 text-[13.5px] font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                removed
                  ? "border border-line-strong text-muted hover:border-err/40 hover:text-err"
                  : "shine grad-brand text-white hover:-translate-y-0.5"
              }`}
            >
              {pending
                ? t("saving…")
                : removed
                  ? t("turn the badge back on")
                  : demoCheckout
                    ? t("buy for {price}", { price: formatRubles(priceRub) })
                    : t("checkout is coming soon")}
            </button>

            <p className="mt-2.5 text-center text-[10.5px] leading-relaxed text-faint">
              {demoCheckout
                ? t("demo checkout — no money is taken yet")
                : t("payment is not connected yet")}
            </p>
          </div>
        </section>
      )}

      <Link
        href="/dashboard/stats"
        className="mt-4 flex items-center gap-3 rounded-[20px] border border-line bg-ink/[0.03] p-4 transition-colors duration-200 hover:border-line-strong"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border border-line text-muted">
          <BarChart3 className="size-[18px]" strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] text-ink/85">
            {t("page stats")}
          </span>
          <span className="block truncate text-[11.5px] text-faint">
            {proActive
              ? t("readers by day, up to a year back")
              : t("included in r1x pro")}
          </span>
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-faint" strokeWidth={2} />
      </Link>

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
