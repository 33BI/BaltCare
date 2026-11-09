import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getAppointment } from "@/features/booking/booking-service";
import { parseUuid } from "@/features/booking/params";
import { buildAppointmentEvent } from "@/features/calendar/appointment-event";
import { isLocale } from "@/i18n/routing";
import { buildIcs } from "@/lib/calendar";
import { getEnvironment } from "@/lib/env";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id: rawId } = await context.params;
  const id = parseUuid(rawId);
  const user = await getCurrentUser();
  if (!id || !user || user.role !== "patient") {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const appointment = await getAppointment(user.id, id);
  if (!appointment) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const requested = new URL(request.url).searchParams.get("locale") ?? "";
  const locale = isLocale(requested) ? requested : user.preferredLanguage;
  const t = await getTranslations({ locale, namespace: "Appointments.calendar" });
  const event = buildAppointmentEvent(appointment, {
    title: t("eventTitle", { doctor: appointment.doctor.displayName }),
    baseUrl: getEnvironment().NEXT_PUBLIC_APP_URL,
    locale,
  });

  return new NextResponse(buildIcs(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="baltcare-appointment.ics"',
      "Cache-Control": "no-store",
    },
  });
}
