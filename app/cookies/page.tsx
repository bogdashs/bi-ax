import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "cookie и хранилище",
  description: "Какие cookie и локальные данные использует r1x.lol.",
  robots: { index: false, follow: true },
};

const ROWS = [
  {
    name: "biax_vid",
    where: "cookie · до 1 года",
    text: "случайный идентификатор устройства для счётчика просмотров. Сервер хранит только его обезличенный суточный хеш, сам идентификатор ни с чем не связывается.",
    optional: false,
  },
  {
    name: "biax_session",
    where: "cookie · до 180 дней",
    text: "держит вас в аккаунте. HttpOnly, удаляется при выходе.",
    optional: false,
  },
  {
    name: "biax:profile:v1",
    where: "localStorage",
    text: "черновик страницы, чтобы редактор и /me работали на этом устройстве.",
    optional: false,
  },
  {
    name: "biax-media",
    where: "IndexedDB",
    text: "файлы, загруженные в демо-редакторе, остаются в браузере. Файлы аккаунта хранятся на сервере и попадают сюда только на время переноса.",
    optional: false,
  },
  {
    name: "biax:consent:v1",
    where: "localStorage",
    text: "запоминает выбор в этом баннере.",
    optional: false,
  },
];

export default function CookiesPage() {
  return (
    <LegalPage title="cookie и хранилище" updated={LEGAL.updatedAt}>
      <p>
        На сайте нет рекламы, сторонней аналитики и трекеров. Всё, что мы
        храним на устройстве, нужно для работы сайта и редактора. Счётчик
        просмотров ставит случайный идентификатор <code>biax_vid</code>, а на
        сервере хранится только его обезличенный суточный хеш.
      </p>

      <div className="glass mt-6 rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[12.5px] text-muted">
            текущий выбор:{" "}
            <span
              id="biax-consent-status"
              suppressHydrationWarning
              className="text-ink"
            >
              ещё не выбран
            </span>
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-biax-consent="essential"
              aria-pressed="false"
              suppressHydrationWarning
              className="rounded-full border border-line-strong px-3.5 py-2 text-[12px] font-medium text-ink/80 transition-colors duration-200 hover:border-ink/30 hover:text-ink aria-pressed:border-accent/60 aria-pressed:text-ink"
            >
              только необходимые
            </button>
            <button
              type="button"
              data-biax-consent="all"
              aria-pressed="false"
              suppressHydrationWarning
              className="grad-brand rounded-full px-4 py-2 text-[12px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 aria-pressed:ring-2 aria-pressed:ring-white/40"
            >
              принять все
            </button>
          </div>
        </div>

        <button
          type="button"
          id="biax-consent-reset"
          hidden
          suppressHydrationWarning
          className="mt-3 text-[11.5px] text-faint transition-colors hover:text-ink/80"
        >
          сбросить выбор
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-[20px] border border-line">
        {ROWS.map((row) => (
          <div
            key={row.name}
            className="border-b border-line p-4 last:border-b-0"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <code className="font-mono text-[12px] text-ink">{row.name}</code>
              <span
                className={`text-[10.5px] font-semibold uppercase tracking-[0.08em] ${
                  row.optional ? "text-accent" : "text-faint"
                }`}
              >
                {row.optional ? "необязательно" : "необходимо"}
              </span>
            </div>
            <p className="mt-1 text-[11.5px] text-faint">{row.where}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              {row.text}
            </p>
          </div>
        ))}
      </div>

      <p>
        Необходимые записи используются потому, что без них сайт не работает.
        Необязательных записей на устройстве сейчас нет: выбор в баннере
        сохраняется только для того, чтобы не показывать его снова.
      </p>

      <p>
        Подробнее об обработке данных — в{" "}
        <a href="/privacy">Политике конфиденциальности</a>. Вопросы и жалобы:{" "}
        <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.
      </p>
    </LegalPage>
  );
}
