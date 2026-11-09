import { eq } from "drizzle-orm";
import { recordAudit } from "@/server/audit/audit";
import { getDatabase, getPool } from "./client";
import { clinicMembers, clinics, user } from "./schema";

async function grantClinicAdmin(email: string, clinicSlug: string): Promise<void> {
  const database = getDatabase();

  await database.transaction(async (transaction) => {
    const [account] = await transaction.select().from(user).where(eq(user.email, email));
    if (!account) {
      throw new Error("No account exists for that email. Register it first.");
    }
    if (!account.emailVerified) {
      throw new Error("The account email is not verified yet.");
    }
    const [clinic] = await transaction.select().from(clinics).where(eq(clinics.slug, clinicSlug));
    if (!clinic) {
      throw new Error("No clinic exists with that slug.");
    }

    await transaction.update(user).set({ role: "clinic_admin" }).where(eq(user.id, account.id));
    await transaction
      .insert(clinicMembers)
      .values({ clinicId: clinic.id, userId: account.id, role: "admin" })
      .onConflictDoNothing();
    await recordAudit(transaction, {
      actorId: null,
      action: "clinic.administrator_added",
      resourceType: "clinic",
      resourceId: clinic.id,
      metadata: { userId: account.id, via: "command" },
    });
  });
}

const [email, clinicSlug] = process.argv.slice(2);

if (!email || !clinicSlug) {
  process.stderr.write("Usage: pnpm clinic:grant <email> <clinic-slug>\n");
  process.exitCode = 1;
} else {
  grantClinicAdmin(email, clinicSlug)
    .then(() => getPool().end())
    .catch(async (error: unknown) => {
      process.exitCode = 1;
      await getPool().end();
      process.stderr.write(`${error instanceof Error ? error.message : "Grant failed"}\n`);
    });
}
