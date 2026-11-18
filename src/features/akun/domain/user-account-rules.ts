/**
 * ATURAN AKUN LOGIN, dipakai form (browser) dan data mock (server) supaya sama:
 *
 *   1. Admin Sub Unit WAJIB punya satu sub unit; Admin SDM tidak punya sub unit (mengelola semua).
 *   2. Kata sandi minimal 8 karakter; wajib saat membuat akun, opsional saat edit (kosong = tidak diubah).
 *   3. Satu karyawan paling banyak punya satu akun; email & NIK tidak boleh sama dengan akun lain (dicek server).
 *      NIK akun disalin server dari data karyawan.
 *   4. Admin SDM terakhir yang aktif tidak boleh dinonaktifkan, dihapus, atau diturunkan perannya; akun sendiri
 *      tidak boleh dinonaktifkan atau dihapus (dicek server).
 */
import { USER_ROLE } from "@/features/auth";

/** Pilihan peran di form. */
export const ROLE_OPTIONS = [
  { value: USER_ROLE.adminSdm, label: "Admin SDM (semua sub unit)" },
  { value: USER_ROLE.adminSubUnit, label: "Admin Sub Unit" },
];

/** Panjang minimal kata sandi. */
export const MIN_PASSWORD_LENGTH = 8;

/** Apakah peran ini wajib memilih sub unit? */
export function needsSubUnit(role: string): boolean {
  return role === USER_ROLE.adminSubUnit;
}

/** Pesan error kata sandi, atau undefined kalau benar. `isNew` = akun baru (kata sandi wajib). */
export function checkPassword(password: string, isNew: boolean): string | undefined {
  if (!password) return isNew ? "Kata sandi wajib diisi" : undefined;
  if (password.length < MIN_PASSWORD_LENGTH) return `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`;
  return undefined;
}
