import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { ToastProvider } from "@/components/ui/toast";
import { Wallpaper } from "@/components/layout/wallpaper";
import { locales, routing } from "@/i18n/routing";
import { getEnvironment } from "@/lib/env";
import "../globals.css";

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

const body = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
  display: "swap",
});

const display = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#073b56",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Pick<LocaleLayoutProps, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const [brand, metadata] = await Promise.all([
    getTranslations({ locale, namespace: "Brand" }),
    getTranslations({ locale, namespace: "Metadata" }),
  ]);

  return {
    metadataBase: new URL(getEnvironment().NEXT_PUBLIC_APP_URL),
    title: { default: `${brand("name")} — ${brand("tagline")}`, template: `%s | ${brand("name")}` },
    description: metadata("description"),
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(locales.map((code) => [code, `/${code}`])),
    },
  };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const jar = await cookies();
  const themeValue = jar.get("theme")?.value;
  const theme = themeValue === "light" || themeValue === "dark" ? themeValue : "system";
  const contrast = jar.get("contrast")?.value === "high" ? "high" : "normal";
  const toast = await getTranslations("Toast");

  return (
    <html
      lang={locale}
      className={`${body.variable} ${display.variable}`}
      data-theme={theme}
      data-contrast={contrast}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <NextIntlClientProvider>
          <ToastProvider dismissLabel={toast("dismiss")}>
            <Wallpaper />
            <PageShell>{children}</PageShell>
          </ToastProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
