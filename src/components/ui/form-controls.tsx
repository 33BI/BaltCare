import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const controlClassName =
  "min-h-11 w-full rounded-control border border-line bg-surface px-3 text-base text-ink placeholder:text-ink-muted";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClassName, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select
        className={cn(
          controlClassName,
          "cursor-pointer appearance-none pr-10 transition-colors hover:border-navy/40",
          className,
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-ink-muted"
      />
    </span>
  );
}

export function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return (
    <label className={cn("mb-1 block text-sm font-semibold text-ink", className)} {...props} />
  );
}
