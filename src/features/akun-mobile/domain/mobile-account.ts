/**
 * AKUN & PERANGKAT: akun login aplikasi Mestakara HR mobile milik karyawan (PRD 4.1, 8.4).
 *
 * Satu baris per KARYAWAN (termasuk yang belum punya akun). Satu akun hanya aktif di satu HP;
 * pindah HP lewat "Lepas Ikatan HP". Kemampuan dihitung server dari status kepegawaian & relasi jabatan
 * saat login (tidak disimpan sebagai peran).
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

/**
 * Status akun:
 *   active           sudah login dan terikat ke HP
 *   never_logged_in  akun dibuat, belum pernah login
 *   awaiting_device  ikatan HP dilepas, menunggu login dari HP baru
 *   inactive         akun dinonaktifkan
 */
export type MobileAccountStatus = "active" | "never_logged_in" | "awaiting_device" | "inactive";

export interface MobileAccountCapabilities {
  /** Absen untuk diri sendiri (Karyawan Casual) */
  clock_self: boolean;
  /** Absen untuk bawahan Casual */
  clock_subordinates: boolean;
  subordinate_count: number;
  /** Menyetujui pengajuan bawahan (tahap 2) */
  approve: boolean;
  /** Layanan mandiri: upah, lembur, izin & cuti (tahap 2) */
  self_service: boolean;
}

/** Satu baris daftar Akun & Perangkat. */
export interface MobileAccountRow {
  /** Identitas karyawan yang seragam di semua tabel desain v2 (prompt backend desain v2, Bagian A) */
  employee: EmployeeIdentity;
  /** null = karyawan belum punya akun */
  account: {
    id: string;
    email: string | null;
    username: string | null;
    status: MobileAccountStatus;
    last_login_at: string | null;
    /** Akun juga punya peran web (Admin SDM / Admin Sub Unit). Admin Sub Unit tidak boleh membantu akun ini. */
    has_web_access?: boolean;
  } | null;
  capabilities: MobileAccountCapabilities;
  /** HP yang sedang terikat. null = belum / tidak ada */
  device: { name: string; bound_at: string; last_seen_at: string | null } | null;
  /** HP terakhir yang dilepas (untuk status "Menunggu HP Baru") */
  last_unbound: { device_name: string; unbound_at: string } | null;
  /** Jumlah absen yang masih tertahan di HP, menurut laporan HP terakhir (header X-Pending-Events) */
  pending_events: { count: number; reported_at: string } | null;
}

/**
 * Ringkasan untuk empat kartu di atas tabel (desain v2):
 *   Akun Aktif | Casual Siap Absen | Perangkat Terikat | Perlu Bantuan Admin
 *
 * Isian bertanda `?` baru ada setelah backend mengikuti prompt desain v2 (Bagian I). Selama belum ada,
 * kartunya menampilkan "-" dan keterangan "belum tersedia dari server", bukan angka 0 yang menyesatkan.
 */
export interface MobileAccountSummary {
  active_accounts: number;
  active_employees: number;
  casual_without_account: number;
  bound_devices: number;
  never_logged_in: number;
  pending_events: { count: number; devices: number };
  /**
   * Akun berstatus "active" (aktif DAN HP terikat) per status kepegawaian, mis. [{ label: "Karyawan Casual", count: 301 }]
   * (terbanyak dulu). `label` null = karyawan tanpa status kepegawaian. Selisih dengan `active_accounts` = belum login /
   * menunggu HP baru.
   */
  active_by_status?: { label: string | null; count: number }[];
  inactive_accounts?: number;
  /** Karyawan Casual aktif: siap absen = punya akun aktif DAN HP terikat */
  casual?: {
    total: number;
    ready: number;
    never_logged_in: number;
    without_account: number;
    /** Anggota regu yang regunya belum punya lokasi absen aktif (tidak bisa absen di dalam area) */
    in_groups_without_location: number;
  };
  /** HP terikat per versi Android & versi aplikasi */
  devices?: {
    android_14_plus: number;
    android_11_13: number;
    android_10_below: number;
    /** Versi aplikasi di bawah `min_app_version` */
    outdated_app: number;
    min_app_version: string;
    /** Lepas ikatan HP (ganti HP) sejak tanggal 1 bulan ini */
    changed_this_month: number;
  };
  /** Akun yang butuh tindakan admin (satu akun dihitung sekali di `total`) */
  needs_help?: {
    total: number;
    /** Akun dibuat lebih dari 7 hari lalu tetapi belum pernah login */
    not_logged_in_7_days: number;
    awaiting_device: number;
    pending_events: number;
  };
}

/** Satu baris riwayat akun & perangkat. */
export interface MobileAccountHistoryItem {
  /** created | first_login_bound | password_reset | device_unbound | tokens_revoked | activated | deactivated | username_changed */
  event: string;
  /** Teks aktivitas dari server, mis. "Lepas ikatan HP" */
  label: string;
  /** Keterangan tambahan, mis. alasan lepas HP */
  note: string | null;
  device_name: string | null;
  actor_name: string | null;
  created_at: string;
}

/** Detail satu akun (halaman Detail Akun). */
export interface MobileAccountDetail extends Omit<MobileAccountRow, "account" | "device"> {
  account: NonNullable<MobileAccountRow["account"]>;
  device: {
    name: string;
    platform: string | null;
    os_version: string | null;
    app_version: string | null;
    /** Disamarkan, mis. "8f3a…c21e" */
    device_id: string;
    bound_at: string;
    last_seen_at: string | null;
  } | null;
  /** refresh_expires_at null = belum ada token aktif */
  tokens: { refresh_expires_at: string | null } | null;
  history: MobileAccountHistoryItem[];
  /** Jumlah lokasi regu aktif yang dikirim ke HP */
  cached_locations_count: number;
}

export interface CreateMobileAccountPayload {
  employee_id: string;
  username: string;
  password: string;
}

/** Hasil buat akun massal: kata sandi awal hanya dikirim SEKALI. */
export interface BulkCreateResult {
  created: { employee_id: string; name: string; login_hint: string; password: string }[];
  failed: { employee_id: string; name: string; reason: string }[];
}

/** Hasil reset kata sandi / lepas HP: ikut dikirim absen yang masih tertahan di HP lama. */
export interface DeviceActionResult {
  pending_events: { count: number; reported_at: string } | null;
}
