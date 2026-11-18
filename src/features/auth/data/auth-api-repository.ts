/**
 * ISI KONTRAK AuthRepository: masuk, keluar, dan cek sesi lewat
 * route handler /api/auth/* (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat auth.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createAuthApiRepository(httpClient);
 *   const user = await repository.me();
 */
import type { HttpClient } from "@/lib/http-client";

import type { AuthRepository } from "../domain/auth-repository";
import type { UserResource } from "../domain/user";

const BASE_PATH = "/api/auth";

export function createAuthApiRepository(http: HttpClient): AuthRepository {
  return {
    login(payload) {
      return http.post<UserResource>(`${BASE_PATH}/login`, payload);
    },

    logout() {
      return http.post<null>(`${BASE_PATH}/logout`);
    },

    async me() {
      return (await http.get<UserResource>(`${BASE_PATH}/me`)).data;
    },
  };
}
