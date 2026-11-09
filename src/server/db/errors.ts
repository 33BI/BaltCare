export type DatabaseErrorDetails = { code?: string; constraint?: string };

export function readDatabaseError(error: unknown): DatabaseErrorDetails {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && typeof current === "object" && current !== null; depth += 1) {
    if ("code" in current && typeof current.code === "string") {
      return {
        code: current.code,
        ...("constraint" in current && typeof current.constraint === "string"
          ? { constraint: current.constraint }
          : {}),
      };
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return {};
}

export function isUniqueViolation(error: unknown): boolean {
  return readDatabaseError(error).code === "23505";
}
