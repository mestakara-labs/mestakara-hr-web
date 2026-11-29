import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockDeleteTermination, mockGetTermination, mockUpdateTermination } from "@/lib/mock/termination-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { mockCurrentUserName } from "@/lib/mock/current-user";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/employee-deactivations/{id} -> GET /employee-deactivations/{id} — detail satu usulan penonaktifan. */
export async function GET(request: NextRequest, context: RouteContext<"/api/employee-deactivations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetTermination(id));
  }

  return forward(request, `/employee-deactivations/${id}`);
}

/**
 * PUT /api/employee-deactivations/{id} -> PUT /employee-deactivations/{id} — ubah usulan Draf
 * (Simpan sebagai Draf, atau Simpan & Berlakukan). Dikirim sebagai multipart/form-data.
 */
export async function PUT(request: NextRequest, context: RouteContext<"/api/employee-deactivations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(await mockUpdateTermination(id, await request.formData(), await mockCurrentUserName()));
  }

  return forward(request, `/employee-deactivations/${id}`);
}

/** DELETE /api/employee-deactivations/{id} -> DELETE /employee-deactivations/{id} — hapus usulan Draf. */
export async function DELETE(request: NextRequest, context: RouteContext<"/api/employee-deactivations/[id]">) {
  const { id } = await context.params;

  if (isMockMode()) {
    return toNextResponse(mockDeleteTermination(id));
  }

  return forward(request, `/employee-deactivations/${id}`);
}
