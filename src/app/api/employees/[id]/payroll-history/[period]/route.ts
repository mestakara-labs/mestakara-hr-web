import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { backendOnly, toNextResponse } from "@/lib/mock/mock-response";

// Data upah tidak punya versi mock: di mode mock membalas 501 (lihat backendOnly).

/** GET /api/employees/{id}/payroll-history/{period} -> rincian upah satu periode (404 bila tidak ada di Daftar Upah). */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/payroll-history/[period]">) {
  const { id, period } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(backendOnly());
  }

  return forward(request, `/employees/${id}/payroll-history/${period}`);
}
