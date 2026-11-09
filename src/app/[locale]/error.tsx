"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

type ErrorPageProps = {
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  const t = useTranslations("Error");

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div role="alert" className="max-w-xl space-y-4">
        <h1 className="text-3xl font-semibold text-navy">{t("title")}</h1>
        <p className="text-ink-muted">{t("text")}</p>
        <Button onClick={reset}>{t("retry")}</Button>
      </div>
    </section>
  );
}
