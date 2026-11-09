"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "../auth-client";

type TwoFactorStepProps = { redirectTo: string };

type Failure = "invalidCode" | "tooManyRequests" | "generic" | null;

export function TwoFactorStep({ redirectTo }: TwoFactorStepProps) {
  const t = useTranslations("Auth.twoFactor");
  const errors = useTranslations("Auth.errors");
  const router = useRouter();
  const [useBackup, setUseBackup] = useState(false);
  const [code, setCode] = useState("");
  const [failure, setFailure] = useState<Failure>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFailure(null);
    setIsSubmitting(true);
    const trimmed = code.replace(/\s/g, "");
    const { error } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code: trimmed })
      : await authClient.twoFactor.verifyTotp({ code: trimmed });
    setIsSubmitting(false);
    if (error) {
      setFailure(
        error.status === 429
          ? "tooManyRequests"
          : error.status === 401 || error.status === 400
            ? "invalidCode"
            : "generic",
      );
      return;
    }
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <h2 className="text-lg font-semibold text-navy">{t("title")}</h2>
      <p className="text-ink-muted">{useBackup ? t("backupText") : t("text")}</p>
      {failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null}
      <TextField
        id="two-factor-code"
        label={useBackup ? t("backupCode") : t("code")}
        inputMode={useBackup ? "text" : "numeric"}
        autoComplete="one-time-code"
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
      <button
        type="button"
        className="min-h-11 text-sm font-semibold text-teal-strong hover:underline"
        onClick={() => {
          setUseBackup((current) => !current);
          setCode("");
          setFailure(null);
        }}
      >
        {useBackup ? t("useApp") : t("useBackup")}
      </button>
    </form>
  );
}
