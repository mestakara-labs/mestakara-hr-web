import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockGetConversionSettings, mockUpdateConversionSettings } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversion-settings -> GET /fingerprint-conversion-settings — aturan konversi yang berlaku. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetConversionSettings());
  }

  return forward(request, "/fingerprint-conversion-settings");
}

/** PUT /api/fingerprint-conversion-settings -> PUT /fingerprint-conversion-settings — ubah aturan (scan dini hari ikut hari sebelumnya). */
export async function PUT(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(await mockUpdateConversionSettings(await request.json()));
  }

  return forward(request, "/fingerprint-conversion-settings");
}
