"use client";

import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@mestakara/ui/sidebar";

import { canOpen } from "@/config/access";
import { navigationConfig, visibleNavigation } from "@/config/navigation";
import { useUnreviewedFlaggedCount } from "@/features/absen-bertanda/ui";
import { approvalLemburModule, PENDING_HR_COUNT_QUERY as PENDING_OVERTIME_QUERY } from "@/features/approval-lembur";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { usePendingTransferCount } from "@/features/mutasi/ui";
import { pengajuanModule, PENDING_HR_COUNT_QUERY as PENDING_REQUEST_QUERY } from "@/features/pengajuan";
import { useMenuCount } from "@/hooks/useMenuCount";
import { findActiveMenu } from "@/lib/active-menu";

import { NavGroupMenu } from "./NavGroupMenu";
import { NavUser } from "./NavUser";
import { SidebarBrand } from "./SidebarBrand";

/**
 * Sidebar dashboard (mengikuti block "sidebar-07" dari @mestakara/ui):
 *
 *   ┌───────────────┐
 *   │ Logo + nama   │  SidebarBrand
 *   ├───────────────┤
 *   │ Menu Utama    │  NavGroupMenu (isi menu dari src/config/navigation.ts)
 *   │ Lainnya       │
 *   ├───────────────┤
 *   │ User + Keluar │  NavUser
 *   └───────────────┘
 *
 * collapsible="icon": di layar lebar sidebar bisa dilipat jadi deretan ikon saja.
 * Menu yang tidak boleh dibuka user ini (lihat src/config/access.ts) tidak ditampilkan.
 */
export function AppSidebar() {
  const pathname = usePathname();
  const { can } = useAuth();
  const groups = visibleNavigation(navigationConfig, (url) => canOpen(url, can));
  // Url menu yang sedang dibuka, untuk menandai menu aktif (null kalau tidak ada).
  const activeUrl = findActiveMenu(pathname)?.url ?? null;

  // Badge angka di menu: { url menu: angka }. Diambil ulang setiap pindah halaman.
  // Hanya untuk yang boleh membuka Mutasi (yang lain akan ditolak server).
  const pendingTransfers = usePendingTransferCount(pathname, can(ABILITY.transferManage));
  // Antrean absen bertanda bulan ini yang belum ditinjau, di menu "Rekap Daftar Hadir".
  const unreviewedFlagged = useUnreviewedFlaggedCount(pathname, can(ABILITY.flaggedAttendanceReview));
  // Pengajuan izin/cuti dan lembur yang Menunggu Verifikasi admin (semua tanggal).
  const pendingRequests = useMenuCount(
    () => pengajuanModule.repository.list(PENDING_REQUEST_QUERY).then((page) => page.meta.total),
    pathname,
    can(ABILITY.requestVerify),
  );
  const pendingOvertime = useMenuCount(
    () => approvalLemburModule.repository.list(PENDING_OVERTIME_QUERY).then((page) => page.meta.total),
    pathname,
    can(ABILITY.overtimeApproval),
  );
  // Hanya data yang perlu DITINDAKLANJUTI; label fitur ("Baru", "Tahap 2") tidak lagi dipasang di menu.
  const badges: Record<string, number> = {
    "/dashboard/approval-izin-cuti": pendingRequests,
    "/dashboard/approval-lembur": pendingOvertime,
    "/dashboard/mutasi": pendingTransfers,
    "/dashboard/rekap-daftar-hadir": unreviewedFlagged,
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarBrand />
      </SidebarHeader>
      <SidebarContent>
        {groups.map((group) => (
          <NavGroupMenu key={group.label} group={group} activeUrl={activeUrl} badges={badges} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
