import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { currentMockActor } from "@/lib/mock/mock-scope";
import { mockGetManagedEmployees, mockSetManagedEmployees } from "@/lib/mock/user-account-mock";

/** GET /api/admin-accounts/{id}/managed-employees -> id karyawan yang dikelola akun Admin Sub Unit. */
export async function GET(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]/managed-employees">) {
  const { id } = await context.params;

  if (isMockMode()) {
    await connection();
    return toNextResponse(mockGetManagedEmployees(id));
  }

  return forward(request, `/admin-accounts/${id}/managed-employees`);
}

/** PUT /api/admin-accounts/{id}/managed-employees -> ganti seluruh daftar. Body: { employee_ids: string[] }. */
export async function PUT(request: NextRequest, context: RouteContext<"/api/admin-accounts/[id]/managed-employees">) {
  const { id } = await context.params;

  if (isMockMode()) {
    const body = (await request.json()) as { employee_ids?: string[] };
    return toNextResponse(mockSetManagedEmployees(id, body.employee_ids ?? [], await currentMockActor()));
  }

  return forward(request, `/admin-accounts/${id}/managed-employees`);
}
