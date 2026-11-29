import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockRejectRequest } from "@/lib/mock/mobile/request-mock";

/** POST /api/leave-requests/{id}/reject -> POST /leave-requests/{id}/reject — { reason_code, reason, note_for_employee }. */
export async function POST(request: NextRequest, context: RouteContext<"/api/leave-requests/[id]/reject">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockRejectRequest(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/leave-requests/${id}/reject`);
}
