/**
 * AKUN LOGIN yang dikelola Admin SDM (menu Manajemen Akun): siapa yang boleh masuk aplikasi,
 * dengan peran apa, dan (untuk Admin Sub Unit) sub unit mana yang dikelolanya.
 *
 * Satu karyawan paling banyak punya satu akun. Kata sandi tidak pernah dikirim ke browser.
 */

/** Satu akun, seperti yang dikirim GET /api/admin-accounts. */
export interface UserAccountResource {
  id: string;
  /** Karyawan pemilik akun. null = akun awal (seeder) yang belum ditautkan. */
  employee: { id: string; name: string; registration_number: string | null } | null;
  /** Disalin server dari data karyawan (dipakai untuk login). null = karyawan tanpa NIK. */
  nik: string | null;
  name: string;
  email: string;
  /** "Admin SDM" atau "Admin Sub Unit" (lihat USER_ROLE di fitur auth) */
  role: string;
  /** Sub unit yang dikelola (Admin Sub Unit). null = semua (Admin SDM). */
  sub_unit: { id: string; name: string; afdeling_code: string | null } | null;
  is_active: boolean;
  /** Waktu dinonaktifkan (ISO). null = aktif. */
  deactivated_at: string | null;
  /** Waktu login terakhir (ISO). null = belum pernah login. */
  last_login_at: string | null;
  created_at: string;
}

/**
 * Isian akun yang DIKIRIM ("" = kosong). NIK tidak dikirim: server menyalinnya dari data karyawan.
 * Aktif / nonaktif lewat perintah terpisah (UserAccountRepository.setActive).
 */
export interface UserAccountPayload {
  employee_id: string;
  name: string;
  email: string;
  role: string;
  /** Wajib untuk Admin Sub Unit, "" untuk Admin SDM */
  sub_unit_id: string;
  /** Wajib saat membuat akun. Saat edit: "" = kata sandi tidak diubah. */
  password: string;
}
