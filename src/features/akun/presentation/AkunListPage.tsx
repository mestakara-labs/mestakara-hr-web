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

import { akunModule } from "../akun.factory";
import type { UserAccountResource } from "../domain/user-account";
import { AkunTable } from "./AkunTable";

/**
 * Halaman MANAJEMEN ROLE (khusus Superadmin): daftar akun login, tambah, ubah, atur karyawan dikelola, hapus.
 * Akun yang tidak dipakai lagi sebaiknya dinonaktifkan (lewat Edit), bukan dihapus.
 */
export function AkunListPage() {
  const { data: accounts, loading, error, reload } = useLoad(() => akunModule.repository.list(), []);

  const hapus = useDeleteConfirm<UserAccountResource>({
    onDelete: async (account) => {
      await akunModule.repository.remove(account.id);
    },
    onSuccess: reload,
    successMessage: (account) => `Akun "${account.name}" berhasil dihapus`,
  });

  return (
    <>
      <PageHeader
        title="Manajemen Role"
        description="Akun login Superadmin dan Admin Sub Unit. Admin Sub Unit hanya mengelola karyawan yang dicentang di akunnya."
        action={
          <Button asChild>
            <Link href="/dashboard/manajemen-role/create">
              <Plus />
              Tambah Akun
            </Link>
          </Button>
        }
      />

      {loading && <PageLoading label="Memuat data akun..." />}
      {error && <PageError message={error} />}

      {accounts && (
        <Card>
          <CardContent>
            <AkunTable accounts={accounts} onDelete={hapus.ask} />
          </CardContent>
        </Card>
      )}

      <ConfirmDeleteDialog
        open={hapus.target !== null}
        title={`Hapus akun "${hapus.target?.name}"?`}
        description={`Akun yang dihapus tidak bisa login ke web admin lagi. Akun mobile dan data karyawan ${hapus.target?.name ?? ""} tetap ada. Kalau hanya ingin menghentikan sementara, nonaktifkan lewat Edit.`}
        deleting={hapus.deleting}
        onConfirm={hapus.confirm}
        onCancel={hapus.cancel}
      />
    </>
  );
}
