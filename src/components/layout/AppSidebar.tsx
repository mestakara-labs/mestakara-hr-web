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
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { usePendingTransferCount } from "@/features/mutasi/ui";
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
  const badges: Record<string, number> = { "/dashboard/mutasi": pendingTransfers };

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
