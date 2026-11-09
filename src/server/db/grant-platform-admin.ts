import { eq } from "drizzle-orm";
import { recordAudit } from "@/server/audit/audit";
import { getDatabase, getPool } from "./client";
import { user } from "./schema";

async function grantPlatformAdmin(email: string): Promise<void> {
  await getDatabase().transaction(async (transaction) => {
    const [account] = await transaction.select().from(user).where(eq(user.email, email));
    if (!account) {
      throw new Error("No account exists for that email. Register it first.");
    }
    if (!account.emailVerified) {
      throw new Error("The account email is not verified yet.");
    }
    await transaction.update(user).set({ role: "platform_admin" }).where(eq(user.id, account.id));
    await recordAudit(transaction, {
      actorId: null,
      action: "user.role_granted",
      resourceType: "user",
      resourceId: account.id,
      metadata: { role: "platform_admin", via: "command" },
    });
  });
}

const [email] = process.argv.slice(2);

if (!email) {
  process.stderr.write("Usage: pnpm admin:grant <email>\n");
  process.exitCode = 1;
} else {
  grantPlatformAdmin(email)
    .then(() => getPool().end())
    .catch(async (error: unknown) => {
      process.exitCode = 1;
      await getPool().end();
      process.stderr.write(`${error instanceof Error ? error.message : "Grant failed"}\n`);
    });
}
