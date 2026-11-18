import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockVerifyRequest } from "@/lib/mock/mobile/request-mock";

/** POST /api/self-service-requests/{id}/verify -> POST /self-service-requests/{id}/verify — { note }. */
export async function POST(request: NextRequest, context: RouteContext<"/api/self-service-requests/[id]/verify">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { note?: string };
    return toNextResponse(mockVerifyRequest(id, body.note ?? "", await currentMockActor()));
  }

  return forward(request, `/self-service-requests/${id}/verify`);
}
