import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/employees/{id}/attendance-records/export?date_from=&date_to= -> GET /employees/{id}/attendance-records/export
 * — FILE EXCEL Daftar Kehadiran satu karyawan (23 kolom seperti Rekap Daftar Hadir, maks. 92 hari).
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/employees/[id]/attendance-records/export">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(501, "Ekspor Excel hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, `/employees/${id}/attendance-records/export`);
}
