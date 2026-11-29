import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockCreateActivation, mockListActivations } from "@/lib/mock/activation-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { mockCurrentUserName } from "@/lib/mock/current-user";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/employee-additions -> GET /employee-additions — daftar usulan penambahan karyawan. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    // Data mock bisa berubah, jadi jangan dibuat statis saat build.
    await connection();
    return toNextResponse(mockListActivations());
  }

  return forward(request, "/employee-additions");
}

/**
 * POST /api/employee-additions -> POST /employee-additions — buat usulan penambahan.
 * Dikirim sebagai multipart/form-data karena bisa berisi file dokumen.
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(await mockCreateActivation(await request.formData(), await mockCurrentUserName()));
  }

  return forward(request, "/employee-additions");
}
