/**
 * KONTRAK DATA KARYAWAN: daftar hal yang bisa dilakukan terhadap data karyawan
 * dan catatan-catatan miliknya (riwayat status, rekening bank, cost center, file).
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/employee-api-repository.ts
 * dan dirangkai di karyawan.factory.ts.
 *
 *   Presentation ──► EmployeeRepository (di sini) ◄── employee-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (list, get)              -> hasilnya isi `data` saja
 *   - PERINTAH (create, update, remove..) -> hasilnya ApiResponse utuh, supaya `message` server bisa ditampilkan
 *   - UNDUH file                          -> hasilnya nama file yang disimpan
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts), mis. 422 isian ditolak, 409 masih dipakai
 *
 * Isian karyawan (create/update) dikirim sebagai FormData karena berisi file (foto, ijazah, dokumen).
 * FormData-nya disusun di presentation (lihat karyawan-form-values.ts).
 */
import type { EmployeeStatusEvent } from "@/features/penambahan";
import type {
  BankAccountPayload,
  BankAccountResource,
  EmployeeCostCenterPayload,
  EmployeeCostCenterResource,
} from "@/features/skema-upah";
import type { ApiResponse } from "@/types/api/response";

import type { EmployeeProfileResource } from "./employee";

/** Pilihan saat mengambil daftar karyawan. */
export interface EmployeeListParams {
  /** Periode data "YYYY-MM"; status, jabatan, dan masa kerja dihitung pada periode ini. Kosong = bawaan server. */
  period?: string;
}

/** Pilihan saat mengekspor daftar karyawan ke Excel. */
export interface EmployeeExportParams {
  /** Periode data "YYYY-MM". */
  period: string;
  /** Status kepegawaian; kosong = semua karyawan. */
  active_status?: string;
}

/** Pilihan file karyawan yang mau dibuka. */
export interface EmployeeFileParams {
  /** "dokumen" (dokumen dasar penambahan) atau "ijazah" (ijazah satu riwayat pendidikan). */
  type: string;
  /** Id riwayat pendidikan; hanya untuk type "ijazah". */
  education?: string;
}

export interface EmployeeRepository {
  /** Semua karyawan, dihitung pada periode yang dipilih. */
  list(params?: EmployeeListParams): Promise<EmployeeProfileResource[]>;
  /** Satu karyawan berdasarkan id. */
  get(id: string): Promise<EmployeeProfileResource>;
  /** Tambah karyawan baru (FormData, karena berisi file). */
  create(form: FormData): Promise<ApiResponse<EmployeeProfileResource>>;
  /** Ubah karyawan (FormData, karena berisi file). */
  update(id: string, form: FormData): Promise<ApiResponse<EmployeeProfileResource>>;
  /** Hapus karyawan. */
  remove(id: string): Promise<ApiResponse<null>>;
  /** Unduh daftar karyawan sebagai Excel. Hasilnya nama file yang disimpan. */
  exportExcel(params: EmployeeExportParams, fallbackFileName: string): Promise<string>;

  /** Riwayat status kepegawaian satu karyawan (aktif / nonaktif). */
  listStatusHistory(employeeId: string): Promise<EmployeeStatusEvent[]>;

  /** Riwayat rekening bank satu karyawan. */
  listBankAccounts(employeeId: string): Promise<BankAccountResource[]>;
  /** Tambah catatan rekening bank baru untuk satu karyawan. */
  createBankAccount(employeeId: string, payload: BankAccountPayload): Promise<ApiResponse<BankAccountResource>>;

  /** Riwayat cost center satu karyawan. */
  listCostCenters(employeeId: string): Promise<EmployeeCostCenterResource[]>;
  /** Tambah catatan cost center baru untuk satu karyawan. */
  createCostCenter(
    employeeId: string,
    payload: EmployeeCostCenterPayload,
  ): Promise<ApiResponse<EmployeeCostCenterResource>>;

  /**
   * Alamat file milik karyawan (untuk `href`, dibuka di tab baru). Bukan pemanggilan HTTP.
   *   fileUrl("k1", { type: "ijazah", education: "e1" }) -> "/api/employees/k1/files?type=ijazah&education=e1"
   */
  fileUrl(employeeId: string, params: EmployeeFileParams): string;
}
