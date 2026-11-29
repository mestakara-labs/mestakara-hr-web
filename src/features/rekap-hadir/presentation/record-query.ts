"use client";

/**
 * Keadaan tabel Rekap Daftar Hadir (ServerDataTable) -> query API. Ada di presentation karena memakai tipe tabel.
 */
import type { ServerTableQuery } from "@/components/shared/data-table";

import type { AttendanceRecordFilter, AttendanceRecordQuery } from "../domain/attendance-record";
import { RECORDS_PER_PAGE } from "../domain/attendance-record-rules";

/**
 * Keadaan tabel (ServerDataTable) + filter halaman -> query API.
 * Id kolom tabel dipetakan ke nama parameter server di sini, supaya tabel tidak perlu tahu nama parameter API.
 */
export function toRecordQuery(filter: AttendanceRecordFilter, table: ServerTableQuery | null): AttendanceRecordQuery {
  const values = (columnId: string) => table?.filters[columnId]?.values ?? [];
  return {
    ...filter,
    // Kotak cari Karyawan, NIK, dan No. Registrasi sama-sama dikirim sebagai `search` (server mencari nama/NIK/No. Reg).
    search: table?.filters.employee?.search || table?.filters.nik?.search || table?.filters.registrationNumber?.search || "",
    position_title: values("position"),
    sub_unit_ids: values("subUnit"),
    placement_object_name: values("placementObject"),
    work_group_name: values("workGroup"),
    mode: values("mode"),
    clock_in_note: values("clockInNote"),
    clock_out_note: values("clockOutNote"),
    flags: values("flags"),
    recorded_by: values("recordedBy"),
    review_status: values("review"),
    sort: table?.sort ?? "",
    page: table?.page ?? 1,
    per_page: table?.per_page ?? RECORDS_PER_PAGE,
  };
}
