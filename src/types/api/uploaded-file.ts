/**
 * FILE UNGGAHAN (dipakai banyak fitur: karyawan, penambahan, mutasi, penonaktifan, dan FileUploadField).
 */

/** Keterangan sebuah file yang diunggah (isi filenya tidak ikut dikirim). */
export interface UploadedFileInfo {
  /** Nama file, mis. "SK-Pengangkatan.pdf" */
  name: string;
  /** Ukuran dalam byte */
  size: number;
  /** Jenis file, mis. "application/pdf" */
  type: string;
}
