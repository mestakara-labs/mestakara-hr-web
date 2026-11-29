"use client";

import type { SearchOption } from "@/components/shared/SearchSelect";
import { SearchSelectField, SelectField, TextField } from "@/components/shared/FormFields";

import { needsSubUnit, ROLE_OPTIONS } from "../domain/user-account-rules";
import type { AkunFormValues } from "./akun-form-values";

/** Data karyawan yang tampil (tidak bisa diubah) di form akun. */
export interface AccountPersonInfo {
  name: string;
  email: string;
  nik: string;
}

interface AccountFieldsProps {
  values: AkunFormValues;
  onChange: <K extends keyof AkunFormValues>(key: K, value: AkunFormValues[K]) => void;
  errors: Partial<Record<keyof AkunFormValues, string>>;
  disabled: boolean;
  /** Pilihan karyawan (Tambah Akun). Kosong = karyawan tidak bisa diganti (Edit Akun). */
  employeeOptions: SearchOption[];
  /** Label karyawan saat tidak bisa diganti, mis. "Yuliani Sari · 199105202015" */
  employeeLabel?: string;
  /** Nama, email, NIK dari karyawan terpilih ("" = belum dipilih) */
  person: AccountPersonInfo;
  subUnitOptions: { value: string; label: string }[];
  /** true = Tambah Akun (catatan Sub Unit menyebut centang bawaan di Langkah 2) */
  isCreate: boolean;
}

/**
 * ISIAN DATA AKUN (dipakai Tambah Akun langkah 1 dan Edit Akun):
 *
 *   Karyawan [cari / tetap]     Peran [▾]
 *   Nama      (abu-abu)          Sub Unit [▾]   (hanya Admin Sub Unit)
 *   Email     (abu-abu)          NIK (abu-abu)
 *   Kata Sandi •••••••• (abu-abu: sama dengan akun mobile karyawan)
 */
export function AccountFields({
  values,
  onChange,
  errors,
  disabled,
  employeeOptions,
  employeeLabel,
  person,
  subUnitOptions,
  isCreate,
}: AccountFieldsProps) {
  const employeeNote = isCreate
    ? "hanya karyawan yang sudah punya akun mobile; yang belum tidak bisa dipilih (buat akun mobile dulu di menu Akun & Perangkat). Nama, email, dan kata sandi mengikuti data karyawan ini."
    : "nama, email, dan kata sandi mengikuti data karyawan ini (tidak bisa diubah di sini).";

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {isCreate ? (
        <SearchSelectField
          id="employee_id"
          label="Karyawan"
          required
          options={employeeOptions}
          value={values.employee_id}
          onChange={(value) => onChange("employee_id", value)}
          error={errors.employee_id}
          disabled={disabled}
          placeholder="Cari nama karyawan..."
          emptyMessage="Karyawan tidak ditemukan."
          note={employeeNote}
        />
      ) : (
        <TextField
          id="employee_id"
          label="Karyawan"
          required
          value={employeeLabel ?? person.name}
          onChange={() => undefined}
          disabled
          note={employeeNote}
        />
      )}
      <SelectField
        id="role"
        label="Peran"
        required
        options={ROLE_OPTIONS}
        value={values.role}
        onChange={(value) => onChange("role", value)}
        error={errors.role}
        disabled={disabled}
      />
      <TextField id="name" label="Nama" value={person.name} onChange={() => undefined} disabled placeholder="Pilih karyawan" />
      {needsSubUnit(values.role) ? (
        <SelectField
          id="sub_unit_id"
          label="Sub Unit"
          required
          options={subUnitOptions}
          value={values.sub_unit_id}
          onChange={(value) => onChange("sub_unit_id", value)}
          error={errors.sub_unit_id}
          disabled={disabled}
          note={
            isCreate
              ? "subunit yang dikelola admin ini (hanya satu). Menentukan centang bawaan di Langkah 2."
              : "subunit yang dikelola admin ini (hanya satu)."
          }
        />
      ) : (
        <div />
      )}
      <TextField id="email" label="Email" value={person.email} onChange={() => undefined} disabled placeholder="Pilih karyawan" />
      <TextField
        id="nik"
        label="NIK"
        value={person.nik}
        onChange={() => undefined}
        disabled
        placeholder="Pilih karyawan"
        note="disalin dari data karyawan; dipakai untuk login selain email."
      />
      <TextField
        id="password"
        label="Kata Sandi"
        value="••••••••"
        onChange={() => undefined}
        disabled
        note="sama dengan kata sandi akun karyawan. Ubah lewat menu Akun & Perangkat."
      />
    </div>
  );
}
