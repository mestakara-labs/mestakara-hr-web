import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/overtime-recap/export?(query daftar)&format=xlsx|pdf&layout=per_employee|per_date&include_summary=1
 * -> GET /overtime-recap/export — FILE rekap lembur. Isi & nama file disusun backend; di sini hanya diteruskan.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(501, "Ekspor hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, "/overtime-recap/export");
}
