import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockRequestSummary, requestQueryFromParams } from "@/lib/mock/mobile/request-mock";

/**
 * GET /api/leave-requests/summary?date_from=&date_to=&sub_unit_id=&work_group_id=
 * -> GET /leave-requests/summary — angka ringkasan + `flow` untuk kartu Alur Approval.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockRequestSummary(requestQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/leave-requests/summary");
}
