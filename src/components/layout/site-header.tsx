import { LanguageSwitcher } from "@/features/localization/components/language-switcher";
import { Logo } from "./logo";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo />
        <LanguageSwitcher />
      </div>
    </header>
  );
}
