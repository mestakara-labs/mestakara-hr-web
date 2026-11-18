/**
 * ISI KONTRAK OrganizationRepository: mengambil bagan organisasi lewat
 * route handler /api/organization (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat organisasi.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createOrganizationApiRepository(httpClient);
 *   const organization = await repository.get();
 */
import type { HttpClient } from "@/lib/http-client";

import type { OrganizationResource } from "../domain/organization";
import type { OrganizationRepository } from "../domain/organization-repository";

const BASE_PATH = "/api/organization";

export function createOrganizationApiRepository(http: HttpClient): OrganizationRepository {
  return {
    async get() {
      return (await http.get<OrganizationResource>(BASE_PATH)).data;
    },
  };
}
