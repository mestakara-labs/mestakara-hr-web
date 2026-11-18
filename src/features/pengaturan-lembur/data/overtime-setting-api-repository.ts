/**
 * ISI KONTRAK OvertimeSettingRepository: mengambil & menyimpan Pengaturan Lembur lewat
 * route handler /api/overtime-settings (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat pengaturan-lembur.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createOvertimeSettingApiRepository(httpClient);
 *   const setting = await repository.get();
 */
import type { HttpClient } from "@/lib/http-client";

import type { OvertimeSettingResource } from "../domain/overtime-setting";
import type { OvertimeSettingRepository } from "../domain/overtime-setting-repository";

const BASE_PATH = "/api/overtime-settings";

export function createOvertimeSettingApiRepository(http: HttpClient): OvertimeSettingRepository {
  return {
    async get() {
      return (await http.get<OvertimeSettingResource>(BASE_PATH)).data;
    },

    update(payload) {
      return http.put<unknown>(BASE_PATH, payload);
    },
  };
}
