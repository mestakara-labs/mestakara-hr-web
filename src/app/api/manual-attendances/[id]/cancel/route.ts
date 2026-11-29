import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockCancelManual } from "@/lib/mock/mobile/manual-attendance-mock";

/** POST /api/manual-attendances/{id}/cancel { reason } -> POST /manual-attendances/{id}/cancel — batalkan absen manual. */
export async function POST(request: NextRequest, context: RouteContext<"/api/manual-attendances/[id]/cancel">) {
  const { id } = await context.params;
  if (isMockMode()) {
    const body = (await request.json().catch(() => ({}))) as { reason?: string };
    return toNextResponse(mockCancelManual(id, body.reason ?? "", await currentMockActor()));
  }

  return forward(request, `/manual-attendances/${id}/cancel`);
}
