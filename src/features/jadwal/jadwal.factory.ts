/**
 * PERAKIT FITUR JADWAL: tempat bagian-bagian fitur disambungkan.
 *
 *   httpClient ──► createSchedulePeriodApiRepository ──► jadwalModule.schedulePeriods
 *              └─► createScheduleApiRepository       ──► jadwalModule.schedules
 *
 * Halaman cukup memakai `jadwalModule`:
 *
 *   const period = await jadwalModule.schedulePeriods.get(periodId);
 *   await jadwalModule.schedules.update(entryId, { shift_id, reason });
 *
 * Untuk pengujian, rakit modul sendiri dengan klien palsu:
 *
 *   const module = createJadwalModule(httpPalsu);
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createScheduleApiRepository } from "./data/schedule-api-repository";
import { createSchedulePeriodApiRepository } from "./data/schedule-period-api-repository";

export function createJadwalModule(http: HttpClient) {
  return {
    schedulePeriods: createSchedulePeriodApiRepository(http),
    schedules: createScheduleApiRepository(http),
  };
}

/**
 * Modul jadwal yang siap dipakai di browser.
 * Aman dibuat sekali saja: tidak menyimpan token atau data user
 * (token ada di cookie HttpOnly dan disisipkan oleh route handler).
 */
export const jadwalModule = createJadwalModule(httpClient);
