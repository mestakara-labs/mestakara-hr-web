import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGetRequest } from "@/lib/mock/mobile/request-mock";

/** GET /api/self-service-requests/{id} -> GET /self-service-requests/{id} — detail pengajuan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/self-service-requests/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetRequest(id));
  }

  return forward(request, `/self-service-requests/${id}`);
}
