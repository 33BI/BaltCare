import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { sendDueReminders } from "@/features/notifications/appointment-notifications";
import { getEnvironment } from "@/lib/env";

export const dynamic = "force-dynamic";

function isAuthorized(header: string | null, secret: string): boolean {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  const secret = getEnvironment().CRON_SECRET;
  if (!secret) {
    return new NextResponse(null, { status: 404 });
  }
  if (!isAuthorized(request.headers.get("authorization"), secret)) {
    return new NextResponse(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const result = await sendDueReminders(new Date());
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
