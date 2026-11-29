/**
 * ATURAN AKUN & PERANGKAT (tanpa React).
 */
import type { MobileAccountRow, MobileAccountStatus } from "./mobile-account";

export const MOBILE_ACCOUNT_STATUS_LABEL: Record<MobileAccountStatus | "none", string> = {
  active: "Aktif",
  never_logged_in: "Belum Login",
  awaiting_device: "Menunggu HP Baru",
  inactive: "Nonaktif",
  none: "Belum Ada Akun",
};

export const MOBILE_ACCOUNT_STATUS_TONE: Record<MobileAccountStatus | "none", "success" | "warning" | "info" | "neutral"> = {
  active: "success",
  never_logged_in: "warning",
  awaiting_device: "info",
  inactive: "neutral",
  none: "neutral",
};

/** Status akun satu baris, termasuk "none" (belum punya akun). */
export function accountStatusOf(row: MobileAccountRow): MobileAccountStatus | "none" {
  return row.account?.status ?? "none";
}

export const CASUAL_STATUS = "Karyawan Casual";

/** Status kepegawaian ringkas untuk badge: "Karyawan Casual" -> "Casual". Kosong -> "-". */
export function shortEmploymentStatus(status: string | null, emptyLabel = "-"): string {
  return status ? status.replace(/^Karyawan\s+/, "") : emptyLabel;
}

/** Alasan melepas ikatan HP (kode = yang dikirim ke server). "other" wajib disertai teks. */
export const UNBIND_REASONS = [
  { value: "broken", label: "HP rusak" },
  { value: "replaced", label: "Ganti HP baru" },
  { value: "lost", label: "HP hilang" },
  { value: "other", label: "Lainnya" },
] as const;

export type UnbindReason = (typeof UNBIND_REASONS)[number]["value"];

/** Aturan username: opsional; minimal satu huruf, tanpa spasi, 3–30 karakter (huruf, angka, titik, garis bawah, strip). */
export function usernameError(username: string): string | undefined {
  const value = username.trim();
  if (value === "") return undefined;
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(value)) return "Username 3–30 karakter: huruf, angka, titik, garis bawah, atau strip, tanpa spasi";
  if (!/[A-Za-z]/.test(value)) return "Username harus berisi minimal satu huruf";
  return undefined;
}

export const MIN_MOBILE_PASSWORD_LENGTH = 8;

const PASSWORD_WORDS = ["Kebun", "Petik", "Teh", "Daun", "Pucuk", "Embun", "Bukit", "Lembah", "Kabut", "Saung"];

/**
 * Kata sandi awal acak yang mudah dibacakan, mis. "Kebun#4821".
 * Memakai crypto.getRandomValues (bukan Math.random).
 */
export function generatePassword(): string {
  const numbers = new Uint32Array(2);
  crypto.getRandomValues(numbers);
  const word = PASSWORD_WORDS[numbers[0] % PASSWORD_WORDS.length];
  const digits = String(numbers[1] % 10000).padStart(4, "0");
  return `${word}#${digits}`;
}

/** Pengenal login utama untuk ditampilkan, mis. "NIK 2026010112". */
export function loginHint(row: Pick<MobileAccountRow, "employee" | "account">): string {
  if (row.employee.nik) return `NIK ${row.employee.nik}`;
  if (row.account?.username) return row.account.username;
  if (row.account?.email) return row.account.email;
  if (row.employee.registration_number) return `No. Reg ${row.employee.registration_number}`;
  return "-";
}
