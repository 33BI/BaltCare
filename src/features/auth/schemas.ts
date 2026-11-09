import { z } from "zod";
import type en from "../../../messages/en.json";
import { locales } from "@/i18n/routing";
import { countryCodes } from "@/lib/countries";

z.config({ jitless: true });

export type ValidationKey = keyof (typeof en)["Validation"];
export type ValidationTranslator = (key: ValidationKey) => string;

export const minPasswordLength = 10;
export const maxPasswordLength = 128;

const phonePattern = /^\+?[0-9 ()-]{6,20}$/;
const slugPattern = /^[a-z0-9-]{1,60}$/;

function emailField(t: ValidationTranslator) {
  return z
    .string()
    .trim()
    .pipe(z.email({ error: t("emailInvalid") }));
}

function nameField(t: ValidationTranslator) {
  return z
    .string()
    .trim()
    .min(2, { error: t("nameMin") })
    .max(100, { error: t("nameMax") });
}

function newPasswordField(t: ValidationTranslator) {
  return z
    .string()
    .min(minPasswordLength, { error: t("passwordMin") })
    .max(maxPasswordLength, { error: t("passwordMax") });
}

export function createLoginSchema(t: ValidationTranslator) {
  return z.object({
    email: emailField(t),
    password: z.string().min(1, { error: t("required") }),
  });
}

export function createRegisterSchema(t: ValidationTranslator) {
  return z
    .object({
      name: nameField(t),
      email: emailField(t),
      password: newPasswordField(t),
      confirmPassword: z.string(),
      country: z.enum(countryCodes, { error: t("countryRequired") }),
    })
    .refine((values) => values.password === values.confirmPassword, {
      path: ["confirmPassword"],
      error: t("passwordMismatch"),
    });
}

export function createForgotPasswordSchema(t: ValidationTranslator) {
  return z.object({ email: emailField(t) });
}

export function createResetPasswordSchema(t: ValidationTranslator) {
  return z
    .object({ password: newPasswordField(t), confirmPassword: z.string() })
    .refine((values) => values.password === values.confirmPassword, {
      path: ["confirmPassword"],
      error: t("passwordMismatch"),
    });
}

export function createChangePasswordSchema(t: ValidationTranslator) {
  return z
    .object({
      currentPassword: z.string().min(1, { error: t("required") }),
      newPassword: newPasswordField(t),
      confirmPassword: z.string(),
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
      path: ["confirmPassword"],
      error: t("passwordMismatch"),
    });
}

export function createDeleteAccountSchema(t: ValidationTranslator) {
  return z.object({
    password: z.string().min(1, { error: t("required") }),
    confirmation: z.literal(true, { error: t("confirmationRequired") }),
  });
}

export function createProfileSchema(t: ValidationTranslator) {
  return z.object({
    name: nameField(t),
    phone: z
      .string()
      .trim()
      .refine((value) => value === "" || phonePattern.test(value), { error: t("phoneInvalid") }),
    preferredLanguage: z.enum(locales, { error: t("required") }),
    country: z.union([z.enum(countryCodes), z.literal("")]),
    preferredCity: z.union([z.string().regex(slugPattern), z.literal("")]),
  });
}

export type LoginValues = z.infer<ReturnType<typeof createLoginSchema>>;
export type RegisterValues = z.infer<ReturnType<typeof createRegisterSchema>>;
export type ForgotPasswordValues = z.infer<ReturnType<typeof createForgotPasswordSchema>>;
export type ResetPasswordValues = z.infer<ReturnType<typeof createResetPasswordSchema>>;
export type ChangePasswordValues = z.infer<ReturnType<typeof createChangePasswordSchema>>;
export type DeleteAccountValues = z.infer<ReturnType<typeof createDeleteAccountSchema>>;
export type ProfileValues = z.infer<ReturnType<typeof createProfileSchema>>;
