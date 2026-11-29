import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockListRequests, requestQueryFromParams } from "@/lib/mock/mobile/request-mock";

/**
 * GET /api/leave-requests?date_from=&date_to=&sub_unit_id=&work_group_id=&search=&type[]=&status[]=&...&sort=&page=&per_page=
 * -> GET /leave-requests — satu halaman Approval Izin/Cuti (tanpa lembur; Bagian B + Tambahan B).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListRequests(requestQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/leave-requests");
}
