import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGetManual } from "@/lib/mock/mobile/manual-attendance-mock";

/** GET /api/manual-attendances/{id} -> GET /manual-attendances/{id} — detail absen manual. */
export async function GET(request: NextRequest, context: RouteContext<"/api/manual-attendances/[id]">) {
  const { id } = await context.params;
  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetManual(id));
  }

  return forward(request, `/manual-attendances/${id}`);
}
