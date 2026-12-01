/**
 * NAMA JABATAN + KETERANGAN untuk ditampilkan.
 *
 * Ada jabatan bernama sama di bidang / wilayah berbeda, mis. dua jabatan "Supervisor"
 * (satu di bidang F&B, satu di bidang Operasional). Supaya bisa dibedakan, keterangan
 * jabatan (isian "Keterangan" di master Jabatan) ditulis di dalam kurung:
 *
 *   formatPositionTitle("Supervisor", "F&B")  -> "Supervisor (F&B)"
 *   formatPositionTitle("Supervisor", null)   -> "Supervisor"
 *   formatPositionTitle("Supervisor", "  ")   -> "Supervisor"
 *
 * SEMUA tampilan yang menampilkan jabatan memakai fungsi ini, supaya formatnya seragam.
 */
export function formatPositionTitle(title: string, description?: string | null): string {
  const note = description?.trim();
  return note ? `${title} (${note})` : title;
}

/**
 * Sama seperti formatPositionTitle, tapi judulnya boleh kosong (karyawan belum ditempatkan).
 *
 *   formatOptionalPositionTitle(null, null)         -> null
 *   formatOptionalPositionTitle("Supervisor", "F&B") -> "Supervisor (F&B)"
 */
export function formatOptionalPositionTitle(
  title: string | null | undefined,
  description?: string | null,
): string | null {
  return title ? formatPositionTitle(title, description) : null;
}
