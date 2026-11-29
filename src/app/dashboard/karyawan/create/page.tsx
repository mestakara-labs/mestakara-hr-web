import { redirect } from "next/navigation";

// Sama dengan halaman dashboard lain: tidak divalidasi sebagai navigasi instan.
export const instant = false;

/**
 * Alamat lama: /dashboard/karyawan/create. Karyawan baru sekarang ditambahkan lewat
 * wizard Penambahan Karyawan (dasar penambahan, dokumen, dan penempatan sekaligus).
 */
export default function TambahKaryawan() {
  redirect("/dashboard/penambahan/create");
}
