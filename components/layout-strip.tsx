import type { CardLayout } from "@/lib/profile";
import { LAYOUTS } from "@/lib/profile";

function Bar({
  width = "60%",
  height = 4,
  accent = false,
}: {
  width?: string | number;
  height?: number;
  accent?: boolean;
}) {
  return (
    <span
      className={`block rounded-full ${accent ? "bg-accent/70" : "bg-ink/16"}`}
      style={{ width, height }}
    />
  );
}

function Dot({ size = 20, accent = false }: { size?: number; accent?: boolean }) {
  return (
    <span
      className={`block shrink-0 rounded-full border ${
        accent
          ? "border-accent/50 bg-accent/25"
          : "border-ink/15 bg-ink/10"
      }`}
      style={{ width: size, height: size }}
    />
  );
}

function Pill({ width = 48 }: { width?: number }) {
  return (
    <span
      className="block h-[15px] rounded-full border border-ink/12 bg-ink/6"
      style={{ width }}
    />
  );
}

function Mini({ layout }: { layout: CardLayout }) {
  switch (layout) {
    case "classic":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2">
          <Dot size={26} accent />
          <Bar width="44%" height={6} accent />
          <Bar width="62%" />
          <div className="mt-1 flex gap-1.5">
            <Pill width={36} />
            <Pill width={36} />
          </div>
        </div>
      );
    case "compact":
      return (
        <div className="flex h-full flex-col justify-center gap-2.5">
          <div className="flex items-center gap-2">
            <Dot size={22} accent />
            <div className="flex flex-col gap-1">
              <Bar width={52} height={5} accent />
              <Bar width={36} height={3} />
            </div>
          </div>
          <Pill width={120} />
          <Pill width={120} />
        </div>
      );
    case "showcase":
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2.5">
          <Dot size={42} accent />
          <Bar width="50%" height={6} />
          <div className="flex gap-1.5">
            <Dot size={16} />
            <Dot size={16} />
            <Dot size={16} />
            <Dot size={16} />
          </div>
        </div>
      );
    case "projects":
      return (
        <div className="flex h-full flex-col justify-center gap-2">
          {[0, 1].map((row) => (
            <div
              key={row}
              className="flex items-center gap-2 rounded-[8px] border border-ink/10 bg-ink/4 p-2"
            >
              <span className="h-6 w-1 rounded-full bg-accent/60" />
              <div className="flex flex-col gap-1">
                <Bar width={54} height={4} />
                <Bar width={36} height={3} />
              </div>
            </div>
          ))}
        </div>
      );
    case "terminal":
      return (
        <div className="flex h-full flex-col justify-center gap-1.5 font-mono">
          <div className="mb-1 flex gap-1">
            <span className="size-1.5 rounded-full bg-ok/60" />
            <span className="size-1.5 rounded-full bg-lime/50" />
            <span className="size-1.5 rounded-full bg-err/50" />
          </div>
          <p className="text-[9px] leading-none text-accent/80">$ whoami</p>
          <Bar width="46%" height={4} />
          <p className="mt-1 text-[9px] leading-none text-accent/80">$ links</p>
          <Bar width="72%" height={3} />
          <Bar width="58%" height={3} />
        </div>
      );
    case "poster":
      return (
        <div className="flex h-full flex-col justify-between">
          <p className="font-display text-[30px] font-semibold leading-none tracking-[-0.04em] text-ink/85">
            Aa
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {[0, 1, 2, 3].map((cell) => (
              <span
                key={cell}
                className="h-6 rounded-[5px] border border-ink/12 bg-ink/6"
              />
            ))}
          </div>
        </div>
      );
    case "split":
      return (
        <div className="flex h-full items-center gap-3">
          <div className="flex w-[38%] flex-col items-center gap-1.5 border-r border-line pr-3">
            <Dot size={24} accent />
            <Bar width={32} height={4} />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <Pill width={70} />
            <Pill width={58} />
            <Pill width={64} />
          </div>
        </div>
      );
    case "bento":
      return (
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-1.5">
          <span className="flex flex-col justify-end rounded-[7px] border border-ink/10 bg-accent/12 p-1.5">
            <Dot size={14} accent />
          </span>
          <span className="rounded-[7px] border border-ink/10 bg-ink/6" />
          <span className="rounded-[7px] border border-ink/10 bg-ink/6" />
          <span className="flex flex-col justify-end rounded-[7px] border border-ink/10 bg-ink/6 p-1.5">
            <Bar width="70%" height={3} />
          </span>
        </div>
      );
    case "duo":
      return (
        <div className="flex h-full flex-col gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-[8px] border border-ink/10 bg-ink/5 p-2">
            <Dot size={18} accent />
            <div className="flex flex-col gap-1">
              <Bar width={44} height={4} />
              <Bar width={30} height={3} />
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-center gap-1.5 rounded-[8px] border border-ink/10 bg-ink/5 p-2">
            <Pill width={60} />
            <Pill width={76} />
          </div>
        </div>
      );
    case "ticket":
      return (
        <div className="flex h-full flex-col justify-between rounded-[7px] border border-dashed border-ink/20 p-2">
          <div className="flex items-center gap-1.5">
            <Dot size={16} accent />
            <Bar width={40} height={4} />
          </div>
          <div className="relative h-px bg-ink/12">
            <span className="absolute -left-[13px] -top-[5px] size-2.5 rounded-full bg-[#0a111d]" />
            <span className="absolute -right-[13px] -top-[5px] size-2.5 rounded-full bg-[#0a111d]" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Pill width={48} />
            <Pill width={48} />
          </div>
        </div>
      );
    case "cover":
      return (
        <div className="flex h-full flex-col justify-center gap-2">
          <span className="h-12 w-full rounded-[7px] border border-ink/10 bg-accent/12" />
          <div className="flex items-center gap-2">
            <Dot size={16} accent />
            <Bar width={48} height={5} />
          </div>
          <Pill width={104} />
        </div>
      );
    case "canvas":
      return (
        <div className="relative flex h-full items-end rounded-[7px] border border-ink/10 bg-ink/15 p-2.5">
          <div className="flex items-center gap-2">
            <Dot size={20} accent />
            <div className="flex flex-col gap-1">
              <Bar width={54} height={5} accent />
              <Bar width={38} height={3} />
            </div>
          </div>
        </div>
      );
    case "polaroid":
      return (
        <div className="flex h-full items-center justify-center">
          <div className="w-[78%] rounded-[5px] bg-ink/14 p-1.5 pb-2">
            <span className="block h-14 w-full rounded-[3px] bg-accent/18" />
            <Bar width="62%" height={3} />
          </div>
        </div>
      );
    case "magazine":
      return (
        <div className="grid h-full grid-cols-[0.8fr_1.2fr] gap-2">
          <span className="rounded-[6px] border border-ink/10 bg-accent/12" />
          <div className="flex flex-col justify-center gap-1.5">
            <Bar width="72%" height={5} accent />
            <Bar width="54%" height={3} />
            <Bar width="80%" height={3} />
            <Pill width={44} />
          </div>
        </div>
      );
    default:
      return null;
  }
}

export function LayoutStrip() {
  return (
    <div className="scroll-hide -mx-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-6 pb-2 sm:mx-0 sm:px-0">
      {LAYOUTS.map((layout, index) => (
        <article
          key={layout.id}
          className="group w-[176px] shrink-0 snap-start rounded-[20px] border border-line bg-white/3 p-2.5 transition-[transform,border-color,background-color] duration-500 ease-out hover:-translate-y-1.5 hover:border-line-strong hover:bg-white/5"
        >
          <div className="relative h-[144px] overflow-hidden rounded-[13px] border border-line bg-[#0a111d] p-3">
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
              style={{
                background:
                  "radial-gradient(70% 60% at 50% 110%, oklch(0.9 0.1 180 / 0.18), transparent 70%)",
              }}
            />
            <div className="relative h-full">
              <Mini layout={layout.id} />
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2 px-1">
            <p className="font-display text-[14px] font-semibold tracking-[-0.01em] text-ink">
              {layout.name}
            </p>
            <span className="font-mono text-[10px] text-faint">
              {String(index + 1).padStart(2, "0")}
            </span>
          </div>
          <p className="mt-0.5 truncate px-1 text-[10.5px] text-faint">
            {layout.hint}
          </p>
        </article>
      ))}
    </div>
  );
}
