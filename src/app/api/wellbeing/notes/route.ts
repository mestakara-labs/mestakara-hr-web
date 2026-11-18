import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockListNotes } from "@/lib/mock/mobile/wellbeing-mock";

/** GET /api/wellbeing/notes?from=&to=&status=&mood=&tag=&anonymous=&sub_unit_id=&search=&page=&per_page= -> GET /wellbeing/notes */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    const text = (key: string) => params.get(key) ?? "";
    return toNextResponse(
      mockListNotes({
        from: text("from"),
        to: text("to"),
        status: text("status"),
        mood: text("mood"),
        tag: text("tag"),
        anonymous: text("anonymous"),
        sub_unit_id: text("sub_unit_id"),
        search: text("search"),
        page: Number(text("page")) || 1,
        per_page: Number(text("per_page")) || 20,
      }),
    );
  }

  return forward(request, "/wellbeing/notes");
}
