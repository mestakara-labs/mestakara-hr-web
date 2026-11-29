import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockCalculateOvertime } from "@/lib/mock/mobile/overtime-request-mock";

/**
 * POST /api/overtime-requests/{id}/calculate -> POST /overtime-requests/{id}/calculate — { start, end }.
 * Hitung durasi (dibulatkan) & biaya tanpa menyimpan; 422 bila melewati absen pulang atau mulai ≥ selesai.
 */
export async function POST(request: NextRequest, context: RouteContext<"/api/overtime-requests/[id]/calculate">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { start: string; end: string };
    return toNextResponse(mockCalculateOvertime(id, body.start, body.end));
  }

  return forward(request, `/overtime-requests/${id}/calculate`);
}
