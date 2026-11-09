"use client";

import { CalendarDays, House, Search, User, type LucideIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { HelpWidget } from "./help-widget";
import { cn } from "@/lib/utils";

type Tab = { href: string; key: "home" | "search" | "bookings" | "profile"; icon: LucideIcon };

const tabs: Tab[] = [
  { href: "/", key: "home", icon: House },
  { href: "/doctors", key: "search", icon: Search },
  { href: "/account/appointments", key: "bookings", icon: CalendarDays },
  { href: "/account", key: "profile", icon: User },
];

type MobileTabBarProps = {
  label: string;
  labels: Record<Tab["key"], string>;
};

function isActive(pathname: string, tab: Tab): boolean {
  if (tab.href === "/") {
    return pathname === "/";
  }
  if (tab.key === "profile") {
    return (
      pathname === "/account" ||
      pathname.startsWith("/account/settings") ||
      pathname.startsWith("/account/profile")
    );
  }
  return pathname.startsWith(tab.href);
}

export function MobileTabBar({ label, labels }: MobileTabBarProps) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/clinic/")) {
    return null;
  }

  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab);
          const Icon = tab.icon;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors",
                  active ? "text-navy" : "text-ink-muted hover:text-navy",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-6", active ? "stroke-[2.2]" : "stroke-[1.7]")}
                />
                {labels[tab.key]}
              </Link>
            </li>
          );
        })}
        <li>
          <HelpWidget variant="tab" />
        </li>
      </ul>
    </nav>
  );
}
