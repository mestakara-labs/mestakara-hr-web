import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/overtime-requests/export?(query sama dengan daftar, tanpa halaman) -> GET /overtime-requests/export
 * — FILE EXCEL Approval Lembur 26 kolom (Tambahan C). Isi & nama file disusun backend; di sini hanya diteruskan.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(501, "Ekspor Excel hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, "/overtime-requests/export");
}
