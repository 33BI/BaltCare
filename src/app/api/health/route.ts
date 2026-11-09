import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDatabase } from "@/server/db/client";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    await getDatabase().execute(sql`select 1`);
    return NextResponse.json({ status: "ok", database: "up" }, { headers: noStore });
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "down" },
      { status: 503, headers: noStore },
    );
  }
}
