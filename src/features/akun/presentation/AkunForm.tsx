"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { SearchSelectField, SelectField, TextField } from "@/components/shared/FormFields";
import { FieldNote } from "@/components/shared/FieldNote";
import { FormPageLayout } from "@/components/shared/FormPageLayout";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { useLoad } from "@/hooks/useLoad";
import { karyawanModule } from "@/features/karyawan";
import { subUnitModule } from "@/features/sub-unit";

import { akunModule } from "../akun.factory";
import type { UserAccountResource } from "../domain/user-account";
import { MIN_PASSWORD_LENGTH, needsSubUnit, ROLE_OPTIONS } from "../domain/user-account-rules";
import {
  fillFromEmployee,
  initialValues,
  toEmployeeOptions,
  toPayload,
  validateAkunForm,
  type AkunFormValues,
} from "./akun-form-values";

const LIST_URL = "/dashboard/manajemen-role";

/**
 * Form tambah / ubah akun login:
 *
 *   Karyawan [cari]            Peran [▾]
 *   Nama                        Sub Unit [▾]   (hanya Admin Sub Unit)
 *   Email                       NIK (dari data karyawan, tidak bisa diubah)
 *   Kata Sandi (baru: wajib; edit: kosong = tidak diubah)
 *   [x] Akun aktif               (hanya saat edit)
 *
 * Memilih karyawan mengisi nama dan email dari data karyawannya. Status aktif disimpan lewat
 * perintah terpisah (aktifkan / nonaktifkan) setelah data akun tersimpan.
 */
export function AkunForm({ account }: { account?: UserAccountResource }) {
  const router = useRouter();
  const isEdit = account !== undefined;
  const employees = useLoad(() => karyawanModule.repository.list(), []);
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const [values, setValues] = useState<AkunFormValues>(() => initialValues(account));

  const { submit, clearError, saving, errors, formError } = useFormSubmit<AkunFormValues>({
    validate: (form) => validateAkunForm(form, !isEdit),
    onSubmit: async (form) => {
      if (!isEdit) {
        toast.success((await akunModule.repository.create(toPayload(form))).message);
        router.push(LIST_URL);
        return;
      }
      const response = await akunModule.repository.update(account.id, toPayload(form));
      // Status aktif berubah -> perintah terpisah setelah data akun tersimpan.
      const activation =
        form.is_active === account.is_active ? null : await akunModule.repository.setActive(account.id, form.is_active);
      toast.success(activation?.message ?? response.message);
      router.push(LIST_URL);
    },
  });

  if (employees.loading || subUnits.loading) return <PageLoading label="Memuat data..." />;
  if (employees.error || subUnits.error || !employees.data || !subUnits.data) {
    return <PageError message={employees.error ?? subUnits.error ?? "Data gagal dimuat."} />;
  }
  const employeeList = employees.data;
  const selectedEmployee = employeeList.find((item) => item.id === values.employee_id);

  /** Ubah satu isian (beserta isian yang bergantung padanya). */
  function change<K extends keyof AkunFormValues>(key: K, value: AkunFormValues[K]) {
    setValues((previous) => {
      let next = { ...previous, [key]: value };
      if (key === "employee_id") next = fillFromEmployee(next, employeeList.find((item) => item.id === value));
      // Admin SDM mengelola semua sub unit, jadi sub unitnya dikosongkan.
      if (key === "role" && !needsSubUnit(String(value))) next.sub_unit_id = "";
      return next;
    });
    clearError(key);
  }

  return (
    <FormPageLayout
      title={isEdit ? "Edit Akun" : "Tambah Akun"}
      description="Akun login untuk Superadmin atau Admin Sub Unit. Satu karyawan paling banyak satu akun."
      backHref={LIST_URL}
      formError={formError}
      saving={saving}
      submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Akun"}
      onSubmit={() => submit(values)}
    >
      <div className="grid gap-5 md:grid-cols-2">
        <SearchSelectField
          id="employee_id"
          label="Karyawan"
          required
          options={toEmployeeOptions(employeeList)}
          value={values.employee_id}
          onChange={(value) => change("employee_id", value)}
          error={errors.employee_id}
          disabled={saving}
          placeholder="Cari nama karyawan..."
          emptyMessage="Karyawan tidak ditemukan."
          note="nama dan email terisi dari data karyawan (masih bisa diubah)."
        />
        <SelectField
          id="role"
          label="Peran"
          required
          options={ROLE_OPTIONS}
          value={values.role}
          onChange={(value) => change("role", value)}
          error={errors.role}
          disabled={saving}
        />
        <TextField
          id="name"
          label="Nama"
          required
          value={values.name}
          onChange={(value) => change("name", value)}
          error={errors.name}
          disabled={saving}
        />
        {needsSubUnit(values.role) ? (
          <SelectField
            id="sub_unit_id"
            label="Sub Unit"
            required
            options={subUnits.data.map((subUnit) => ({ value: subUnit.id, label: subUnit.name }))}
            value={values.sub_unit_id}
            onChange={(value) => change("sub_unit_id", value)}
            error={errors.sub_unit_id}
            disabled={saving}
            note="sub unit yang dikelola admin ini (hanya satu)."
          />
        ) : (
          <div />
        )}
        <TextField
          id="email"
          label="Email"
          type="email"
          required
          value={values.email}
          onChange={(value) => change("email", value)}
          error={errors.email}
          disabled={saving}
          placeholder="Cth. admin.gunungmas@agrowisata.test"
        />
        <TextField
          id="nik"
          label="NIK"
          value={selectedEmployee?.nik ?? account?.nik ?? ""}
          onChange={() => undefined}
          disabled
          placeholder="Pilih karyawan"
          note="disalin dari data karyawan; dipakai untuk login selain email."
        />
        <TextField
          id="password"
          label={isEdit ? "Kata Sandi Baru" : "Kata Sandi"}
          type="password"
          required={!isEdit}
          value={values.password}
          onChange={(value) => change("password", value)}
          error={errors.password}
          disabled={saving}
          note={
            isEdit
              ? `kosongkan kalau tidak diubah. Minimal ${MIN_PASSWORD_LENGTH} karakter.`
              : `minimal ${MIN_PASSWORD_LENGTH} karakter.`
          }
        />
      </div>

      {isEdit && (
        <>
          <Field orientation="horizontal">
            <Switch
              id="is_active"
              checked={values.is_active}
              onCheckedChange={(checked) => change("is_active", checked)}
              disabled={saving}
            />
            <FieldLabel htmlFor="is_active">Akun aktif</FieldLabel>
          </Field>
          <FieldNote>Akun nonaktif tidak bisa login dan langsung keluar di semua perangkat; datanya tetap tersimpan.</FieldNote>
        </>
      )}
    </FormPageLayout>
  );
}
