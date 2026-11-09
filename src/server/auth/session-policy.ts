export const adminSessionMaxAgeMs = 12 * 60 * 60 * 1000;

export function isAdminSessionExpired(createdAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - createdAt.getTime() > adminSessionMaxAgeMs;
}
