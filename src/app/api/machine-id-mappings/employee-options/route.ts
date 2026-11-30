import { connection, NextRequest } from "next/server";

import { forward } from "@/lib/api-client";
import { mockMappingEmployeeOptions } from "@/lib/mock/attendance/machine-id-mapping-mock";
import { isMockMode } from "@/lib/mock/auth-mock";
import { toNextResponse } from "@/lib/mock/mock-response";

/** GET /api/machine-id-mappings/employee-options -> GET /machine-id-mappings/employee-options — pilihan karyawan `?machine_name=&search=`. */
export async function GET(request: NextRequest) {
  if (isMockMode()) {
    await connection();
    const params = request.nextUrl.searchParams;
    return toNextResponse(await mockMappingEmployeeOptions(params.get("machine_name") ?? "", params.get("search") ?? ""));
  }

  return forward(request, "/machine-id-mappings/employee-options");
}
