import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockListAccountEmployeeOptions } from "@/lib/mock/user-account-mock";

/**
 * GET /api/admin-accounts/employee-options -> GET /admin-accounts/employee-options — semua karyawan aktif
 * untuk pilihan Karyawan (Tambah Akun) dan tabel Karyawan yang Dikelola.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockListAccountEmployeeOptions());
  }

  return forward(request, "/admin-accounts/employee-options");
}
