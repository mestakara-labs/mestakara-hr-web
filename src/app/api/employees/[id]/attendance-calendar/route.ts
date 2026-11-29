import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockAttendanceCalendar } from "@/lib/mock/mobile/employee-attendance-mock";
import { todayText } from "@/lib/mock/schedule-store";

/**
 * GET /api/employees/{id}/attendance-calendar?month=YYYY-MM
 * -> GET /employees/{id}/attendance-calendar — kalender kehadiran satu bulan + kartu karyawan (Bagian F).
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/attendance-calendar">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    const month = request.nextUrl.searchParams.get("month") || todayText().slice(0, 7);
    return toNextResponse(mockAttendanceCalendar(id, month, await currentMockSubUnitId()));
  }

  return forward(request, `/employees/${id}/attendance-calendar`);
}
