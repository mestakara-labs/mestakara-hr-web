import {
  BriefcaseBusiness,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  Clock,
  ChartNoAxesCombined,
  ClipboardList,
  Database,
  FingerprintPattern,
  Flag,
  LayoutDashboard,
  MapPin,
  Network,
  ReceiptText,
  ScrollText,
  Signature,
  SlidersHorizontal,
  Smartphone,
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
 * Badge di menu HANYA angka data yang perlu ditindaklanjuti (diatur di AppSidebar.tsx); tidak ada label fitur
 * seperti "Baru" / "Tahap 2". Alamat halaman mengikuti nama menunya (mis. Rekap Daftar Hadir = /dashboard/rekap-daftar-hadir).
 *
 * Hanya menu yang halamannya SUDAH ADA yang dicantumkan. Fitur baru (mis. Approval Lembur) ditambahkan
 * di sini setelah halamannya dibuat.
 *
 * Susunan grup mengikuti desain v2 (design/hr-web-admin.figcraft.v2.figcraft, page 00 "Peta Halaman").
 * "Mood & Curhat" dan "Slip Upah di Aplikasi" tidak lagi punya menu: isinya menjadi tab di
 * Rekap Daftar Hadir dan Daftar Upah.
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
    // Persetujuan pengajuan dari aplikasi mobile (layanan mandiri tahap 2).
    label: "Approval",
    items: [
      // Izin, cuti, dan dinas luar. Lembur punya menu sendiri karena langsung menambah biaya upah.
      { title: "Approval Izin/Cuti", icon: ClipboardCheck, url: "/dashboard/approval-izin-cuti" },
      // Lembur dari aplikasi mobile; admin boleh menyesuaikan jam karena langsung menambah biaya upah.
      { title: "Approval Lembur", icon: Clock, url: "/dashboard/approval-lembur" },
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
        ],
      },
    ],
  },
  {
    // Penunjang aplikasi Mestakara HR mobile (PRD Absensi Mobile v0.3, tahap 1).
    label: "Absensi Mobile",
    items: [
      // Akun login aplikasi mobile karyawan + HP yang terikat (satu akun satu HP).
      { title: "Akun & Perangkat", icon: Smartphone, url: "/dashboard/akun-perangkat" },
      // Titik + radius absen mandiri; dipasangkan ke Regu Kerja.
      { title: "Lokasi Absen", icon: MapPin, url: "/dashboard/lokasi-absen" },
    ],
  },
  {
    // Data kehadiran yang masuk lewat file, dan aturan pengajuan dari aplikasi mobile.
    label: "Kehadiran",
    items: [
      {
        title: "Unggah File",
        icon: CalendarCheck2,
        items: [
          // Daftar Hadir karyawan Casual & Daily Worker.
          { title: "Unggah Absensi", url: "/dashboard/unggah-absensi" },
          // Lembur Reguler & Lembur DW, dipisah dari Unggah Absensi (desain v2).
          { title: "Unggah Lembur", url: "/dashboard/unggah-lembur" },
        ],
      },
      // File ekspor mesin finger print -> Daftar Hadir karyawan Casual & Daily Worker (desain v2, 30 Nov 2026).
      { title: "Konversi Finger Print", icon: FingerprintPattern, url: "/dashboard/kehadiran/konversi-finger-print" },
      {
        // Dulu "Layanan Mandiri": pengaturan pengajuan dari aplikasi mobile, jarang diubah.
        title: "Pengaturan Pengajuan",
        icon: SquareStack,
        items: [
          { title: "Jenis Izin & Cuti", url: "/dashboard/pengaturan-pengajuan/jenis-izin-cuti" },
          { title: "Aturan Pengajuan", url: "/dashboard/pengaturan-pengajuan/aturan-pengajuan" },
        ],
      },
    ],
  },
  {
    label: "Rekap",
    items: [
      // Dulu "Absen Bertanda". Angka di menu = antrean absen bertanda yang belum ditinjau.
      { title: "Rekap Daftar Hadir", icon: Flag, url: "/dashboard/rekap-daftar-hadir" },
      {
        title: "Rekap Izin & Cuti",
        icon: CalendarRange,
        url: "/dashboard/rekap-izin-cuti",
      },
      // Lembur yang sudah disetujui per periode; menjadi komponen lembur di Daftar Upah.
      { title: "Rekap Lembur", icon: Clock, url: "/dashboard/rekap-lembur" },
    ],
  },
  {
    label: "Upah",
    items: [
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
    // Khusus Superadmin: siapa boleh masuk aplikasi (peran), dan jejak perubahan datanya.
    label: "Pengaturan Sistem",
    items: [
      { title: "Manajemen Role", icon: UserCog, url: "/dashboard/manajemen-role" },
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
