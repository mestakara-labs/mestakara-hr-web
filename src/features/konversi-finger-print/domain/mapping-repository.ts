/**
 * KONTRAK DATA PEMETAAN ID MESIN.
 *
 *   Presentation ──► MappingRepository (di sini) ◄── mapping-api-repository
 */
import type { ApiResponse } from "@/types/api/response";

import type { EmployeeSuggestion } from "./fingerprint-conversion";
import type {
  MachineIdMapping,
  MappingBulkPayload,
  MappingHistory,
  MappingList,
  MappingQuery,
  MappingUpdatePayload,
} from "./machine-id-mapping";

export interface MappingRepository {
  /** Daftar pemetaan (Manual & Diabaikan / Otomatis / Semua). */
  list(query: MappingQuery): Promise<MappingList>;
  /** Simpan banyak pemetaan sekaligus dari langkah Cocokkan Karyawan. */
  saveMany(payload: MappingBulkPayload): Promise<ApiResponse<MachineIdMapping[]>>;
  /** Ubah karyawan / abaikan ID. */
  update(id: string, payload: MappingUpdatePayload): Promise<ApiResponse<MachineIdMapping>>;
  /** Lepas pasangan (juga "Pakai Lagi" untuk ID yang diabaikan): kembali ke pencocokan otomatis. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Jejak perubahan satu pemetaan. */
  history(id: string): Promise<MappingHistory>;
  /** Pilihan karyawan untuk Ubah Karyawan (nama mirip dengan nama di mesin + pencarian). */
  employeeOptions(machineName: string, search: string): Promise<EmployeeSuggestion[]>;
}
