"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { formValues, parseForm } from "@/features/clinic-admin/schemas";
import { notifyVerificationDecision } from "@/features/notifications/appointment-notifications";
import { failure, success, type ActionState } from "@/lib/form-state";
import { authorizeAdmin } from "./access";
import { createCity, createSpecialty, updateCity, updateSpecialty } from "./catalog-service";
import { createInsurer, updateInsurer } from "@/features/insurance/insurance-repository";
import { moderateReview } from "./reviews-service";
import {
  cityCreateSchema,
  cityUpdateSchema,
  insurerCreateSchema,
  insurerUpdateSchema,
  membershipSchema,
  reviewSchema,
  specialtyCreateSchema,
  specialtyUpdateSchema,
  userStatusSchema,
  verificationSchema,
} from "./schemas";
import {
  addClinicAdministrator,
  removeClinicAdministrator,
  setUserStatus,
  type UserFailure,
} from "./users-service";
import {
  setClinicVerification,
  setDoctorVerification,
  type VerificationFailure,
} from "./verification-service";

const forbidden = failure("forbidden");

function refresh(): void {
  revalidatePath("/", "layout");
}

const verificationCodes: Record<VerificationFailure, "notFound" | "unchanged" | "noteRequired"> = {
  not_found: "notFound",
  unchanged: "unchanged",
  note_required: "noteRequired",
};

const userCodes: Record<
  UserFailure,
  "notFound" | "selfAction" | "adminProtected" | "alreadyMember" | "notMember" | "unchanged"
> = {
  not_found: "notFound",
  self_action: "selfAction",
  admin_protected: "adminProtected",
  already_member: "alreadyMember",
  not_member: "notMember",
  clinic_not_found: "notFound",
  unchanged: "unchanged",
};

async function verificationAction(
  kind: "clinic" | "doctor",
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(verificationSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const input = { adminId: admin.id, ...parsed.data };
  const result =
    kind === "clinic" ? await setClinicVerification(input) : await setDoctorVerification(input);
  if (!result.ok) {
    return failure(
      verificationCodes[result.reason],
      result.reason === "note_required" ? { note: "noteRequired" } : {},
    );
  }
  after(() =>
    notifyVerificationDecision({
      kind,
      resourceId: parsed.data.id,
      status: parsed.data.status,
      note: parsed.data.note,
    }),
  );
  refresh();
  return success("verificationSaved");
}

export async function setClinicVerificationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return verificationAction("clinic", formData);
}

export async function setDoctorVerificationAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return verificationAction("doctor", formData);
}

export async function setUserStatusAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(userStatusSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await setUserStatus({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure(userCodes[result.reason]);
  }
  refresh();
  return success("userStatusSaved");
}

export async function addClinicAdministratorAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(membershipSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await addClinicAdministrator({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure(userCodes[result.reason]);
  }
  refresh();
  return success("membershipAdded");
}

export async function removeClinicAdministratorAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(membershipSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await removeClinicAdministrator({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure(userCodes[result.reason]);
  }
  refresh();
  return success("membershipRemoved");
}

export async function createSpecialtyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(specialtyCreateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const { slug, nameEn, nameLv, nameLt, nameEt, sortOrder } = parsed.data;
  const result = await createSpecialty({
    adminId: admin.id,
    slug,
    names: { en: nameEn, lv: nameLv, lt: nameLt, et: nameEt },
    sortOrder,
  });
  if (!result.ok) {
    return failure("slugTaken", { slug: "slugTaken" });
  }
  refresh();
  return success("specialtyCreated");
}

export async function updateSpecialtyAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(specialtyUpdateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const { id, nameEn, nameLv, nameLt, nameEt, sortOrder } = parsed.data;
  const result = await updateSpecialty({
    adminId: admin.id,
    id,
    names: { en: nameEn, lv: nameLv, lt: nameLt, et: nameEt },
    sortOrder,
  });
  if (!result.ok) {
    return failure("notFound");
  }
  refresh();
  return success("specialtySaved");
}

export async function createCityAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(cityCreateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await createCity({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure("slugTaken", { slug: "slugTaken" });
  }
  refresh();
  return success("cityCreated");
}

export async function updateCityAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(cityUpdateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await updateCity({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure("notFound");
  }
  refresh();
  return success("citySaved");
}

export async function moderateReviewAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(reviewSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("invalid");
  }
  const result = await moderateReview({
    adminId: admin.id,
    reviewId: parsed.data.id,
    status: parsed.data.status,
  });
  if (!result.ok) {
    return failure(result.reason === "unchanged" ? "unchanged" : "notFound");
  }
  refresh();
  return success("reviewModerated");
}

export async function createInsurerAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(insurerCreateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await createInsurer({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure("slugTaken", { slug: "slugTaken" });
  }
  refresh();
  return success("insurerCreated");
}

export async function updateInsurerAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await authorizeAdmin();
  if (!admin) {
    return forbidden;
  }
  const parsed = parseForm(insurerUpdateSchema, formValues(formData));
  if (!parsed.ok) {
    return failure("validationFailed", parsed.fields);
  }
  const result = await updateInsurer({ adminId: admin.id, ...parsed.data });
  if (!result.ok) {
    return failure("notFound");
  }
  refresh();
  return success("insurerSaved");
}
