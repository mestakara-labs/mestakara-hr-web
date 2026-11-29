import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/payslips/{period}/{employee}/pdf -> GET /payslips/{period}/{employee}/pdf — PDF slip satu karyawan untuk web admin
 * (Tambahan I2). Isi & nama file disusun backend; di sini hanya diteruskan.
 */
export async function GET(request: NextRequest, context: RouteContext<"/api/payslips/[period]/[employee]/pdf">) {
  const { period, employee } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(501, "Unduh PDF slip hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, `/payslips/${period}/${employee}/pdf`);
}
