export const formCodes = [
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
  "noteRequired",
  "noteLong",
  "slugInvalid",
  "slugTaken",
  "coordinateInvalid",
  "sortOrderInvalid",
  "selfAction",
  "adminProtected",
  "alreadyMember",
  "notMember",
  "unchanged",
  "verificationSaved",
  "userStatusSaved",
  "membershipAdded",
  "membershipRemoved",
  "specialtyCreated",
  "specialtySaved",
  "cityCreated",
  "citySaved",
  "reviewModerated",
  "preferencesSaved",
  "notificationsRead",
  "reviewSubmitted",
  "alreadyReviewed",
  "notEligible",
  "ratingInvalid",
  "reviewLong",
  "insurersSaved",
  "insurerCreated",
  "insurerSaved",
] as const;

export type FormCode = (typeof formCodes)[number];

export type FieldErrors = Partial<Record<string, FormCode>>;

export type ActionState =
  | { status: "idle" }
  | { status: "success"; code: FormCode; count?: number }
  | { status: "error"; code: FormCode; fields: FieldErrors };

export const idleState: ActionState = { status: "idle" };

export function failure(code: FormCode, fields: FieldErrors = {}): ActionState {
  return { status: "error", code, fields };
}

export function success(code: FormCode, count?: number): ActionState {
  return count === undefined ? { status: "success", code } : { status: "success", code, count };
}
