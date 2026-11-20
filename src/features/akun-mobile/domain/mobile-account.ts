/**
 * AKUN & PERANGKAT: akun login aplikasi Mestakara HR mobile milik karyawan (PRD 4.1, 8.4).
 *
 * Satu baris per KARYAWAN (termasuk yang belum punya akun). Satu akun hanya aktif di satu HP;
 * pindah HP lewat "Lepas Ikatan HP". Kemampuan dihitung server dari status kepegawaian & relasi jabatan
 * saat login (tidak disimpan sebagai peran).
 */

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
  employee: {
    id: string;
    name: string;
    nik: string | null;
    registration_number: string | null;
    employment_status: string;
    position_title: string | null;
    sub_unit_name: string | null;
  };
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

export interface MobileAccountSummary {
  active_accounts: number;
  active_employees: number;
  casual_without_account: number;
  bound_devices: number;
  never_logged_in: number;
  pending_events: { count: number; devices: number };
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
  month_summary: {
    present_days: number;
    late_minutes: number;
    outside_area_count: number;
    subordinate_events_recorded: number;
  };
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
