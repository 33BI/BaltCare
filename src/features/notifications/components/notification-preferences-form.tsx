"use client";

import { useTranslations } from "next-intl";
import { ActionForm, FormCheckbox, SubmitButton } from "@/components/forms/action-form";
import { savePreferencesAction } from "../actions";
import type { NotificationPreferences } from "../types";

export function NotificationPreferencesForm({
  preferences,
}: {
  preferences: NotificationPreferences;
}) {
  const t = useTranslations("Notifications.preferences");

  return (
    <ActionForm action={savePreferencesAction} className="max-w-xl">
      <FormCheckbox
        name="emailBookingUpdates"
        label={t("bookingUpdates")}
        defaultChecked={preferences.emailBookingUpdates}
      />
      <FormCheckbox
        name="emailReminders"
        label={t("reminders")}
        defaultChecked={preferences.emailReminders}
      />
      <SubmitButton>{t("save")}</SubmitButton>
    </ActionForm>
  );
}
