import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { getEnvironment } from "@/lib/env";
import { getDatabase } from "@/server/db/client";
import {
  account,
  patientProfiles,
  rateLimit,
  session,
  twoFactor as twoFactorTable,
  user,
  verification,
} from "@/server/db/schema";
import { deliverAccountEmail } from "@/features/notifications/notification-service";
import { sendAuthEmail } from "@/server/email/auth-emails";

const sevenDays = 60 * 60 * 24 * 7;
const oneDay = 60 * 60 * 24;

function dispatchEmail(userId: string, input: Parameters<typeof sendAuthEmail>[0]): void {
  const type = input.kind === "verify" ? "account_verification" : "password_reset";
  void deliverAccountEmail(userId, type, () => sendAuthEmail(input)).catch(() => undefined);
}

function readPreferredLanguage(recipient: object): string {
  return "preferredLanguage" in recipient && typeof recipient.preferredLanguage === "string"
    ? recipient.preferredLanguage
    : "en";
}

function createAuth() {
  const environment = getEnvironment();
  const database = getDatabase();

  return betterAuth({
    baseURL: environment.NEXT_PUBLIC_APP_URL,
    secret: environment.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: { user, session, account, verification, rateLimit, twoFactor: twoFactorTable },
    }),
    user: {
      additionalFields: {
        phone: { type: "string", required: false, input: true },
        preferredLanguage: { type: "string", required: false, input: true, defaultValue: "en" },
        country: { type: "string", required: false, input: true },
        role: { type: "string", required: false, input: false, defaultValue: "patient" },
        status: { type: "string", required: false, input: false, defaultValue: "active" },
      },
      deleteUser: { enabled: true },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user: recipient, url }) => {
        dispatchEmail(recipient.id, {
          kind: "reset",
          to: recipient.email,
          name: recipient.name,
          url,
          preferredLanguage: readPreferredLanguage(recipient),
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user: recipient, url }) => {
        dispatchEmail(recipient.id, {
          kind: "verify",
          to: recipient.email,
          name: recipient.name,
          url,
          preferredLanguage: readPreferredLanguage(recipient),
        });
      },
    },
    session: { expiresIn: sevenDays, updateAge: oneDay },
    rateLimit: {
      enabled: environment.AUTH_RATE_LIMIT_ENABLED,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (created) => {
            await database
              .insert(patientProfiles)
              .values({ userId: created.id })
              .onConflictDoNothing();
          },
        },
      },
      session: {
        create: {
          before: async (pending) => {
            const [owner] = await database
              .select({ status: user.status })
              .from(user)
              .where(eq(user.id, pending.userId))
              .limit(1);
            if (owner?.status === "suspended") {
              throw new APIError("FORBIDDEN", {
                message: "Account suspended",
                code: "ACCOUNT_SUSPENDED",
              });
            }
          },
        },
      },
    },
    plugins: [twoFactor({ issuer: "BaltCare" }), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let cachedAuth: Auth | undefined;

export function getAuth(): Auth {
  cachedAuth ??= createAuth();
  return cachedAuth;
}
