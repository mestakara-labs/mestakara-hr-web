"use client";

/**
 * Keadaan tabel Rekap Lembur (ServerDataTable) + filter halaman -> query API.
 */
import type { ServerTableQuery } from "@/components/shared/data-table";

import type { OvertimeRecapFilter, OvertimeRecapQuery } from "../domain/overtime-recap";
import { DEFAULT_RECAP_SORT, RECAP_PER_PAGE } from "../domain/overtime-recap-rules";

/** Id kolom yang bisa diurutkan -> nama urutan server. */
const SORT_PARAM: Record<string, string> = {
  employee: "employee",
  overtimeCount: "overtime_count",
  approvedMinutes: "approved_minutes",
  totalCost: "total_cost",
};

/** Nama urutan server -> id kolom tabel (untuk pilihan "Urut:" di atas tabel). */
export const SORT_COLUMN: Record<string, string> = Object.fromEntries(Object.entries(SORT_PARAM).map(([column, param]) => [param, column]));

function toSort(sort: string | null | undefined): string {
  if (!sort) return DEFAULT_RECAP_SORT;
  const param = SORT_PARAM[sort.replace(/^-/, "")];
  return param ? `${sort.startsWith("-") ? "-" : ""}${param}` : DEFAULT_RECAP_SORT;
}

export function toRecapQuery(filter: OvertimeRecapFilter, table: ServerTableQuery | null): OvertimeRecapQuery {
  const values = (columnId: string) => table?.filters[columnId]?.values ?? [];
  return {
    ...filter,
    // Kotak cari Karyawan, NIK, dan No. Registrasi sama-sama dikirim sebagai `search` (server mencari nama/NIK/No. Reg).
    search: table?.filters.employee?.search || table?.filters.nik?.search || table?.filters.registrationNumber?.search || "",
    employment_statuses: values("employmentStatus"),
    position_title: values("position"),
    division_name: values("division"),
    sub_unit_ids: values("subUnit"),
    placement_object_name: values("placementObject"),
    work_group_name: values("workGroup"),
    payroll_status: values("payrollStatus"),
    sort: toSort(table?.sort),
    page: table?.page ?? 1,
    per_page: table?.per_page ?? RECAP_PER_PAGE,
  };
}
