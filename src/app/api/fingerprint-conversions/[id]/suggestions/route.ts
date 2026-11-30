import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockConversionSuggestions } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/fingerprint-conversions/{id}/suggestions -> GET /fingerprint-conversions/{id}/suggestions — saran karyawan `?machine_id=&search=`. */
export async function GET(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/suggestions">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(await mockConversionSuggestions(id, params.get("machine_id") ?? "", params.get("search") ?? ""));
  }

  return forward(request, `/fingerprint-conversions/${id}/suggestions`);
}
