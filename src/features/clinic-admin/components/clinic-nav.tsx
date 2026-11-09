"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const items = [
  { path: "", key: "overview" },
  { path: "/appointments", key: "appointments" },
  { path: "/calendar", key: "calendar" },
  { path: "/doctors", key: "doctors" },
  { path: "/services", key: "services" },
  { path: "/availability", key: "availability" },
  { path: "/insurance", key: "insurance" },
  { path: "/profile", key: "profile" },
  { path: "/settings", key: "settings" },
] as const;

export function ClinicNav({ slug }: { slug: string }) {
  const t = useTranslations("ClinicAdmin.nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="min-w-0">
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {items.map((item) => {
          const href = `/clinic/${slug}${item.path}`;
          const isActive = pathname === href;
          return (
            <li key={item.key} className="shrink-0">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 w-full items-center rounded-control px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  isActive ? "bg-brand text-white" : "text-navy hover:bg-mint",
                )}
              >
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
