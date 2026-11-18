/**
 * CAKUPAN SUB UNIT di mode mock: pengganti penyaringan otomatis di backend (kontrak RBAC Bagian B).
 *
 * Admin Sub Unit hanya menerima data sub unitnya; Admin SDM menerima semua.
 * Di mode mock baru dipakai untuk daftar Karyawan, Jabatan Karyawan, dan Regu Kerja,
 * cukup untuk mencoba tampilan Admin Sub Unit. Penyaringan sesungguhnya dikerjakan backend.
 */
import { cookies } from "next/headers";

import { SESSION_COOKIE } from "@/lib/session-cookie";

import type { AuditActor } from "./audit-log-mock";
import { mockGetUser } from "./auth-mock";
import type { MockResult } from "./mock-response";

/** User yang sedang login (dari cookie sesi). null = belum login. */
async function currentMockUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return mockGetUser(token).body.data;
}

/** Sub unit user yang sedang login. null = Admin SDM / belum login = tanpa batas. */
export async function currentMockSubUnitId(): Promise<string | null> {
  return (await currentMockUser())?.sub_unit?.id ?? null;
}

/** Pelaku perubahan untuk log audit mock. */
export async function currentMockActor(): Promise<AuditActor> {
  const user = await currentMockUser();
  return {
    id: user ? String(user.id) : null,
    name: user?.name ?? "Tidak dikenal",
    role: user?.role ?? null,
    sub_unit_name: user?.sub_unit?.name ?? null,
  };
}

/**
 * Saring hasil daftar mock ke sub unit user yang login.
 * `subUnitIdsOf` = sub unit milik satu baris (mis. semua sub unit jabatan aktif seorang karyawan).
 */
export async function scopeToSubUnit<T>(
  result: MockResult<T[] | null>,
  subUnitIdsOf: (row: T) => string[],
): Promise<MockResult<T[] | null>> {
  const subUnitId = await currentMockSubUnitId();
  if (subUnitId === null || !result.body.data) return result;

  const rows = result.body.data.filter((row) => subUnitIdsOf(row).includes(subUnitId));
  return { ...result, body: { ...result.body, data: rows } };
}
