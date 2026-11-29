import { NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";
import { mockNotifyPayslips } from "@/lib/mock/mobile/self-service-mock";

/**
 * POST /api/payslips/{period}/notify -> POST /payslips/{period}/notify — kirim ulang notifikasi slip.
 * Body opsional `{ employee_ids: [] }` = hanya karyawan itu (Tambahan I2); tanpa body = semua yang belum membuka.
 */
export async function POST(request: NextRequest, context: RouteContext<"/api/payslips/[period]/notify">) {
  const { period } = await context.params;

  if (isMockMode()) {
    const body = (await request.json().catch(() => null)) as { employee_ids?: string[] } | null;
    return toNextResponse(mockNotifyPayslips(period, body?.employee_ids ?? []));
  }

  return forward(request, `/payslips/${period}/notify`);
}
