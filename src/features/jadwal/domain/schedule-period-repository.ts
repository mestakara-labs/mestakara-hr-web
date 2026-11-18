/**
 * KONTRAK DATA PERIODE JADWAL: jadwal resmi satu regu untuk satu bulan
 * (buat, lihat, terbitkan, kunci, buat ulang, hapus).
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/schedule-period-api-repository.ts
 * dan dirangkai di jadwal.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview)            -> hasilnya isi `data` saja
 *   - PERINTAH (create, publish, lock, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  CreateSchedulePeriodPayload,
  RegeneratePayload,
  RegeneratePreviewResource,
  SchedulePeriodDetailResource,
  SchedulePeriodResource,
} from "./schedule";

/** Saringan daftar periode. Yang kosong tidak ikut dikirim. */
export interface SchedulePeriodListParams {
  /** Id regu kerja */
  group_id?: string;
  /** Bulan "YYYY-MM" */
  month?: string;
}

export interface SchedulePeriodRepository {
  /** Daftar periode jadwal, boleh disaring per regu dan/atau bulan. */
  list(params?: SchedulePeriodListParams): Promise<SchedulePeriodResource[]>;
  /** Detail satu periode beserta semua baris jadwalnya. */
  get(id: string): Promise<SchedulePeriodDetailResource>;
  /** Buat jadwal resmi (status Draf) untuk satu regu satu bulan. */
  create(payload: CreateSchedulePeriodPayload): Promise<ApiResponse<SchedulePeriodDetailResource>>;
  /** Hapus periode jadwal. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Terbitkan jadwal (Draf -> Terbit). */
  publish(id: string): Promise<ApiResponse<SchedulePeriodDetailResource>>;
  /** Kunci jadwal (Terbit -> Terkunci); setelah itu tidak bisa diubah. */
  lock(id: string): Promise<ApiResponse<SchedulePeriodDetailResource>>;
  /** Hitung pratinjau buat ulang dari tanggal tertentu (belum disimpan). */
  previewRegenerate(id: string, payload: RegeneratePayload): Promise<RegeneratePreviewResource>;
  /** Buat ulang jadwal dari tanggal tertentu (disimpan). */
  regenerate(id: string, payload: RegeneratePayload): Promise<ApiResponse<null>>;
}
