import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockGetNote, mockUpdateNote } from "@/lib/mock/mobile/wellbeing-mock";

/** GET /api/wellbeing/notes/{id} -> GET /wellbeing/notes/{id} — detail curhat (server mencatat "dibuka"). */
export async function GET(request: NextRequest, context: RouteContext<"/api/wellbeing/notes/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetNote(id, await currentMockActor()));
  }

  return forward(request, `/wellbeing/notes/${id}`);
}

/** PUT /api/wellbeing/notes/{id} -> PUT /wellbeing/notes/{id} — status, penanggung jawab, catatan tindak lanjut. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/wellbeing/notes/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockUpdateNote(id, await request.json(), await currentMockActor()));
  }

  return forward(request, `/wellbeing/notes/${id}`);
}
