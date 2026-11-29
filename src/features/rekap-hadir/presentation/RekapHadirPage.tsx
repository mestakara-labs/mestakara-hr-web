"use client";

import Link from "next/link";
import { ClipboardList, Lock, Plus, Smile } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@mestakara/ui/tabs";

import { PageHeader } from "@/components/shared/PageHeader";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { MoodTab } from "@/features/mood/ui";

import { DaftarHadirTab } from "./DaftarHadirTab";

/** Tab yang ada; "mood" hanya untuk yang boleh membaca mood & curhat (Superadmin). */
type RekapTab = "daftar-hadir" | "mood";

/**
 * Halaman REKAP DAFTAR HADIR (desain v2; dulu "Absen Bertanda"):
 *
 *   Rekap Daftar Hadir
 *   [Daftar Hadir] [Mood & Curhat 🔒 Superadmin]     🔒 Tab Mood & Curhat hanya muncul untuk Superadmin
 *   isi tab (DaftarHadirTab / tab Mood & Curhat)
 *
 * Tab yang dibuka disimpan di alamat (?tab=mood), jadi bisa dibuka langsung dari menu lain.
 */
export function RekapHadirPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { can } = useAuth();
  const canMood = can(ABILITY.wellbeingView);
  const tab: RekapTab = searchParams.get("tab") === "mood" && canMood ? "mood" : "daftar-hadir";

  function openTab(next: string) {
    router.replace(next === "mood" ? `${pathname}?tab=mood` : pathname, { scroll: false });
  }

  return (
    <>
      <PageHeader
        title="Rekap Daftar Hadir"
        description={
          tab === "mood"
            ? "Sinyal kesejahteraan karyawan dari absen masuk dan pulang. Isi curhat hanya dapat dibaca Superadmin; atasan tidak melihatnya."
            : "Semua absen dari aplikasi mobile, satu baris per karyawan per tanggal. Absen bertanda (di luar area, offline, oleh atasan, dinas luar) terlihat di kolom Tanda; saring lewat ikon corong di judul kolom."
        }
        action={
          tab === "daftar-hadir" &&
          can(ABILITY.manualAttendanceManage) && (
            <Button asChild>
              <Link href={`${pathname}/tambah`}>
                <Plus />
                Tambah Absen Karyawan
              </Link>
            </Button>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border">
        <Tabs value={tab} onValueChange={openTab}>
          <TabsList variant="line">
            <TabsTrigger value="daftar-hadir">
              <ClipboardList />
              Daftar Hadir
            </TabsTrigger>
            {canMood && (
              <TabsTrigger value="mood">
                <Smile />
                Mood &amp; Curhat
                <Badge variant="info" dot={false} className="ml-1">
                  <Lock className="size-3" />
                  Superadmin
                </Badge>
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>
        {canMood && (
          <p className="flex items-center gap-1.5 pb-2 typo-body-s text-fg-tertiary">
            <Lock className="size-3.5" />
            Tab Mood &amp; Curhat hanya muncul untuk Superadmin; Admin Subunit hanya melihat Daftar Hadir.
          </p>
        )}
      </div>

      {tab === "daftar-hadir" ? <DaftarHadirTab /> : <MoodTab />}
    </>
  );
}
