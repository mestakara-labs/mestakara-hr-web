import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockManualContext } from "@/lib/mock/mobile/manual-attendance-mock";

/** GET /api/manual-attendances/context?employee_id=&date= -> GET /manual-attendances/context — isi panel form Per Karyawan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(mockManualContext(params.get("employee_id") ?? "", params.get("date") ?? ""));
  }

  return forward(request, "/manual-attendances/context");
}
