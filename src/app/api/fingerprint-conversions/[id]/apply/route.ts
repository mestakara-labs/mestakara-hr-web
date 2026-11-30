import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockApplyConversion } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** POST /api/fingerprint-conversions/{id}/apply -> POST /fingerprint-conversions/{id}/apply — terapkan ke Daftar Hadir. */
export async function POST(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/apply">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockApplyConversion(id));
  }

  return forward(request, `/fingerprint-conversions/${id}/apply`);
}
