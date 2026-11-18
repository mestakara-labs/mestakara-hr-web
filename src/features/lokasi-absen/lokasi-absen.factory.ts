/**
 * PERAKIT FITUR LOKASI ABSEN.
 *
 *   httpClient ──► createAttendanceLocationApiRepository ──► lokasiAbsenModule.repository
 */
import { httpClient, type HttpClient } from "@/lib/http-client";

import { createAttendanceLocationApiRepository } from "./data/attendance-location-api-repository";

export function createLokasiAbsenModule(http: HttpClient) {
  return {
    repository: createAttendanceLocationApiRepository(http),
  };
}

/** Modul lokasi absen yang siap dipakai di browser. */
export const lokasiAbsenModule = createLokasiAbsenModule(httpClient);
