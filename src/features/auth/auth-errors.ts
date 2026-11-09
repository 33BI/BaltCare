export type AuthErrorKey =
  | "invalidCredentials"
  | "emailNotVerified"
  | "tooManyRequests"
  | "accountSuspended"
  | "invalidToken"
  | "invalidPassword"
  | "generic";

type AuthErrorLike = {
  code?: string | undefined;
  status: number;
};

export function toAuthErrorKey(error: AuthErrorLike): AuthErrorKey {
  if (error.status === 429) {
    return "tooManyRequests";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "invalidCredentials";
    case "EMAIL_NOT_VERIFIED":
      return "emailNotVerified";
    case "ACCOUNT_SUSPENDED":
      return "accountSuspended";
    case "INVALID_TOKEN":
      return "invalidToken";
    case "INVALID_PASSWORD":
      return "invalidPassword";
    default:
      return "generic";
  }
}
