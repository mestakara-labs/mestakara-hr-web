"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useDeleteConfirm } from "@/hooks/useDeleteConfirm";
import { useLoad } from "@/hooks/useLoad";

import { polaKerjaModule } from "../pola-kerja.factory";
import type { WorkPatternResource } from "../domain/work-pattern";

import { PolaKerjaTable } from "./PolaKerjaTable";

/**
 * Halaman daftar Pola Kerja.
 *
 * Alurnya:
 *   1. Ambil semua pola lewat repository pola kerja (polaKerjaModule)
 *   2. Tampilkan di PolaKerjaTable
 *   3. Hapus pola lewat dialog konfirmasi (ditolak kalau masih dipakai regu), lalu muat ulang
 */
export function PolaKerjaListPage() {
  const { data: patterns, loading, error, reload } = useLoad(() => polaKerjaModule.repository.list(), []);

  const hapus = useDeleteConfirm<WorkPatternResource>({
    onDelete: async (pattern) => {
      await polaKerjaModule.repository.remove(pattern.id);
    },
    onSuccess: reload,
    successMessage: (pattern) => `Pola "${pattern.name}" berhasil dihapus`,
  });

  return (
    <>
      <PageHeader
        title="Pola Kerja"
        description="Template rotasi shift: setiap slot (posisi) punya urutan shift sendiri selama satu siklus."
        action={
          <Button asChild>
            <Link href="/dashboard/jadwal/pola/create">
              <Plus />
              Tambah Pola Kerja
            </Link>
          </Button>
        }
      />

      {loading && <PageLoading label="Memuat data pola kerja..." />}
      {error && <PageError message={error} />}

      {patterns && (
        <Card>
          <CardContent>
            <PolaKerjaTable patterns={patterns} onDelete={hapus.ask} />
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        open={hapus.target !== null}
        title={`Hapus pola "${hapus.target?.name}"?`}
        description="Pola yang masih dipakai regu kerja tidak bisa dihapus."
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </>
  );
}
