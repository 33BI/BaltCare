"use client";

import { useTranslations } from "next-intl";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";
import { markNotificationsReadAction } from "../actions";

export function MarkReadForm() {
  const t = useTranslations("Notifications");

  return (
    <ActionForm action={markNotificationsReadAction}>
      <SubmitButton variant="secondary">{t("markRead")}</SubmitButton>
    </ActionForm>
  );
}
