import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/overtime-recap/{employee}/export?date_from=&date_to=&format=pdf|xlsx
 * -> GET /overtime-recap/{employee}/export — FILE rincian lembur satu karyawan (Tambahan D).
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/overtime-recap/[employee]/export">) {
  const { employee } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(501, "Ekspor hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, `/overtime-recap/${employee}/export`);
}
