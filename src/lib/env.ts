import { z } from "zod";

const developmentSecretMarker = "development-only";

const environmentSchema = z
  .object({
    DATABASE_URL: z.url(),
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    BETTER_AUTH_SECRET: z.string().min(32),
    SMTP_URL: z.string().regex(/^smtps?:\/\//),
    EMAIL_FROM: z.string().min(3),
    AUTH_RATE_LIMIT_ENABLED: z.stringbool().default(true),
    CRON_SECRET: z.string().min(24).optional(),
    MAP_STYLE_URL: z.url().optional(),
    GOOGLE_MAPS_API_KEY: z.string().min(20).optional(),
  })
  .refine(
    (environment) =>
      environment.NODE_ENV !== "production" ||
      !environment.BETTER_AUTH_SECRET.includes(developmentSecretMarker),
    { path: ["BETTER_AUTH_SECRET"], message: "development secret in production" },
  );

export type Environment = z.infer<typeof environmentSchema>;

export function parseEnvironment(source: Record<string, string | undefined>): Environment {
  const result = environmentSchema.safeParse(source);

  if (!result.success) {
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Invalid environment configuration: ${fields.join(", ")}`);
  }

  return result.data;
}

let cachedEnvironment: Environment | undefined;

export function getEnvironment(): Environment {
  cachedEnvironment ??= parseEnvironment(process.env);
  return cachedEnvironment;
}
