import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import type { AttendanceFlag } from "@/features/absen-bertanda/domain/flagged-attendance";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockListFlagged } from "@/lib/mock/mobile/flagged-mock";

/**
 * GET /api/flagged-attendances?period=&flags[]=&review_status=&sub_unit_id=&work_group_id=&search=&page=&per_page=
 * -> GET /flagged-attendances — satu halaman absen bertanda (absen-bertanda.tinjau).
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    const text = (key: string) => params.get(key) ?? "";
    return toNextResponse(
      mockListFlagged(
        {
          period: text("period"),
          flags: params.getAll("flags[]") as AttendanceFlag[],
          review_status: text("review_status"),
          sub_unit_id: text("sub_unit_id"),
          work_group_id: text("work_group_id"),
          search: text("search"),
          page: Number(text("page")) || 1,
          per_page: Number(text("per_page")) || 25,
        },
        await currentMockSubUnitId(),
      ),
    );
  }

  return forward(request, "/flagged-attendances");
}
