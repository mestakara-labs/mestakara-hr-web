import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockDeleteActivation, mockGetActivation, mockUpdateActivation } from "@/lib/mock/activation-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/employee-additions/{id} -> GET /employee-additions/{id} — detail satu usulan penambahan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/employee-additions/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetActivation(id));
  }

  return forward(request, `/employee-additions/${id}`);
}

/**
 * PUT /api/employee-additions/{id} -> PUT /employee-additions/{id} — ubah usulan Draf
 * (Simpan sebagai Draf, atau Simpan & Berlakukan). Dikirim sebagai multipart/form-data.
 */
export async function PUT(request: NextRequest, context: RouteContext<"/api/employee-additions/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockUpdateActivation(id, await request.formData()));
  }

  return forward(request, `/employee-additions/${id}`);
}

/** DELETE /api/employee-additions/{id} -> DELETE /employee-additions/{id} — hapus usulan Draf. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/employee-additions/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteActivation(id));
  }

  return forward(request, `/employee-additions/${id}`);
}
