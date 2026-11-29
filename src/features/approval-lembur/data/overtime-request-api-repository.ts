/**
 * ISI KONTRAK OvertimeRequestRepository lewat route handler /api/overtime-requests (mock atau Laravel).
 * Daftar dikirim sebagai `key[]=a&key[]=b` (lib/query-string.ts).
 */
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import type { HttpClient } from "@/lib/http-client";
import { withListQuery } from "@/lib/query-string";
import { toHourMinute } from "@/lib/time";

import type { OvertimeDetail, OvertimePage, OvertimeRequest, OvertimeSummary } from "../domain/overtime-request";
import type { OvertimeRequestRepository } from "../domain/overtime-request-repository";

const BASE_PATH = "/api/overtime-requests";

/** Field Tambahan C yang belum dikirim -> null; employee bentuk lama -> bentuk A. */
function normalize<T extends OvertimeRequest>(item: T): T {
  return {
    ...item,
    employee: toEmployeeIdentity(item.employee as unknown as RawEmployeeIdentity),
    submitted_at: item.submitted_at ?? null,
  };
}

export function createOvertimeRequestApiRepository(http: HttpClient): OvertimeRequestRepository {
  return {
    async list(query) {
      const page = (await http.get<OvertimePage>(withListQuery(BASE_PATH, { ...query }))).data;
      return { ...page, items: page.items.map(normalize) };
    },

    async summary(filter) {
      return (await http.get<OvertimeSummary>(withListQuery(`${BASE_PATH}/summary`, { ...filter }))).data;
    },

    async get(id) {
      return normalize((await http.get<OvertimeDetail>(`${BASE_PATH}/${id}`)).data);
    },

    async calculate(id, start, end) {
      return (await http.post<Awaited<ReturnType<OvertimeRequestRepository["calculate"]>>>(`${BASE_PATH}/${id}/calculate`, { start: toHourMinute(start), end: toHourMinute(end) })).data;
    },

    async approve(id, payload) {
      // Jam penyesuaian selalu "HH:MM" (backend: date_format:H:i).
      const body = payload.start && payload.end ? { ...payload, start: toHourMinute(payload.start), end: toHourMinute(payload.end) } : payload;
      return normalize((await http.post<OvertimeDetail>(`${BASE_PATH}/${id}/approve`, body)).data);
    },

    async reject(id, payload) {
      return normalize((await http.post<OvertimeDetail>(`${BASE_PATH}/${id}/reject`, payload)).data);
    },

    async approveBulk(ids) {
      return (await http.post<Awaited<ReturnType<OvertimeRequestRepository["approveBulk"]>>>(`${BASE_PATH}/approve-bulk`, { ids })).data;
    },

    async rejectBulk(ids, payload) {
      return (await http.post<Awaited<ReturnType<OvertimeRequestRepository["rejectBulk"]>>>(`${BASE_PATH}/reject-bulk`, { ids, ...payload })).data;
    },

    exportExcel(query, fallbackFileName) {
      return http.download(withListQuery(`${BASE_PATH}/export`, { ...query, page: undefined, per_page: undefined }), fallbackFileName);
    },
  };
}
