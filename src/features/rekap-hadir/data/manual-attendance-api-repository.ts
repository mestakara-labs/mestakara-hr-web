/**
 * ISI KONTRAK ManualAttendanceRepository lewat route handler /api/manual-attendances (mock atau Laravel).
 * Simpan dikirim sebagai multipart (FormData), karena boleh membawa lampiran.
 */
import { withQuery, type HttpClient } from "@/lib/http-client";
import { toHourMinute } from "@/lib/time";

import type {
  GroupPreview,
  ManualAttendanceContext,
  ManualAttendanceDetail,
  ManualAttendancePayload,
  ManualAttendanceResult,
} from "../domain/manual-attendance";
import type { ManualAttendanceRepository } from "../domain/manual-attendance-repository";

const BASE_PATH = "/api/manual-attendances";

/**
 * Isian -> FormData. Per regu: entries[0][employee_id], entries[0][clock_in], ... (dibaca Laravel sebagai array).
 * Isian kosong tidak dikirim. Jam selalu "HH:MM" (backend menolak jam berdetik).
 */
function toFormData(payload: ManualAttendancePayload): FormData {
  const form = new FormData();
  const put = (key: string, value: string | null | undefined) => {
    if (value) form.append(key, value);
  };

  put("mode", payload.mode);
  put("date", payload.date);
  put("reason", payload.reason.trim());
  put("note", payload.note.trim());
  put("location_id", payload.location_id);

  if (payload.mode === "employee") {
    put("employee_id", payload.employee_id);
    put("clock_type", payload.clock_type);
    if (payload.clock_type !== "out_only") put("clock_in", toHourMinute(payload.clock_in));
    if (payload.clock_type !== "in_only") put("clock_out", toHourMinute(payload.clock_out));
    put("location_mode", payload.location_mode);
    if (payload.location_mode === "field_duty") put("field_duty_place", payload.field_duty_place.trim());
    if (payload.attachment) form.append("attachment", payload.attachment);
  } else {
    put("work_group_id", payload.work_group_id);
    payload.entries.forEach((entry, index) => {
      put(`entries[${index}][employee_id]`, entry.employee_id);
      put(`entries[${index}][clock_in]`, toHourMinute(entry.clock_in));
      put(`entries[${index}][clock_out]`, toHourMinute(entry.clock_out));
    });
  }
  return form;
}

export function createManualAttendanceApiRepository(http: HttpClient): ManualAttendanceRepository {
  return {
    async context(employeeId, date) {
      return (await http.get<ManualAttendanceContext>(withQuery(`${BASE_PATH}/context`, { employee_id: employeeId, date }))).data;
    },

    async groupPreview(workGroupId, date) {
      return (await http.get<GroupPreview>(withQuery(`${BASE_PATH}/group-preview`, { work_group_id: workGroupId, date }))).data;
    },

    create(payload) {
      return http.postForm<ManualAttendanceResult>(BASE_PATH, toFormData(payload));
    },

    async get(id) {
      return (await http.get<ManualAttendanceDetail>(`${BASE_PATH}/${id}`)).data;
    },

    cancel(id, reason) {
      return http.post<unknown>(`${BASE_PATH}/${id}/cancel`, { reason: reason.trim() });
    },
  };
}
