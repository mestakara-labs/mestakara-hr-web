/**
 * KONTRAK DATA REGU KERJA: daftar hal yang bisa dilakukan terhadap data regu kerja,
 * anggotanya, dan proyeksi jadwalnya.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/work-group-api-repository.ts
 * dan dirangkai di regu-kerja.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, ...)         -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { ApiResponse } from "@/types/api/response";

import type {
  EndMemberPayload,
  GroupMemberResource,
  ProjectionResource,
  WorkGroupMobileStats,
  WorkGroupPayload,
  WorkGroupResource,
} from "./work-group";

/** Rentang tanggal proyeksi, "YYYY-MM-DD" (keduanya termasuk). */
export interface ProjectionParams {
  from: string;
  to: string;
}

export interface WorkGroupRepository {
  /** Semua regu kerja. */
  list(): Promise<WorkGroupResource[]>;
  /** Satu regu kerja berdasarkan id (lengkap dengan anggotanya). */
  get(id: string): Promise<WorkGroupResource>;
  /** Tambah regu baru beserta anggota barunya sekaligus. */
  create(payload: WorkGroupPayload): Promise<ApiResponse<WorkGroupResource>>;
  /** Ubah regu (anggota baru di `payload.members` ikut ditambahkan). */
  update(id: string, payload: WorkGroupPayload): Promise<ApiResponse<WorkGroupResource>>;
  /** Hapus regu. */
  remove(id: string): Promise<ApiResponse<null>>;

  /** Semua anggota satu regu (aktif & riwayat). */
  listMembers(groupId: string): Promise<GroupMemberResource[]>;
  /** Akhiri keanggotaan satu anggota pada tanggal tertentu. Hasilnya regu terbaru. */
  endMember(groupId: string, memberId: string, payload: EndMemberPayload): Promise<ApiResponse<WorkGroupResource>>;

  /** Proyeksi jadwal regu (dihitung dari rotasi, tidak disimpan) untuk rentang tanggal. */
  getProjection(groupId: string, params: ProjectionParams): Promise<ProjectionResource>;

  /** Statistik absen mobile regu pada bulan `month` ("YYYY-MM"). */
  getMobileStats(groupId: string, month: string): Promise<WorkGroupMobileStats>;
}
