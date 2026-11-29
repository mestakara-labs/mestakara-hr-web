import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockAttendanceDay } from "@/lib/mock/mobile/employee-attendance-mock";

/**
 * GET /api/employees/{id}/attendance-records/{date}
 * -> GET /employees/{id}/attendance-records/{date} — detail absen satu tanggal; 404 bila tidak ada absen (Bagian F).
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/attendance-records/[date]">) {
  const { id, date } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockAttendanceDay(id, date, await currentMockSubUnitId()));
  }

  return forward(request, `/employees/${id}/attendance-records/${date}`);
}
