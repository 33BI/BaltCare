import { z } from "zod";
import { countryCodes } from "@/lib/countries";
import type { FormCode } from "@/lib/form-state";

const text = (minimum: number, maximum: number, code: FormCode) =>
  z.string().trim().min(minimum, { error: code }).max(maximum, { error: code });

const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: "slugInvalid" })
  .min(2, { error: "slugInvalid" })
  .max(50, { error: "slugInvalid" });

const uuid = z.uuid({ error: "selectionInvalid" });

const userId = z
  .string()
  .min(1, { error: "selectionInvalid" })
  .max(100, { error: "selectionInvalid" });

const coordinate = (limit: number) =>
  z.coerce
    .number({ error: "coordinateInvalid" })
    .min(-limit, { error: "coordinateInvalid" })
    .max(limit, { error: "coordinateInvalid" });

const sortOrder = z.coerce
  .number({ error: "sortOrderInvalid" })
  .int({ error: "sortOrderInvalid" })
  .min(0, { error: "sortOrderInvalid" })
  .max(1000, { error: "sortOrderInvalid" });

const names = {
  nameEn: text(2, 100, "nameLength"),
  nameLv: text(2, 100, "nameLength"),
  nameLt: text(2, 100, "nameLength"),
  nameEt: text(2, 100, "nameLength"),
};

export const verificationSchema = z.object({
  id: uuid,
  status: z.enum(["pending", "verified", "rejected"], { error: "selectionInvalid" }),
  note: z.string().trim().max(500, { error: "noteLong" }),
});

export const userStatusSchema = z.object({
  userId,
  status: z.enum(["active", "suspended"], { error: "selectionInvalid" }),
});

export const membershipSchema = z.object({ userId, clinicId: uuid });

export const specialtyCreateSchema = z.object({ slug, ...names, sortOrder });

export const specialtyUpdateSchema = z.object({ id: uuid, ...names, sortOrder });

const optionalCountry = z
  .union([z.literal(""), z.enum(countryCodes)], { error: "selectionInvalid" })
  .transform((value) => (value === "" ? null : value));

export const insurerCreateSchema = z.object({
  slug,
  name: text(2, 100, "nameLength"),
  countryCode: optionalCountry,
});

export const insurerUpdateSchema = z.object({
  id: uuid,
  name: text(2, 100, "nameLength"),
  countryCode: optionalCountry,
  isActive: z.preprocess((value) => value === "on", z.boolean()),
});

export const cityCreateSchema = z.object({
  countryCode: z.enum(countryCodes, { error: "selectionInvalid" }),
  slug,
  name: text(2, 100, "nameLength"),
  latitude: coordinate(90),
  longitude: coordinate(180),
});

export const cityUpdateSchema = z.object({
  id: uuid,
  name: text(2, 100, "nameLength"),
  latitude: coordinate(90),
  longitude: coordinate(180),
});

export const reviewSchema = z.object({
  id: uuid,
  status: z.enum(["approved", "rejected"], { error: "selectionInvalid" }),
});
