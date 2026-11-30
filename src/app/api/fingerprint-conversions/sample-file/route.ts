import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { mockConversionSampleFile } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { toFileResponse } from "@/lib/mock/attendance/mock-file-response";
import { isMockMode } from "@/lib/mock/auth-mock";

/** GET /api/fingerprint-conversions/sample-file -> GET /fingerprint-conversions/sample-file — FILE contoh ekspor mesin ("Daftar Catatan"). */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    return toFileResponse(mockConversionSampleFile());
  }

  return forwardFile(request, "/fingerprint-conversions/sample-file");
}
