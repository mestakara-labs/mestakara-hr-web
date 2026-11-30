/**
 * PILIHAN SARINGAN LOG AUDIT. Kode = nilai yang dikirim ke server (sama dengan enum backend
 * AuditAction & AuditEntity); label = teks tampilan.
 */

/** Jumlah baris per halaman (server membatasi maksimal 100). */
export const AUDIT_PER_PAGE = 25;

/** Rentang bawaan saat halaman dibuka: 30 hari terakhir. */
export const AUDIT_DEFAULT_DAYS = 30;

/** Jenis kejadian. */
export const AUDIT_ACTIONS = [
  { value: "dibuat", label: "Dibuat" },
  { value: "diubah", label: "Diubah" },
  { value: "dihapus", label: "Dihapus" },
  { value: "dikunci", label: "Dikunci" },
  { value: "dibuka", label: "Dibuka" },
  { value: "diunggah", label: "Diunggah" },
  { value: "diterapkan", label: "Diterapkan" },
  { value: "dibatalkan", label: "Dibatalkan" },
  { value: "login", label: "Login" },
];

/** Jenis data. */
export const AUDIT_ENTITY_OPTIONS = [
  { value: "karyawan", label: "Karyawan" },
  { value: "pendidikan-karyawan", label: "Pendidikan Karyawan" },
  { value: "keluarga-karyawan", label: "Keluarga Karyawan" },
  { value: "rekening-bank", label: "Rekening Bank" },
  { value: "cost-center-karyawan", label: "Cost Center Karyawan" },
  { value: "skema-upah", label: "Skema Upah" },
  { value: "jabatan-karyawan", label: "Jabatan Karyawan" },
  { value: "atasan", label: "Atasan Langsung" },
  { value: "mutasi", label: "Mutasi & Penempatan" },
  { value: "mutasi-karyawan", label: "Karyawan Mutasi" },
  { value: "penambahan", label: "Penambahan Karyawan" },
  { value: "penambahan-karyawan", label: "Karyawan Penambahan" },
  { value: "penonaktifan", label: "Penonaktifan Karyawan" },
  { value: "penonaktifan-karyawan", label: "Karyawan Penonaktifan" },
  { value: "regu", label: "Regu Kerja" },
  { value: "anggota-regu", label: "Anggota Regu" },
  { value: "jadwal", label: "Jadwal Kerja" },
  { value: "sel-jadwal", label: "Sel Jadwal" },
  { value: "sk-organisasi", label: "SK Organisasi" },
  { value: "bidang", label: "Bidang" },
  { value: "jabatan", label: "Jabatan" },
  { value: "sub-unit", label: "Sub Unit" },
  { value: "kategori-objek", label: "Kategori Objek" },
  { value: "objek-penempatan", label: "Objek Penempatan" },
  { value: "shift", label: "Shift" },
  { value: "hari-libur", label: "Hari Libur" },
  { value: "pola-kerja", label: "Pola Kerja" },
  { value: "slot-pola", label: "Slot Pola" },
  { value: "cost-center", label: "Cost Center" },
  { value: "kelompok-upah", label: "Kelompok Daftar Upah" },
  { value: "pengaturan-lembur", label: "Pengaturan Lembur" },
  { value: "penanda-tangan", label: "Penanda Tangan" },
  { value: "potongan-upah", label: "Potongan Daftar Upah" },
  { value: "periode-upah", label: "Periode Upah" },
  { value: "unggah-absensi", label: "Unggah Absensi" },
  { value: "konversi-finger-print", label: "Konversi Finger Print" },
  { value: "pemetaan-id-mesin", label: "Pemetaan ID Mesin" },
  { value: "pengaturan-finger-print", label: "Pengaturan Konversi Finger Print" },
  { value: "lembur-dw", label: "Rekomendasi Lembur DW" },
  { value: "akun", label: "Akun" },
  // Penunjang aplikasi mobile
  { value: "lokasi-absen", label: "Lokasi Absen" },
  { value: "akun-mobile", label: "Akun Mobile" },
  { value: "jenis-izin-cuti", label: "Jenis Izin & Cuti" },
  { value: "aturan-pengajuan", label: "Aturan Pengajuan" },
  { value: "pengajuan", label: "Pengajuan Layanan Mandiri" },
];

/** Label kejadian, mis. "diubah" -> "Diubah". Kode tak dikenal ditampilkan apa adanya. */
export function actionLabel(action: string): string {
  return AUDIT_ACTIONS.find((item) => item.value === action)?.label ?? action;
}
