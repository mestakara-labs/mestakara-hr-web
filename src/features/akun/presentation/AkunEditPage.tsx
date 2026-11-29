"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { FieldNote } from "@/components/shared/FieldNote";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { subUnitModule } from "@/features/sub-unit";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";

import { akunModule } from "../akun.factory";
import { managedSummaryText } from "../domain/managed-employee-rules";
import type { UserAccountResource } from "../domain/user-account";
import { needsSubUnit } from "../domain/user-account-rules";
import { AccountFields } from "./AccountFields";
import { personTitle } from "./AccountSummaryBar";
import { initialValues, toUpdatePayload, validateAkunForm, type AkunFormValues } from "./akun-form-values";

const LIST_URL = "/dashboard/manajemen-role";

/** Halaman EDIT AKUN: ambil dulu akun & daftar subunit, lalu tampilkan form yang sudah terisi. */
export function AkunEditPage({ id }: { id: string }) {
  const account = useLoad(() => akunModule.repository.get(id), [id]);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);

  if (account.loading || subUnits.loading) return <PageLoading label="Memuat data akun..." />;
  if (account.error || subUnits.error || !account.data || !subUnits.data) {
    return <PageError message={account.error ?? subUnits.error ?? "Akun tidak ditemukan."} />;
  }
  return (
    <AkunEditForm
      account={account.data}
      subUnitOptions={subUnits.data.map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
    />
  );
}

/**
 * FORM EDIT AKUN:
 *
 *   Karyawan (tetap)            Peran [▾]
 *   Nama, Email, NIK, Kata Sandi (abu-abu)   Sub Unit [▾]
 *   (i) Mengganti Subunit tidak mengubah daftar karyawan yang dikelola. ...   (Admin Sub Unit)
 *   [x] Akun aktif
 *   ┌ (ikon) Karyawan yang Dikelola                    [Edit Karyawan Dikelola] ┐   (Admin Sub Unit)
 *   │        50 karyawan · 48 dari Gunung Mas, 2 dari subunit lain                │
 *                                                      [Batal] [Simpan Perubahan]
 *
 * Status aktif disimpan lewat perintah terpisah (aktifkan / nonaktifkan) setelah data akun tersimpan.
 */
function AkunEditForm({
  account,
  subUnitOptions,
}: {
  account: UserAccountResource;
  subUnitOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<AkunFormValues>(() => initialValues(account));
  const isAdmin = needsSubUnit(values.role);
  // Daftar dikelola hanya bisa diatur untuk akun yang SUDAH Admin Sub Unit di server.
  const savedAsAdmin = needsSubUnit(account.role) && account.sub_unit !== null;

  const { submit, clearError, saving, errors, formError } = useFormSubmit<AkunFormValues>({
    // Karyawan tidak bisa diganti saat edit (akun awal seeder bahkan tidak punya karyawan), jadi tidak diperiksa.
    validate: (form) => ({ ...validateAkunForm(form), employee_id: undefined }),
    onSubmit: async (form) => {
      const response = await akunModule.repository.update(account.id, toUpdatePayload(form));
      // Status aktif berubah -> perintah terpisah setelah data akun tersimpan.
      const activation =
        form.is_active === account.is_active ? null : await akunModule.repository.setActive(account.id, form.is_active);
      toast.success(activation?.message ?? response.message);
      router.push(LIST_URL);
    },
  });

  function change<K extends keyof AkunFormValues>(key: K, value: AkunFormValues[K]) {
    setValues((previous) => {
      const next = { ...previous, [key]: value };
      if (key === "role" && !needsSubUnit(String(value))) next.sub_unit_id = "";
      return next;
    });
    clearError(key);
  }

  const summary = account.managed_employees;

  return (
    <FormPageLayout
      title="Edit Akun"
      description="Akun login untuk Superadmin atau Admin Sub Unit. Satu karyawan paling banyak satu akun."
      backHref={LIST_URL}
      formError={formError}
      saving={saving}
      submitLabel="Simpan Perubahan"
      onSubmit={() => submit(values)}
    >
      <AccountFields
        values={values}
        onChange={change}
        errors={errors}
        disabled={saving}
        employeeOptions={[]}
        employeeLabel={personTitle(account.employee?.name ?? account.name, account.nik)}
        person={{ name: account.name, email: account.email, nik: account.nik ?? "" }}
        subUnitOptions={subUnitOptions}
        isCreate={false}
      />

      {isAdmin && savedAsAdmin && (
        <Alert variant="info">
          <AlertDescription>
            Mengganti Subunit tidak mengubah daftar karyawan yang dikelola. Atur daftarnya lewat Edit Karyawan Dikelola.
          </AlertDescription>
        </Alert>
      )}
      {isAdmin && !savedAsAdmin && (
        <Alert variant="info">
          <AlertDescription>
            Setelah disimpan, karyawan yang dikelola diisi semua karyawan aktif di subunit terpilih. Atur daftarnya lewat
            Edit Karyawan Dikelola.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1.5">
        <Field orientation="horizontal">
          <Switch
            id="is_active"
            checked={values.is_active}
            onCheckedChange={(checked) => change("is_active", checked)}
            disabled={saving}
          />
          <FieldLabel htmlFor="is_active">Akun aktif</FieldLabel>
        </Field>
        <FieldNote>Akun nonaktif tidak bisa login ke web admin maupun aplikasi mobile dan langsung keluar di semua perangkat; datanya tetap tersimpan.</FieldNote>
      </div>

      {isAdmin && savedAsAdmin && (
        <div className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-fg-brand">
              <Users className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="typo-h4 text-fg-heading">Karyawan yang Dikelola</p>
              <p className="typo-body-s text-fg-secondary">
                {summary ? managedSummaryText(summary, account.sub_unit?.name ?? "") : "Jumlah belum tersedia dari server."}
              </p>
            </div>
            <Button type="button" variant="outline" asChild>
              <Link href={`${LIST_URL}/${account.id}/karyawan-dikelola`}>
                <Users />
                Edit Karyawan Dikelola
              </Link>
            </Button>
        </div>
      )}
    </FormPageLayout>
  );
}
