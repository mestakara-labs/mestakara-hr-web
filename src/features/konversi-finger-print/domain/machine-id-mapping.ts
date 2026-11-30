/**
 * PEMETAAN ID MESIN: pasangan ID mesin finger print -> karyawan yang TIDAK bisa dicocokkan otomatis.
 *
 * ID mesin otomatis dicocokkan dengan No. Registrasi (persis, tanpa membuang nol di depan). Yang disimpan di sini hanya
 * pengecualian, dibuat di langkah Cocokkan Karyawan setelah dikonfirmasi:
 *   manual_picked          nomor di mesin berbeda dengan No. Registrasi -> karyawan dipilih manual
 *   manual_name_confirmed  No. Registrasi cocok tetapi nama berbeda -> admin memastikan orangnya benar
 *   ignored                ID diabaikan (tamu, vendor, uji coba): scan-nya tidak dipakai
 * ID mesin unik untuk SEMUA subunit (keputusan pemilik 30 Nov 2026).
 * Perubahan pemetaan hanya berlaku untuk konversi berikutnya; Daftar Hadir yang sudah diterapkan tidak berubah.
 */
import type { ActorRef, MatchEmployee, PageMeta } from "./fingerprint-conversion";

export type MatchMethod = "manual_picked" | "manual_name_confirmed" | "ignored";

/** Satu pemetaan. Baris "Otomatis (No. Reg)" tidak punya `id` (tidak tersimpan, hanya ditampilkan). */
export interface MachineIdMapping {
  id: string | null;
  machine_id: string;
  machine_name: string;
  /** null = diabaikan */
  employee: MatchEmployee | null;
  /** null = baris otomatis lewat No. Registrasi */
  match_method: MatchMethod | null;
  created_by: ActorRef | null;
  created_at: string | null;
  /** Konversi asal pemetaan, mis. { id, label: "konversi Okt 2026" } */
  origin_conversion: { id: string; label: string } | null;
}

/** Saringan pil di tab Pemetaan ID Mesin. */
export type MappingFilter = "manual" | "auto" | "all";

export interface MappingQuery {
  filter: MappingFilter;
  search?: string;
  page?: number;
  /** Bawaan server 20, maks. 100 */
  per_page?: number;
}

/** Isi `data` GET /api/machine-id-mappings. */
export interface MappingList {
  counts: Record<MappingFilter, number>;
  items: MachineIdMapping[];
  meta: PageMeta;
}

/** Satu pasangan yang disimpan sekaligus setelah konfirmasi. */
export interface MappingItemPayload {
  machine_id: string;
  machine_name: string;
  employee_id: string | null;
  match_method: MatchMethod;
}

/** Isi POST /api/machine-id-mappings/bulk. */
export interface MappingBulkPayload {
  conversion_id: string;
  items: MappingItemPayload[];
}

/** Isi PUT /api/machine-id-mappings/{id}: ganti karyawan, atau abaikan (employee_id null + "ignored"). */
export interface MappingUpdatePayload {
  employee_id: string | null;
  match_method: MatchMethod;
}

/** Jenis kejadian di riwayat satu pemetaan. */
export type MappingHistoryAction = "created" | "changed" | "ignored" | "released";

/** Satu baris Jejak Perubahan (Sheet Riwayat Pemetaan ID Mesin). */
export interface MappingHistoryEntry {
  id: string;
  action: MappingHistoryAction;
  /** Mis. "Dipetakan ke Heri Kasrian (1541)" */
  description: string;
  /** Konversi asal perubahan (dari langkah Cocokkan Karyawan); null = diubah di tab Pemetaan ID Mesin */
  origin: { id: string; label: string } | null;
  actor: ActorRef | null;
  created_at: string;
}

/** Isi `data` GET /api/machine-id-mappings/{id}/history. */
export interface MappingHistory {
  mapping: MachineIdMapping;
  /** Berapa kali pemetaan ini dipakai konversi, mis. 1 */
  used_count: number;
  entries: MappingHistoryEntry[];
}
