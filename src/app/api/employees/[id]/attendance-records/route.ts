import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockEmployeeRecords } from "@/lib/mock/mobile/employee-attendance-mock";

/**
 * GET /api/employees/{id}/attendance-records?date_from=&date_to=
 * -> GET /employees/{id}/attendance-records — Daftar Kehadiran satu karyawan { summary, items } (maks. 92 hari, Bagian F).
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/attendance-records">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(mockEmployeeRecords(id, params.get("date_from") ?? "", params.get("date_to") ?? "", await currentMockSubUnitId()));
  }

  return forward(request, `/employees/${id}/attendance-records`);
}
