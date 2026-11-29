/**
 * KOLOM TETAP (sticky) di tabel yang digeser ke samping (desain v2).
 *
 *   ┌───┬────────────────┬─────────────────── geser ──►
 *   │ ☐ │ Siti Rahmawati │ NIK  No. Registrasi  Jabatan ...
 *   └───┴────────────────┴───────────────────
 *     ^ tetap terlihat saat tabel digeser
 *
 * Dipakai DataTable (lewat `meta.sticky`) maupun tabel biasa yang dihalamankan server:
 *
 *   <TableHead className={stickyHeadClass("left-0")}>...</TableHead>
 *   <TableCell className={stickyCellClass("left-10", { edge: true })}>...</TableCell>
 *
 * `left` = jarak dari kiri sebagai kelas Tailwind TERTULIS LENGKAP (mis. "left-0", "left-10"), supaya ikut
 * terbaca Tailwind. Kolom centang lebarnya w-10, jadi kolom tetap kedua memakai "left-10".
 * `edge` = kolom tetap terakhir: diberi garis batas kanan supaya isi yang lewat di bawahnya tidak menyatu.
 */
import { cn } from "cn";

/** Pilihan kolom tetap di `meta.sticky` DataTable. */
export interface StickyColumn {
  /** Kelas Tailwind jarak dari kiri, mis. "left-0" */
  left: string;
  /** Kolom tetap terakhir (diberi garis batas kanan) */
  edge?: boolean;
}

/**
 * Kolom hanya dibekukan mulai layar `md` (≥768px). Di layar ponsel lebar kolom nama (+ No/centang) bisa
 * memakan separuh layar dan menutupi kolom lain saat digeser, jadi di sana tabel digeser utuh seperti biasa.
 * `left` (kelas maupun gaya inline) tidak berpengaruh selama sel belum `sticky`.
 */
const STICKY = "md:sticky";
const EDGE = "md:shadow-[inset_-1px_0_0_var(--color-border)]";

/** Kelas sel JUDUL kolom tetap. Latarnya sama dengan latar judul tabel. */
export function stickyHeadClass(left: string, options: { edge?: boolean } = {}): string {
  return cn(STICKY, "z-20 bg-subtle", left, options.edge && EDGE);
}

/**
 * Kelas sel ISI kolom tetap. Latarnya harus padat (bukan transparan) dan mengikuti warna baris belang
 * tabel `striped`, supaya isi kolom lain tidak tembus terlihat saat digeser.
 */
export function stickyCellClass(left: string, options: { edge?: boolean } = {}): string {
  return cn(
    STICKY,
    "z-10 bg-surface",
    "group-data-[striped=true]/table:[tr:nth-child(even)_&]:bg-subtle",
    left,
    options.edge && EDGE,
  );
}
