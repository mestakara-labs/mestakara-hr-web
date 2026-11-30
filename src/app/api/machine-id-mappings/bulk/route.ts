import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockSaveMappings } from "@/lib/mock/attendance/machine-id-mapping-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** POST /api/machine-id-mappings/bulk -> POST /machine-id-mappings/bulk — simpan banyak pemetaan sekaligus (langkah Cocokkan Karyawan). */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    return toNextResponse(await mockSaveMappings(await request.json()));
  }

  return forward(request, "/machine-id-mappings/bulk");
}
