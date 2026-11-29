import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockListOvertime, overtimeQueryFromParams } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * GET /api/overtime-requests?date_from=&date_to=&sub_unit_id=&work_group_id=&search=&status[]=&...&sort=&page=&per_page=
 * -> GET /overtime-requests — satu halaman Approval Lembur (Bagian C + Tambahan C).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListOvertime(overtimeQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/overtime-requests");
}
