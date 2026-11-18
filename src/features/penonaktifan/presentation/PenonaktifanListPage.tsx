"use client";

import Link from "next/link";
import { UserMinus } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { penonaktifanModule } from "../penonaktifan.factory";

import { PenonaktifanTable } from "./PenonaktifanTable";

/**
 * Halaman DAFTAR USULAN PENONAKTIFAN KARYAWAN.
 *
 *   [- Penonaktifan Karyawan]
 *   Tabel usulan: Dibuat | Karyawan | Jenis | TMT Nonaktif | Dokumen | Status | [Lanjutkan / Lihat Detail]
 */
export function PenonaktifanListPage() {
  const { data: terminations, loading, error } = useLoad(() => penonaktifanModule.repository.list(), []);

  return (
    <>
      <PageHeader
        title="Penonaktifan Karyawan"
        description="Usulan karyawan yang menjadi nonaktif: pensiun, mengundurkan diri, PHK, kontrak berakhir, mutasi keluar, dan lainnya."
        action={
          <Button asChild>
            <Link href="/dashboard/penonaktifan/create">
              <UserMinus />
              Penonaktifan Karyawan
            </Link>
          </Button>
        }
      />

      {loading && <PageLoading label="Memuat usulan penonaktifan..." />}
      {error && <PageError message={error} />}

      {terminations && (
        <Card>
          <CardContent>
            <PenonaktifanTable terminations={terminations} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
