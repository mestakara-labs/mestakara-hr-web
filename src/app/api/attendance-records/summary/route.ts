import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockAttendanceRecordSummary, recordQueryFromParams } from "@/lib/mock/mobile/attendance-record-mock";

/**
 * GET /api/attendance-records/summary?date_from=&date_to=&sub_unit_id=&work_group_id=
 * -> GET /attendance-records/summary — 4 kartu, kehadiran per subunit, 3 peringkat (Bagian E1).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockAttendanceRecordSummary(recordQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/attendance-records/summary");
}
