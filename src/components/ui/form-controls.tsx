import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const controlClassName =
  "min-h-11 w-full rounded-control border border-line bg-surface px-3 text-base text-ink placeholder:text-ink-muted";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(controlClassName, className)} {...props} />;
}

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cn(controlClassName, className)} {...props} />;
}

export function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return (
    <label className={cn("mb-1 block text-sm font-semibold text-ink", className)} {...props} />
  );
}
