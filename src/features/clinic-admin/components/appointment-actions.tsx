"use client";

import { changeAppointmentStatusAction } from "../actions";
import { ActionForm, SubmitButton } from "@/components/forms/action-form";

export type StatusAction = {
  status: "confirmed" | "cancelled" | "completed" | "no_show";
  label: string;
};

type AppointmentActionsProps = {
  clinicSlug: string;
  appointmentId: string;
  actions: StatusAction[];
};

export function AppointmentActions({
  clinicSlug,
  appointmentId,
  actions,
}: AppointmentActionsProps) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      {actions.map((action) => (
        <ActionForm
          key={action.status}
          action={changeAppointmentStatusAction}
          hidden={{ clinicSlug }}
          className="space-y-2"
        >
          <input type="hidden" name="appointmentId" value={appointmentId} />
          <input type="hidden" name="status" value={action.status} />
          <SubmitButton variant="secondary" className="min-h-11 px-4 text-sm">
            {action.label}
          </SubmitButton>
        </ActionForm>
      ))}
    </div>
  );
}
