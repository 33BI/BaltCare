"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/account", key: "overview" },
  { href: "/account/appointments", key: "appointments" },
  { href: "/account/calendar", key: "calendar" },
  { href: "/account/favorites", key: "favorites" },
  { href: "/account/notifications", key: "notifications" },
  { href: "/account/profile", key: "profile" },
  { href: "/account/settings", key: "settings" },
] as const;

export function AccountNav({ unreadCount }: { unreadCount: number }) {
  const t = useTranslations("Account.nav");
  const pathname = usePathname();

  return (
    <nav aria-label={t("label")} className="min-w-0">
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {items.map((item) => {
          const isActive = pathname === item.href;
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative inline-flex min-h-11 w-full items-center rounded-control px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  isActive ? "bg-brand text-white" : "text-navy hover:bg-mint",
                )}
              >
                {t(item.key)}
                {item.key === "notifications" && unreadCount > 0 ? (
                  <span className="ml-2 inline-flex min-w-6 justify-center rounded-full bg-accent px-1.5 text-xs text-white">
                    <span className="sr-only">{t("unread")}: </span>
                    {unreadCount}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
