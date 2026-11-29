/**
 * ISI KONTRAK WellbeingRepository lewat route handler /api/wellbeing/** (mock atau Laravel).
 */
import { toEmployeeIdentity, type RawEmployeeIdentity } from "@/lib/employee-identity";
import { withQuery, type HttpClient } from "@/lib/http-client";
import { withListQuery } from "@/lib/query-string";

import type { WellbeingNote, WellbeingNoteDetail, WellbeingNotePage, WellbeingSummary } from "../domain/wellbeing";
import type { WellbeingRepository } from "../domain/wellbeing-repository";

const BASE_PATH = "/api/wellbeing";

/** Rentang dikirim dengan nama baru (date_from/date_to) dan lama (from/to), supaya backend lama & baru sama-sama paham. */
const withRange = <T extends { from: string; to: string }>(query: T): Record<string, string | number> => ({
  ...query,
  date_from: query.from,
  date_to: query.to,
});

/** Samakan `employee` curhat ke bentuk EmployeeIdentity (mock / backend lama mengirim { id, name, work_group_name }). */
function normalizeNote<T extends WellbeingNote>(note: T): T {
  return { ...note, employee: note.employee ? toEmployeeIdentity(note.employee as unknown as RawEmployeeIdentity) : null };
}

export function createWellbeingApiRepository(http: HttpClient): WellbeingRepository {
  return {
    async summary(query) {
      return (await http.get<WellbeingSummary>(withQuery(`${BASE_PATH}/summary`, withRange(query)))).data;
    },

    async listNotes(query) {
      // Saringan dikirim sebagai daftar `status[]=...` (backend menerima beberapa nilai sejak 23 Nov 2026).
      const params = { ...query, date_from: query.from, date_to: query.to };
      const page = (await http.get<WellbeingNotePage>(withListQuery(`${BASE_PATH}/notes`, params))).data;
      return { ...page, items: page.items.map(normalizeNote) };
    },

    async getNote(id) {
      return normalizeNote((await http.get<WellbeingNoteDetail>(`${BASE_PATH}/notes/${id}`)).data);
    },

    updateNote(id, payload) {
      // Klien HTTP tidak punya PATCH; server menerima PUT (kontrak: PATCH atau PUT).
      return http.put<WellbeingNoteDetail>(`${BASE_PATH}/notes/${id}`, payload);
    },
  };
}
