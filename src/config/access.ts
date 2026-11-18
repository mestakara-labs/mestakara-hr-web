import { ABILITY, type Ability } from "@/features/auth";

/**
 * HAK BUKA HALAMAN: alamat halaman -> ability yang dibutuhkan untuk membukanya.
 *
 * Dipakai dua tempat, jadi cukup diatur di sini:
 *   - sidebar   : menu yang tidak boleh dibuka disembunyikan (navigation.ts tidak perlu diubah);
 *   - AccessGuard: kalau alamatnya dibuka langsung, tampil "Tidak punya akses".
 *
 * Aturan pertama yang cocok yang dipakai, jadi alamat yang lebih khusus (mis. .../create)
 * ditulis LEBIH DULU daripada induknya. Ini hanya untuk tampilan; penolakan sebenarnya di server (403).
 */
const ROUTE_ACCESS: { pattern: RegExp; ability: Ability }[] = [
  // Menu Utama
  { pattern: /^\/dashboard\/analitik(\/|$)/, ability: ABILITY.analyticsView },

  // Kepegawaian. Tambah karyawan baru = data penting; ubah = data diri (isian penting dikunci di form).
  { pattern: /^\/dashboard\/karyawan\/create(\/|$)/, ability: ABILITY.employeeEditImportant },
  { pattern: /^\/dashboard\/karyawan\/[^/]+\/edit(\/|$)/, ability: ABILITY.employeeEditPersonal },
  { pattern: /^\/dashboard\/karyawan(\/|$)/, ability: ABILITY.employeeView },
  { pattern: /^\/dashboard\/jabatan-karyawan(\/|$)/, ability: ABILITY.assignmentManage },
  { pattern: /^\/dashboard\/penambahan(\/|$)/, ability: ABILITY.activationManage },
  { pattern: /^\/dashboard\/penonaktifan(\/|$)/, ability: ABILITY.terminationManage },
  { pattern: /^\/dashboard\/mutasi(\/|$)/, ability: ABILITY.transferManage },
  { pattern: /^\/dashboard\/akun-mobile(\/|$)/, ability: ABILITY.mobileAccountView },

  // Shift & Jadwal. Pola, Shift, Hari Libur = master. Lokasi Absen = master lokasi absen mobile.
  { pattern: /^\/dashboard\/jadwal\/lokasi-absen(\/|$)/, ability: ABILITY.attendanceLocationManage },
  { pattern: /^\/dashboard\/jadwal\/regu(\/|$)/, ability: ABILITY.workGroupManage },
  { pattern: /^\/dashboard\/jadwal\/(pola|shift|hari-libur)(\/|$)/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/jadwal(\/|$)/, ability: ABILITY.scheduleManage },

  // Presensi & Upah. Pengaturan Lembur & Penanda Tangan = master; sisanya upah.
  { pattern: /^\/dashboard\/upah\/absensi(\/|$)/, ability: ABILITY.attendanceManage },
  // Slip upah di aplikasi = pengaturan layanan mandiri (angka upah tetap disaring server).
  { pattern: /^\/dashboard\/upah\/slip-mobile(\/|$)/, ability: ABILITY.selfServiceSettings },
  { pattern: /^\/dashboard\/upah\/(pengaturan-lembur|penanda-tangan)(\/|$)/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/upah(\/|$)/, ability: ABILITY.wageManage },

  // Absensi Mobile & Layanan Mandiri
  { pattern: /^\/dashboard\/absensi-mobile\/bertanda(\/|$)/, ability: ABILITY.flaggedAttendanceReview },
  { pattern: /^\/dashboard\/absensi-mobile\/mood(\/|$)/, ability: ABILITY.wellbeingView },
  { pattern: /^\/dashboard\/absensi-mobile\/pengajuan(\/|$)/, ability: ABILITY.requestVerify },
  { pattern: /^\/dashboard\/layanan-mandiri(\/|$)/, ability: ABILITY.selfServiceSettings },

  // Organisasi & Jabatan: bagan cukup bisa dilihat; master hanya Admin SDM.
  { pattern: /^\/dashboard\/organisasi\/.+/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/organisasi$/, ability: ABILITY.masterView },

  // Pengaturan Sistem
  { pattern: /^\/dashboard\/akun(\/|$)/, ability: ABILITY.accountManage },
  { pattern: /^\/dashboard\/log-audit(\/|$)/, ability: ABILITY.auditView },

  // Dasbor (paling akhir: semua alamat lain di bawah /dashboard sudah tertangkap di atas)
  { pattern: /^\/dashboard\/?$/, ability: ABILITY.dashboardView },
];

/** Ability yang dibutuhkan untuk membuka `pathname`. null = alamat tidak terdaftar (bebas dibuka). */
export function requiredAbilityFor(pathname: string): Ability | null {
  return ROUTE_ACCESS.find((rule) => rule.pattern.test(pathname))?.ability ?? null;
}

/** Apakah `pathname` boleh dibuka oleh user dengan `can` ini? */
export function canOpen(pathname: string, can: (ability: Ability) => boolean): boolean {
  const ability = requiredAbilityFor(pathname);
  return ability === null || can(ability);
}
