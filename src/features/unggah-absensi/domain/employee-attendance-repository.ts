/**
 * KONTRAK DATA ABSENSI SATU KARYAWAN: detail per tanggal (kode, lembur, jejak perubahan) dan koreksi manual.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/employee-attendance-api-repository.ts
 * dan dirangkai di unggah-absensi.factory.ts.
 *
 * Konvensi sama dengan semua repository (lihat src/features/bidang/domain/division-repository.ts):
 *   - AMBIL data (list, get, preview..)   -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak atau periode dikunci, 403 di luar sub unit
 */
import type { ApiResponse } from "@/types/api/response";

import type { AttendanceCorrectionPayload, EmployeeAttendanceDetail } from "./attendance";

/** Saringan detail absensi satu karyawan. */
export interface EmployeeAttendanceQuery {
  /** "YYYY-MM" */
  period: string;
}

export interface EmployeeAttendanceRepository {
  /** Detail absensi satu karyawan di satu periode. */
  get(employeeId: string, query: EmployeeAttendanceQuery): Promise<EmployeeAttendanceDetail>;
  /** Koreksi manual kode satu tanggal (alasan wajib). Isi `data` balasan tidak dipakai halaman. */
  correct(employeeId: string, payload: AttendanceCorrectionPayload): Promise<ApiResponse<unknown>>;
}
