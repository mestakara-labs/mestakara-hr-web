/**
 * ISIAN FORM AKUN: isian awal, pemeriksaan di browser, dan pilihan karyawan.
 * Nama, email, NIK, dan kata sandi tidak diisi: mengikuti data karyawan & akun mobilenya.
 * Aturan lengkap diperiksa lagi oleh server.
 */
import type { SearchOption } from "@/components/shared/SearchSelect";
import { USER_ROLE } from "@/features/auth";
import { requireSelection } from "@/lib/validation";

import type {
  AccountEmployeeOption,
  CreateUserAccountPayload,
  UpdateUserAccountPayload,
  UserAccountResource,
} from "../domain/user-account";
import { needsSubUnit, NO_MOBILE_ACCOUNT_MESSAGE } from "../domain/user-account-rules";

/** Isian form akun. */
export interface AkunFormValues {
  employee_id: string;
  role: string;
  /** Wajib untuk Admin Sub Unit, "" untuk Superadmin */
  sub_unit_id: string;
  /** Akun aktif? Akun baru selalu aktif (hanya diubah di Edit Akun). */
  is_active: boolean;
}

/** Isian awal: akun baru = Admin Sub Unit aktif; edit = data lama. */
export function initialValues(account?: UserAccountResource): AkunFormValues {
  return {
    employee_id: account?.employee?.id ?? "",
    role: account?.role ?? USER_ROLE.adminSubUnit,
    sub_unit_id: account?.sub_unit?.id ?? "",
    is_active: account?.is_active ?? true,
  };
}

/** Isian yang dikirim ke POST /admin-accounts. Superadmin: tanpa subunit & daftar dikelola. */
export function toCreatePayload(values: AkunFormValues, managedIds: string[]): CreateUserAccountPayload {
  const isAdmin = needsSubUnit(values.role);
  return {
    employee_id: values.employee_id,
    role: values.role,
    sub_unit_id: isAdmin ? values.sub_unit_id : "",
    managed_employee_ids: isAdmin ? managedIds : [],
  };
}

/** Isian yang dikirim ke PUT /admin-accounts/{id} (tanpa status aktif). */
export function toUpdatePayload(values: AkunFormValues): UpdateUserAccountPayload {
  return { role: values.role, sub_unit_id: needsSubUnit(values.role) ? values.sub_unit_id : "" };
}

/**
 * Pemeriksaan di browser sebelum lanjut / dikirim.
 * `options` = pilihan karyawan (untuk mengecek akun mobile); kosongkan saat edit (karyawan tidak bisa diganti).
 */
export function validateAkunForm(form: AkunFormValues, options: AccountEmployeeOption[] = []) {
  const option = options.find((item) => item.employee.id === form.employee_id);
  return {
    employee_id:
      requireSelection(form.employee_id, "Karyawan") ??
      (option && !option.has_mobile_account ? NO_MOBILE_ACCOUNT_MESSAGE : undefined),
    role: requireSelection(form.role, "Peran"),
    sub_unit_id: needsSubUnit(form.role) ? requireSelection(form.sub_unit_id, "Sub Unit") : undefined,
  };
}

/**
 * Pilihan karyawan untuk akun baru: "Asep Saepudin" + keterangan NIK.
 * Karyawan yang sudah punya akun role tidak ditampilkan. Karyawan tanpa akun mobile tetap tampil
 * dengan keterangan (diurutkan paling bawah), dan ditolak saat dipilih (pesan di bawah isian).
 */
export function toEmployeeOptions(options: AccountEmployeeOption[]): SearchOption[] {
  return options
    .filter((option) => option.admin_account_id === null)
    // Yang sudah punya akun mobile di atas; urutan nama dari server tetap (sort stabil).
    .toSorted((a, b) => Number(b.has_mobile_account) - Number(a.has_mobile_account))
    .map(({ employee, has_mobile_account }) => ({
      value: employee.id,
      label: employee.name,
      hint: has_mobile_account ? (employee.nik ? `NIK ${employee.nik}` : employee.employment_status ?? "") : "Belum punya akun mobile",
    }));
}
