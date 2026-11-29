/**
 * ATURAN AKUN LOGIN, dipakai form (browser) dan data mock (server) supaya sama:
 *
 *   1. Admin Sub Unit WAJIB punya satu subunit dan minimal satu karyawan yang dikelola;
 *      Superadmin tidak punya subunit (mengelola semua karyawan).
 *   2. Akun hanya untuk karyawan AKTIF yang SUDAH punya akun mobile. Nama, email, NIK, dan kata sandi
 *      mengikuti karyawan / akun mobilenya (kata sandi diubah lewat menu Akun & Perangkat).
 *   3. Satu karyawan paling banyak punya satu akun (dicek server).
 *   4. Superadmin terakhir yang aktif tidak boleh dinonaktifkan, dihapus, atau diturunkan perannya; akun sendiri
 *      tidak boleh dinonaktifkan atau dihapus (dicek server).
 */
import { USER_ROLE } from "@/features/auth";

/** Pilihan peran di form. */
export const ROLE_OPTIONS = [
  { value: USER_ROLE.adminSdm, label: "Superadmin (semua sub unit)" },
  { value: USER_ROLE.adminSubUnit, label: "Admin Sub Unit" },
];

/** Pesan untuk karyawan yang belum punya akun mobile. */
export const NO_MOBILE_ACCOUNT_MESSAGE = "Karyawan belum punya akun mobile. Buat dulu di menu Akun & Perangkat.";

/** Apakah peran ini wajib memilih subunit dan karyawan yang dikelola? */
export function needsSubUnit(role: string): boolean {
  return role === USER_ROLE.adminSubUnit;
}
