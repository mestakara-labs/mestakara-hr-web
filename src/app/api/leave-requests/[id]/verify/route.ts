import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockVerifyRequest } from "@/lib/mock/mobile/request-mock";

/** POST /api/leave-requests/{id}/verify -> POST /leave-requests/{id}/verify — { note }. */
export async function POST(request: NextRequest, context: RouteContext<"/api/leave-requests/[id]/verify">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { note?: string };
    return toNextResponse(mockVerifyRequest(id, body.note ?? "", await currentMockActor()));
  }

  return forward(request, `/leave-requests/${id}/verify`);
}
