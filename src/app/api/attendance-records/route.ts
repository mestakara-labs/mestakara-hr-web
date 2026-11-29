import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockListAttendanceRecords, recordQueryFromParams } from "@/lib/mock/mobile/attendance-record-mock";

/**
 * GET /api/attendance-records?date_from=&date_to=&sub_unit_id=&work_group_id=&search=&position_title[]=&...&sort=&page=&per_page=
 * -> GET /attendance-records — satu halaman Rekap Daftar Hadir (rekap-hadir.lihat). Kontrak: prompt backend desain v2, Bagian E1.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListAttendanceRecords(recordQueryFromParams(request.nextUrl.searchParams), await currentMockSubUnitId()));
  }

  return forward(request, "/attendance-records");
}
