import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockListOvertimeRecap, recapQueryFromParams } from "@/lib/mock/mobile/overtime-recap-mock";

/**
 * GET /api/overtime-recap?date_from=&date_to=&sub_unit_id=&employment_status=&division_id=&search=&...[]=&sort=&page=&per_page=
 * -> GET /overtime-recap — rekap lembur disetujui per karyawan + meta.totals (Bagian D + Tambahan D).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListOvertimeRecap(recapQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/overtime-recap");
}
