import type { CountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";

type Stripe = { color: string; y: number; height: number };

const flags: Record<CountryCode, Stripe[]> = {
  EE: [
    { color: "#0072ce", y: 0, height: 8 },
    { color: "#111111", y: 8, height: 8 },
    { color: "#ffffff", y: 16, height: 8 },
  ],
  LV: [
    { color: "#9e3039", y: 0, height: 9.6 },
    { color: "#ffffff", y: 9.6, height: 4.8 },
    { color: "#9e3039", y: 14.4, height: 9.6 },
  ],
  LT: [
    { color: "#fdb913", y: 0, height: 8 },
    { color: "#006a44", y: 8, height: 8 },
    { color: "#c1272d", y: 16, height: 8 },
  ],
};

export function CountryFlag({ code, className }: { code: CountryCode; className?: string }) {
  return (
    <svg
      viewBox="0 0 36 24"
      aria-hidden="true"
      focusable="false"
      className={cn("h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10", className)}
    >
      {flags[code].map((stripe) => (
        <rect
          key={stripe.y}
          x="0"
          y={stripe.y}
          width="36"
          height={stripe.height}
          fill={stripe.color}
        />
      ))}
    </svg>
  );
}
