"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const items = [
  { path: "", key: "overview" },
  { path: "/clinics", key: "clinics" },
  { path: "/doctors", key: "doctors" },
  { path: "/users", key: "users" },
  { path: "/specialties", key: "specialties" },
  { path: "/cities", key: "cities" },
  { path: "/insurers", key: "insurers" },
  { path: "/reviews", key: "reviews" },
  { path: "/audit", key: "audit" },
  { path: "/security", key: "security" },
] as const;

export function AdminNav({ securityOnly }: { securityOnly: boolean }) {
  const t = useTranslations("Admin.nav");
  const pathname = usePathname();
  const visible = securityOnly ? items.filter((item) => item.key === "security") : items;

  return (
    <nav aria-label={t("label")} className="min-w-0">
      <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
        {visible.map((item) => {
          const href = `/admin${item.path}`;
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
