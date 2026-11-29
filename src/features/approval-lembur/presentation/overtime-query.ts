"use client";

/**
 * Keadaan tabel Approval Lembur (ServerDataTable) + filter halaman -> query API.
 * Id kolom tabel dipetakan ke nama parameter server di sini.
 */
import type { ServerTableQuery } from "@/components/shared/data-table";

import type { OvertimeFilter, OvertimeQuery, OvertimeStatus } from "../domain/overtime-request";
import { DEFAULT_OVERTIME_SORT, OVERTIME_PER_PAGE } from "../domain/overtime-request-rules";

/** Id kolom yang bisa diurutkan -> nama urutan server. */
const SORT_PARAM: Record<string, string> = { employee: "employee", date: "date", approvedCost: "approved_cost" };

function toSort(sort: string | null | undefined): string {
  if (!sort) return DEFAULT_OVERTIME_SORT;
  const param = SORT_PARAM[sort.replace(/^-/, "")];
  return param ? `${sort.startsWith("-") ? "-" : ""}${param}` : DEFAULT_OVERTIME_SORT;
}

/** @param flowStatus tahap yang diklik di kartu Lembur dan Biaya; bila diisi, menggantikan saringan kolom Status. */
export function toOvertimeQuery(filter: OvertimeFilter, table: ServerTableQuery | null, flowStatus: OvertimeStatus | null): OvertimeQuery {
  const values = (columnId: string) => table?.filters[columnId]?.values ?? [];
  return {
    ...filter,
    // Kotak cari Karyawan, NIK, dan No. Registrasi sama-sama dikirim sebagai `search` (server mencari nama/NIK/No. Reg).
    search: table?.filters.employee?.search || table?.filters.nik?.search || table?.filters.registrationNumber?.search || "",
    status: flowStatus ? [flowStatus] : values("status"),
    employment_status: values("employmentStatus"),
    position_title: values("position"),
    division_name: values("division"),
    sub_unit_ids: values("subUnit"),
    placement_object_name: values("placementObject"),
    work_group_name: values("workGroup"),
    supervisor_name: [],
    supervisor_decision: values("supervisorDecision"),
    sort: toSort(table?.sort),
    page: table?.page ?? 1,
    per_page: table?.per_page ?? OVERTIME_PER_PAGE,
  };
}
