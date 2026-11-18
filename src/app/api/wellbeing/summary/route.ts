import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockWellbeingSummary } from "@/lib/mock/mobile/wellbeing-mock";

/** GET /api/wellbeing/summary?from=&to=&sub_unit_id=&event_type= -> GET /wellbeing/summary (mood.lihat). */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(
      mockWellbeingSummary({
        from: params.get("from") ?? "",
        to: params.get("to") ?? "",
        sub_unit_id: params.get("sub_unit_id") ?? "",
        event_type: params.get("event_type") ?? "all",
      }),
    );
  }

  return forward(request, "/wellbeing/summary");
}
