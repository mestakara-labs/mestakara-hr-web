import { connection, NextRequest } from "next/server";

import { forwardFile } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { failure, toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/manual-attendances/{id}/attachment -> GET /manual-attendances/{id}/attachment — file lampiran bukti. */
export async function GET(request: NextRequest, context: RouteContext<"/api/manual-attendances/[id]/attachment">) {
  const { id } = await context.params;
  if (isMockMode()) {
    await connection();
    return toNextResponse(failure(404, "Mode mock tidak menyimpan isi lampiran."));
  }

  return forwardFile(request, `/manual-attendances/${id}/attachment`);
}
