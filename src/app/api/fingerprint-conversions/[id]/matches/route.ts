import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockConversionMatches } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions/{id}/matches -> GET /fingerprint-conversions/{id}/matches — hasil pencocokan semua ID mesin. */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/matches">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(await mockConversionMatches(id));
  }

  return forward(request, `/fingerprint-conversions/${id}/matches`);
}
