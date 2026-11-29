import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockOvertimeRecapSummary, recapQueryFromParams } from "@/lib/mock/mobile/overtime-recap-mock";

/**
 * GET /api/overtime-recap/summary?date_from=&date_to=&sub_unit_id=&employment_status=&division_id=
 * -> GET /overtime-recap/summary — 4 kartu, biaya per subunit & per minggu, pembanding bulan lalu.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockOvertimeRecapSummary(recapQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/overtime-recap/summary");
}
