import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockListRequests } from "@/lib/mock/mobile/request-mock";

/** GET /api/self-service-requests?type=&status=&sub_unit_id=&period=&search=&page=&per_page= -> GET /self-service-requests */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    const text = (key: string) => params.get(key) ?? "";
    return toNextResponse(
      mockListRequests({
        type: text("type"),
        status: text("status"),
        sub_unit_id: text("sub_unit_id"),
        period: text("period"),
        search: text("search"),
        page: Number(text("page")) || 1,
        per_page: Number(text("per_page")) || 20,
      }),
    );
  }

  return forward(request, "/self-service-requests");
}
