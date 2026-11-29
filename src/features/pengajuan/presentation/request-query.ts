"use client";

/**
 * Keadaan tabel Approval Izin/Cuti (ServerDataTable) + filter halaman -> query API.
 * Id kolom tabel dipetakan ke nama parameter server di sini, supaya tabel tidak perlu tahu nama parameter API.
 */
import type { ServerTableQuery } from "@/components/shared/data-table";

import type { RequestStatus, SelfServiceRequestFilter, SelfServiceRequestQuery } from "../domain/self-service-request";
import { DEFAULT_REQUEST_SORT, REQUESTS_PER_PAGE } from "../domain/self-service-request-rules";

/** Id kolom yang bisa diurutkan -> nama urutan server. */
const SORT_PARAM: Record<string, string> = { employee: "employee", startDate: "start_date", submittedAt: "submitted_at" };

function toSort(sort: string | null | undefined): string {
  if (!sort) return DEFAULT_REQUEST_SORT;
  const desc = sort.startsWith("-");
  const param = SORT_PARAM[sort.replace(/^-/, "")];
  return param ? `${desc ? "-" : ""}${param}` : DEFAULT_REQUEST_SORT;
}

/**
 * @param flowStatus tahap yang diklik di kartu Alur Approval; bila diisi, menggantikan saringan kolom Status.
 */
export function toRequestQuery(
  filter: SelfServiceRequestFilter,
  table: ServerTableQuery | null,
  flowStatus: RequestStatus | null,
): SelfServiceRequestQuery {
  const values = (columnId: string) => table?.filters[columnId]?.values ?? [];
  return {
    ...filter,
    // Kotak cari Karyawan, NIK, dan No. Registrasi sama-sama dikirim sebagai `search` (server mencari nama/NIK/No. Reg).
    search: table?.filters.employee?.search || table?.filters.nik?.search || table?.filters.registrationNumber?.search || "",
    type: values("type"),
    status: flowStatus ? [flowStatus] : values("status"),
    position_title: values("position"),
    sub_unit_ids: values("subUnit"),
    placement_object_name: values("placementObject"),
    work_group_name: values("workGroup"),
    supervisor_name: [],
    supervisor_decision: values("supervisorDecision"),
    sort: toSort(table?.sort),
    page: table?.page ?? 1,
    per_page: table?.per_page ?? REQUESTS_PER_PAGE,
  };
}
