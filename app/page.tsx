import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import {
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Pin,
  Sparkles,
} from "lucide-react";
import { CountUp } from "@/components/count-up";
import { CursorFx } from "@/components/cursor-fx";
import { LandingBento, LandingProof } from "@/components/landing-bento";
import { LandingPlayground } from "@/components/landing-playground";
import { LayoutStrip } from "@/components/layout-strip";
import { LinkIcon } from "@/components/link-icon";
import { LiveFeedPanel, LiveProfileWall } from "@/components/live-profiles";
import { Reveal } from "@/components/reveal";
import { SiteHeader } from "@/components/site-header";
import { UsernameField } from "@/components/username-field";
import {
  getPublicStats,
  getRecentPublicProfiles,
  type PublicProfileTile,
} from "@/lib/db/queries";
import { LEGAL } from "@/lib/legal";
import { getLocale } from "@/lib/i18n-server";
import { tr } from "@/lib/i18n";
import { LAYOUTS } from "@/lib/profile";
import { PRO_PLANS, formatRubles, monthlyRub } from "@/lib/shop";

export default async function HomePage() {
  const locale = await getLocale();
  const t = (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);

  // Real rows from Postgres. The landing must never invent numbers or people:
  // stats and the feed both degrade to an empty state when the DB is down.
  const [stats, profiles] = await Promise.all([
    getPublicStats().catch((error) => {
      console.error("[landing] stats lookup failed", error);
      return { pages: 0, links: 0, views: 0 };
    }),
    getRecentPublicProfiles(20).catch((error) => {
      console.error("[landing] live feed lookup failed", error);
      return [] as PublicProfileTile[];
    }),
  ]);

  const STATS = [
    { value: stats.pages, label: t("pages made") },
    { value: stats.links, label: t("links added") },
    { value: stats.views, label: t("profile views") },
    { value: LAYOUTS.length, label: t("layouts") },
  ];

  // The cheapest monthly equivalent, so the band can say "from 99 ₽".
  const PRO_FROM = Math.min(...PRO_PLANS.map((plan) => monthlyRub(plan)));

  const STEPS = [
    { n: "1", title: t("pick a name"), text: t("type it, we check it live.") },
    {
      n: "2",
      title: t("make it yours"),
      text: t("media, music, colors, effects — all switches."),
    },
    { n: "3", title: t("post it"), text: t("one link in every bio you own.") },
  ];

  const FAQ = [
    {
      q: t("is it free?"),
      a: t(
        "yes — the page, media and effects are free. r1x pro adds stats, a supporter badge and hides our line under the card; your own domain is still ahead.",
      ),
    },
    {
      q: t("can i use my own video?"),
      a: t(
        "yes — upload a clip and it loops full screen, muted, on autoplay.",
      ),
    },
    {
      q: t("can i upload a track?"),
      a: t(
        "yes. mp3, wav, ogg, m4a or flac up to 25 MB. the player shows a real waveform and sits wherever you drop it.",
      ),
    },
    {
      q: t("can i change my name later?"),
      a: t(
        "yes, but old links stop working. pick something you can keep.",
      ),
    },
  ];

  return (
    <>
      <SiteHeader />
      <CursorFx mode="glow" />

      <main>
        {/* HERO */}
        <Reveal>
          <section className="relative mx-auto grid w-[min(1180px,calc(100%-2rem))] items-center gap-16 pb-10 pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:pt-16">
            <div>
              <Link
                href="#playground"
                className="group inline-flex items-center gap-2 rounded-full border border-line bg-white/4 py-1 pl-1 pr-3 text-[12px] text-ink/75 backdrop-blur-md transition-colors duration-200 hover:border-line-strong hover:text-ink"
              >
                <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold tracking-[0.02em] text-accent">
                  {t("new")}
                </span>
                {t("{count} layouts + audio-reactive cards", { count: LAYOUTS.length })}
                <ArrowUpRight
                  className="size-3 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </Link>

              <h1 className="mt-6 font-display text-[clamp(3.1rem,7.2vw,5.6rem)] font-semibold leading-[0.85] tracking-[-0.045em]">
                {t("one link.")}
                <br />
                <span className="text-accent">{t("all of you.")}</span>
              </h1>

              <p className="mt-6 max-w-[36ch] text-[16px] leading-relaxed text-ink/75">
                {t(
                  "video, music, socials and a pile of effects on a single page. pick a name — everything after that is switches.",
                )}
              </p>

              <div className="mt-8">
                <UsernameField />
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-faint">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-accent/80" strokeWidth={2} />
                  {t("no signup wall")}
                </span>
                <span className="h-3 w-px bg-line" />
                <Link
                  href="#live"
                  className="inline-flex items-center gap-1 text-muted transition-colors hover:text-white"
                >
                  {t("see who's live")}
                  <ArrowUpRight className="size-3" strokeWidth={2} />
                </Link>
              </div>

              <div className="mt-7 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="inline-flex size-2 rounded-full bg-ok"
                />
                <p className="text-[13px] text-muted">
                  <CountUp to={stats.pages} /> {t("pages already made")}
                </p>
              </div>
            </div>

            <div className="relative flex min-h-0 items-center justify-center sm:min-h-[480px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <div className="size-[min(640px,100%)] rounded-full border border-line" />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <div
                  className="size-[min(500px,78%)] rounded-full border border-dashed border-line"
                  style={{ animation: "spin-slow 80s linear infinite" }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute size-[360px] rounded-full bg-accent/20 blur-[120px]"
              />

              <LiveFeedPanel profiles={profiles} locale={locale} />
            </div>
          </section>
        </Reveal>

        {/* LIVE WALL */}
        <Reveal delay={60}>
          <LiveProfileWall profiles={profiles} locale={locale} />
        </Reveal>

        {/* PLAYGROUND */}
        <Reveal delay={60}>
          <section
            id="playground"
            className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
          >
            <div className="glass relative overflow-hidden rounded-[34px] p-6 md:p-10 lg:p-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 size-[380px] rounded-full bg-cyan/12 blur-[110px]"
              />
              <div className="relative">
                <LandingPlayground />
              </div>
            </div>
          </section>
        </Reveal>

        {/* LAYOUTS */}
        <Reveal delay={60}>
          <section
            id="layouts"
            className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
          >
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 className="font-display text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[0.92] tracking-[-0.03em]">
                  {t("fourteen ways to look")}
                </h2>
                <p className="mt-3 max-w-[42ch] text-[14px] leading-relaxed text-ink/70">
                  {t(
                    "classic, terminal, poster, cover, canvas, magazine — swap the whole composition without touching your content.",
                  )}
                </p>
              </div>
              <span className="rounded-full border border-line bg-ink/4 px-3 py-1.5 font-mono text-[11px] text-faint">
                {t("scroll →")}
              </span>
            </div>

            <div className="mt-8">
              <LayoutStrip />
            </div>
          </section>
        </Reveal>

        {/* FEATURES */}
        <Reveal delay={60}>
          <section
            id="features"
            className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
          >
            <h2 className="max-w-[20ch] font-display text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[0.92] tracking-[-0.03em]">
              {t("built for posting, not for settings")}
            </h2>

            <LandingBento locale={locale} />

            <div className="mt-3.5">
              <LandingProof locale={locale} />
            </div>
          </section>
        </Reveal>

        {/* STATS */}
        <Reveal delay={60}>
          <section className="mx-auto w-[min(1180px,calc(100%-2rem))] pt-20 md:pt-24">
            <div className="glass grid overflow-hidden rounded-[28px] sm:grid-cols-2 lg:grid-cols-4">
              {STATS.map((stat, index) => (
                <div
                  key={stat.label}
                  className={`px-5 py-7 text-center md:px-8 md:py-9 ${
                    index > 0
                      ? "border-t border-line sm:border-t-0 sm:border-l"
                      : ""
                  } ${index === 2 ? "sm:border-t lg:border-t-0" : ""} ${
                    index === 3 ? "sm:border-t lg:border-t-0" : ""
                  }`}
                >
                  <p className="font-display text-[clamp(1.9rem,4vw,2.9rem)] font-semibold leading-none tracking-[-0.02em]">
                    <CountUp to={stat.value} />
                  </p>
                  <p className="mt-2 text-[13px] text-muted">{stat.label}</p>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        {/* PRO */}
        <Reveal delay={60}>
          <section className="mx-auto w-[min(1180px,calc(100%-2rem))] pt-20 md:pt-24">
            <div className="glass relative overflow-hidden rounded-[28px] px-6 py-7 md:px-10 md:py-9">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-20 -top-24 size-[300px] rounded-full bg-accent/15 blur-[100px]"
              />
              <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
                <div className="max-w-[46ch]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink/4 px-2.5 py-1 text-[11px] text-muted">
                    <Sparkles className="size-3 text-accent" strokeWidth={2} />
                    {t("r1x pro")}
                  </span>
                  <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.6rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
                    {t("a little more, if you post every day")}
                  </h2>
                  <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
                    {t(
                      "stats, a supporter badge and no r1x.lol line under your card. no auto-renewal — you top it up yourself.",
                    )}
                  </p>
                </div>

                <div className="flex flex-col gap-4 lg:items-end">
                  <ul className="grid gap-2 text-[12.5px] text-ink/75 sm:grid-cols-2 lg:w-[440px]">
                    {[
                      {
                        icon: <BarChart3 className="size-4 text-accent/80" strokeWidth={2} />,
                        label: t("readers by day for up to a year"),
                      },
                      {
                        icon: <BadgeCheck className="size-4 text-accent/80" strokeWidth={2} />,
                        label: t("a supporter badge on your card"),
                      },
                      {
                        icon: <Sparkles className="size-4 text-accent/80" strokeWidth={2} />,
                        label: t("no r1x.lol line under the card"),
                      },
                      {
                        icon: <Pin className="size-4 text-accent/80" strokeWidth={2} />,
                        label: t("3 GiB of media and files up to 100 MB"),
                      },
                    ].map((perk) => (
                      <li key={perk.label} className="flex items-start gap-2">
                        <span className="mt-px shrink-0">{perk.icon}</span>
                        {perk.label}
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-[11.5px] text-faint">
                      {t("from {price} per month", {
                        price: formatRubles(PRO_FROM),
                      })}
                    </span>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-[12.5px] text-ink transition-colors duration-200 hover:bg-white/5"
                    >
                      {t("see what's inside")}
                      <ArrowUpRight className="size-3.5" strokeWidth={2} />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* STEPS */}
        <Reveal delay={60}>
          <section className="mx-auto w-[min(1180px,calc(100%-2rem))] pt-20 md:pt-24">
            <div className="glass grid overflow-hidden rounded-[32px] md:grid-cols-3">
              {STEPS.map((step, index) => (
                <div
                  key={step.n}
                  className={`group p-7 transition-colors duration-300 hover:bg-white/3 md:p-9 ${
                    index > 0
                      ? "border-t border-line md:border-l md:border-t-0"
                      : ""
                  }`}
                >
                  <span className="grad-text font-display text-[44px] font-semibold leading-none">
                    {step.n}
                  </span>
                  <h3 className="mt-4 font-display text-[22px] font-semibold tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[14px] text-muted">{step.text}</p>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        {/* FAQ */}
        <Reveal delay={60}>
          <section
            id="faq"
            className="mx-auto w-[min(1180px,calc(100%-2rem))] scroll-mt-28 pt-20 md:pt-24"
          >
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <h2 className="font-display text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[0.92] tracking-[-0.03em]">
                  {t("quick answers")}
                </h2>
                <p className="mt-3 max-w-[26ch] text-[14px] leading-relaxed text-muted">
                  {t(
                    "still curious? build a card in the playground and poke at it.",
                  )}
                </p>
              </div>

              <div className="space-y-2.5">
                {FAQ.map((item) => (
                  <details
                    key={item.q}
                    className="glass-soft group rounded-[20px] px-5 py-4 transition-colors duration-300 open:border-line-strong"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink/4 text-muted transition-transform duration-300 group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-[14px] leading-relaxed text-ink/75">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </Reveal>

        {/* CTA */}
        <Reveal delay={60}>
          <section className="mx-auto w-[min(1180px,calc(100%-2rem))] pt-20 md:pt-24">
            <div className="relative overflow-hidden rounded-[36px] border border-line bg-white/5 px-6 py-14 md:px-14 md:py-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-28 size-[420px] rounded-full bg-accent/25 blur-[120px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/4 size-[320px] rounded-full bg-cyan/15 blur-[110px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-50"
                style={{
                  backgroundImage:
                    "linear-gradient(oklch(1 0 0 / 0.05) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / 0.05) 1px, transparent 1px)",
                  backgroundSize: "44px 44px",
                  maskImage:
                    "radial-gradient(70% 80% at 80% 20%, black, transparent)",
                  WebkitMaskImage:
                    "radial-gradient(70% 80% at 80% 20%, black, transparent)",
                }}
              />

              <div className="relative max-w-[560px]">
                <h2 className="font-display text-[clamp(2.2rem,5vw,3.8rem)] font-semibold leading-[0.9] tracking-[-0.035em]">
                  {t("grab your name")}
                </h2>
                <p className="mt-4 max-w-[30ch] text-[15px] leading-relaxed text-muted">
                  {t("one page, one link, and it's all yours.")}
                </p>
                <div className="mt-8">
                  <UsernameField />
                </div>
              </div>

              {profiles.length > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-8 top-1/2 hidden -translate-y-1/2 flex-col items-end gap-2 lg:flex"
                >
                  {profiles.slice(0, 4).map((profile, index) => (
                    <span
                      key={profile.userId}
                      className="rounded-full border border-line bg-black/50 px-3 py-1.5 font-mono text-[11px] text-ink/70 backdrop-blur-md"
                      style={{
                        animation: `float-y ${6 + index}s ease-in-out infinite`,
                        animationDelay: `${index * -1.1}s`,
                        marginRight: `${index % 2 === 0 ? 0 : 28}px`,
                      }}
                    >
                      r1x.lol/{profile.handle}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        </Reveal>
      </main>

      <footer className="mx-auto mt-24 w-[min(1180px,calc(100%-2rem))] border-t border-line py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="font-display text-[18px] font-semibold tracking-[-0.02em]"
          >
            <BrandMark />
          </Link>

          <div className="flex items-center gap-4 text-[12px] text-faint">
            <Link
              href="#playground"
              className="transition-colors hover:text-white"
            >
              {t("playground")}
            </Link>
            <Link href="#layouts" className="transition-colors hover:text-white">
              {t("layouts")}
            </Link>
            <Link href="#faq" className="transition-colors hover:text-white">
              {t("faq")}
            </Link>
            <Link
              href="/cookies"
              className="transition-colors hover:text-white"
            >
              {t("cookies")}
            </Link>
            <Link
              href="/privacy"
              className="transition-colors hover:text-white"
            >
              {t("privacy")}
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              {t("terms")}
            </Link>
            <Link href="/offer" className="transition-colors hover:text-white">
              {t("offer")}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {(["tiktok", "x", "discord"] as const).map((icon) => (
              <span
                key={icon}
                className="grid size-9 place-items-center rounded-full border border-line text-faint"
              >
                <LinkIcon name={icon} className="size-3.5" />
              </span>
            ))}
          </div>

          <Link
            href="https://axven.xyz"
            className="inline-flex items-center gap-1 text-[13px] text-faint transition-colors hover:text-white"
          >
            {t("an axven project")}
            <ArrowUpRight className="size-3.5" strokeWidth={2} />
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-5 text-[11.5px] text-faint">
          <span>
            {t("abuse, copyright & takedowns —")}{" "}
            <Link
              href="/abuse"
              className="text-muted underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              {t("abuse")}
            </Link>
          </span>
          <span className="flex items-center gap-3">
            <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px]">
              {LEGAL.contentRating}
            </span>
            <span className="font-mono">
              © {new Date().getFullYear()} axven
            </span>
          </span>
        </div>

        <p className="mt-4 font-mono text-[10.5px] text-faint">плаtega</p>
      </footer>
    </>
  );
}
