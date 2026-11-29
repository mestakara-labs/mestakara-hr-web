import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/**
 * GET /api/mobile-accounts/export -> GET /mobile-accounts/export
 * — FILE EXCEL (.xlsx) daftar Akun & Perangkat (tombol "Ekspor" di halaman Akun & Perangkat).
 *
 * Isi, format, dan nama file disusun SELURUHNYA oleh backend (Admin Sub Unit: karyawan sub unitnya saja);
 * di sini file hanya diteruskan apa adanya.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    // Jangan dibuat statis saat build: jawaban ini bergantung pada mode yang sedang dipakai.
    await connection();
    return toNextResponse(failure(501, "Ekspor Excel hanya tersedia saat tersambung ke backend."));
  }

  return forwardFile(request, "/mobile-accounts/export");
}
