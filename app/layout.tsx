import type { Metadata, Viewport } from "next";
import { Fredoka, JetBrains_Mono, Nunito } from "next/font/google";
import { Backdrop } from "@/components/backdrop";
import { ConsentNotice } from "@/components/consent-notice";
import { LocaleProvider } from "@/components/locale-provider";
import { getLocale } from "@/lib/i18n-server";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

const fredoka = Fredoka({
  subsets: ["latin"],
  variable: "--font-fredoka",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const ru = locale === "ru";

  return {
    metadataBase: new URL("https://bi.axven.xyz"),
    title: {
      default: ru
        ? "bi.ax — одна ссылка, весь ты"
        : "bi.ax — one link, all of you",
      template: "%s · bi.ax",
    },
    description: ru
      ? "Музыка, видео и соцсети на одной странице. Займи своё имя на bi.ax."
      : "Music, videos and socials on one page. Grab your name at bi.ax.",
    openGraph: {
      type: "website",
      locale: ru ? "ru_RU" : "en_US",
      siteName: "bi.ax",
      url: "https://bi.axven.xyz",
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0b1220",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      data-theme="night"
      suppressHydrationWarning
      className={`${nunito.variable} ${fredoka.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="grain">
        <LocaleProvider locale={locale}>
          <Backdrop />
          {children}
          <ConsentNotice locale={locale} />
        </LocaleProvider>
      </body>
    </html>
  );
}
