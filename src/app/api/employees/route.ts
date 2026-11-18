import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { mockCreateEmployee, mockListEmployees } from "@/lib/mock/employee-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { scopeToSubUnit } from "@/lib/mock/mock-scope";

/**
 * GET /api/employees?period=YYYY-MM -> GET /employees — daftar semua karyawan.
 * `period` (opsional) = Periode Data: status, jabatan, dan masa kerja dihitung pada periode itu.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    // Data mock bisa berubah (tambah / ubah / hapus), jadi jangan dibuat statis saat build.
    await connection();
    // Admin Sub Unit: hanya karyawan yang punya jabatan aktif di sub unitnya.
    const result = mockListEmployees(request.nextUrl.searchParams.get("period"));
    return toNextResponse(
      await scopeToSubUnit(result, (employee) => employee.active_positions.map((position) => position.sub_unit.id)),
    );
  }

  return forward(request, "/employees");
}

/**
 * POST /api/employees -> POST /employees — tambah karyawan.
 * Dikirim sebagai multipart/form-data karena ada file (foto & dokumen dasar penambahan).
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(await mockCreateEmployee(await request.formData()));
  }

  return forward(request, "/employees");
}
