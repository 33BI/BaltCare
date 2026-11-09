"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { getLocale } from "next-intl/server";
import { localToUtc, parseLocalDateTime } from "@/features/booking/time-zone";
import { getCurrentUser, type CurrentUser } from "@/server/auth/session";
import { notifyAppointmentCancelled } from "@/features/notifications/appointment-notifications";
import { failure, success, type ActionState } from "@/lib/form-state";
import { findClinicAccess, type ClinicAccess } from "./access";
import { changeAppointmentStatus } from "./appointments-service";
import { updateClinicProfile } from "./clinic-profile-repository";
import { createClinicDoctor, updateClinicDoctor } from "./doctors-repository";
import {
  addScheduleException,
  addScheduleRule,
  deleteScheduleException,
  deleteScheduleRule,
} from "./schedule-repository";
import {
  doctorSchema,
  exceptionSchema,
  formValues,
  idSchema,
  parseForm,
  profileSchema,
  ruleSchema,
  serviceCreateSchema,
  serviceUpdateSchema,
  statusSchema,
} from "./schemas";
import { createClinicService, updateClinicService } from "./services-repository";

type Authorized = { user: CurrentUser; access: ClinicAccess };

async function authorize(formData: FormData): Promise<Authorized | null> {
  const user = await getCurrentUser();
  const slug = formData.get("clinicSlug");
  if (!user || user.role !== "clinic_admin" || typeof slug !== "string") {
    return null;
  }
  const access = await findClinicAccess(user.id, slug);
  return access ? { user, access } : null;
}

function refresh(): void {
  revalidatePath("/", "layout");
}

const forbidden = failure("forbidden");

export async function createDoctorAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(doctorSchema, formValues(formData, ["specialtyIds", "languages"]));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await createClinicDoctor(auth.access.clinicId, parsed.data, await getLocale());
  if (!result.ok) {
    return failure("invalidSpecialty", { specialtyIds: "invalidSpecialty" });
  }
  refresh();
  return success("doctorCreated");
}

export async function updateDoctorAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const id = parseForm(idSchema, { id: formData.get("doctorId") });
  const parsed = parseForm(doctorSchema, formValues(formData, ["specialtyIds", "languages"]));
  if (!id.ok) {
    return failure("notFound");
  }
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await updateClinicDoctor(
    auth.access.clinicId,
    id.data.id,
    parsed.data,
    await getLocale(),
  );
  if (!result.ok) {
    return failure(
      result.reason === "not_found"
        ? "notFound"
        : result.reason === "shared"
          ? "shared"
          : "invalidSpecialty",
    );
  }
  refresh();
  return success("doctorSaved");
}

export async function createServiceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const [doctorId, specialtyId] = String(formData.get("doctorSpecialty") ?? "").split(":");
  const parsed = parseForm(serviceCreateSchema, { ...formValues(formData), doctorId, specialtyId });
  if (!parsed.ok) {
    const { doctorId: doctorError, specialtyId: specialtyError, ...rest } = parsed.fields;
    return failure("validationFailed", {
      ...rest,
      ...(doctorError || specialtyError ? { doctorSpecialty: "selectionInvalid" as const } : {}),
    });
  }
  const { price, ...service } = parsed.data;
  const result = await createClinicService(auth.access.clinicId, {
    ...service,
    priceCents: price,
  });
  if (!result.ok) {
    const codes = {
      doctor_not_found: "doctorNotFound",
      specialty_mismatch: "specialtyMismatch",
      duplicate: "duplicate",
      not_found: "notFound",
    } as const;
    return failure(codes[result.reason]);
  }
  refresh();
  return success("serviceCreated");
}

export async function updateServiceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(serviceUpdateSchema, {
    ...formValues(formData),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const { serviceId, price, ...update } = parsed.data;
  const result = await updateClinicService(auth.access.clinicId, serviceId, {
    ...update,
    priceCents: price,
  });
  if (!result.ok) {
    return failure("notFound");
  }
  refresh();
  return success("serviceSaved");
}

export async function addRuleAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(ruleSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const { doctorId, ...rule } = parsed.data;
  const result = await addScheduleRule(auth.access.clinicId, doctorId, rule);
  if (!result.ok) {
    return failure(result.reason === "overlap" ? "overlap" : "doctorNotFound");
  }
  refresh();
  return success("ruleAdded");
}

export async function deleteRuleAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  const parsed = parseForm(idSchema, formValues(formData));
  if (!auth) {
    return forbidden;
  }
  if (!parsed.ok) {
    return failure("notFound");
  }
  if (!(await deleteScheduleRule(auth.access.clinicId, parsed.data.id))) {
    return failure("notFound");
  }
  refresh();
  return success("ruleRemoved");
}

export async function addExceptionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(exceptionSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const start = parseLocalDateTime(parsed.data.start);
  const end = parseLocalDateTime(parsed.data.end);
  const startAt = start && localToUtc(start.date, start.minuteOfDay, auth.access.timeZone);
  const endAt = end && localToUtc(end.date, end.minuteOfDay, auth.access.timeZone);
  if (!startAt || !endAt) {
    return failure("validationFailed", {
      ...(startAt ? {} : { start: "dateTimeInvalid" as const }),
      ...(endAt ? {} : { end: "dateTimeInvalid" as const }),
    });
  }
  if (endAt <= startAt) {
    return failure("validationFailed", { end: "rangeOrder" });
  }
  const result = await addScheduleException(auth.access.clinicId, parsed.data.doctorId, {
    startAt,
    endAt,
    kind: parsed.data.kind,
  });
  if (!result.ok) {
    return failure("doctorNotFound");
  }
  refresh();
  return result.affectedAppointments > 0
    ? success("exceptionAddedAffected", result.affectedAppointments)
    : success("exceptionAdded");
}

export async function deleteExceptionAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  const parsed = parseForm(idSchema, formValues(formData));
  if (!auth) {
    return forbidden;
  }
  if (!parsed.ok || !(await deleteScheduleException(auth.access.clinicId, parsed.data.id))) {
    return failure("notFound");
  }
  refresh();
  return success("exceptionRemoved");
}

export async function updateClinicProfileAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(profileSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const saved = await updateClinicProfile(auth.access.clinicId, {
    displayName: parsed.data.displayName,
    address: parsed.data.address,
    contactPhone: parsed.data.contactPhone === "" ? null : parsed.data.contactPhone,
    contactEmail: parsed.data.contactEmail === "" ? null : parsed.data.contactEmail,
  });
  if (!saved) {
    return failure("notFound");
  }
  refresh();
  return success("profileSaved");
}

export async function changeAppointmentStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const auth = await authorize(formData);
  if (!auth) {
    return forbidden;
  }
  const parsed = parseForm(statusSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("invalid");
  }
  const result = await changeAppointmentStatus({
    clinicId: auth.access.clinicId,
    appointmentId: parsed.data.appointmentId,
    status: parsed.data.status,
    userId: auth.user.id,
  });
  if (!result.ok) {
    const codes = {
      not_found: "notFound",
      invalid_transition: "invalidTransition",
      too_early: "tooEarly",
    } as const;
    return failure(codes[result.reason]);
  }
  if (parsed.data.status === "cancelled") {
    after(() => notifyAppointmentCancelled(parsed.data.appointmentId, "clinic"));
  }
  refresh();
  return success("statusChanged");
}
