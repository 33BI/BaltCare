import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type ScopeTabsProps = {
  label: string;
  basePath: string;
  parameter: string;
  current: string;
  scopes: { value: string; label: string }[];
};

export function ScopeTabs({ label, basePath, parameter, current, scopes }: ScopeTabsProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {scopes.map((scope) => (
          <li key={scope.value}>
            <Link
              href={`${basePath}?${parameter}=${scope.value}`}
              aria-current={scope.value === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-semibold",
                scope.value === current
                  ? "border-navy bg-brand text-white"
                  : "border-line bg-surface text-navy hover:bg-mint",
              )}
            >
              {scope.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
