export const clinicCodes = [
  "required",
  "nameLength",
  "titleLength",
  "yearsInvalid",
  "biographyLong",
  "specialtyRequired",
  "languageRequired",
  "serviceNameLength",
  "durationInvalid",
  "priceInvalid",
  "selectionInvalid",
  "timeInvalid",
  "timeOrder",
  "dateTimeInvalid",
  "rangeOrder",
  "addressLength",
  "phoneInvalid",
  "emailInvalid",
  "invalid",
  "validationFailed",
  "forbidden",
  "generic",
  "notFound",
  "shared",
  "duplicate",
  "overlap",
  "specialtyMismatch",
  "invalidSpecialty",
  "doctorNotFound",
  "tooEarly",
  "invalidTransition",
  "profileSaved",
  "doctorCreated",
  "doctorSaved",
  "serviceCreated",
  "serviceSaved",
  "ruleAdded",
  "ruleRemoved",
  "exceptionAdded",
  "exceptionAddedAffected",
  "exceptionRemoved",
  "statusChanged",
] as const;

export type ClinicCode = (typeof clinicCodes)[number];

export type FieldErrors = Partial<Record<string, ClinicCode>>;

export type ActionState =
  | { status: "idle" }
  | { status: "success"; code: ClinicCode; count?: number }
  | { status: "error"; code: ClinicCode; fields: FieldErrors };

export const idleState: ActionState = { status: "idle" };

export function failure(code: ClinicCode, fields: FieldErrors = {}): ActionState {
  return { status: "error", code, fields };
}

export function success(code: ClinicCode, count?: number): ActionState {
  return count === undefined ? { status: "success", code } : { status: "success", code, count };
}
