/**
 * ISI KONTRAK WellbeingRepository lewat route handler /api/wellbeing/** (mock atau Laravel).
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { WellbeingNoteDetail, WellbeingNotePage, WellbeingSummary } from "../domain/wellbeing";
import type { WellbeingRepository } from "../domain/wellbeing-repository";

const BASE_PATH = "/api/wellbeing";

export function createWellbeingApiRepository(http: HttpClient): WellbeingRepository {
  return {
    async summary(query) {
      return (await http.get<WellbeingSummary>(withQuery(`${BASE_PATH}/summary`, { ...query }))).data;
    },

    async listNotes(query) {
      return (await http.get<WellbeingNotePage>(withQuery(`${BASE_PATH}/notes`, { ...query }))).data;
    },

    async getNote(id) {
      return (await http.get<WellbeingNoteDetail>(`${BASE_PATH}/notes/${id}`)).data;
    },

    updateNote(id, payload) {
      // Klien HTTP tidak punya PATCH; server menerima PUT (kontrak: PATCH atau PUT).
      return http.put<WellbeingNoteDetail>(`${BASE_PATH}/notes/${id}`, payload);
    },
  };
}
