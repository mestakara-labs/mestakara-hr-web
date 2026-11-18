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

/** Saringan cepat di atas tabel. */
export const QUICK_FILTERS = [
  { value: "all", label: "Semua" },
  { value: "casual_without_account", label: "Casual tanpa akun" },
  { value: "never_logged_in", label: "Belum login" },
  { value: "has_pending_events", label: "Ada absen tertunda" },
  { value: "inactive", label: "Akun nonaktif" },
] as const;

export type QuickFilter = (typeof QUICK_FILTERS)[number]["value"];

export const CASUAL_STATUS = "Karyawan Casual";

export function matchesQuickFilter(row: MobileAccountRow, filter: QuickFilter): boolean {
  switch (filter) {
    case "casual_without_account":
      return row.account === null && row.employee.employment_status === CASUAL_STATUS;
    case "never_logged_in":
      return row.account?.status === "never_logged_in";
    case "has_pending_events":
      return (row.pending_events?.count ?? 0) > 0;
    case "inactive":
      return row.account?.status === "inactive";
    default:
      return true;
  }
}

/** Status kepegawaian ringkas untuk badge: "Karyawan Casual" -> "Casual". */
export function shortEmploymentStatus(status: string): string {
  return status.replace(/^Karyawan\s+/, "");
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

/** Teks kemampuan untuk badge di tabel. */
export function capabilityBadges(row: MobileAccountRow): { label: string; tone: "success" | "info" | "premium" }[] {
  const badges: { label: string; tone: "success" | "info" | "premium" }[] = [];
  if (row.capabilities.clock_self) badges.push({ label: "Absen sendiri", tone: "success" });
  if (row.capabilities.clock_subordinates) badges.push({ label: "Absen bawahan", tone: "info" });
  if (row.capabilities.approve) badges.push({ label: "Persetujuan", tone: "premium" });
  return badges;
}

/** Pengenal login utama untuk ditampilkan, mis. "NIK 2026010112". */
export function loginHint(row: Pick<MobileAccountRow, "employee" | "account">): string {
  if (row.employee.nik) return `NIK ${row.employee.nik}`;
  if (row.account?.username) return row.account.username;
  if (row.account?.email) return row.account.email;
  if (row.employee.registration_number) return `No. Reg ${row.employee.registration_number}`;
  return "-";
}
