import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockCreateManual } from "@/lib/mock/mobile/manual-attendance-mock";

/**
 * POST /api/manual-attendances (multipart) -> POST /manual-attendances — simpan absen manual per karyawan / per regu
 * (absen-manual.kelola). 201 bila ada yang dibuat, 200 bila semua dilewati. Kontrak: prompt backend desain v2, Bagian E3.
 */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(mockCreateManual(await request.formData(), await currentMockActor()));
  }

  return forward(request, "/manual-attendances");
}
