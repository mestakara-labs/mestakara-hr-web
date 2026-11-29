import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGetOvertime } from "@/lib/mock/mobile/overtime-request-mock";

/** GET /api/overtime-requests/{id} -> GET /overtime-requests/{id} — item + calculation + timeline + adjustment + reject. */
export async function GET(request: NextRequest, context: RouteContext<"/api/overtime-requests/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetOvertime(id));
  }

  return forward(request, `/overtime-requests/${id}`);
}
