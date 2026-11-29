import { NextRequest } from "next/server";

import type { RejectOvertimePayload } from "@/features/approval-lembur/domain/overtime-request";
import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockRejectOvertime } from "@/lib/mock/mobile/overtime-request-mock";

/** POST /api/overtime-requests/{id}/reject -> POST /overtime-requests/{id}/reject — { reason_code, reason, note_for_employee? }. */
export async function POST(request: NextRequest, context: RouteContext<"/api/overtime-requests/[id]/reject">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as RejectOvertimePayload;
    return toNextResponse(mockRejectOvertime(id, body, await currentMockActor()));
  }

  return forward(request, `/overtime-requests/${id}/reject`);
}
