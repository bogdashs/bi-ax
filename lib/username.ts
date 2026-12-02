import { tr, type Locale } from "@/lib/i18n";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
/** The main address plus two aliases. A curator perk can raise the limit. */
export const MAX_HANDLES = 3;

/**
 * Адреса, которые заняты самим приложением. Валидация обязательна:
 * страницы живут в корне домена (r1x.lol/<ник>), поэтому любой
 * ник конфликтует с роутом, если не зарезервировать его заранее.
 */
export const RESERVED_USERNAMES = new Set([
  // app routes
  "login", "logout", "register", "signup", "signin", "auth", "oauth", "callback",
  "dashboard", "settings", "account", "admin", "app", "api", "u", "s",
  "me",
  "new", "edit", "create", "delete", "verify", "reset", "search", "explore",
  "report", "abuse",
  "shop", "store",
  // account recovery routes
  "forgot", "delete-account", "account-deleted",
  // content & legal
  "about", "blog", "docs", "help", "support", "pricing", "terms", "privacy",
  "offer", "legal", "press", "careers", "status", "team", "official",
  "cookies", "cookie",
  // infra & assets
  "www", "mail", "static", "assets", "uploads", "media", "img", "cdn",
  "health", "metrics", "_next", "favicon", "robots", "sitemap", "manifest",
  // infra words
  "dev", "staging", "test", "demo", "root", "system", "null", "undefined",
  "anonymous", "bi", "axven",
  // seeded demo pages
  "mila", "kai", "nova", "rio", "juno",
]);

/**
 * Синхронные проверки формата. Занятость проверяется отдельно: в БД её ищет
 * /api/username, а окончательно — регистрация и сохранение профиля.
 */
export type UsernameStatus =
  | "empty"
  | "short"
  | "long"
  | "invalid"
  | "reserved"
  | "checking"
  | "taken"
  | "available";

export type UsernameVerdict = {
  status: UsernameStatus;
  message: string;
};

export const USERNAME_HINT = tr(
  "en",
  "lowercase letters, numbers and dashes. 3–20 characters.",
);

/**
 * Обрезает пробелы и приводит к нижнему регистру.
 * Остальное не «исправляем» молча: пользователь должен видеть, что ввёл.
 */
export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Синхронные проверки, не требующие базы. */
export function inspectUsername(
  raw: string,
  locale: Locale = "en",
): UsernameVerdict {
  const value = normalizeUsername(raw);
  const t = (text: string, vars?: Record<string, string | number>) =>
    tr(locale, text, vars);

  if (!value) {
    return {
      status: "empty",
      message: t("lowercase letters, numbers and dashes. 3–20 characters."),
    };
  }

  // Гомографы и любые не-ASCII отсекаем явно, иначе «аdmin» с кириллицей
  // превращается в мусор при нормализации и ведёт себя непредсказуемо.
  if (/[^\x20-\x7E]/.test(raw)) {
    return { status: "invalid", message: t("latin letters only.") };
  }

  if (!/^[a-z0-9-]+$/.test(value)) {
    return {
      status: "invalid",
      message: t("lowercase letters, numbers and dashes. 3–20 characters."),
    };
  }

  if (value.length < USERNAME_MIN) {
    return {
      status: "short",
      message: t("{count} more characters.", {
        count: USERNAME_MIN - value.length,
      }),
    };
  }

  if (value.length > USERNAME_MAX) {
    return {
      status: "long",
      message: t("20 characters max."),
    };
  }

  if (value.startsWith("-") || value.endsWith("-") || value.includes("--")) {
    return { status: "invalid", message: t("no dashes at the edges.") };
  }

  if (RESERVED_USERNAMES.has(value)) {
    return { status: "reserved", message: t("that one is reserved.") };
  }

  return { status: "checking", message: t("checking…") };
}

/**
 * Асинхронная проверка занятости. Ходит в /api/username, потому что этот
 * модуль импортируется клиентскими компонентами и не может читать БД напрямую.
 * Окончательная проверка всё равно происходит на сервере при создании аккаунта.
 */
export async function checkUsername(
  raw: string,
  locale: Locale = "en",
): Promise<UsernameVerdict> {
  const local = inspectUsername(raw, locale);
  if (local.status !== "checking") return local;

  try {
    const response = await fetch(
      `/api/username?u=${encodeURIComponent(normalizeUsername(raw))}&l=${locale}`,
      { cache: "no-store" },
    );
    const verdict = (await response.json()) as UsernameVerdict;
    if (!verdict?.status) throw new Error("bad response");
    return verdict;
  } catch {
    return {
      status: "checking",
      message: tr(
        locale,
        "couldn't check right now — signup will verify it.",
      ),
    };
  }
}
