"use client";

import Link from "next/link";
import { ChevronLeft, User, Users } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@mestakara/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@mestakara/ui/tabs";

import { PerKaryawanForm } from "./PerKaryawanForm";
import { PerReguForm } from "./PerReguForm";

/** Rekap Daftar Hadir: tujuan tombol kembali, Batal, dan setelah simpan. */
export const REKAP_HADIR_URL = "/dashboard/rekap-daftar-hadir";

/**
 * Halaman TAMBAH ABSEN KARYAWAN (absen manual oleh atasan / admin, desain v2):
 *
 *   [←] Tambah Absen Karyawan
 *       Catat absen karyawan yang tidak bisa absen dari aplikasi ... ditandai Manual dan masuk Log Audit.
 *   [Per Karyawan] [Per Regu (Massal)]          (?mode=regu; ?employee_id=&date=&back= dari Koreksi Manual)
 *   isi tab (PerKaryawanForm / PerReguForm)
 */
export function TambahAbsenPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") === "regu" ? "regu" : "karyawan";
  // Dari tombol Koreksi Manual (Detail Absen): ?employee_id=&date=&back=<alamat asal>
  const initial = { employee_id: searchParams.get("employee_id") ?? undefined, date: searchParams.get("date") ?? undefined };
  const back = searchParams.get("back");
  const backHref = back?.startsWith("/dashboard/") ? back : REKAP_HADIR_URL;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
          <Link href={backHref} aria-label="Kembali">
            <ChevronLeft />
          </Link>
        </Button>
        <div>
          <h1 className="typo-h3 text-fg-heading">Tambah Absen Karyawan</h1>
          <p className="mt-1 typo-body-m text-fg-secondary">
            Catat absen karyawan yang tidak bisa absen dari aplikasi, seperti atasan mengabsenkan bawahannya. Absen ini ditandai Manual
            dan masuk Log Audit.
          </p>
        </div>
      </div>

      <div className="border-b border-border">
        <Tabs value={mode} onValueChange={(next) => router.replace(next === "regu" ? `${pathname}?mode=regu` : pathname, { scroll: false })}>
          <TabsList variant="line">
            <TabsTrigger value="karyawan">
              <User />
              Per Karyawan
            </TabsTrigger>
            <TabsTrigger value="regu">
              <Users />
              Per Regu (Massal)
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {mode === "karyawan" ? <PerKaryawanForm backHref={backHref} initial={initial} /> : <PerReguForm backHref={backHref} />}
    </div>
  );
}
