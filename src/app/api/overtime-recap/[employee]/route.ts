import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockSubUnitId } from "@/lib/mock/mock-scope";
import { mockOvertimeRecapEmployee } from "@/lib/mock/mobile/overtime-recap-mock";

/**
 * GET /api/overtime-recap/{employee}?date_from=&date_to=
 * -> GET /overtime-recap/{employee} — lembur disetujui satu karyawan per tanggal + lembur yang masih menunggu.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/overtime-recap/[employee]">) {
  const { employee } = await context.params;

  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(mockOvertimeRecapEmployee(employee, params.get("date_from") ?? "", params.get("date_to") ?? "", await currentMockSubUnitId()));
  }

  return forward(request, `/overtime-recap/${employee}`);
}
