/**
 * AKUN LOGIN yang dikelola Superadmin (menu Manajemen Role): siapa yang boleh masuk web admin,
 * dengan peran apa, dan (untuk Admin Sub Unit) karyawan mana saja yang dikelolanya.
 *
 * Akun selalu milik satu karyawan yang SUDAH punya akun mobile. Nama, email, NIK, dan kata sandi
 * mengikuti data karyawan / akun mobilenya, jadi tidak diisi di sini. Kata sandi tidak pernah dikirim ke browser.
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

/** Ringkasan karyawan yang dikelola Admin Sub Unit, mis. 50 karyawan = 48 dari subunitnya + 2 dari subunit lain. */
export interface ManagedEmployeesSummary {
  total: number;
  /** Karyawan yang subunitnya sekarang = subunit akun */
  in_sub_unit: number;
  /** Karyawan dari subunit lain */
  other_sub_units: number;
}

/** Satu akun, seperti yang dikirim GET /api/admin-accounts. */
export interface UserAccountResource {
  id: string;
  /** Karyawan pemilik akun. null = akun awal (seeder) yang belum ditautkan. */
  employee: { id: string; name: string; registration_number: string | null } | null;
  /** Disalin server dari data karyawan (dipakai untuk login). null = karyawan tanpa NIK. */
  nik: string | null;
  name: string;
  email: string;
  /** "Superadmin" atau "Admin Sub Unit" (lihat USER_ROLE di fitur auth) */
  role: string;
  /** Subunit akun (Admin Sub Unit). null = Superadmin. */
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  /**
   * Karyawan yang dikelola (Admin Sub Unit). null = Superadmin (mengelola semua).
   * Opsional selama backend belum mengirimnya (tampil "-").
   */
  managed_employees?: ManagedEmployeesSummary | null;
  is_active: boolean;
  /** Waktu dinonaktifkan (ISO). null = aktif. */
  deactivated_at: string | null;
  /** Waktu login terakhir (ISO). null = belum pernah login. */
  last_login_at: string | null;
  created_at: string;
}

/**
 * Isian akun BARU yang dikirim ke POST /admin-accounts ("" = kosong).
 * Nama, email, dan kata sandi tidak dikirim: server memakai data karyawan & akun mobilenya.
 */
export interface CreateUserAccountPayload {
  employee_id: string;
  role: string;
  /** Wajib untuk Admin Sub Unit, "" untuk Superadmin */
  sub_unit_id: string;
  /** Karyawan yang dikelola (Admin Sub Unit, minimal 1). Kosong untuk Superadmin. */
  managed_employee_ids: string[];
}

/**
 * Isian akun yang DIUBAH lewat PUT /admin-accounts/{id}. Karyawan tidak bisa diganti.
 * Mengganti subunit tidak mengubah daftar karyawan yang dikelola.
 * Aktif / nonaktif lewat perintah terpisah (UserAccountRepository.setActive).
 */
export interface UpdateUserAccountPayload {
  role: string;
  sub_unit_id: string;
}

/**
 * Satu karyawan AKTIF yang bisa dipilih (GET /admin-accounts/employee-options):
 * untuk pilihan Karyawan di Tambah Akun dan tabel Karyawan yang Dikelola.
 */
export interface AccountEmployeeOption {
  /** Identitas seragam per hari ini (sub_unit = subunit penempatan sekarang) */
  employee: EmployeeIdentity;
  /** Email karyawan (tampil di form akun). Opsional: belum dikirim backend (tampil kosong). */
  email?: string | null;
  /** Level BRM jabatan sekarang, mis. "BRM 3" (lihat brmLevelNumber). null = belum ditempatkan. */
  brm_level: string | null;
  /** Punya akun mobile yang AKTIF? Syarat dibuatkan akun role. */
  has_mobile_account: boolean;
  /** Id akun role milik karyawan ini. null = belum punya (satu karyawan maksimal satu akun). */
  admin_account_id: string | null;
}
