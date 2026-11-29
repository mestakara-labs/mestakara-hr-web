/** Alamat halaman Tambah Absen Karyawan (absen manual). */
export const MANUAL_ATTENDANCE_URL = "/dashboard/rekap-daftar-hadir/tambah";

/**
 * Tombol KOREKSI MANUAL di pop up Detail Absen: buka form Per Karyawan yang sudah terisi karyawan & tanggal.
 * `back` = alamat untuk tombol kembali / Batal / setelah simpan (bawaan Rekap Daftar Hadir).
 *
 *   manualCorrectionHref("emp-1", "2026-11-19") -> /dashboard/rekap-daftar-hadir/tambah?employee_id=emp-1&date=2026-11-19
 */
export function manualCorrectionHref(employeeId: string, date: string, back?: string): string {
  const params = new URLSearchParams({ employee_id: employeeId, date });
  if (back) params.set("back", back);
  return `${MANUAL_ATTENDANCE_URL}?${params.toString()}`;
}
