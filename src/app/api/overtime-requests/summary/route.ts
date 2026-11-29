import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockOvertimeSummary, overtimeQueryFromParams } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * GET /api/overtime-requests/summary?date_from=&date_to=&sub_unit_id=&work_group_id=
 * -> GET /overtime-requests/summary — kartu Lembur dan Biaya + 4 kartu peringkat biaya disetujui (+ adjusted).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockOvertimeSummary(overtimeQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/overtime-requests/summary");
}
