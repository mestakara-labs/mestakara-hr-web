/**
 * ISI KONTRAK FlaggedAttendanceRepository lewat route handler /api/flagged-attendances (mock atau Laravel).
 * `flags` dikirim sebagai flags[]=outside_area&flags[]=offline.
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { FlaggedAttendancePage, FlaggedAttendanceSummary } from "../domain/flagged-attendance";
import type { FlaggedAttendanceRepository } from "../domain/flagged-attendance-repository";

const BASE_PATH = "/api/flagged-attendances";

export function createFlaggedAttendanceApiRepository(http: HttpClient): FlaggedAttendanceRepository {
  return {
    async list({ flags, ...query }) {
      const flagText = flags.map((flag) => `flags[]=${encodeURIComponent(flag)}`).join("&");
      const path = withQuery(BASE_PATH, { ...query });
      return (await http.get<FlaggedAttendancePage>(flagText ? `${path}${path.includes("?") ? "&" : "?"}${flagText}` : path)).data;
    },

    async summary(period) {
      return (await http.get<FlaggedAttendanceSummary>(withQuery(`${BASE_PATH}/summary`, { period }))).data;
    },

    review(ids, note) {
      return http.post<null>(`${BASE_PATH}/review`, { ids, note });
    },

    directCorrection(ids, note) {
      return http.post<null>(`${BASE_PATH}/direct-correction`, { ids, note });
    },
  };
}
