/**
 * ISI KONTRAK AttendanceRecordRepository lewat route handler /api/attendance-records (mock atau Laravel).
 * Daftar dikirim sebagai `key[]=a&key[]=b` (lib/query-string.ts).
 */
import type { HttpClient } from "@/lib/http-client";
import { withListQuery, type ListQueryParams } from "@/lib/query-string";

import type {
  AttendanceRecord,
  AttendanceRecordFilter,
  AttendanceRecordPage,
  AttendanceRecordQuery,
  AttendanceRecordSummary,
} from "../domain/attendance-record";
import type { AttendanceRecordRepository } from "../domain/attendance-record-repository";

const BASE_PATH = "/api/attendance-records";

/** Nama parameter server (Bagian E1 prompt backend). */
function toParams(query: AttendanceRecordQuery): ListQueryParams {
  return {
    date_from: query.date_from,
    date_to: query.date_to,
    sub_unit_id: query.sub_unit_id,
    work_group_id: query.work_group_id,
    search: query.search,
    position_title: query.position_title,
    sub_unit_ids: query.sub_unit_ids,
    placement_object_name: query.placement_object_name,
    work_group_name: query.work_group_name,
    mode: query.mode,
    clock_in_note: query.clock_in_note,
    clock_out_note: query.clock_out_note,
    flags: query.flags,
    recorded_by: query.recorded_by,
    review_status: query.review_status,
    sort: query.sort,
    page: query.page,
    per_page: query.per_page,
  };
}

/**
 * Backend mengirim absen yang tidak ada sebagai objek berisi jam null (mis. hari tidak hadir: clock_in.time = null);
 * di front end absen yang tidak ada = null, supaya tampilan cukup memeriksa `clock_in === null`.
 */
function normalize(record: AttendanceRecord): AttendanceRecord {
  return {
    ...record,
    clock_in: record.clock_in?.time ? record.clock_in : null,
    clock_out: record.clock_out?.time ? record.clock_out : null,
  };
}

export function createAttendanceRecordApiRepository(http: HttpClient): AttendanceRecordRepository {
  return {
    async list(query) {
      const page = (await http.get<AttendanceRecordPage>(withListQuery(BASE_PATH, toParams(query)))).data;
      return { ...page, items: page.items.map(normalize) };
    },

    async summary(filter: AttendanceRecordFilter) {
      return (await http.get<AttendanceRecordSummary>(withListQuery(`${BASE_PATH}/summary`, { ...filter }))).data;
    },

    exportExcel(query, fallbackFileName) {
      // Ekspor = semua baris yang cocok, jadi halaman tidak ikut dikirim.
      const params = { ...toParams(query), page: undefined, per_page: undefined };
      return http.download(withListQuery(`${BASE_PATH}/export`, params), fallbackFileName);
    },
  };
}
