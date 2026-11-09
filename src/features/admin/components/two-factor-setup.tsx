"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormNotice, TextField } from "@/components/ui/fields";
import { authClient } from "@/features/auth/auth-client";
import { useRouter } from "@/i18n/navigation";

type Enrollment = { secret: string; backupCodes: string[] };

function secretFrom(uri: string): string {
  try {
    return new URL(uri).searchParams.get("secret") ?? "";
  } catch {
    return "";
  }
}

export function TwoFactorSetup({ enabled }: { enabled: boolean }) {
  const t = useTranslations("Admin.security");
  const errors = useTranslations("Auth.errors");
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [failure, setFailure] = useState<
    "invalidPassword" | "invalidCode" | "tooManyRequests" | "generic" | null
  >(null);
  const [isBusy, setIsBusy] = useState(false);

  function toFailure(status: number, fallback: "invalidPassword" | "invalidCode") {
    return status === 429
      ? "tooManyRequests"
      : status === 400 || status === 401
        ? fallback
        : "generic";
  }

  async function start(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFailure(null);
    setIsBusy(true);
    const { data, error } = await authClient.twoFactor.enable({ password });
    setIsBusy(false);
    if (error || !data || data.method !== "totp") {
      setFailure(toFailure(error?.status ?? 500, "invalidPassword"));
      return;
    }
    setEnrollment({ secret: secretFrom(data.totpURI), backupCodes: data.backupCodes });
    setPassword("");
  }

  async function confirm(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFailure(null);
    setIsBusy(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    setIsBusy(false);
    if (error) {
      setFailure(toFailure(error.status, "invalidCode"));
      return;
    }
    setEnrollment(null);
    setCode("");
    router.refresh();
  }

  async function disable(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFailure(null);
    setIsBusy(true);
    const { error } = await authClient.twoFactor.disable({ password });
    setIsBusy(false);
    if (error) {
      setFailure(toFailure(error.status, "invalidPassword"));
      return;
    }
    setPassword("");
    router.refresh();
  }

  const notice = failure ? <FormNotice tone="error">{errors(failure)}</FormNotice> : null;

  if (enabled) {
    return (
      <div className="space-y-6">
        <section className="space-y-2 rounded-card border border-line bg-surface p-5 shadow-card">
          <h2 className="text-xl font-semibold text-navy">{t("enabledTitle")}</h2>
          <p className="text-ink-muted">{t("enabledText")}</p>
        </section>
        <form method="post" onSubmit={disable} noValidate className="max-w-xl space-y-4">
          <h2 className="text-lg font-semibold text-navy">{t("disableTitle")}</h2>
          <p className="text-sm text-ink-muted">{t("disableText")}</p>
          {notice}
          <TextField
            id="disable-password"
            label={t("password")}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button type="submit" variant="secondary" disabled={isBusy || password === ""}>
            {t("disable")}
          </Button>
        </form>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <form method="post" onSubmit={start} noValidate className="max-w-xl space-y-4">
        <h2 className="text-xl font-semibold text-navy">{t("startTitle")}</h2>
        <p className="text-ink-muted">{t("startText")}</p>
        {notice}
        <TextField
          id="start-password"
          label={t("password")}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" disabled={isBusy || password === ""}>
          {isBusy ? t("starting") : t("start")}
        </Button>
      </form>
    );
  }

  return (
    <div className="max-w-xl space-y-6">
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-navy">{t("secretTitle")}</h2>
        <p className="text-ink-muted">{t("secretText")}</p>
        <p className="text-sm font-semibold text-ink">{t("secretLabel")}</p>
        <p
          data-testid="two-factor-secret"
          className="rounded-control bg-mint p-3 font-mono text-lg tracking-wider break-all text-navy"
        >
          {enrollment.secret}
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-semibold text-navy">{t("backupTitle")}</h2>
        <p className="text-ink-muted">{t("backupText")}</p>
        <ul className="grid grid-cols-2 gap-2 font-mono text-sm text-ink">
          {enrollment.backupCodes.map((backupCode) => (
            <li key={backupCode} className="rounded-control border border-line bg-surface p-2">
              {backupCode}
            </li>
          ))}
        </ul>
      </section>
      <form method="post" onSubmit={confirm} noValidate className="space-y-4">
        <h2 className="text-xl font-semibold text-navy">{t("verifyTitle")}</h2>
        {notice}
        <TextField
          id="verify-code"
          label={t("code")}
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <Button type="submit" disabled={isBusy || code === ""}>
          {isBusy ? t("verifying") : t("verify")}
        </Button>
      </form>
    </div>
  );
}
