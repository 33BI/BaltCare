"use client";

import { Check, Contrast, Monitor, Moon, Sun, SunMoon } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";

type Labels = {
  button: string;
  theme: string;
  light: string;
  dark: string;
  system: string;
  contrast: string;
};

function subscribe(listener: () => void): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "data-contrast"],
  });
  return () => observer.disconnect();
}

function readTheme(): Theme {
  const value = document.documentElement.dataset["theme"];
  return value === "dark" || value === "light" ? value : "system";
}

function readContrast(): boolean {
  return document.documentElement.dataset["contrast"] === "high";
}

function save(name: "theme" | "contrast", value: string): void {
  document.documentElement.dataset[name] = value;
  document.cookie = `${name}=${value}; path=/; max-age=31536000; SameSite=Lax`;
}

const itemClassName =
  "flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-semibold text-navy outline-none transition-colors data-[highlighted]:bg-mint";

export function AppearanceMenu({
  labels,
  initialTheme,
  initialHigh,
}: {
  labels: Labels;
  initialTheme: Theme;
  initialHigh: boolean;
}) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => initialTheme);
  const high = useSyncExternalStore(subscribe, readContrast, () => initialHigh);

  const options: ReadonlyArray<{ value: Theme; label: string; icon: typeof Sun }> = [
    { value: "light", label: labels.light, icon: Sun },
    { value: "dark", label: labels.dark, icon: Moon },
    { value: "system", label: labels.system, icon: Monitor },
  ];

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={labels.button}
          title={labels.button}
          className="press inline-flex size-11 items-center justify-center rounded-full border border-line bg-surface text-navy shadow-card transition-colors hover:bg-mint data-[state=open]:bg-mint"
        >
          <SunMoon aria-hidden="true" className="size-5" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={16}
          className="menu-pop z-50 w-64 rounded-2xl border border-line bg-surface p-2 shadow-pop"
        >
          <DropdownMenu.Label className="px-3 py-2 text-xs font-semibold tracking-wide text-ink-muted uppercase">
            {labels.theme}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={(value) => save("theme", value)}>
            {options.map(({ value, label, icon: Icon }) => (
              <DropdownMenu.RadioItem
                key={value}
                value={value}
                onSelect={(event) => event.preventDefault()}
                className={itemClassName}
              >
                <Icon aria-hidden="true" className="size-4 text-teal-strong" />
                <span className="flex-1">{label}</span>
                <DropdownMenu.ItemIndicator>
                  <Check aria-hidden="true" className="size-4" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
          <DropdownMenu.Separator className="my-2 h-px bg-line" />
          <DropdownMenu.CheckboxItem
            checked={high}
            onCheckedChange={(checked) => save("contrast", checked ? "high" : "normal")}
            onSelect={(event) => event.preventDefault()}
            className={itemClassName}
          >
            <Contrast aria-hidden="true" className="size-4 text-teal-strong" />
            <span className="flex-1">{labels.contrast}</span>
            <DropdownMenu.ItemIndicator>
              <Check aria-hidden="true" className="size-4" />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
