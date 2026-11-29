import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { backendOnly, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/employees/{id}/payroll-history/export?month_from=&month_to=&format=xlsx
 * -> FILE Excel riwayat upah satu karyawan (Tambahan F2). Isi & nama file disusun backend.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/payroll-history/export">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(backendOnly());
  }

  return forwardFile(request, `/employees/${id}/payroll-history/export`);
}
