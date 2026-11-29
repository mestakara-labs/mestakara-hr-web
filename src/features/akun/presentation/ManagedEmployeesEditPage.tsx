"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Save } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { roleLabel } from "@/features/auth";
import { useLoad } from "@/hooks/useLoad";
import { ApiError } from "@/lib/http-client";

import { akunModule } from "../akun.factory";
import { defaultManagedIds } from "../domain/managed-employee-rules";
import type { AccountEmployeeOption, UserAccountResource } from "../domain/user-account";
import { AccountSummaryBar, personTitle } from "./AccountSummaryBar";
import { ManagedEmployeesCard } from "./ManagedEmployeesCard";

const LIST_URL = "/dashboard/manajemen-role";

/** Halaman EDIT KARYAWAN DIKELOLA: ambil akun, pilihan karyawan, dan daftar yang sekarang, lalu tampilkan tabel centang. */
export function ManagedEmployeesEditPage({ id }: { id: string }) {
  const data = useLoad(
    async () => {
      const [account, options, managedIds] = await Promise.all([
        akunModule.repository.get(id),
        akunModule.repository.listEmployeeOptions(),
        akunModule.repository.getManagedEmployeeIds(id),
      ]);
      return { account, options, managedIds };
    },
    [id],
  );

  if (data.loading) return <PageLoading label="Memuat karyawan yang dikelola..." />;
  if (data.error || !data.data) return <PageError message={data.error ?? "Akun tidak ditemukan."} />;

  const { account, options, managedIds } = data.data;
  if (!account.sub_unit) return <PageError message="Superadmin mengelola semua karyawan, jadi tidak punya daftar ini." />;

  return <ManagedEmployeesEditor account={account} subUnit={account.sub_unit} options={options} initialIds={managedIds} />;
}

/**
 * EDIT KARYAWAN DIKELOLA:
 *
 *   [<] Edit Karyawan Dikelola
 *   (ikon) Yuliani Sari · 199105202015 / Admin Sub Unit · Agrowisata Gunung Mas · Aktif
 *   [kartu Karyawan yang Dikelola, tampilan bawaan "Dipilih"]
 *                                                         [Batal] [Simpan Perubahan]
 */
function ManagedEmployeesEditor({
  account,
  subUnit,
  options,
  initialIds,
}: {
  account: UserAccountResource;
  subUnit: { id: string; name: string };
  options: AccountEmployeeOption[];
  initialIds: string[];
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState(initialIds);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  async function save() {
    if (selectedIds.length === 0) {
      setError("Pilih minimal satu karyawan yang dikelola.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const response = await akunModule.repository.setManagedEmployeeIds(account.id, selectedIds);
      toast.success(response.message);
      router.push(LIST_URL);
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex items-start gap-3">
        <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
          <Link href={LIST_URL} aria-label="Kembali">
            <ChevronLeft />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="typo-h3 text-fg-heading">Edit Karyawan Dikelola</h1>
          <p className="mt-1 typo-body-m text-fg-secondary">
            Atur karyawan yang boleh dilihat dan dikelola admin ini, di web maupun aplikasi mobile.
          </p>
        </div>
      </div>

      <AccountSummaryBar
        title={personTitle(account.name, account.nik)}
        subtitle={[roleLabel(account.role), subUnit.name, account.is_active ? "Aktif" : "Nonaktif"].join(" · ")}
      />

      {formError && (
        <Alert variant="danger">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <ManagedEmployeesCard
        options={options}
        subUnit={subUnit}
        selectedIds={selectedIds}
        onChange={(ids) => {
          setSelectedIds(ids);
          setError(undefined);
        }}
        defaultIds={defaultManagedIds(options, subUnit.id)}
        mode="edit"
        error={error}
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" size="lg" asChild>
          <Link href={LIST_URL}>Batal</Link>
        </Button>
        <Button type="button" size="lg" onClick={save} disabled={saving}>
          {saving ? <Spinner /> : <Save />}
          {saving ? "Menyimpan..." : "Simpan Perubahan"}
        </Button>
      </div>
    </div>
  );
}
