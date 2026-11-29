/**
 * ISIAN FORM AKUN: isian awal, pemeriksaan di browser, dan pilihan karyawan.
 * Isian form = yang dikirim (UserAccountPayload) + status aktif (dikirim lewat perintah terpisah).
 * Aturan lengkap diperiksa lagi oleh server.
 */
import type { SearchOption } from "@/components/shared/SearchSelect";
import { USER_ROLE } from "@/features/auth";
import type { EmployeeProfileResource } from "@/features/karyawan";
import { mustBeEmail, requireSelection, requireText } from "@/lib/validation";

import type { UserAccountPayload, UserAccountResource } from "../domain/user-account";
import { checkPassword, needsSubUnit } from "../domain/user-account-rules";

/** Isian form akun. */
export interface AkunFormValues extends UserAccountPayload {
  /** Akun aktif? Akun baru selalu aktif. */
  is_active: boolean;
}

/** Isian awal: akun baru = Admin Sub Unit aktif; edit = data lama (kata sandi kosong = tidak diubah). */
export function initialValues(account?: UserAccountResource): AkunFormValues {
  return {
    employee_id: account?.employee?.id ?? "",
    name: account?.name ?? "",
    email: account?.email ?? "",
    role: account?.role ?? USER_ROLE.adminSubUnit,
    sub_unit_id: account?.sub_unit?.id ?? "",
    is_active: account?.is_active ?? true,
    password: "",
  };
}

/** Bagian isian yang dikirim ke POST / PUT /admin-accounts (tanpa status aktif). */
export function toPayload(values: AkunFormValues): UserAccountPayload {
  const { employee_id, name, email, role, sub_unit_id, password } = values;
  return { employee_id, name, email, role, sub_unit_id, password };
}

/** Pemeriksaan di browser sebelum dikirim. */
export function validateAkunForm(form: AkunFormValues, isNew: boolean) {
  return {
    employee_id: requireSelection(form.employee_id, "Karyawan"),
    name: requireText(form.name, "Nama"),
    email: requireText(form.email, "Email") ?? mustBeEmail(form.email, "Email"),
    role: requireSelection(form.role, "Peran"),
    sub_unit_id: needsSubUnit(form.role) ? requireSelection(form.sub_unit_id, "Sub Unit") : undefined,
    password: checkPassword(form.password, isNew),
  };
}

/**
 * Karyawan dipilih -> nama dan email akun diisi dari data karyawan (masih bisa diubah).
 * Email yang sudah diketik tidak ditimpa dengan nilai kosong. NIK akun disalin server.
 */
export function fillFromEmployee(values: AkunFormValues, employee: EmployeeProfileResource | undefined): AkunFormValues {
  if (!employee) return values;
  return { ...values, name: employee.name, email: employee.email || values.email };
}

/** Pilihan karyawan: "Asep Saepudin" + keterangan NIK / status. */
export function toEmployeeOptions(employees: EmployeeProfileResource[]): SearchOption[] {
  return employees.map((employee) => ({
    value: employee.id,
    label: employee.name,
    hint: employee.nik ? `NIK ${employee.nik}` : employee.employment_status,
  }));
}
