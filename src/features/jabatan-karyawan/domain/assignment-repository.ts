/**
 * KONTRAK DATA PENUGASAN JABATAN (jabatan karyawan): daftar hal yang bisa dilakukan
 * terhadap data penugasan.
 *
 * Penugasan hanya DIBACA di sini; dibuat & diakhiri lewat Mutasi & Penempatan.
 * Satu-satunya perubahan langsung adalah Ubah Atasan (tanpa SK, tercatat di riwayat).
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/assignment-api-repository.ts
 * dan dirangkai di jabatan-karyawan.factory.ts.
 *
 *   Presentation ──► AssignmentRepository (di sini) ◄── assignment-api-repository
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, listSupervisorHistory) -> hasilnya isi `data` saja
 *   - PERINTAH (changeSupervisors)                  -> hasilnya ApiResponse utuh
 *   - gagal -> melempar `ApiError`
 */
import type { ApiResponse } from "@/types/api/response";

import type { AssignmentResource } from "./assignment";
import type { SupervisorChangePayload, SupervisorChangeResource } from "./supervisor-change";

/** Saringan daftar penugasan. Kosong = semua penugasan. */
export interface AssignmentListParams {
  /** Hanya penugasan satu karyawan (untuk Histori Jabatan di detail karyawan). */
  employee_id?: string;
}

export interface AssignmentRepository {
  /** Daftar penugasan; bisa disaring per karyawan lewat `params.employee_id`. */
  list(params?: AssignmentListParams): Promise<AssignmentResource[]>;
  /** Satu penugasan berdasarkan id. */
  get(id: string): Promise<AssignmentResource>;
  /**
   * Ubah atasan langsung SATU atau BEBERAPA penugasan sekaligus.
   * `message` dari server menyebut jumlah penugasan yang benar-benar berubah.
   */
  changeSupervisors(payload: SupervisorChangePayload): Promise<ApiResponse<AssignmentResource[] | null>>;
  /** Riwayat perubahan atasan satu penugasan. */
  listSupervisorHistory(assignmentId: string): Promise<SupervisorChangeResource[]>;
  /**
   * Alamat untuk MEMBUKA file SK penugasan (mis. di tab baru lewat `href`).
   * Bukan panggilan ke server, hanya menyusun alamatnya.
   */
  decreeFileUrl(assignmentId: string): string;
}
