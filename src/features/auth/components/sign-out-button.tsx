"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "../auth-client";

export function SignOutButton({ className }: { className?: string }) {
  const t = useTranslations("Navigation");
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function signOut(): Promise<void> {
    setIsPending(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="secondary"
      className={className}
      disabled={isPending}
      onClick={signOut}
    >
      {t("signOut")}
    </Button>
  );
}
