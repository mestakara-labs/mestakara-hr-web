import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockCancelApplyConversion } from "@/lib/mock/attendance/fingerprint-conversion-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** POST /api/fingerprint-conversions/{id}/cancel-apply -> POST /fingerprint-conversions/{id}/cancel-apply — batalkan penerapan. */
export async function POST(request: NextRequest, context: RouteContext<"/api/fingerprint-conversions/[id]/cancel-apply">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockCancelApplyConversion(id));
  }

  return forward(request, `/fingerprint-conversions/${id}/cancel-apply`);
}
