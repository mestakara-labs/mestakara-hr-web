import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGetRequest } from "@/lib/mock/mobile/request-mock";

/** GET /api/leave-requests/{id} -> GET /leave-requests/{id} — detail pengajuan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/leave-requests/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetRequest(id));
  }

  return forward(request, `/leave-requests/${id}`);
}
