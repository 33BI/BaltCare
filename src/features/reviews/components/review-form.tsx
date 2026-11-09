"use client";

import { useTranslations } from "next-intl";
import { ActionForm, FormSelect, FormTextarea, SubmitButton } from "@/components/forms/action-form";
import { submitReviewAction } from "../actions";

export function ReviewForm({ appointmentId }: { appointmentId: string }) {
  const t = useTranslations("Reviews.form");

  return (
    <ActionForm action={submitReviewAction} hidden={{ appointmentId }} className="max-w-xl">
      <FormSelect
        name="rating"
        label={t("rating")}
        defaultValue="5"
        options={[5, 4, 3, 2, 1].map((value) => ({
          value: String(value),
          label: t("ratingOption", { rating: value }),
        }))}
      />
      <FormTextarea name="reviewText" label={t("text")} hint={t("hint")} />
      <SubmitButton>{t("submit")}</SubmitButton>
    </ActionForm>
  );
}
