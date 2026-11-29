/**
 * PERAN & KEMAMPUAN (ability) user yang login.
 *
 * Matriks "peran X boleh apa" dipegang BACKEND: respons login / me mengirim daftar `abilities`
 * milik user. Front end tidak menghitung ulang matriks itu, hanya bertanya `can(user, ABILITY.x)`
 * (lihat auth-user.ts). Jadi aturan akses cukup ditulis di satu tempat.
 *
 * Nama ability = "<area>.<aksi>", sama persis dengan yang dikirim backend.
 * Kontrak lengkap: docs/prompt-backend-rbac-objek-tunggal.md (Bagian B).
 */

/** Peran akun login (nilai `role` dari backend). */
export const USER_ROLE = {
  /**
   * Superadmin Kantor Induk: semua akses, semua sub unit. Backend mengganti nilainya dari "Admin SDM" menjadi
   * "Superadmin" pada 23 Nov 2026 (prompt backend desain v2, Keputusan no. 1).
   */
  adminSdm: "Superadmin",
  /** Admin satu sub unit: absensi, lembur, jadwal, regu, dan data diri karyawan di sub unitnya. */
  adminSubUnit: "Admin Sub Unit",
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

/** Nilai lama peran Superadmin, masih mungkin ada di data lama (mis. log audit lama atau backend yang belum dimigrasi). */
const LEGACY_SUPERADMIN_ROLE = "Admin SDM";

/** Nama peran untuk ditampilkan: nilai lama "Admin SDM" juga tampil "Superadmin"; peran lain apa adanya. */
export function roleLabel(role: string): string {
  return role === LEGACY_SUPERADMIN_ROLE ? USER_ROLE.adminSdm : role;
}

/** Apakah peran ini Superadmin? Menerima nilai baru "Superadmin" dan nilai lama "Admin SDM". */
export function isSuperadminRole(role: string | null | undefined): boolean {
  return role === USER_ROLE.adminSdm || role === LEGACY_SUPERADMIN_ROLE;
}

/** Semua kemampuan yang dikenal front end. */
export const ABILITY = {
  dashboardView: "dashboard.lihat",
  analyticsView: "analitik.lihat",

  employeeView: "karyawan.lihat",
  /** Alamat, telepon, pendidikan, keluarga, foto, dan sebagainya */
  employeeEditPersonal: "karyawan.ubah-data-diri",
  /** NIK, No. Registrasi, status kepegawaian, tanggal masuk, rekening, upah / cost center */
  employeeEditImportant: "karyawan.ubah-data-penting",

  attendanceManage: "absensi.kelola",
  overtimeManage: "lembur.kelola",
  scheduleManage: "jadwal.kelola",
  workGroupManage: "regu.kelola",
  /** Mengunci & membuka kembali periode upah */
  periodLock: "periode.kunci",

  assignmentManage: "jabatan-karyawan.kelola",
  transferManage: "mutasi.kelola",
  activationManage: "penambahan.kelola",
  terminationManage: "penonaktifan.kelola",

  /** Skema upah, daftar upah, kelompok upah, cost center */
  wageManage: "upah.kelola",

  /** Melihat master (untuk pilihan di form) */
  masterView: "master.lihat",
  /** Bidang, jabatan, sub unit, kategori & objek penempatan, pola, shift, hari libur, penanda tangan, pengaturan lembur */
  masterManage: "master.kelola",

  accountManage: "akun.kelola",
  auditView: "audit.lihat",

  // --- Penunjang aplikasi mobile (kontrak: docs/prompt-backend-mobile.md) ---
  /** Master Lokasi Absen (titik + radius absen mandiri) */
  attendanceLocationManage: "lokasi-absen.kelola",
  /** Melihat daftar & detail Akun & Perangkat (Admin Sub Unit: karyawan sub unitnya) */
  mobileAccountView: "akun-mobile.lihat",
  /** Reset kata sandi, lepas ikatan HP, cabut token */
  mobileAccountAssist: "akun-mobile.bantu",
  /** Buat akun mobile (satu / massal), ubah username, aktif / nonaktif */
  mobileAccountManage: "akun-mobile.kelola",
  /** Meninjau absen mobile bertanda (di luar area, offline, oleh atasan, dinas luar) */
  flaggedAttendanceReview: "absen-bertanda.tinjau",
  /** Dasbor mood & membaca curhat (khusus Admin SDM) */
  wellbeingView: "mood.lihat",
  /** Verifikasi pengajuan izin, cuti, lembur, dan dinas luar yang sudah disetujui atasan */
  requestVerify: "pengajuan.verifikasi",
  /** Jenis izin & cuti, aturan pengajuan, rekap izin & cuti, slip upah di aplikasi */
  selfServiceSettings: "layanan-mandiri.atur",

  // --- Desain v2 (prompt backend desain v2, "Hak akses") ---

  /** Rekap Daftar Hadir & Detail Absensi Karyawan (Admin Sub Unit: sub unitnya pada tanggal absen) */
  attendanceRecapView: "rekap-hadir.lihat",
  /** Tambah Absen Karyawan (absen manual per karyawan / per regu) dan membatalkannya */
  manualAttendanceManage: "absen-manual.kelola",
  /** Approval Lembur: lihat, setujui, tolak, setujui massal (khusus Superadmin) */
  overtimeApproval: "lembur.approval",
  /** Menyesuaikan jam lembur yang disetujui (khusus Superadmin) */
  overtimeAdjust: "lembur.sesuaikan",
  /** Rekap Lembur + ekspor */
  overtimeRecap: "lembur.rekap",
} as const;

export type Ability = (typeof ABILITY)[keyof typeof ABILITY];

/** Semua ability, mis. untuk super admin. */
export const ALL_ABILITIES: Ability[] = Object.values(ABILITY);
