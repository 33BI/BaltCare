type RequestInfo = { path: string; method: string };
type ErrorContext = { routePath: string; routeType: string };

export function describeRequestError(
  error: unknown,
  request: RequestInfo,
  context: ErrorContext,
): string {
  const name = error instanceof Error ? error.name : "NonError";
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? String(error.digest)
      : undefined;
  return JSON.stringify({
    level: "error",
    event: "request_error",
    method: request.method,
    path: request.path.split("?")[0] ?? "",
    route: context.routePath,
    routeType: context.routeType,
    errorName: name,
    digest,
  });
}
