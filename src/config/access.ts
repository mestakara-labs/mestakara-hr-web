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

  // Approval (pengajuan dari aplikasi mobile)
  { pattern: /^\/dashboard\/approval-izin-cuti(\/|$)/, ability: ABILITY.requestVerify },
  { pattern: /^\/dashboard\/approval-lembur(\/|$)/, ability: ABILITY.overtimeApproval },

  // Shift & Jadwal. Pola, Shift, Hari Libur = master.
  { pattern: /^\/dashboard\/jadwal\/regu(\/|$)/, ability: ABILITY.workGroupManage },
  { pattern: /^\/dashboard\/jadwal\/(pola|shift|hari-libur)(\/|$)/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/jadwal(\/|$)/, ability: ABILITY.scheduleManage },

  // Absensi Mobile. Lokasi Absen = master lokasi absen mobile.
  { pattern: /^\/dashboard\/akun-perangkat(\/|$)/, ability: ABILITY.mobileAccountView },
  { pattern: /^\/dashboard\/lokasi-absen(\/|$)/, ability: ABILITY.attendanceLocationManage },

  // Kehadiran: unggah file Daftar Hadir & Lembur; pengaturan pengajuan dari aplikasi mobile.
  { pattern: /^\/dashboard\/unggah-(absensi|lembur)(\/|$)/, ability: ABILITY.attendanceManage },
  { pattern: /^\/dashboard\/kehadiran\/konversi-finger-print(\/|$)/, ability: ABILITY.attendanceManage },
  { pattern: /^\/dashboard\/pengaturan-pengajuan(\/|$)/, ability: ABILITY.selfServiceSettings },

  // Rekap. Rekap Daftar Hadir: Tambah Absen Karyawan butuh hak absen manual (tab Mood disaring di halamannya).
  { pattern: /^\/dashboard\/rekap-daftar-hadir\/tambah(\/|$)/, ability: ABILITY.manualAttendanceManage },
  { pattern: /^\/dashboard\/rekap-daftar-hadir(\/|$)/, ability: ABILITY.attendanceRecapView },
  { pattern: /^\/dashboard\/rekap-izin-cuti(\/|$)/, ability: ABILITY.selfServiceSettings },
  // Rekap Lembur: hak tersendiri (bukan upah.kelola).
  { pattern: /^\/dashboard\/rekap-lembur(\/|$)/, ability: ABILITY.overtimeRecap },

  // Upah. Pengaturan Lembur & Penanda Tangan = master; sisanya upah.
  { pattern: /^\/dashboard\/upah\/(pengaturan-lembur|penanda-tangan)(\/|$)/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/upah(\/|$)/, ability: ABILITY.wageManage },

  // Organisasi & Jabatan: bagan cukup bisa dilihat; master hanya Admin SDM.
  { pattern: /^\/dashboard\/organisasi\/.+/, ability: ABILITY.masterManage },
  { pattern: /^\/dashboard\/organisasi$/, ability: ABILITY.masterView },

  // Pengaturan Sistem
  { pattern: /^\/dashboard\/manajemen-role(\/|$)/, ability: ABILITY.accountManage },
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
