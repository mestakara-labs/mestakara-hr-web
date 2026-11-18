import {
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ChartNoAxesCombined,
  ClipboardList,
  Database,
  Flag,
  LayoutDashboard,
  Network,
  ReceiptText,
  ScrollText,
  Signature,
  SlidersHorizontal,
  Smartphone,
  Smile,
  SquareStack,
  UserCog,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** Satu link di dalam menu yang bisa dibuka-tutup, mis. "Bidang" di dalam "Master Organisasi". */
export interface NavSubItem {
  title: string;
  url: string;
}

/**
 * Satu menu di sidebar.
 * - Tanpa `items`  -> langsung berupa link (mis. "Dasbor").
 * - Dengan `items` -> bisa dibuka-tutup dan berisi beberapa link.
 */
export interface NavItem {
  title: string;
  icon: LucideIcon;
  url?: string;
  items?: NavSubItem[];
}

/** Sekelompok menu dengan judul kecil di atasnya, mis. "Menu Utama". */
export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * DAFTAR MENU SIDEBAR.
 *
 * Untuk menambah / mengubah menu, cukup ubah data di bawah ini —
 * sidebar (src/components/layout/AppSidebar.tsx) dan breadcrumb di header
 * akan menyesuaikan sendiri.
 *
 * Pola pengelompokan: menu yang dipakai RUTIN tampil langsung; menu yang JARANG diubah
 * (data master, pengaturan) atau yang alurnya sama (usulan dengan SK) dikumpulkan dalam dropdown.
 * Memindah menu ke / dari dropdown TIDAK mengubah alamat halamannya.
 *
 * Hanya menu yang halamannya SUDAH ADA yang dicantumkan. Fitur baru (mis. Presensi) ditambahkan
 * di sini setelah halamannya dibuat.
 */
export const navigationConfig: NavGroup[] = [
  {
    label: "Menu Utama",
    items: [
      {
        title: "Dasbor",
        icon: LayoutDashboard,
        url: "/dashboard",
      },
      // Grafik yang diatur sendiri lewat tombol-tombol (topik, metrik, periode, lihat per, filter).
      { title: "Analitik SDM", icon: ChartNoAxesCombined, url: "/dashboard/analitik" },
    ],
  },
  {
    label: "Kepegawaian",
    items: [
      { title: "Data Karyawan", icon: Users, url: "/dashboard/karyawan" },
      { title: "Jabatan Karyawan", icon: BriefcaseBusiness, url: "/dashboard/jabatan-karyawan" },
      {
        // Ketiganya sama-sama usulan ber-SK dengan alur Draf -> Berlaku -> Dibatalkan.
        title: "Usulan Kepegawaian",
        icon: ClipboardList,
        items: [
          { title: "Penambahan Karyawan", url: "/dashboard/penambahan" },
          { title: "Penonaktifan Karyawan", url: "/dashboard/penonaktifan" },
          { title: "Mutasi & Penempatan", url: "/dashboard/mutasi" },
        ],
      },
      // Akun login aplikasi mobile karyawan + HP yang terikat (satu akun satu HP).
      { title: "Akun & Perangkat", icon: Smartphone, url: "/dashboard/akun-mobile" },
    ],
  },
  {
    label: "Shift & Jadwal",
    items: [
      { title: "Jadwal Kerja", icon: CalendarDays, url: "/dashboard/jadwal" },
      { title: "Regu Kerja", icon: UsersRound, url: "/dashboard/jadwal/regu" },
      {
        // Pengaturan dasar jadwal: jarang diubah (Hari Libur cukup setahun sekali).
        title: "Pengaturan Jadwal",
        icon: SlidersHorizontal,
        items: [
          { title: "Pola Kerja", url: "/dashboard/jadwal/pola" },
          { title: "Shift", url: "/dashboard/jadwal/shift" },
          { title: "Hari Libur", url: "/dashboard/jadwal/hari-libur" },
          // Titik + radius absen mandiri aplikasi mobile; dipasangkan ke Regu Kerja.
          { title: "Lokasi Absen", url: "/dashboard/jadwal/lokasi-absen" },
        ],
      },
    ],
  },
  {
    // Data dari aplikasi Mestakara HR mobile (PRD Absensi Mobile v0.3).
    label: "Absensi Mobile",
    items: [
      { title: "Absen Bertanda", icon: Flag, url: "/dashboard/absensi-mobile/bertanda" },
      { title: "Mood & Curhat", icon: Smile, url: "/dashboard/absensi-mobile/mood" },
      { title: "Verifikasi Pengajuan", icon: ClipboardCheck, url: "/dashboard/absensi-mobile/pengajuan" },
      {
        // Pengaturan layanan mandiri tahap 2: jarang diubah.
        title: "Layanan Mandiri",
        icon: SquareStack,
        items: [
          { title: "Jenis Izin & Cuti", url: "/dashboard/layanan-mandiri/jenis-izin-cuti" },
          { title: "Rekap Izin & Cuti", url: "/dashboard/layanan-mandiri/rekap-izin-cuti" },
          { title: "Aturan Pengajuan", url: "/dashboard/layanan-mandiri/aturan-pengajuan" },
          { title: "Slip Upah di Aplikasi", url: "/dashboard/upah/slip-mobile" },
        ],
      },
    ],
  },
  {
    label: "Presensi & Upah",
    items: [
      // Daftar Hadir, Lembur Reguler, dan Lembur DW (tiga tab dalam satu halaman).
      { title: "Unggah Absensi", icon: CalendarCheck2, url: "/dashboard/upah/absensi" },
      // Perhitungan upah per periode, kunci periode, ekspor Daftar Upah & SPKL.
      { title: "Daftar Upah", icon: ReceiptText, url: "/dashboard/upah/daftar-upah" },
      {
        // Data dasar upah karyawan Casual & Daily Worker.
        title: "Pengaturan Upah",
        icon: Wallet,
        items: [
          { title: "Skema Upah Karyawan", url: "/dashboard/upah/skema" },
          { title: "Kelompok Daftar Upah", url: "/dashboard/upah/kelompok" },
          { title: "Cost Center", url: "/dashboard/upah/cost-center" },
          { title: "Pengaturan Lembur", url: "/dashboard/upah/pengaturan-lembur" },
        ],
      },
      {
        // Penanda tangan Daftar Upah & SPKL: Umum, lalu khusus per kelompok / bidang.
        title: "Penanda Tangan",
        icon: Signature,
        items: [
          { title: "Umum", url: "/dashboard/upah/penanda-tangan/umum" },
          { title: "Per Kelompok Daftar Upah", url: "/dashboard/upah/penanda-tangan/kelompok" },
          { title: "Per Bidang", url: "/dashboard/upah/penanda-tangan/bidang" },
        ],
      },
    ],
  },
  {
    label: "Organisasi & Jabatan",
    items: [
      { title: "Struktur Organisasi", icon: Network, url: "/dashboard/organisasi" },
      {
        // Data master: diatur di awal, lalu hanya sesekali diubah (mis. saat ada SK struktur baru).
        title: "Master Organisasi",
        icon: Database,
        items: [
          { title: "Bidang", url: "/dashboard/organisasi/bidang" },
          { title: "Sub Unit", url: "/dashboard/organisasi/sub-unit" },
          { title: "Kategori Objek", url: "/dashboard/organisasi/kategori-objek" },
          { title: "Objek Penempatan", url: "/dashboard/organisasi/objek-penempatan" },
          { title: "Jabatan", url: "/dashboard/organisasi/jabatan" },
        ],
      },
    ],
  },
  {
    // Khusus Admin SDM: siapa boleh masuk aplikasi, dan jejak perubahan datanya.
    label: "Pengaturan Sistem",
    items: [
      { title: "Manajemen Akun", icon: UserCog, url: "/dashboard/akun" },
      { title: "Log Audit", icon: ScrollText, url: "/dashboard/log-audit" },
    ],
  },
];

/**
 * Menu yang BOLEH dibuka user ini saja (lihat canOpen di access.ts): sub-menu yang tidak boleh dibuang,
 * menu dropdown yang kosong dibuang, kelompok yang kosong dibuang.
 */
export function visibleNavigation(groups: NavGroup[], isAllowed: (url: string) => boolean): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (!item.items) return item.url && isAllowed(item.url) ? [item] : [];

        const subItems = item.items.filter((subItem) => isAllowed(subItem.url));
        return subItems.length > 0 ? [{ ...item, items: subItems }] : [];
      }),
    }))
    .filter((group) => group.items.length > 0);
}
