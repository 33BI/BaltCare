const safePathPattern = /^\/(?!\/)[A-Za-z0-9\-._~/?=&%]*$/;

export const defaultAuthenticatedPath = "/continue";

export function safeRedirectPath(candidate: string | null | undefined): string {
  if (!candidate || candidate.length > 300 || !safePathPattern.test(candidate)) {
    return defaultAuthenticatedPath;
  }
  return candidate;
}
