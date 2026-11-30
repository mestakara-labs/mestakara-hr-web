/**
 * ISI KONTRAK ConversionRepository: lewat route handler /api/fingerprint-conversions dan
 * /api/fingerprint-conversion-settings (diteruskan ke mock atau Laravel).
 *
 *   const conversions = createConversionApiRepository(httpClient);
 *   const { items, kpi } = await conversions.list({ period: "2026-10" });
 */
import { withQuery, type HttpClient } from "@/lib/http-client";

import type { ConversionRepository } from "../domain/conversion-repository";
import type {
  ApplyResult,
  CancelApplyResult,
  ConversionList,
  ConversionSettings,
  EmployeeSuggestion,
  FingerprintConversion,
  MatchList,
  PreviewResult,
} from "../domain/fingerprint-conversion";

const BASE_PATH = "/api/fingerprint-conversions";
const SETTINGS_PATH = "/api/fingerprint-conversion-settings";

export function createConversionApiRepository(http: HttpClient): ConversionRepository {
  return {
    async list(query) {
      return (await http.get<ConversionList>(withQuery(BASE_PATH, { ...query }))).data;
    },

    async get(id) {
      return (await http.get<FingerprintConversion>(`${BASE_PATH}/${id}`)).data;
    },

    upload(payload) {
      // File dikirim multipart; isian lain sebagai teks biasa.
      const form = new FormData();
      form.append("file", payload.file);
      form.append("period", payload.period);
      form.append("employee_category", payload.employee_category);
      if (payload.sub_unit_id) form.append("sub_unit_id", payload.sub_unit_id);
      if (payload.replace_conversion_id) form.append("replace_conversion_id", payload.replace_conversion_id);
      return http.postForm<FingerprintConversion>(BASE_PATH, form);
    },

    async matches(id) {
      return (await http.get<MatchList>(`${BASE_PATH}/${id}/matches`)).data;
    },

    async suggestions(id, machineId, search) {
      const path = withQuery(`${BASE_PATH}/${id}/suggestions`, { machine_id: machineId, search });
      return (await http.get<EmployeeSuggestion[]>(path)).data;
    },

    async preview(id, query) {
      return (await http.get<PreviewResult>(withQuery(`${BASE_PATH}/${id}/preview`, { ...query }))).data;
    },

    apply(id) {
      return http.post<ApplyResult>(`${BASE_PATH}/${id}/apply`);
    },

    cancelApply(id) {
      return http.post<CancelApplyResult>(`${BASE_PATH}/${id}/cancel-apply`);
    },

    downloadResult(id, fallbackFileName, employeeCategory) {
      return http.download(withQuery(`${BASE_PATH}/${id}/export`, { employee_category: employeeCategory }), fallbackFileName);
    },

    downloadOriginal(id, fallbackFileName) {
      return http.download(`${BASE_PATH}/${id}/original-file`, fallbackFileName);
    },

    downloadSample() {
      return http.download(`${BASE_PATH}/sample-file`, "Contoh Daftar Catatan Finger Print.xlsx");
    },

    async getSettings() {
      return (await http.get<ConversionSettings>(SETTINGS_PATH)).data;
    },

    updateSettings(payload) {
      return http.put<ConversionSettings>(SETTINGS_PATH, payload);
    },
  };
}
