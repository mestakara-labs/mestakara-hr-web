import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockGetConversion } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions/{id} -> GET /fingerprint-conversions/{id} — detail konversi (pratinjau isi file, hasil penerapan). */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(await mockGetConversion(id));
  }

  return forward(request, `/fingerprint-conversions/${id}`);
}
