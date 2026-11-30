import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { mockExportConversion } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

// Excel template Daftar Hadir hanya dibuat backend: di mode mock membalas 501 (lihat backendOnly).

/** GET /api/fingerprint-conversions/{id}/export -> GET /fingerprint-conversions/{id}/export — FILE Excel hasil konversi (template Daftar Hadir). */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/export">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockExportConversion());
  }

  return forwardFile(request, `/fingerprint-conversions/${id}/export`);
}
