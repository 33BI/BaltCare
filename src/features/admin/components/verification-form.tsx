import { getTranslations } from "next-intl/server";
import { ActionForm, FormInput, FormSelect, SubmitButton } from "@/components/forms/action-form";
import type { ActionState } from "@/lib/form-state";

type VerificationFormProps = {
  action: (previous: ActionState, formData: FormData) => Promise<ActionState>;
  id: string;
  status: "pending" | "verified" | "rejected";
  note: string | null;
};

export async function VerificationForm({ action, id, status, note }: VerificationFormProps) {
  const t = await getTranslations("Admin.verification");

  return (
    <ActionForm action={action} hidden={{ id }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormSelect
          name="status"
          label={t("status")}
          defaultValue={status}
          options={(["pending", "verified", "rejected"] as const).map((value) => ({
            value,
            label: t(`statuses.${value}`),
          }))}
        />
        <FormInput name="note" label={t("note")} defaultValue={note ?? ""} />
      </div>
      <SubmitButton>{t("save")}</SubmitButton>
    </ActionForm>
  );
}
