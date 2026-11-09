import { sendDueReminders } from "@/features/notifications/appointment-notifications";
import { getPool } from "@/server/db/client";

sendDueReminders(new Date())
  .then((result) => {
    process.stdout.write(`${JSON.stringify(result)}\n`);
    return getPool().end();
  })
  .catch(async (error: unknown) => {
    process.exitCode = 1;
    await getPool().end();
    throw error;
  });
