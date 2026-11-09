import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "press inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 text-base font-semibold whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "gradient-brand text-white shadow-[0_6px_16px_rgb(7_59_86/0.28)] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgb(7_59_86/0.34)]",
        secondary:
          "border border-line bg-surface text-navy shadow-sm hover:-translate-y-0.5 hover:border-teal/40 hover:bg-mint",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({ variant }), className)} {...props} />;
}
