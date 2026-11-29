import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { backendOnly, toNextResponse } from "@/lib/mock/mock-response";

// Data upah tidak punya versi mock: di mode mock membalas 501 (lihat backendOnly).

/** GET /api/employees/{id}/payroll-history?month_from=&month_to= -> riwayat upah per bulan + kartu karyawan (Bagian F + F2). */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/payroll-history">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(backendOnly());
  }

  return forward(request, `/employees/${id}/payroll-history`);
}
