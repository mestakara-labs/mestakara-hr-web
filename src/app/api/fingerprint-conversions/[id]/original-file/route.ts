import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { mockConversionOriginalFile } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { toFileResponse } from "@/lib/mock/attendance/mock-file-response";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions/{id}/original-file -> GET /fingerprint-conversions/{id}/original-file — FILE asli yang diunggah. */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/original-file">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    const result = await mockConversionOriginalFile(id);
    return "bytes" in result ? toFileResponse(result) : toNextResponse(result);
  }

  return forwardFile(request, `/fingerprint-conversions/${id}/original-file`);
}
