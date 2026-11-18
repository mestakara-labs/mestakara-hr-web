import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockVerifyBulk } from "@/lib/mock/mobile/request-mock";

/** POST /api/self-service-requests/verify-bulk -> POST /self-service-requests/verify-bulk — { ids }. */
export async function POST(request: NextRequest) {
  if (isMockMode()) {
    const body = (await request.json()) as { ids: string[] };
    return toNextResponse(mockVerifyBulk(body.ids, await currentMockActor()));
  }

  return forward(request, "/self-service-requests/verify-bulk");
}
