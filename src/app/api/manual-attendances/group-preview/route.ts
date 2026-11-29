import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockGroupPreview } from "@/lib/mock/mobile/manual-attendance-mock";

/** GET /api/manual-attendances/group-preview?work_group_id=&date= -> GET /manual-attendances/group-preview — tabel Per Regu. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(mockGroupPreview(params.get("work_group_id") ?? "", params.get("date") ?? ""));
  }

  return forward(request, "/manual-attendances/group-preview");
}
