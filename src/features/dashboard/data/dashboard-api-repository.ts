/**
 * ISI KONTRAK DashboardRepository: mengambil data dasbor lewat
 * route handler /api/dashboard (yang meneruskannya ke mock atau Laravel).
 *
 * `http` disuntikkan dari luar (lihat dashboard.factory.ts), supaya saat dites
 * bisa diganti dengan klien palsu tanpa server.
 *
 *   const repository = createDashboardApiRepository(httpClient);
 *   const dashboard = await repository.get(new URLSearchParams({ from: "2026-01-01", to: "2026-09-30" }));
 */
import type { HttpClient } from "@/lib/http-client";
import type { DashboardResource, DashboardWidget, FilterOptionsResource, MobileDashboardSummary } from "@/types/api/dashboard";

import type { DashboardRepository } from "../domain/dashboard-repository";

const BASE_PATH = "/api/dashboard";

export function createDashboardApiRepository(http: HttpClient): DashboardRepository {
  return {
    async get(query) {
      return (await http.get<DashboardResource>(`${BASE_PATH}?${query}`)).data;
    },

    async getWidget(key, query) {
      return (await http.get<DashboardWidget>(`${BASE_PATH}/widgets/${encodeURIComponent(key)}?${query}`)).data;
    },

    async getFilterOptions() {
      return (await http.get<FilterOptionsResource>(`${BASE_PATH}/filter-options`)).data;
    },

    async getMobileSummary() {
      return (await http.get<MobileDashboardSummary>(`${BASE_PATH}/mobile-summary`)).data;
    },
  };
}
