import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockListNotes } from "@/lib/mock/mobile/wellbeing-mock";

/**
 * GET /api/wellbeing/notes?date_from=&date_to=&status[]=&mood[]=&tag[]=&anonymous[]=&sub_unit_id=&work_group_id=&search=&page=
 * -> GET /wellbeing/notes. Saringan boleh beberapa nilai (`x[]=`); satu nilai `x=` lama tetap diterima.
 */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    const text = (key: string) => params.get(key) ?? "";
    const list = (key: string) => [...params.getAll(`${key}[]`), ...params.getAll(key)].filter(Boolean);
    return toNextResponse(
      mockListNotes({
        from: text("date_from") || text("from"),
        to: text("date_to") || text("to"),
        status: list("status"),
        mood: list("mood"),
        tag: list("tag"),
        anonymous: list("anonymous"),
        sub_unit_id: text("sub_unit_id"),
        work_group_id: text("work_group_id"),
        search: text("search"),
        page: Number(text("page")) || 1,
        per_page: Number(text("per_page")) || 20,
      }),
    );
  }

  return forward(request, "/wellbeing/notes");
}
