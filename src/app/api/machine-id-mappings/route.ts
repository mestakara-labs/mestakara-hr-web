import { connection, NextRequest } from "next/server";

import type { MappingFilter } from "@/features/konversi-finger-print";
import { forward } from "@/lib/api-client";
import { mockListMappings } from "@/lib/mock/attendance/machine-id-mapping-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/machine-id-mappings -> GET /machine-id-mappings — daftar pemetaan `?filter=manual|auto|all&search=&page=`. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(
      await mockListMappings({
        filter: (params.get("filter") ?? "manual") as MappingFilter,
        search: params.get("search") ?? "",
        page: Number(params.get("page")) || 1,
      }),
    );
  }

  return forward(request, "/machine-id-mappings");
}
