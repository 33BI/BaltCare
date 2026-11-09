"use client";

import { ChevronDown } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Link } from "@/i18n/navigation";

export type NavMenuItem = {
  href: string;
  label: string;
  description?: string;
};

type NavMenuProps = {
  label: string;
  items: NavMenuItem[];
};

export function NavMenu({ label, items }: NavMenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="press group inline-flex min-h-11 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-navy transition-colors hover:bg-mint data-[state=open]:bg-mint"
        >
          {label}
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180"
          />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="menu-pop z-50 w-72 rounded-2xl border border-line bg-surface p-2 shadow-pop"
        >
          {items.map((item) => (
            <DropdownMenu.Item key={item.href} asChild>
              <Link
                href={item.href}
                className="flex min-h-11 cursor-pointer flex-col justify-center rounded-xl px-3 py-2 text-navy transition-colors outline-none data-[highlighted]:bg-mint"
              >
                <span className="text-sm font-semibold">{item.label}</span>
                {item.description ? (
                  <span className="text-xs text-ink-muted">{item.description}</span>
                ) : null}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
