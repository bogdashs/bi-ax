"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  ExternalLink,
  LogOut,
  MoreHorizontal,
  PenLine,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useTr } from "@/components/locale-provider";

type AccountMenuProps = {
  /** The account's primary address, when it has one. */
  handle?: string | null;
  /** False while the address is invalid — "open page" is disabled then. */
  handleOk?: boolean;
  admin?: boolean;
  curator?: boolean;
  /** The editor saves the page before it navigates to it. */
  onOpenPage?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Off inside the editor itself, where the first row would go nowhere. */
  showEditor?: boolean;
  className?: string;
};

const ROW =
  "flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[14px] text-muted transition-colors hover:bg-white/6 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan/80";
const ROW_ICON = "size-4 shrink-0 text-faint";

/**
 * The phone-only account drawer. The inline row in each header is a pile of
 * pills by the time it fits a 320px screen, so everything but the gear moves
 * behind one button. Same portal + backdrop + Escape + focus-return contract
 * as the settings popover: the header's backdrop-filter would otherwise trap a
 * fixed child inside the header box.
 */
export function AccountMenu({
  handle = null,
  handleOk = true,
  admin = false,
  curator = false,
  onOpenPage,
  showEditor = true,
  className = "",
}: AccountMenuProps) {
  const t = useTr();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetId = useId();
  const canOpenPage = Boolean(handle) && handleOk;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    // The trigger is phone-only; a viewport that clears md would leave a
    // sheet with no visible way back to it.
    function onResize() {
      if (window.matchMedia("(min-width: 768px)").matches) setOpen(false);
    }

    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    closeRef.current?.focus();

    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = scroll;
      triggerRef.current?.focus();
    };
  }, [open]);

  function go() {
    setOpen(false);
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={t("account")}
        title={t("account")}
        aria-expanded={open}
        aria-controls={sheetId}
        aria-haspopup="dialog"
        className={`inline-flex size-9 items-center justify-center rounded-full border border-line bg-white/4 text-faint transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan/80 ${className}`}
      >
        <MoreHorizontal className="size-4" strokeWidth={2} />
      </button>

      {mounted &&
        createPortal(
          <div
            aria-hidden={!open}
            inert={!open}
            className={`fixed inset-0 z-[96] ${
              open ? "" : "pointer-events-none"
            }`}
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label={t("close")}
              onClick={go}
              className={`absolute inset-0 bg-black/40 transition-opacity duration-150 ${
                open ? "opacity-100" : "opacity-0"
              }`}
            />

            <div
              id={sheetId}
              role="dialog"
              aria-modal="true"
              aria-label={t("account")}
              className={`absolute inset-y-2 right-2 flex w-80 max-w-[calc(100vw_-_2rem)] flex-col overflow-y-auto overscroll-contain rounded-[24px] border border-line bg-bg-2 p-3 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.8)] transition-[opacity,translate] duration-200 ease-out ${
                open
                  ? "translate-x-0 opacity-100"
                  : "translate-x-4 opacity-0"
              } ${open ? "will-change-[opacity,translate]" : ""}`}
            >
              <div className="flex items-start justify-between gap-3 px-1.5 pb-2 pt-1">
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-semibold">
                    {t("account")}
                  </p>
                  {handle && (
                    <p className="mt-0.5 truncate font-mono text-[11px] text-faint">
                      @{handle}
                    </p>
                  )}
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={go}
                  aria-label={t("close")}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-faint transition-colors hover:bg-white/6 hover:text-ink"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </div>

              <nav className="grid gap-0.5" aria-label={t("account")}>
                {showEditor && (
                  <Link
                    href="/dashboard"
                    onClick={go}
                    className="shine grad-brand mb-1 flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 text-[14px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <PenLine className="size-4 shrink-0" strokeWidth={2} />
                    {t("editor")}
                  </Link>
                )}
                {/* A destination worth noticing, but still a row, not the CTA. */}
                <Link
                  href="/shop"
                  onClick={go}
                  className="mb-1 flex items-center gap-2.5 rounded-[14px] border border-accent/25 bg-accent/[0.06] px-3 py-2.5 text-[14px] font-medium text-accent transition-colors hover:bg-accent/12"
                >
                  <ShoppingBag className="size-4 shrink-0" strokeWidth={2} />
                  {t("shop")}
                  <ArrowUpRight
                    className="ml-auto size-3.5 text-accent/70"
                    strokeWidth={2}
                  />
                </Link>
                <Link
                  href={`/${handle ?? ""}`}
                  onClick={(event) => {
                    go();
                    onOpenPage?.(event);
                  }}
                  aria-disabled={!canOpenPage}
                  tabIndex={canOpenPage ? undefined : -1}
                  className={`${ROW} ${
                    canOpenPage ? "" : "pointer-events-none opacity-40"
                  }`}
                >
                  <ExternalLink className={ROW_ICON} strokeWidth={2} />
                  {t("open page")}
                </Link>
                {admin && (
                  <Link href="/admin" onClick={go} className={ROW}>
                    <ShieldCheck className={ROW_ICON} strokeWidth={2} />
                    {t("admin")}
                  </Link>
                )}
                {curator && !admin && (
                  <Link href="/mod" onClick={go} className={ROW}>
                    <ShieldCheck className={ROW_ICON} strokeWidth={2} />
                    {t("curator")}
                  </Link>
                )}
              </nav>

              {/* Destinations above, the irreversible ones down here, quiet. */}
              <div className="mt-auto grid gap-0.5 border-t border-line pt-2">
                <Link
                  href="/delete-account"
                  onClick={go}
                  className={`${ROW} hover:text-err`}
                >
                  <Trash2 className={ROW_ICON} strokeWidth={2} />
                  {t("delete account")}
                </Link>
                <form action="/api/logout" method="post" className="contents">
                  <button
                    type="submit"
                    onClick={go}
                    className={`${ROW} w-full cursor-pointer text-left`}
                  >
                    <LogOut className={ROW_ICON} strokeWidth={2} />
                    {t("log out")}
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
